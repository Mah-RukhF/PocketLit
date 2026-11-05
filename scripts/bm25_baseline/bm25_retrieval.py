#!/usr/bin/env python3
"""
Offline BM25 (lexical/sparse) retrieval baseline for PocketLit's quality experiments.

Reproduces src/services/RAGService.js:querySimilarDocumentsByTokens exactly, except
ranking is Okapi BM25 over document text instead of HNSW cosine similarity over
embeddings. See README.md in this directory for the corpus-mismatch caveat before
using this for anything that goes into the paper.
"""
import argparse
import csv
import glob
import json
import math
import re
from collections import Counter
from pathlib import Path

BM25_K1 = 1.5
BM25_B = 0.75

TOKEN_RE = re.compile(r"[a-z0-9]+")


def tokenize(text):
    return TOKEN_RE.findall(text.lower())


def load_corpus(corpus_path):
    """Load one or more metadata_*.json chunk files into a flat list of docs."""
    corpus_path = Path(corpus_path)
    if corpus_path.is_dir():
        files = sorted(glob.glob(str(corpus_path / "metadata_*.json")))
    else:
        files = [str(corpus_path)]
    if not files:
        raise FileNotFoundError(f"No metadata_*.json files found under {corpus_path}")

    docs = []
    for fp in files:
        with open(fp, encoding="utf-8") as f:
            data = json.load(f)
        docs.extend(data)
    return docs


class BM25Index:
    """Minimal Okapi BM25 implementation (no external dependency)."""

    def __init__(self, docs, k1=BM25_K1, b=BM25_B):
        self.docs = docs
        self.k1 = k1
        self.b = b

        self.doc_tokens = [tokenize(d.get("content", "")) for d in docs]
        self.doc_len = [len(toks) for toks in self.doc_tokens]
        self.avg_doc_len = sum(self.doc_len) / len(self.doc_len) if self.doc_len else 0.0
        self.n_docs = len(docs)

        self.term_freqs = [Counter(toks) for toks in self.doc_tokens]

        df = Counter()
        for tf in self.term_freqs:
            for term in tf:
                df[term] += 1
        self.idf = {
            term: math.log(1 + (self.n_docs - freq + 0.5) / (freq + 0.5))
            for term, freq in df.items()
        }

    def score(self, query):
        q_terms = tokenize(query)
        scores = [0.0] * self.n_docs
        for i in range(self.n_docs):
            tf = self.term_freqs[i]
            dl = self.doc_len[i]
            denom_norm = self.k1 * (1 - self.b + self.b * dl / self.avg_doc_len) if self.avg_doc_len else self.k1
            s = 0.0
            for term in q_terms:
                if term not in tf:
                    continue
                idf = self.idf.get(term, 0.0)
                f = tf[term]
                s += idf * (f * (self.k1 + 1)) / (f + denom_norm)
            scores[i] = s
        return scores

    def rank(self, query):
        scores = self.score(query)
        order = sorted(range(self.n_docs), key=lambda i: scores[i], reverse=True)
        return [(self.docs[i], scores[i]) for i in order]


def select_by_token_budget(ranked_docs, target_tokens):
    """Mirrors RAGService.js:querySimilarDocumentsByTokens' greedy loop exactly."""
    selected = []
    total_tokens = 0
    for doc, score in ranked_docs:
        doc_tokens = (doc.get("metadata") or {}).get("token_count", 0)
        if not doc_tokens:
            continue
        if total_tokens + doc_tokens > target_tokens and len(selected) > 0:
            break
        selected.append((doc, score))
        total_tokens += doc_tokens
        if total_tokens >= target_tokens:
            break
    return selected, total_tokens


def format_retrieved_context(selected_docs):
    """Mirrors src/utils/RAGUtils.js:formatRetrievedContext exactly."""
    parts = []
    for doc, _score in selected_docs:
        meta = doc.get("metadata") or {}
        source = meta.get("source", "Unknown")
        chunk_info = ""
        if "chunk_index" in meta and "total_chunks" in meta:
            chunk_info = f" (chunk {meta['chunk_index'] + 1}/{meta['total_chunks']})"
        parts.append(f"[Source: {source}{chunk_info}]\n{doc.get('content', '')}")
    return "\n\n---\n\n".join(parts)


# Canonical 25-question order (12 original + 13 expansion). Used to keep
# retrieval output stable regardless of JSON file discovery order.
QUALITY_EXPANDED_QUESTION_IDS = [
    "L2-01", "L2-02",
    "L3-01", "L3-03", "L3-04",
    "L4-01", "L4-04", "L4-06",
    "L5-01",
    "CALC-01", "CALC-03",
    "SCEN-01",
    "L2-03", "L2-04",
    "L3-02", "L3-05", "L3-06", "L3-07", "L3-08",
    "L4-02", "L4-03",
    "L5-02",
    "CALC-02", "CALC-04",
    "SCEN-02",
]


def _default_query_sources():
    quality_root = Path(__file__).resolve().parents[2] / "experiment_data" / "quality"
    return [
        quality_root,
        quality_root / "thirteen_question_expansion",
    ]


def load_queries_from_experiment_data(experiment_data_dirs):
    """Pull exact query text + queryId from published quality datasets.

    Authoritative source is the on-device response JSON (the `query` field per
    `queryId`), not BaseQuestions.js, to avoid the text mismatch already found
    between that file and the reviewer-approved question set.

    Pass the original 12-question directory and the 13-question expansion
    directory to cover the full 25-question benchmark.
    """
    if isinstance(experiment_data_dirs, (str, Path)):
        experiment_data_dirs = [experiment_data_dirs]

    seen = {}
    sources = []
    for experiment_data_dir in experiment_data_dirs:
        directory = Path(experiment_data_dir)
        pattern = str(directory / "quality_responses_Gemma-3-270m-it_*.json")
        files = glob.glob(pattern)
        if not files:
            raise FileNotFoundError(
                f"No Gemma quality_responses file found under {directory}"
            )
        with open(files[0], encoding="utf-8") as f:
            data = json.load(f)
        sources.append(files[0])
        for item in data["inferences"]:
            seen.setdefault(item["queryId"], item["query"])

    ordered_ids = [qid for qid in QUALITY_EXPANDED_QUESTION_IDS if qid in seen]
    extra_ids = sorted(qid for qid in seen if qid not in QUALITY_EXPANDED_QUESTION_IDS)
    queries = [{"id": qid, "query": seen[qid]} for qid in ordered_ids + extra_ids]
    print(f"Loaded {len(queries)} queries from {len(sources)} dataset file(s)")
    return queries


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--corpus", required=True, help="Path to metadata_chunks dir or a single metadata_*.json file")
    parser.add_argument(
        "--queries-from",
        nargs="+",
        default=None,
        help="One or more directories containing quality_responses_Gemma-3-270m-it_*.json. "
             "Defaults to the original 12-question set plus the 13-question expansion.",
    )
    parser.add_argument("--target-tokens", type=int, default=700, help="Token budget (700=light, 1200=medium, 2400=heavy)")
    parser.add_argument("--max-candidates", type=int, default=20, help="How many top-BM25 candidates to consider before budget filtering (mirrors maxChunks)")
    parser.add_argument("--out", default=None, help="Output JSON path (default: bm25_contexts_<target>.json)")
    parser.add_argument("--csv", default=None, help="Also write a per-query retrieval CSV to this path")
    parser.add_argument("--emit-js", default=None, help="Also write a JS lookup module (doc IDs only) to this path, for on-device use")
    parser.add_argument("--dry-run", action="store_true", help="Print a short summary per query instead of writing full output")
    args = parser.parse_args()

    docs = load_corpus(args.corpus)
    print(f"Loaded corpus: {len(docs)} documents from {args.corpus}")

    query_dirs = args.queries_from or _default_query_sources()
    queries = load_queries_from_experiment_data(query_dirs)

    index = BM25Index(docs)

    results = []
    for q in queries:
        ranked = index.rank(q["query"])[: args.max_candidates]
        selected, total_tokens = select_by_token_budget(ranked, args.target_tokens)
        context = format_retrieved_context(selected)
        results.append({
            "queryId": q["id"],
            "query": q["query"],
            "targetTokens": args.target_tokens,
            "actualContextTokens": total_tokens,
            "retrievedDocuments": [
                {"id": d.get("id"), "bm25Score": round(score, 4), "tokenCount": (d.get("metadata") or {}).get("token_count", 0)}
                for d, score in selected
            ],
            "formattedContext": context,
        })

    if args.dry_run:
        print(f"\n--- DRY RUN (corpus={len(docs)} docs, NOT necessarily the corpus that produced the published data) ---")
        for r in results:
            doc_ids = [d["id"] for d in r["retrievedDocuments"]]
            print(f"{r['queryId']:>10}: {r['actualContextTokens']:>4} tok, {len(doc_ids)} docs -> {doc_ids}")
        return

    out_path = args.out or f"bm25_contexts_{args.target_tokens}.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"Wrote {len(results)} precomputed BM25 contexts to {out_path}")

    if args.emit_js:
        js_lookup = {
            r["queryId"]: {
                "docIds": [d["id"] for d in r["retrievedDocuments"]],
                "bm25Scores": [d["bm25Score"] for d in r["retrievedDocuments"]],
                "actualTokens": r["actualContextTokens"],
            }
            for r in results
        }
        js_content = (
            "// Auto-generated by scripts/bm25_baseline/bm25_retrieval.py — do not hand-edit.\n"
            "// Doc IDs only (offline BM25 ranking); content is loaded on-device via\n"
            "// RAGService.loadDocument(index), same as the live HNSW retrieval path.\n"
            "export const BM25_LIGHT_RAG_CONTEXTS = "
            + json.dumps(js_lookup, indent=2)
            + ";\n\nexport default BM25_LIGHT_RAG_CONTEXTS;\n"
        )
        with open(args.emit_js, "w", encoding="utf-8") as f:
            f.write(js_content)
        print(f"Wrote JS lookup module to {args.emit_js}")

    if args.csv:
        write_retrieval_csv(results, args.csv)


def write_retrieval_csv(results, csv_path):
    """One row per (query, retrieved document)."""
    rows = []
    for r in results:
        docs = r["retrievedDocuments"]
        for rank, doc in enumerate(docs, start=1):
            rows.append({
                "queryId": r["queryId"],
                "query": r["query"],
                "targetTokens": r["targetTokens"],
                "actualContextTokens": r["actualContextTokens"],
                "n_docs": len(docs),
                "rank": rank,
                "docId": doc.get("id"),
                "bm25Score": doc.get("bm25Score"),
                "docTokenCount": doc.get("tokenCount"),
            })
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=[
            "queryId", "query", "targetTokens", "actualContextTokens",
            "n_docs", "rank", "docId", "bm25Score", "docTokenCount",
        ])
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} retrieval rows ({len(results)} queries) to {csv_path}")


if __name__ == "__main__":
    main()
