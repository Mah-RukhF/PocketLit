# Local RAG Experiment Scripts (Development Only)

Quick-iteration tools for running quality experiments locally against an OpenAI-compatible API (e.g., LM Studio), without waiting for lengthy on-device phone experiments.

**Data from these scripts is not used in the published research.** They exist to test signal on hypotheses (e.g., new retrieval strategies, corpus changes) before committing to a full phone experiment run.

The scripts mirror the phone app's RAG pipeline using the **same Rust HNSW library** and **ONNX Runtime embeddings** to ensure identical retrieval results.

## Prerequisites

- A local LLM server at `http://localhost:1234/v1` (e.g., LM Studio)
- The Rust HNSW library built (`cd rust/hnsw_lib && cargo build --release`)
- Python dependencies:

```bash
pip install onnxruntime transformers requests numpy
```

## Usage

```bash
cd scripts/local_rag

# Run base experiment (12 questions, single model)
python run_local_rag_experiment_base.py

# Run full experiment (36 questions, multiple models)
python run_local_rag_experiment_full.py

# Run with similarity threshold filtering
python run_local_rag_experiment_threshold.py
```

All scripts default to `rag_corpus/` for the RAG index. Override with `--corpus /path/to/corpus`.

Output files are compatible with the evaluation pipeline in `analysis/quality/`.

## Files

| File | Purpose |
|------|---------|
| `local_rag_common.py` | Shared module: LocalRAGService, context formatting, inference, RAG constants |
| `run_local_rag_experiment_base.py` | 12 default PISA questions, configurable model and repetitions |
| `run_local_rag_experiment_full.py` | All 36 PISA questions, multiple models |
| `run_local_rag_experiment_threshold.py` | Similarity threshold-based retrieval (vs token-budget) |
| `rag_corpus/` | RAG assets (auto-populated by `scripts/download_corpus.py`, gitignored) |
