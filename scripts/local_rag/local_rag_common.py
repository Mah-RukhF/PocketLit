#!/usr/bin/env python3
"""
Common utilities for local RAG experiments.

This module provides shared functionality for all local RAG experiment scripts:
- LocalRAGService with both chunk-based and token-based retrieval
- Context formatting
- LLM inference
- RAG configuration constants

IMPORTANT: Uses ONNX Runtime for embeddings to match the phone app exactly.
This ensures similarity scores are identical between local and phone experiments.

Token counts use pre-computed metadata.token_count (same as phone app) for
consistency between local and phone experiments.

Usage:
    from local_rag_common import (
        LocalRAGService, RAG_CONFIGS, SYSTEM_PROMPT,
        format_rag_context, format_retrieved_documents,
        run_inference, get_doc_token_count
    )
"""

import json
import time
import requests
import numpy as np
import ctypes
from pathlib import Path

# ONNX Runtime for embeddings (matches phone app)
import onnxruntime as ort
from transformers import AutoTokenizer


# ============================================================
# Configuration Constants
# ============================================================

API_BASE = "http://localhost:1234/v1"
MAX_TOKENS = 4096  # High limit - let model naturally stop (EOS), this is just a safety net
TEMPERATURE = 0.7

# RAG configurations - token-based (mirrors QualityExperimentConfig.js)
# Token budgets match RETRIEVAL_TO_TOKENS in QualityMapping.ts
RAG_CONFIGS = [
    {"tokens": 35, "label": "no_rag"},      # Minimal context (effectively no RAG)
    {"tokens": 700, "label": "light_rag"},   # Light retrieval
    {"tokens": 1200, "label": "medium_rag"}, # Medium retrieval
    {"tokens": 2400, "label": "heavy_rag"},  # Heavy retrieval
]

SYSTEM_PROMPT = """
You are a UK financial literacy assistant.

Rules:
1. Use provided context as your primary source
2. Include all deadlines and steps mentioned in context
3. For calculations, explain concepts rather than computing
4. Note when topics need professional advice

Be clear, accurate, and helpful.
"""

# Path to the Rust HNSW library
HNSW_LIB_PATH = Path(__file__).parent.parent.parent / "rust" / "hnsw_lib" / "target" / "release" / "libhnsw_lib.dylib"

# Path to the ONNX model (same as phone app uses)
ONNX_MODEL_PATH = Path(__file__).parent.parent.parent / "android" / "app" / "src" / "main" / "assets" / "all-MiniLM-L6-v2.quant.onnx"


# ============================================================
# Token Estimation
# ============================================================

def get_doc_token_count(doc: dict) -> int:
    """
    Get token count from document metadata.
    Uses pre-computed token_count from corpus metadata (same as phone app).
    """
    return doc.get("metadata", {}).get("token_count", 0)


# ============================================================
# Local RAG Service (ONNX-based, matches phone app exactly)
# ============================================================

class LocalRAGService:
    """
    Local RAG service that mirrors the phone app's RAGService.js behavior EXACTLY.

    Uses:
    - ONNX Runtime with all-MiniLM-L6-v2.quant.onnx (same quantized model as phone)
    - Pre-computed embeddings from embeddings.json (same as phone loads)
    - Rust HNSW library for search (same as phone via JNI)

    This ensures similarity scores match between local and phone experiments.
    """

    def __init__(self, corpus_path: Path):
        self.corpus_path = corpus_path
        self.documents = []
        self.hnsw_lib = None
        self.embedding_dim = 384  # MiniLM-L6-v2 dimension

        # ONNX model components
        self.onnx_session = None
        self.tokenizer = None

        # Pre-computed embeddings (loaded from embeddings.json)
        self.document_embeddings = {}  # dict[int, np.ndarray]

    def initialize(self):
        """Initialize the RAG service (mirrors RAGService.initialize())"""
        print("\n" + "=" * 60)
        print("INITIALIZING LOCAL RAG SERVICE (ONNX)")
        print("=" * 60)

        # Load Rust HNSW library
        self._load_hnsw_library()

        # Load ONNX embedding model (same as phone app)
        self._load_onnx_model()

        # Load documents from corpus
        self._load_documents()

        # Load pre-computed embeddings (same as phone app)
        self._load_embeddings()

        # Verify HNSW index exists
        self._verify_hnsw_index()

        print("=" * 60 + "\n")

    def _load_hnsw_library(self):
        """Load the Rust HNSW library via ctypes"""
        if not HNSW_LIB_PATH.exists():
            raise FileNotFoundError(
                f"HNSW library not found at {HNSW_LIB_PATH}\n"
                f"Build it with: cd rust/hnsw_lib && cargo build --release"
            )

        print(f"Loading Rust HNSW library: {HNSW_LIB_PATH.name}")
        self.hnsw_lib = ctypes.CDLL(str(HNSW_LIB_PATH))

        # Define hnsw_search function signature
        self.hnsw_lib.hnsw_search.argtypes = [
            ctypes.POINTER(ctypes.c_float),  # query_ptr
            ctypes.c_size_t,                  # dim
            ctypes.c_size_t,                  # k
            ctypes.POINTER(ctypes.c_int),    # out_ptr
            ctypes.c_char_p,                  # dir_ptr
            ctypes.c_char_p,                  # base_ptr
        ]
        self.hnsw_lib.hnsw_search.restype = ctypes.c_int

        print("  HNSW library loaded successfully")

    def _load_onnx_model(self):
        """Load ONNX embedding model (same as phone app and corpus builder)"""
        if not ONNX_MODEL_PATH.exists():
            raise FileNotFoundError(
                f"ONNX model not found at {ONNX_MODEL_PATH}\n"
                f"Make sure the model is bundled in android/app/src/main/assets/"
            )

        print(f"Loading ONNX model: {ONNX_MODEL_PATH.name}")

        # Load tokenizer (same as corpus builder)
        self.tokenizer = AutoTokenizer.from_pretrained("sentence-transformers/all-MiniLM-L6-v2")

        # Load ONNX session
        self.onnx_session = ort.InferenceSession(str(ONNX_MODEL_PATH))

        # Get input/output names
        self.input_name = self.onnx_session.get_inputs()[0].name
        self.attention_name = self.onnx_session.get_inputs()[1].name
        self.output_name = self.onnx_session.get_outputs()[0].name

        print(f"  ONNX model loaded (inputs: {self.input_name}, {self.attention_name})")

    def _load_documents(self):
        """Load documents from metadata chunks (mirrors _loadMetadataIndex)"""
        metadata_dir = self.corpus_path / "metadata_chunks"

        if not metadata_dir.exists():
            raise FileNotFoundError(f"Metadata directory not found: {metadata_dir}")

        # Load all metadata files
        for metadata_file in sorted(metadata_dir.glob("metadata_*.json")):
            print(f"Loading {metadata_file.name}...")
            with open(metadata_file) as f:
                docs = json.load(f)
                self.documents.extend(docs)

        print(f"Loaded {len(self.documents)} documents")

    def _load_embeddings(self):
        """Load pre-computed embeddings from embeddings.json (mirrors _loadEmbeddings in RAGService.js)"""
        embeddings_path = self.corpus_path / "embeddings.json"

        if not embeddings_path.exists():
            print(f"  WARNING: embeddings.json not found at {embeddings_path}")
            print(f"           Similarity scores will be computed on-the-fly (slower)")
            return

        print(f"Loading pre-computed embeddings: {embeddings_path.name}")

        with open(embeddings_path) as f:
            data = json.load(f)

        # Build dict from document index to embedding
        for i, doc_id in enumerate(data["ids"]):
            # Extract numeric index from "doc_X" format
            if doc_id.startswith("doc_"):
                idx = int(doc_id[4:])
                self.document_embeddings[idx] = np.array(data["embeddings"][i], dtype=np.float32)

        print(f"  Loaded {len(self.document_embeddings)} document embeddings (dim={data.get('embedding_dim', 384)})")

    def _verify_hnsw_index(self):
        """Verify HNSW index files exist"""
        data_file = self.corpus_path / "documents_hnsw_rs.hnsw.data"
        graph_file = self.corpus_path / "documents_hnsw_rs.hnsw.graph"

        if not data_file.exists() or not graph_file.exists():
            raise FileNotFoundError(
                f"HNSW index not found in {self.corpus_path}\n"
                f"Expected: documents_hnsw_rs.hnsw.data and .graph"
            )

        print(f"HNSW index verified: {data_file.stat().st_size / 1024:.1f} KB")

    def _embed_text(self, text: str) -> np.ndarray:
        """
        Embed text using ONNX model.
        Matches the embedding logic in:
        - corpus-sync-server/modal_app.py (corpus builder)
        - GoLLM/src/services/RAGService.js (phone app)
        """
        # Tokenize (same as corpus builder)
        inputs = self.tokenizer(
            [text],
            return_tensors="np",
            padding=True,
            truncation=True,
            max_length=512
        )

        # Run ONNX inference
        ort_inputs = {
            self.input_name: inputs["input_ids"],
            self.attention_name: inputs["attention_mask"]
        }
        ort_outputs = self.onnx_session.run([self.output_name], ort_inputs)
        embeddings = ort_outputs[0]

        # Handle different output shapes (matches phone app logic)
        if len(embeddings.shape) == 3:
            # Shape is (batch, seq_len, hidden_dim) - need mean pooling with attention mask
            batch_size, seq_len, hidden_dim = embeddings.shape
            attention_mask = inputs["attention_mask"][0]  # Get first batch

            # Mean pool across sequence dimension, weighted by attention mask
            pooled = np.zeros(hidden_dim, dtype=np.float32)
            count = 0
            for j in range(seq_len):
                if attention_mask[j] == 1:
                    pooled += embeddings[0, j, :]
                    count += 1
            if count > 0:
                pooled /= count
        elif len(embeddings.shape) == 2:
            # Shape is (batch, hidden_dim) - already pooled
            pooled = embeddings[0]
        else:
            # Unexpected shape, try to flatten
            pooled = embeddings.flatten()[:self.embedding_dim]

        # L2 normalize (same as corpus builder and phone app)
        norm = np.linalg.norm(pooled)
        if norm > 0:
            pooled = pooled / norm

        return pooled.astype(np.float32)

    def _cosine_similarity(self, embedding_a: np.ndarray, embedding_b: np.ndarray) -> float:
        """
        Compute cosine similarity between two embeddings.
        Matches _cosineSimilarity in RAGService.js.
        """
        if embedding_a is None or embedding_b is None:
            return 0.0

        dot_product = np.dot(embedding_a, embedding_b)
        norm_a = np.linalg.norm(embedding_a)
        norm_b = np.linalg.norm(embedding_b)

        if norm_a == 0 or norm_b == 0:
            return 0.0

        return float(dot_product / (norm_a * norm_b))

    def query_similar_documents(self, query: str, k: int = 5) -> dict:
        """
        Query for similar documents using Rust HNSW (mirrors querySimilarDocuments in RAGService.js)

        Args:
            query: Search query
            k: Number of documents to return

        Returns:
            dict with 'documents' list and 'queryTime'
        """
        if k == 0:
            return {"documents": [], "queryTime": 0}

        start = time.time()

        # Embed query using ONNX (same as phone app)
        query_embedding = self._embed_text(query)

        # Prepare ctypes arrays
        query_ptr = query_embedding.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        out_array = (ctypes.c_int * k)()
        out_ptr = ctypes.cast(out_array, ctypes.POINTER(ctypes.c_int))

        # Call Rust HNSW search (same as phone app via JNI)
        status = self.hnsw_lib.hnsw_search(
            query_ptr,
            ctypes.c_size_t(self.embedding_dim),
            ctypes.c_size_t(k),
            out_ptr,
            str(self.corpus_path).encode('utf-8'),
            b"documents_hnsw_rs"
        )

        if status != 0:
            raise RuntimeError(f"HNSW search failed with status {status}")

        # Get result IDs
        result_ids = list(out_array)

        query_time = (time.time() - start) * 1000  # ms

        # Build results (mirrors RAGService.js format)
        documents = []
        for i, doc_id in enumerate(result_ids):
            if doc_id < 0 or doc_id >= len(self.documents):
                continue

            doc = self.documents[doc_id]
            doc_text = doc.get("content", "")

            # Compute similarity using pre-computed embeddings (same as phone app)
            if doc_id in self.document_embeddings:
                doc_embedding = self.document_embeddings[doc_id]
                similarity = self._cosine_similarity(query_embedding, doc_embedding)
            else:
                # Fallback: compute on-the-fly (shouldn't happen if embeddings.json is complete)
                if doc_text:
                    doc_embedding = self._embed_text(doc_text)
                    similarity = self._cosine_similarity(query_embedding, doc_embedding)
                else:
                    similarity = 0.0

            distance = 1.0 - similarity

            documents.append({
                "id": doc.get("id", f"doc_{doc_id}"),
                "text": doc_text,
                "metadata": doc.get("metadata", {}),
                "distance": distance,
                "relevanceScore": similarity,
                "retrievalIndex": i
            })

        return {
            "documents": documents,
            "queryTime": query_time
        }

    def query_similar_documents_by_tokens(
        self, query: str, target_tokens: int, max_chunks: int = 20
    ) -> dict:
        """
        Query for similar documents up to a token budget.
        Mirrors querySimilarDocumentsByTokens() in RAGService.js.

        Args:
            query: Search query
            target_tokens: Maximum tokens to retrieve
            max_chunks: Maximum number of chunks to consider

        Returns:
            dict with 'documents' list, 'queryTime', and 'actualTokens'
        """
        if target_tokens <= 35:  # Minimal threshold for "no RAG"
            return {"documents": [], "queryTime": 0, "actualTokens": 0}

        start = time.time()

        # Embed query using ONNX (same as phone app)
        query_embedding = self._embed_text(query)

        # Prepare ctypes arrays - get more candidates than needed
        query_ptr = query_embedding.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        out_array = (ctypes.c_int * max_chunks)()
        out_ptr = ctypes.cast(out_array, ctypes.POINTER(ctypes.c_int))

        # Call Rust HNSW search
        status = self.hnsw_lib.hnsw_search(
            query_ptr,
            ctypes.c_size_t(self.embedding_dim),
            ctypes.c_size_t(max_chunks),
            out_ptr,
            str(self.corpus_path).encode('utf-8'),
            b"documents_hnsw_rs"
        )

        if status != 0:
            raise RuntimeError(f"HNSW search failed with status {status}")

        # Get result IDs
        result_ids = list(out_array)

        # Select documents up to token budget
        selected_documents = []
        total_tokens = 0

        for doc_id in result_ids:
            if doc_id < 0 or doc_id >= len(self.documents):
                continue

            doc = self.documents[doc_id]
            doc_text = doc.get("content", "")
            doc_tokens = get_doc_token_count(doc)

            # Check if adding this document exceeds the budget
            if total_tokens + doc_tokens > target_tokens and len(selected_documents) > 0:
                break

            # Compute similarity using pre-computed embeddings (same as phone app)
            if doc_id in self.document_embeddings:
                doc_embedding = self.document_embeddings[doc_id]
                similarity = self._cosine_similarity(query_embedding, doc_embedding)
            else:
                # Fallback: compute on-the-fly
                if doc_text:
                    doc_embedding = self._embed_text(doc_text)
                    similarity = self._cosine_similarity(query_embedding, doc_embedding)
                else:
                    similarity = 0.0

            selected_documents.append({
                "id": doc.get("id", f"doc_{doc_id}"),
                "text": doc_text,
                "metadata": doc.get("metadata", {}),
                "distance": 1.0 - similarity,
                "relevanceScore": similarity,
                "retrievalIndex": len(selected_documents),
                "tokenCount": doc_tokens
            })
            total_tokens += doc_tokens

        query_time = (time.time() - start) * 1000

        return {
            "documents": selected_documents,
            "queryTime": query_time,
            "actualTokens": total_tokens
        }

    def query_similar_documents_by_threshold(
        self, query: str, similarity_threshold: float, max_tokens: int = 2400, max_chunks: int = 50
    ) -> dict:
        """
        Query for similar documents ABOVE a similarity threshold.

        This is the key method for threshold-based experiments:
        - Retrieves ALL documents above the threshold (no forced filling)
        - Applies max_tokens as a CAP, not a target
        - Returns corpus coverage metrics

        Args:
            query: Search query
            similarity_threshold: Minimum similarity to include (e.g., 0.55)
            max_tokens: Maximum tokens to retrieve (cap, not target)
            max_chunks: Maximum chunks to search through

        Returns:
            dict with:
                - documents: List of docs above threshold
                - queryTime: Time taken
                - actualTokens: Total tokens retrieved
                - threshold: Threshold used
                - docsAboveThreshold: Count of docs that passed threshold
                - docsRetrieved: Count after token cap applied
                - coverageMetrics: Corpus coverage statistics
        """
        start = time.time()

        # Embed query using ONNX
        query_embedding = self._embed_text(query)

        # Get more candidates to search through
        query_ptr = query_embedding.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        out_array = (ctypes.c_int * max_chunks)()
        out_ptr = ctypes.cast(out_array, ctypes.POINTER(ctypes.c_int))

        # Call Rust HNSW search
        status = self.hnsw_lib.hnsw_search(
            query_ptr,
            ctypes.c_size_t(self.embedding_dim),
            ctypes.c_size_t(max_chunks),
            out_ptr,
            str(self.corpus_path).encode('utf-8'),
            b"documents_hnsw_rs"
        )

        if status != 0:
            raise RuntimeError(f"HNSW search failed with status {status}")

        result_ids = list(out_array)

        # Compute similarities for ALL candidates first (for coverage metrics)
        all_candidates = []
        for doc_id in result_ids:
            if doc_id < 0 or doc_id >= len(self.documents):
                continue

            doc = self.documents[doc_id]
            doc_text = doc.get("content", "")

            if doc_id in self.document_embeddings:
                doc_embedding = self.document_embeddings[doc_id]
                similarity = self._cosine_similarity(query_embedding, doc_embedding)
            else:
                if doc_text:
                    doc_embedding = self._embed_text(doc_text)
                    similarity = self._cosine_similarity(query_embedding, doc_embedding)
                else:
                    similarity = 0.0

            all_candidates.append({
                "doc_id": doc_id,
                "doc": doc,
                "text": doc_text,
                "similarity": similarity,
                "tokens": get_doc_token_count(doc)
            })

        # Compute coverage metrics BEFORE filtering
        all_sims = [c["similarity"] for c in all_candidates]
        coverage_metrics = {
            "totalCandidates": len(all_candidates),
            "docsAbove45": sum(1 for s in all_sims if s > 0.45),
            "docsAbove50": sum(1 for s in all_sims if s > 0.50),
            "docsAbove55": sum(1 for s in all_sims if s > 0.55),
            "docsAbove60": sum(1 for s in all_sims if s > 0.60),
            "docsAbove65": sum(1 for s in all_sims if s > 0.65),
            "maxSimilarity": max(all_sims) if all_sims else 0,
            "meanSimilarity": float(np.mean(all_sims)) if all_sims else 0,
        }

        # Filter by threshold
        above_threshold = [c for c in all_candidates if c["similarity"] >= similarity_threshold]
        docs_above_threshold = len(above_threshold)

        # Sort by similarity (best first)
        above_threshold.sort(key=lambda x: x["similarity"], reverse=True)

        # Apply token cap (but don't force-fill)
        selected_documents = []
        total_tokens = 0

        for candidate in above_threshold:
            if total_tokens + candidate["tokens"] > max_tokens and len(selected_documents) > 0:
                break

            doc = candidate["doc"]
            selected_documents.append({
                "id": doc.get("id", f"doc_{candidate['doc_id']}"),
                "text": candidate["text"],
                "metadata": doc.get("metadata", {}),
                "distance": 1.0 - candidate["similarity"],
                "relevanceScore": candidate["similarity"],
                "retrievalIndex": len(selected_documents),
                "tokenCount": candidate["tokens"]
            })
            total_tokens += candidate["tokens"]

        query_time = (time.time() - start) * 1000

        # Compute min/max/avg similarity of SELECTED docs
        selected_sims = [d["relevanceScore"] for d in selected_documents]

        return {
            "documents": selected_documents,
            "queryTime": query_time,
            "actualTokens": total_tokens,
            "threshold": similarity_threshold,
            "docsAboveThreshold": docs_above_threshold,
            "docsRetrieved": len(selected_documents),
            "minSimilarity": min(selected_sims) if selected_sims else None,
            "maxSimilarity": max(selected_sims) if selected_sims else None,
            "avgSimilarity": float(np.mean(selected_sims)) if selected_sims else None,
            "coverageMetrics": coverage_metrics
        }

    def compute_corpus_coverage(self, query: str, max_chunks: int = 100) -> dict:
        """
        Compute corpus coverage metrics for a query WITHOUT retrieving documents.

        This tells you BEFORE inference whether the corpus can answer this query.

        Args:
            query: Search query
            max_chunks: Maximum chunks to analyze

        Returns:
            dict with coverage metrics
        """
        start = time.time()

        # Embed query
        query_embedding = self._embed_text(query)

        # Search through corpus
        query_ptr = query_embedding.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        out_array = (ctypes.c_int * max_chunks)()
        out_ptr = ctypes.cast(out_array, ctypes.POINTER(ctypes.c_int))

        status = self.hnsw_lib.hnsw_search(
            query_ptr,
            ctypes.c_size_t(self.embedding_dim),
            ctypes.c_size_t(max_chunks),
            out_ptr,
            str(self.corpus_path).encode('utf-8'),
            b"documents_hnsw_rs"
        )

        if status != 0:
            raise RuntimeError(f"HNSW search failed with status {status}")

        result_ids = list(out_array)

        # Compute all similarities
        similarities = []
        for doc_id in result_ids:
            if doc_id < 0 or doc_id >= len(self.documents):
                continue

            if doc_id in self.document_embeddings:
                doc_embedding = self.document_embeddings[doc_id]
                similarity = self._cosine_similarity(query_embedding, doc_embedding)
                similarities.append(similarity)

        query_time = (time.time() - start) * 1000

        if not similarities:
            return {
                "queryTime": query_time,
                "coverageScore": 0,
                "coverageQuality": "none",
                "docsAbove50": 0,
                "docsAbove55": 0,
                "docsAbove60": 0,
                "maxSimilarity": 0,
                "recommendedThreshold": None
            }

        # Compute weighted coverage score
        docs_above_50 = sum(1 for s in similarities if s > 0.50)
        docs_above_55 = sum(1 for s in similarities if s > 0.55)
        docs_above_60 = sum(1 for s in similarities if s > 0.60)

        # Weighted coverage: prioritize higher thresholds
        coverage_score = (
            0.2 * min(docs_above_50, 10) / 10 +
            0.3 * min(docs_above_55, 5) / 5 +
            0.5 * min(docs_above_60, 3) / 3
        )

        # Determine quality and recommended threshold
        if docs_above_60 >= 3:
            quality = "excellent"
            recommended = 0.60
        elif docs_above_55 >= 3:
            quality = "good"
            recommended = 0.55
        elif docs_above_50 >= 3:
            quality = "medium"
            recommended = 0.50
        elif docs_above_50 >= 1:
            quality = "low"
            recommended = 0.45
        else:
            quality = "none"
            recommended = None

        return {
            "queryTime": query_time,
            "coverageScore": coverage_score,
            "coverageQuality": quality,
            "docsAbove50": docs_above_50,
            "docsAbove55": docs_above_55,
            "docsAbove60": docs_above_60,
            "maxSimilarity": max(similarities),
            "meanSimilarityTop10": float(np.mean(sorted(similarities, reverse=True)[:10])),
            "recommendedThreshold": recommended
        }


# ============================================================
# Context Formatting
# ============================================================

def format_rag_context(documents: list) -> str:
    """
    Format retrieved documents into RAG context string.
    Mirrors the formatting in QualityExperimentRunner.js.
    """
    if not documents:
        return None

    context_parts = []
    for i, doc in enumerate(documents, 1):
        text = doc.get("text", doc.get("content", ""))
        context_parts.append(f"[Document {i}]\n{text}")

    return "\n\n".join(context_parts)


def format_retrieved_documents(documents: list) -> list:
    """Format documents for export (matches schema v2.0.0)"""
    return [
        {
            "id": doc.get("id", "unknown"),
            "text": doc.get("text", doc.get("content", "")),
            "similarity": doc.get("relevanceScore", 0),
            "distance": doc.get("distance", 0),
            "source": doc.get("metadata", {}).get("source", "unknown"),
            "retrievalIndex": doc.get("retrievalIndex", 0),
            "tokenCount": doc.get("tokenCount", doc.get("metadata", {}).get("token_count", 0))
        }
        for doc in documents
    ]


# ============================================================
# LLM Inference
# ============================================================

def run_inference(model: str, query: str, rag_context: str | None) -> dict:
    """
    Run inference against LM Studio.
    Mirrors runQualityInference() in QualityExperimentRunner.js.
    """
    # Build prompt (same as QualityExperimentRunner.js)
    if rag_context:
        user_prompt = (
            f"Context information:\n{rag_context}\n\n"
            f"Question: {query}\n\n"
            f"Please provide a comprehensive answer based on the context provided."
        )
    else:
        user_prompt = query

    start_time = time.time()

    try:
        response = requests.post(
            f"{API_BASE}/chat/completions",
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt}
                ],
                "max_tokens": MAX_TOKENS,
                "temperature": TEMPERATURE,
                "stream": False
            },
            timeout=180
        )
        response.raise_for_status()
        result = response.json()

        total_time = (time.time() - start_time) * 1000  # ms
        response_text = result["choices"][0]["message"]["content"]
        usage = result.get("usage", {})

        prompt_tokens = usage.get("prompt_tokens", 0)
        completion_tokens = usage.get("completion_tokens", 0)

        # Estimate TTFT (not available in non-streaming)
        ttft = total_time * 0.1
        tps = completion_tokens / (total_time / 1000) if total_time > 0 else 0

        return {
            "success": True,
            "response": response_text,
            "totalTime": total_time,
            "ttft": ttft,
            "tps": tps,
            "promptTokens": prompt_tokens,
            "completionTokens": completion_tokens
        }

    except Exception as e:
        print(f"      ERROR: {e}")
        return {
            "success": False,
            "response": f"Error: {str(e)}",
            "totalTime": 0,
            "ttft": 0,
            "tps": 0,
            "promptTokens": 0,
            "completionTokens": 0
        }


def check_api_available() -> bool:
    """Check if LM Studio API is available."""
    try:
        response = requests.get(f"{API_BASE}/models", timeout=5)
        response.raise_for_status()
        models = response.json()
        print(f"\nLM Studio API available with {len(models['data'])} models")
        return True
    except Exception as e:
        print(f"\nERROR: Cannot connect to LM Studio API at {API_BASE}")
        print(f"  {e}")
        print("\nMake sure LM Studio is running with the server enabled.")
        return False
