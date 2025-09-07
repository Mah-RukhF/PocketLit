import os
import json
import onnxruntime as ort
from transformers import AutoTokenizer
import numpy as np
import subprocess
import pandas as pd
import PyPDF2
import glob
import pickle
import time
import csv
import shutil
import re
import math

# === Load tokenizer & ONNX model ===
model_path = "all-MiniLM-L6-v2.quant.onnx"
tokenizer = AutoTokenizer.from_pretrained("sentence-transformers/all-MiniLM-L6-v2")

session = ort.InferenceSession(model_path)
input_name = session.get_inputs()[0].name
attention_name = session.get_inputs()[1].name
output_name = session.get_outputs()[0].name

# TOKEN-BASED Chunking parameters (replacing character-based)
CHUNK_SIZE_TOKENS = 250  # Target tokens per chunk (not characters!)
CHUNK_OVERLAP_TOKENS = 50  # Token overlap between chunks
MAX_CHUNK_SIZE_TOKENS = 300  # Maximum tokens allowed per chunk
EMBEDDING_MAX_TOKENS = 512  # Maximum tokens the embedding model can handle

# Metadata file parameters
DOCS_PER_METADATA_FILE = 1000  # Documents per metadata file
MAX_METADATA_FILE_SIZE_MB = 5  # Target max size per metadata file


def count_tokens(text, tokenizer):
    """
    Count the number of tokens in text using the actual tokenizer.
    
    Args:
        text: Input text
        tokenizer: Huggingface tokenizer instance
    
    Returns:
        Number of tokens
    """
    if not text:
        return 0
    # Simply count tokens - will be used on already-chunked text
    tokens = tokenizer.encode(text, add_special_tokens=False, truncation=False)
    return len(tokens)


def chunk_text_by_tokens(text, tokenizer, chunk_size=CHUNK_SIZE_TOKENS, 
                         overlap=CHUNK_OVERLAP_TOKENS, max_size=MAX_CHUNK_SIZE_TOKENS):
    """
    Split text into overlapping chunks based on TOKEN COUNT, not characters.
    This ensures consistent token sizes for RAG experiments.
    
    Args:
        text: Input text to chunk
        tokenizer: Tokenizer instance for accurate token counting
        chunk_size: Target tokens per chunk
        overlap: Tokens to overlap between chunks
        max_size: Maximum tokens allowed per chunk
    
    Returns:
        List of dictionaries with text chunks and metadata
    """
    if not text or not text.strip():
        return []
    
    # Ensure chunk size doesn't exceed embedding model limit
    chunk_size = min(chunk_size, EMBEDDING_MAX_TOKENS - 50)  # Leave room for special tokens
    max_size = min(max_size, EMBEDDING_MAX_TOKENS - 50)
    
    # Use character-based chunking first (like original script), then refine by tokens
    # This avoids tokenizing huge documents all at once
    chunks = []
    
    # Approximate characters per token (roughly 4 chars per token on average)
    CHARS_PER_TOKEN = 4
    target_char_size = chunk_size * CHARS_PER_TOKEN
    overlap_char_size = overlap * CHARS_PER_TOKEN
    
    # First pass: chunk by characters (like the original embed_docs.py)
    start = 0
    while start < len(text):
        # Calculate end position in characters
        end = min(start + target_char_size, len(text))
        
        # Try to break at sentence boundary (same as original)
        if end < len(text):
            # Look for sentence endings
            search_start = max(start + target_char_size - 200, start)
            sentence_end = max(
                text.rfind('.', search_start, end),
                text.rfind('!', search_start, end),
                text.rfind('?', search_start, end)
            )
            
            if sentence_end > search_start:
                end = sentence_end + 1
            else:
                # Try to break at word boundary
                last_space = text.rfind(' ', start, end)
                if last_space > start:
                    end = last_space
        
        # Extract the character chunk
        char_chunk = text[start:end].strip()
        
        if char_chunk:
            # Now tokenize just this chunk to get exact token count
            try:
                chunk_tokens = tokenizer.encode(char_chunk, add_special_tokens=False, truncation=False)
                token_count = len(chunk_tokens)
                
                # If chunk is too large, trim it
                if token_count > chunk_size:
                    # Trim to exact token count
                    chunk_tokens = chunk_tokens[:chunk_size]
                    char_chunk = tokenizer.decode(chunk_tokens, skip_special_tokens=True)
                    token_count = chunk_size
                
                chunks.append({
                    'text': char_chunk,
                    'token_count': token_count,
                    'char_count': len(char_chunk)
                })
                
            except Exception as e:
                # If tokenization fails on this chunk, fail fast
                raise ValueError(f"Failed to tokenize chunk starting at position {start}: {e}")
        
        # Move start position with overlap
        start = end - overlap_char_size if end < len(text) else end
    
    return chunks


def chunk_text(text, chunk_size=None, overlap=None):
    """
    Wrapper function to maintain compatibility but use token-based chunking.
    
    Args:
        text: Input text to chunk
        chunk_size: Ignored (uses CHUNK_SIZE_TOKENS)
        overlap: Ignored (uses CHUNK_OVERLAP_TOKENS)
    
    Returns:
        List of text chunks (for backward compatibility)
    """
    global tokenizer
    
    # Ignore provided parameters, use configured token values
    _ = chunk_size  # Mark as intentionally unused
    _ = overlap     # Mark as intentionally unused
    
    # Use token-based chunking
    chunk_dicts = chunk_text_by_tokens(
        text, 
        tokenizer,
        chunk_size=CHUNK_SIZE_TOKENS,
        overlap=CHUNK_OVERLAP_TOKENS,
        max_size=MAX_CHUNK_SIZE_TOKENS
    )
    
    # Return just the text for backward compatibility
    return [chunk['text'] for chunk in chunk_dicts]


def save_metadata_chunks(documents, output_dir):
    """
    Save documents metadata with TOKEN COUNTS in multiple smaller files.
    
    Args:
        documents: List of document dictionaries
        output_dir: Output directory path
    
    Returns:
        Dictionary with metadata file information
    """
    global tokenizer
    
    # Create metadata directory
    metadata_dir = os.path.join(output_dir, "metadata_chunks")
    os.makedirs(metadata_dir, exist_ok=True)
    
    # Add token counts to all documents if not present
    print("📊 Adding token counts to metadata...")
    total_tokens = 0
    token_distribution = []
    
    for doc in documents:
        if 'metadata' not in doc:
            doc['metadata'] = {}
        
        # Calculate token count if not present
        if 'token_count' not in doc['metadata']:
            token_count = count_tokens(doc.get('content', ''), tokenizer)
            doc['metadata']['token_count'] = token_count
            doc['metadata']['char_count'] = len(doc.get('content', ''))
        else:
            token_count = doc['metadata']['token_count']
        
        total_tokens += token_count
        token_distribution.append(token_count)
    
    # Print statistics
    avg_tokens = total_tokens / len(documents) if documents else 0
    min_tokens = min(token_distribution) if token_distribution else 0
    max_tokens = max(token_distribution) if token_distribution else 0
    
    print(f"📈 Token Statistics:")
    print(f"  • Total chunks: {len(documents)}")
    print(f"  • Total tokens: {total_tokens:,}")
    print(f"  • Average tokens/chunk: {avg_tokens:.1f}")
    print(f"  • Min tokens: {min_tokens}")
    print(f"  • Max tokens: {max_tokens}")
    
    # Calculate how many files we need
    total_docs = len(documents)
    files_needed = math.ceil(total_docs / DOCS_PER_METADATA_FILE)
    
    print(f"\n📁 Splitting {total_docs} documents into {files_needed} metadata files")
    
    file_info = {
        "total_documents": total_docs,
        "total_tokens": total_tokens,
        "average_tokens_per_chunk": round(avg_tokens, 1),
        "chunk_size_config": {
            "target_tokens": CHUNK_SIZE_TOKENS,
            "overlap_tokens": CHUNK_OVERLAP_TOKENS,
            "max_tokens": MAX_CHUNK_SIZE_TOKENS
        },
        "docs_per_file": DOCS_PER_METADATA_FILE,
        "total_files": files_needed,
        "files": []
    }
    
    for file_idx in range(files_needed):
        start_idx = file_idx * DOCS_PER_METADATA_FILE
        end_idx = min(start_idx + DOCS_PER_METADATA_FILE, total_docs)
        
        file_docs = documents[start_idx:end_idx]
        filename = f"metadata_{file_idx:04d}.json"
        filepath = os.path.join(metadata_dir, filename)
        
        # Calculate token stats for this file
        file_tokens = sum(doc['metadata']['token_count'] for doc in file_docs)
        
        # Save this chunk of documents
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(file_docs, f, ensure_ascii=False, indent=2)
        
        # Get file size
        file_size = os.path.getsize(filepath)
        file_size_mb = file_size / (1024 * 1024)
        
        file_info["files"].append({
            "filename": filename,
            "start_index": start_idx,
            "end_index": end_idx - 1,
            "document_count": len(file_docs),
            "total_tokens": file_tokens,
            "size_mb": round(file_size_mb, 2)
        })
        
        print(f"  📄 {filename}: docs {start_idx}-{end_idx-1} ({len(file_docs)} docs, {file_tokens:,} tokens, {file_size_mb:.2f}MB)")
    
    # Save the file index
    index_path = os.path.join(metadata_dir, "metadata_index.json")
    with open(index_path, "w", encoding="utf-8") as f:
        json.dump(file_info, f, ensure_ascii=False, indent=2)
    
    print(f"\n💾 Metadata index saved to {index_path}")
    
    # Print RAG configuration recommendations
    print(f"\n🎯 RAG Configuration Recommendations:")
    print(f"  • For ~500 tokens: retrieve {math.ceil(500 / avg_tokens):.0f} chunks")
    print(f"  • For ~1000 tokens: retrieve {math.ceil(1000 / avg_tokens):.0f} chunks")
    print(f"  • For ~2000 tokens: retrieve {math.ceil(2000 / avg_tokens):.0f} chunks")
    print(f"  • For ~3500 tokens: retrieve {math.ceil(3500 / avg_tokens):.0f} chunks")
    print(f"  • For ~5000 tokens: retrieve {math.ceil(5000 / avg_tokens):.0f} chunks")
    
    return file_info


# =====================================================
# Keep all other functions unchanged for compatibility
# =====================================================

def embed_text(text):
    """Embed text using ONNX model - FAST FAIL if text is too long."""
    max_length = 512
    
    # First tokenize to check length
    tokens = tokenizer.encode(text, add_special_tokens=True, truncation=False)
    
    if len(tokens) > max_length:
        # FAST FAIL - no truncation
        raise ValueError(f"Text too long for embedding: {len(tokens)} tokens exceeds model limit of {max_length}")
    
    inputs = tokenizer(text, return_tensors="np", padding=True, truncation=True, max_length=max_length)
    
    input_ids = inputs["input_ids"].astype(np.int64)
    attention_mask = inputs["attention_mask"].astype(np.int64)
    
    outputs = session.run(
        [output_name],
        {input_name: input_ids, attention_name: attention_mask}
    )
    
    embeddings = outputs[0]
    sentence_embeddings = np.mean(embeddings, axis=1)
    sentence_embeddings = sentence_embeddings / np.linalg.norm(sentence_embeddings, axis=1, keepdims=True)
    
    return sentence_embeddings[0]


def process_pdf(pdf_path):
    """Extract text from PDF file."""
    with open(pdf_path, "rb") as file:
        pdf_reader = PyPDF2.PdfReader(file)
        text = ""
        for page_num in range(len(pdf_reader.pages)):
            page = pdf_reader.pages[page_num]
            text += page.extract_text()
    return text


def process_txt(txt_path):
    """Read text from TXT file."""
    with open(txt_path, "r", encoding="utf-8") as file:
        return file.read()


def process_csv(csv_path):
    """Read and combine text from CSV file."""
    texts = []
    with open(csv_path, "r", encoding="utf-8") as file:
        csv_reader = csv.DictReader(file)
        for row in csv_reader:
            # Combine all fields into a single text
            row_text = " ".join(str(v) for v in row.values() if v)
            texts.append(row_text)
    return "\n".join(texts)


def process_documents(docs_folder):
    """
    Process all documents in a folder and create embeddings with TOKEN-BASED chunking.
    """
    global tokenizer
    
    documents = []
    embeddings = []
    
    # Process different file types
    file_patterns = ["*.pdf", "*.txt", "*.csv"]
    all_files = []
    
    for pattern in file_patterns:
        all_files.extend(glob.glob(os.path.join(docs_folder, pattern)))
    
    print(f"📚 Processing {len(all_files)} documents with token-based chunking...")
    print(f"🎯 Target chunk size: {CHUNK_SIZE_TOKENS} tokens (overlap: {CHUNK_OVERLAP_TOKENS} tokens)")
    
    doc_id = 0
    total_chunks = 0
    total_tokens = 0
    
    for file_path in all_files:
        print(f"📄 Processing: {os.path.basename(file_path)}")
        
        # Extract text based on file type
        try:
            if file_path.endswith(".pdf"):
                text = process_pdf(file_path)
            elif file_path.endswith(".txt"):
                text = process_txt(file_path)
            elif file_path.endswith(".csv"):
                text = process_csv(file_path)
            else:
                continue
                
            # Check document size before processing
            print(f"  📏 Checking document size...")
            # Quick size check without full tokenization
            if len(text) > 400000:  # ~100k tokens at 4 chars/token
                raise ValueError(f"Document too large: {len(text)} characters (likely >100k tokens)")
            
        except Exception as e:
            print(f"  ❌ Failed to process {os.path.basename(file_path)}: {e}")
            raise  # FAST FAIL
        
        # Use TOKEN-BASED chunking
        try:
            chunk_results = chunk_text_by_tokens(
                text, 
                tokenizer,
                chunk_size=CHUNK_SIZE_TOKENS,
                overlap=CHUNK_OVERLAP_TOKENS,
                max_size=MAX_CHUNK_SIZE_TOKENS
            )
        except Exception as e:
            print(f"  ❌ Failed to chunk {os.path.basename(file_path)}: {e}")
            raise  # FAST FAIL
        
        # Process each chunk
        for i, chunk_data in enumerate(chunk_results):
            chunk_text = chunk_data['text']
            
            # Create document entry with token metadata
            doc = {
                "id": f"doc_{doc_id}",
                "content": chunk_text,
                "metadata": {
                    "source": os.path.basename(file_path),
                    "type": file_path.split(".")[-1],
                    "chunk_index": i,
                    "total_chunks": len(chunk_results),
                    "token_count": chunk_data['token_count'],  # Add token count!
                    "char_count": chunk_data['char_count']     # Add char count for reference
                }
            }
            documents.append(doc)
            
            # Generate embedding
            embedding = embed_text(chunk_text)
            embeddings.append(embedding)
            
            doc_id += 1
            total_chunks += 1
            total_tokens += chunk_data['token_count']
        
        print(f"  ✅ Created {len(chunk_results)} chunks (avg {sum(c['token_count'] for c in chunk_results) / len(chunk_results):.1f} tokens/chunk)")
    
    print(f"\n📊 Chunking Complete:")
    print(f"  • Total chunks: {total_chunks}")
    print(f"  • Total tokens: {total_tokens:,}")
    print(f"  • Average tokens/chunk: {total_tokens/total_chunks:.1f}")
    
    return documents, np.array(embeddings)


def create_hnsw_index(embeddings, output_dir, documents=None, M=16, ef_construction=200):
    """Create HNSW index using Rust binary."""
    # Mark parameters as intentionally unused
    _ = documents  # Not needed for index creation
    _ = M  # Using default in Rust binary
    _ = ef_construction  # Using default in Rust binary
    
    os.makedirs(output_dir, exist_ok=True)
    
    dim = embeddings.shape[1]
    
    # Save embeddings to CSV for Rust builder
    csv_path = os.path.join(output_dir, "embeddings.csv")
    print(f"💾 Saving embeddings to {csv_path}")
    with open(csv_path, "w", newline="") as f:
        writer = csv.writer(f)
        for idx, vec in enumerate(embeddings):
            writer.writerow([idx] + vec.tolist())
    
    # Call the Rust CLI to build/dump the HNSW index
    index_path = os.path.join(output_dir, "documents_hnsw_rs.bin")
    print(f"🔨 Building HNSW index via hnsw_builder → {index_path}")
    
    CLI_BIN = os.path.join(
        "../", "rust", "hnsw_builder", "target", "release", "hnsw_builder"
    )
    
    result = subprocess.run([
        CLI_BIN,
        "--embeddings-csv", csv_path,
        "--output", index_path,
        "--dims", str(dim),
    ], capture_output=True, text=True, check=False)
    
    if result.returncode != 0:
        print(f"❌ Error building HNSW index: {result.stderr}")
        raise Exception("HNSW index creation failed")
    
    print("✅ HNSW index created successfully")
    
    # Clean up temporary CSV file
    if os.path.exists(csv_path):
        os.remove(csv_path)


def copy_assets_to_mobile(output_dir):
    """Copy necessary files to mobile asset directories."""
    # Define source files
    data_file = os.path.join(output_dir, "documents_hnsw_rs.hnsw.data")
    graph_file = os.path.join(output_dir, "documents_hnsw_rs.hnsw.graph")
    metadata_index = os.path.join(output_dir, "metadata_chunks", "metadata_index.json")
    
    # Define destination directories
    android_assets_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "android", "app", "src", "main", "assets")
    ios_assets_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ios", "assets")
    
    # Ensure destination directories exist
    os.makedirs(android_assets_dir, exist_ok=True)
    os.makedirs(ios_assets_dir, exist_ok=True)
    
    # Copy core files to both platforms
    core_files = [data_file, graph_file, metadata_index]
    
    for platform_dir, platform_name in [(android_assets_dir, "Android"), (ios_assets_dir, "iOS")]:
        print(f"📱 Copying files to {platform_name} assets directory: {platform_dir}")
        
        for src_file in core_files:
            if os.path.exists(src_file):
                dest_file = os.path.join(platform_dir, os.path.basename(src_file))
                shutil.copy2(src_file, dest_file)
                print(f"  ✅ Copied {os.path.basename(src_file)}")
            else:
                print(f"  ❌ Warning: Source file not found: {src_file}")
        
        # Copy all metadata chunk files
        metadata_chunks_dir = os.path.join(output_dir, "metadata_chunks")
        platform_metadata_dir = os.path.join(platform_dir, "metadata_chunks")
        
        if os.path.exists(metadata_chunks_dir):
            # Remove existing metadata chunks directory if it exists
            if os.path.exists(platform_metadata_dir):
                shutil.rmtree(platform_metadata_dir)
            
            # Copy the entire metadata chunks directory
            shutil.copytree(metadata_chunks_dir, platform_metadata_dir)
            
            # Count copied files
            chunk_files = [f for f in os.listdir(platform_metadata_dir) if f.startswith("metadata_") and f.endswith(".json")]
            print(f"  ✅ Copied {len(chunk_files)} metadata chunk files")
        else:
            print(f"  ❌ Warning: Metadata chunks directory not found: {metadata_chunks_dir}")


def main():
    """Main function to process documents and create RAG system with TOKEN-BASED chunking."""
    docs_folder = "docs"
    output_dir = "hnsw_rag"
    
    print("🚀 Starting RAG system creation with TOKEN-BASED chunking...")
    print("=" * 50)
    
    # Process documents with token-based chunking
    documents, embeddings = process_documents(docs_folder)
    
    if len(documents) == 0:
        print("❌ No documents found to process!")
        return
    
    print(f"\n📊 Processed {len(documents)} chunks with TOKEN-BASED sizing")
    
    # Save metadata with token counts
    file_info = save_metadata_chunks(documents, output_dir)
    
    # Create HNSW index
    create_hnsw_index(embeddings, output_dir, documents)
    
    # Print chunking and metadata statistics
    chunk_stats = {}
    for doc in documents:
        source = doc["metadata"]["source"]
        if source not in chunk_stats:
            chunk_stats[source] = 0
        chunk_stats[source] += 1
    
    print("\n=== Final Statistics ===")
    for source, count in chunk_stats.items():
        print(f"{source}: {count} chunks")
    print(f"Total chunks: {len(documents)}")
    print(f"Metadata files: {file_info['total_files']}")
    print(f"Avg docs per file: {file_info['docs_per_file']}")
    
    # Copy files to mobile platforms
    print("\n📱 Copying to mobile assets...")
    copy_assets_to_mobile(output_dir)
    
    print("\n✨ RAG system with TOKEN-BASED chunking created successfully!")
    print(f"📁 Output directory: {output_dir}")
    print(f"📝 Total documents: {len(documents)}")
    print(f"🎯 Chunks sized by tokens, not characters!")
    print("✅ Assets copied to Android and iOS directories")


if __name__ == "__main__":
    main()