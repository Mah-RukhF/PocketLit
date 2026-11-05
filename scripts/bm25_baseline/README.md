# BM25 Non-Semantic Retrieval Baseline (H1 reviewer concern — prep work)

Status: **retrieval covers all 25 questions** against the bundled 568-document
corpus (same corpus as the published BM25 comparison and the 13-question
expansion). On-device BM25 *generation* still exists only for the original 12
questions; see Usage for the remaining 13.

## What this is

Reviewer concern (HASSAN-1): *"The study would benefit from inclusion of a non-LLM
baseline, such as retrieval-only answering, template-based retrieval, BM25 retrieval...
The current study mainly varies retrieval depth rather than retrieval methodology."*

This directory precomputes a BM25 (lexical/sparse) retrieval condition offline in
Python, formatted identically to what `RAGService.js` produces on-device, so it can be
dropped into `QualityExperimentRunner` as a new `bm25_light_rag` condition alongside
the existing `no_rag` / `light_rag` (semantic HNSW) conditions — reusing the `no_rag`
and semantic `light_rag` responses already collected instead of re-running them.

`bm25_retrieval.py` reproduces `RAGService.js:querySimilarDocumentsByTokens` exactly,
except the ranking function is Okapi BM25 (k1=1.5, b=0.75, manual implementation, no
dependency) over `content` instead of HNSW cosine similarity over embeddings:

1. Rank the full corpus by BM25 score for the query.
2. Greedily add documents in ranked order, accumulating each document's pre-existing
   `metadata.token_count`, until the running total would exceed `targetTokens` (700 for
   light_rag) — identical stopping logic to the on-device code (stop if adding the next
   doc would exceed budget and we already have ≥1 doc; otherwise stop once budget is
   met or exceeded).
3. Format the selected documents with the same template as
   `formatRetrievedContext` in `src/utils/RAGUtils.js`:
   `[Source: {source}]\n{content}` joined by `\n\n---\n\n`.

Output is a JSON file, one entry per query, with the selected doc IDs, the formatted
context string, and the actual token count — structured so it can be fed into the app
as a precomputed context override (same pattern already scoped for the `random_rag`
condition in `analysis/quality/PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md`).

## Corpus mismatch — do not run this for real numbers yet

The corpus currently bundled in this repo checkout
(`ios/assets/metadata_chunks/metadata_0000.json`, version `20260222_032346`) has
**568 documents** (ids `doc_0`–`doc_567`).

The corpus that actually produced the published 576-response quality dataset
(collected 2026-01-24, before this bundle's version date) had **at least 1,557
documents** — confirmed by scanning `retrievedDocuments` across all 4
`experiment_data/quality/*.json` files: of the 165 unique document IDs actually
retrieved for the original 12 queries, **132 (80%) have an id ≥ 568** (max id seen:
`doc_1556`), i.e. they don't exist in the currently bundled corpus at all. This lines
up with the paper's claim of "~1,565 documents."

**Practical effect:** running BM25 (or re-running HNSW) against the 568-doc bundle
would rank/retrieve from a materially different, smaller candidate pool than what
produced the original data. Any `no_rag` vs `light_rag(HNSW)` vs `light_rag(BM25)`
comparison would not be a fair three-way comparison unless BM25 searches the *same*
corpus HNSW searched.

**What's needed from Brandon:** the exact corpus snapshot (`metadata_chunks/*.json` +
`metadata_index.json`, ideally with the same `version` the phone had loaded) that was
live when the original 12-question quality data was collected on 2026-01-24. Once
that's available, point `--corpus` at it and the numbers are directly comparable.

## Usage

Query text is pulled from the original 12-question Gemma JSON **and** the
13-question expansion JSON (`query` per `queryId`), not from
`src/config/BaseQuestions.js`.

The published BM25 comparison and the 13-question expansion both used the
bundled **568-document** corpus. Re-run against that corpus:

```bash
python bm25_retrieval.py \
  --corpus ../../ios/assets/metadata_chunks \
  --target-tokens 700 \
  --out bm25_light_rag_contexts.json \
  --csv ../../analysis/quality/results/bm25_all25/bm25_retrieval_rows.csv \
  --emit-js ../../src/config/BM25PrecomputedContexts.js
```

Then merge retrieval overlap plus any existing quality scores:

```bash
python consolidate_bm25_results.py
```

That writes `analysis/quality/results/bm25_all25/`:

- `bm25_retrieval_all25.csv` — BM25 ranking for all 25 questions, with dense Light-RAG overlap
- `quality_evaluation_results.csv` — LLM-as-judge / RAGAS rows that currently exist
- `coverage.txt` — which questions still lack BM25 quality scores

The original 12 questions already have on-device BM25 quality scores. The
remaining 13 need a phone run: select only those questions, only
`bm25_light_rag`, 4 models × 3 repetitions. Then evaluate and merge:

```bash
python ../../analysis/quality/evaluate_financial_quality.py \
  --input ../../experiment_data/quality/bm25_thirteen \
  --output ../../analysis/quality/results/bm25_thirteen

python consolidate_bm25_results.py \
  --extra-quality-csv ../../analysis/quality/results/bm25_thirteen/quality_evaluation_results.csv
```

The corpus-mismatch note above still applies to the **original 576-response**
dataset (1,565 documents). Do not pair BM25-on-568 with those original dense
retrievals; pair against the `bm25_comparison` and `thirteen_question_expansion`
batches, which used the 568-document corpus.
