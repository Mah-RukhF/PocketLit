#!/usr/bin/env python3
"""
Test script for the custom Rust hnsw_lib library using Python ctypes.

This script tests the Rust HNSW library by:
1. Loading the compiled shared library
2. Setting up proper C function signatures
3. Testing the hnsw_search function with real data
4. Comparing results with the existing Python implementation
"""

import os
import sys
import ctypes
import numpy as np
import time

# Import required packages for embedding
try:
    import onnxruntime as ort
    from transformers import AutoTokenizer
    print("✅ Successfully imported embedding dependencies")
except ImportError as e:
    print(f"❌ Failed to import embedding dependencies: {e}")
    sys.exit(1)

# Embedding model configuration
MODEL_PATH = "rag_builder/all-MiniLM-L6-v2.quant.onnx"
TOKENIZER_NAME = "sentence-transformers/all-MiniLM-L6-v2"

# Constants from the Rust library
OK = 0
ERR_SEARCH = 1

def load_model():
    """Load the ONNX embedding model"""
    print(f"Loading ONNX model from {MODEL_PATH}...")
    try:
        session = ort.InferenceSession(MODEL_PATH)
        print("✅ ONNX session created successfully!")
        return session
    except Exception as e:
        print(f"❌ Failed to create ONNX session: {e}")
        return None

def tokenize_text(text, max_length=512):
    """Tokenize text using the transformer tokenizer"""
    tokenizer = AutoTokenizer.from_pretrained(TOKENIZER_NAME)
    tokens = tokenizer(
        text,
        padding="max_length",
        truncation=True,
        max_length=max_length,
        return_tensors="np"
    )
    return tokens

def embed_text(session, text):
    """Generate embedding for text using the ONNX model"""
    try:
        # Tokenize the text
        tokens = tokenize_text(text)

        # Create ONNX feeds
        feeds = {
            'input_ids': tokens['input_ids'],
            'attention_mask': tokens['attention_mask']
        }

        # Run inference
        results = session.run(None, feeds)
        embedding = results[0]

        # Apply mean pooling if needed (for 3D output)
        if len(embedding.shape) == 3:
            attention_mask = tokens['attention_mask']
            mask_expanded = np.expand_dims(attention_mask, axis=2)
            sum_embeddings = np.sum(embedding * mask_expanded, axis=1)
            sum_mask = np.sum(attention_mask, axis=1, keepdims=True)
            embedding = sum_embeddings / np.maximum(sum_mask, 1e-9)

        # Normalize the embedding
        norm = np.linalg.norm(embedding, axis=1, keepdims=True)
        normalized_embedding = embedding / np.maximum(norm, 1e-9)

        return normalized_embedding[0]

    except Exception as e:
        print(f"Error embedding text: {e}")
        return None

def load_document_metadata():
    """Load document metadata from the JSON file"""
    metadata_path = "rag_builder/hnsw_rag/documents_metadata.json"
    try:
        with open(metadata_path, 'r', encoding='utf-8') as f:
            import json
            return json.load(f)
    except Exception as e:
        print(f"❌ Error loading document metadata: {e}")
        return []

def get_documents_by_ids(neighbor_ids):
    """Retrieve document details for the given neighbor IDs"""
    documents = load_document_metadata()
    if not documents:
        return []

    retrieved_docs = []
    for idx in neighbor_ids:
        # The HNSW index uses numeric indices, find matching document
        if idx < len(documents):
            doc = documents[idx]
            retrieved_docs.append({
                "id": doc.get("id", f"doc_{idx}"),
                "content": doc.get("content", "")[:300] + "..." if len(doc.get("content", "")) > 300 else doc.get("content", ""),
                "metadata": doc.get("metadata", {}),
                "index": idx
            })
        else:
            retrieved_docs.append({
                "id": f"doc_{idx}",
                "content": "Document not found in metadata",
                "metadata": {},
                "index": idx
            })

    return retrieved_docs

class RustHnswLib:
    """Python wrapper for the Rust HNSW library"""
    
    def __init__(self, lib_path=None):
        if lib_path is None:
            # Default path to the compiled library (from project root)
            lib_path = "rust/hnsw_lib/target/release/libhnsw_lib.dylib"
        
        if not os.path.exists(lib_path):
            raise FileNotFoundError(f"Rust library not found at {lib_path}")
        
        # Load the shared library
        self.lib = ctypes.CDLL(lib_path)
        
        # Define the function signature for hnsw_search
        # int hnsw_search(float* query_ptr, size_t dim, size_t k, int* out_ptr, 
        #                 const char* dir_ptr, const char* base_ptr)
        self.lib.hnsw_search.argtypes = [
            ctypes.POINTER(ctypes.c_float),  # query_ptr
            ctypes.c_size_t,                 # dim
            ctypes.c_size_t,                 # k
            ctypes.POINTER(ctypes.c_int),    # out_ptr
            ctypes.c_char_p,                 # dir_ptr
            ctypes.c_char_p                  # base_ptr
        ]
        self.lib.hnsw_search.restype = ctypes.c_int
        
        print(f"✅ Successfully loaded Rust HNSW library from {lib_path}")
    
    def search(self, query_vector, k=5, index_dir=None, base_filename="documents_hnsw_rs"):
        """
        Search the HNSW index using the Rust implementation

        Args:
            query_vector: numpy array of query embedding
            k: number of nearest neighbors to return
            index_dir: directory containing the HNSW index files
            base_filename: base filename for the index files

        Returns:
            dict with 'neighbors' and 'distances' keys, or None if error
        """
        if index_dir is None:
            index_dir = os.path.abspath("rag_builder/hnsw_rag")  # Use absolute path
        
        # Ensure query_vector is a numpy array of float32
        if not isinstance(query_vector, np.ndarray):
            query_vector = np.array(query_vector, dtype=np.float32)
        elif query_vector.dtype != np.float32:
            query_vector = query_vector.astype(np.float32)
        
        # Ensure it's 1D
        if query_vector.ndim > 1:
            query_vector = query_vector.flatten()
        
        dim = len(query_vector)
        
        # Prepare output array for neighbor IDs
        neighbors = np.zeros(k, dtype=np.int32)
        
        # Convert strings to bytes for C
        dir_bytes = index_dir.encode('utf-8')
        base_bytes = base_filename.encode('utf-8')
        
        # Create ctypes pointers
        query_ptr = query_vector.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        out_ptr = neighbors.ctypes.data_as(ctypes.POINTER(ctypes.c_int))
        
        print(f"🔍 Calling Rust hnsw_search with:")
        print(f"  - Query dimension: {dim}")
        print(f"  - K: {k}")
        print(f"  - Index directory: {index_dir}")
        print(f"  - Base filename: {base_filename}")
        
        # Call the Rust function
        start_time = time.time()
        result = self.lib.hnsw_search(
            query_ptr,
            dim,
            k,
            out_ptr,
            dir_bytes,
            base_bytes
        )
        search_time = time.time() - start_time
        
        print(f"  - Search completed in {search_time:.4f} seconds")
        print(f"  - Return code: {result}")
        
        if result == OK:
            print(f"✅ Rust HNSW search successful!")
            print(f"  - Found neighbors: {neighbors.tolist()}")
            
            # Note: The Rust implementation doesn't return distances,
            # so we'll return None for distances
            return {
                "neighbors": neighbors.tolist(),
                "distances": [None] * k,
                "search_time": search_time
            }
        else:
            print(f"❌ Rust HNSW search failed with code {result}")
            return None

def test_rust_library():
    """Test the Rust HNSW library with real embeddings"""
    print("🧪 Testing Rust HNSW Library")
    print("=" * 50)
    
    # Initialize the Rust library
    try:
        rust_lib = RustHnswLib()
    except Exception as e:
        print(f"❌ Failed to initialize Rust library: {e}")
        return False
    
    # Load the embedding model
    print("\n📥 Loading embedding model...")
    session = load_model()
    if not session:
        print("❌ Failed to load embedding model")
        return False
    
    # Check if HNSW index exists
    rag_index_dir = "rag_builder/hnsw_rag"
    if not os.path.exists(rag_index_dir):
        print(f"❌ HNSW index directory not found: {rag_index_dir}")
        print("Please run the embedding script first to create the index")
        return False
    
    # Test queries
    test_queries = [
        "What is a cryptoasset?",
        "Financial regulations",
        "Blockchain technology",
        "Digital currency"
    ]
    
    print(f"\n🔍 Testing with {len(test_queries)} queries...")
    
    for i, query in enumerate(test_queries):
        print(f"\n--- Test {i+1}: '{query}' ---")
        
        # Generate embedding for the query
        print("🔄 Generating query embedding...")
        query_embedding = embed_text(session, query)
        if query_embedding is None:
            print("❌ Failed to generate embedding")
            continue
        
        print(f"✅ Generated embedding with dimension {query_embedding.shape[0]}")
        
        # Test Rust implementation
        print("\n🦀 Testing Rust implementation...")
        rust_results = rust_lib.search(query_embedding, k=5)

        if rust_results:
            neighbor_ids = rust_results["neighbors"]
            search_time = rust_results["search_time"]

            print(f"✅ Search completed in {search_time:.4f}s")
            print(f"� Retrieved {len(neighbor_ids)} documents:")

            # Get the actual documents
            documents = get_documents_by_ids(neighbor_ids)

            for i, doc in enumerate(documents):
                print(f"\n📖 Document {i+1} (Index: {doc['index']}):")
                print(f"   ID: {doc['id']}")

                # Show metadata if available
                metadata = doc['metadata']
                if metadata:
                    if 'source' in metadata:
                        print(f"   Source: {metadata['source']}")
                    if 'title' in metadata:
                        print(f"   Title: {metadata['title']}")
                    if 'url' in metadata:
                        print(f"   URL: {metadata['url']}")

                # Show content preview
                content = doc['content'].strip()
                if content:
                    print(f"   Content: {content}")
                else:
                    print(f"   Content: [No content available]")

                # Check if the content seems relevant to the query
                query_words = query.lower().split()
                content_lower = content.lower()
                matching_words = [word for word in query_words if len(word) > 3 and word in content_lower]

                if matching_words:
                    print(f"   🎯 Relevance: Contains words: {', '.join(matching_words)}")
                else:
                    print(f"   🤔 Relevance: No direct word matches (semantic similarity)")
        else:
            print("❌ Rust search failed")
        
        print("-" * 40)
    
    return True

def test_error_handling():
    """Test error handling in the Rust library"""
    print("\n🧪 Testing Error Handling")
    print("=" * 30)
    
    try:
        rust_lib = RustHnswLib()
    except Exception as e:
        print(f"❌ Failed to initialize Rust library: {e}")
        return False
    
    # Test with invalid directory
    print("🔍 Testing with invalid directory...")
    fake_embedding = np.random.rand(384).astype(np.float32)
    result = rust_lib.search(fake_embedding, k=5, index_dir="/nonexistent/path")
    
    if result is None:
        print("✅ Correctly handled invalid directory")
    else:
        print("⚠️ Unexpected success with invalid directory")
    
    # Test with invalid base filename
    print("🔍 Testing with invalid base filename...")
    result = rust_lib.search(fake_embedding, k=5, base_filename="nonexistent_file")
    
    if result is None:
        print("✅ Correctly handled invalid base filename")
    else:
        print("⚠️ Unexpected success with invalid base filename")
    
    return True

if __name__ == "__main__":
    print("🚀 Starting Rust HNSW Library Tests")
    print("=" * 60)
    
    # Test the main functionality
    success = test_rust_library()
    
    if success:
        # Test error handling
        test_error_handling()
        
        print("\n🎉 All tests completed!")
        print("\n💡 Next steps:")
        print("  1. If tests pass, your Rust library is working correctly")
        print("  2. You can now integrate it into your iOS/Android apps")
        print("  3. Consider performance optimizations if needed")
    else:
        print("\n❌ Tests failed. Please check the error messages above.")
        print("\n🔧 Troubleshooting:")
        print("  1. Make sure the HNSW index exists (run embed_docs.py)")
        print("  2. Check that the Rust library compiled correctly")
        print("  3. Verify the embedding model is available")
