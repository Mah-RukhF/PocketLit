#!/usr/bin/env python3
"""Consolidate BM25 vs dense Light-RAG results across the 25-question benchmark.

Produces two CSVs:

1. bm25_retrieval_all25.csv
   BM25 ranking for every question (from bm25_light_rag_contexts.json), joined
   with the dense Light-RAG document IDs already collected on-device so overlap
   can be inspected without another phone run.

2. quality_evaluation_results.csv
   Quality scores (LLM-as-judge + RAGAS) for every BM25/dense pair that exists.
   Today that is the original 12 questions (288 rows) plus dense Light-RAG for
   the extra 13. Pass --extra-quality-csv after evaluating a new on-device BM25
   batch for those 13 questions.

Usage:
    python consolidate_bm25_results.py
    python consolidate_bm25_results.py \\
        --extra-quality-csv ../../analysis/quality/results/bm25_thirteen/quality_evaluation_results.csv
"""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
QUALITY_DATA = ROOT / "experiment_data" / "quality"
QUALITY_RESULTS = ROOT / "analysis" / "quality" / "results"
DEFAULT_OUT = QUALITY_RESULTS / "bm25_all25"

ORIGINAL_12 = [
    "L2-01", "L2-02", "L3-01", "L3-03", "L3-04",
    "L4-01", "L4-04", "L4-06", "L5-01", "CALC-01", "CALC-03", "SCEN-01",
]
ADDITIONAL_13 = [
    "L2-03", "L2-04", "L3-02", "L3-05", "L3-06", "L3-07", "L3-08",
    "L4-02", "L4-03", "L5-02", "CALC-02", "CALC-04", "SCEN-02",
]
ALL_25 = ORIGINAL_12 + ADDITIONAL_13


def _first_json(directory: Path) -> Path:
    files = sorted(directory.glob("quality_responses_Gemma-3-270m-it_*.json"))
    if not files:
        raise FileNotFoundError(f"No Gemma quality_responses JSON in {directory}")
    return files[0]


def dense_docs_by_query(json_path: Path, rag_config: str = "light_rag") -> dict:
    """Map queryId -> ordered dense Light-RAG doc IDs (retrieval is query-level)."""
    with open(json_path, encoding="utf-8") as f:
        data = json.load(f)
    out = {}
    for item in data["inferences"]:
        if item.get("ragConfig") != rag_config:
            continue
        qid = item["queryId"]
        if qid in out:
            continue
        docs = item.get("retrievedDocuments") or []
        out[qid] = [d.get("id") for d in docs if d.get("id")]
    return out


def load_bm25_contexts(path: Path) -> list:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def question_set(qid: str) -> str:
    if qid in ORIGINAL_12:
        return "original_12"
    if qid in ADDITIONAL_13:
        return "additional_13"
    return "other"


def build_retrieval_rows(bm25_contexts: list, dense_by_query: dict) -> list[dict]:
    rows = []
    for r in bm25_contexts:
        qid = r["queryId"]
        bm25_ids = [d["id"] for d in r["retrievedDocuments"]]
        dense_ids = dense_by_query.get(qid, [])
        overlap = sorted(set(bm25_ids) & set(dense_ids))
        n_union = len(set(bm25_ids) | set(dense_ids))
        jaccard = (len(overlap) / n_union) if n_union else 0.0
        for rank, doc in enumerate(r["retrievedDocuments"], start=1):
            rows.append({
                "queryId": qid,
                "query": r["query"],
                "question_set": question_set(qid),
                "targetTokens": r["targetTokens"],
                "bm25_actualContextTokens": r["actualContextTokens"],
                "bm25_n_docs": len(bm25_ids),
                "bm25_rank": rank,
                "bm25_docId": doc["id"],
                "bm25Score": doc["bm25Score"],
                "bm25_docTokenCount": doc.get("tokenCount"),
                "dense_light_docIds": "|".join(dense_ids),
                "dense_light_n_docs": len(dense_ids),
                "overlap_n": len(overlap),
                "overlap_docIds": "|".join(overlap),
                "jaccard": round(jaccard, 4),
            })
    return rows


def write_csv(path: Path, rows: list[dict], fieldnames: list[str] | None = None):
    if not rows:
        raise ValueError(f"No rows to write to {path}")
    if fieldnames is None:
        fieldnames = list(rows[0].keys())
        for row in rows[1:]:
            for key in row:
                if key not in fieldnames:
                    fieldnames.append(key)
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({k: row.get(k, "") for k in fieldnames})


def load_quality_rows(path: Path, batch: str, rag_config: str | None = None) -> list[dict]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    out = []
    for row in rows:
        if rag_config and row.get("ragConfig") != rag_config:
            continue
        if not row.get("collection_batch"):
            row["collection_batch"] = batch
        row["question_set"] = question_set(row.get("queryId", ""))
        out.append(row)
    return out


def build_quality_rows(extra_csvs: list[Path]) -> list[dict]:
    rows = []
    rows.extend(load_quality_rows(
        QUALITY_RESULTS / "bm25_comparison" / "quality_evaluation_results.csv",
        "bm25_comparison",
    ))
    rows.extend(load_quality_rows(
        QUALITY_RESULTS / "thirteen_question_expansion" / "quality_evaluation_results.csv",
        "thirteen_question_expansion",
        rag_config="light_rag",
    ))
    for extra in extra_csvs:
        rows.extend(load_quality_rows(extra, extra.parent.name))

    by_id = {}
    for row in rows:
        by_id[row["experimentId"]] = row
    return list(by_id.values())


def coverage_report(quality: list[dict]) -> str:
    by_q = {qid: [] for qid in ALL_25}
    for row in quality:
        qid = row.get("queryId")
        if qid in by_q:
            by_q[qid].append(row)

    lines = ["BM25 vs dense Light-RAG coverage", ""]
    n_complete = 0
    missing = []
    for qid in ALL_25:
        configs = sorted({r.get("ragConfig") for r in by_q[qid] if r.get("ragConfig")})
        n_bm25 = sum(1 for r in by_q[qid] if r.get("ragConfig") == "bm25_light_rag")
        n_dense = sum(1 for r in by_q[qid] if r.get("ragConfig") == "light_rag")
        if n_bm25 and n_dense:
            flag = "complete"
            n_complete += 1
        elif n_dense:
            flag = "dense only"
            missing.append(qid)
        else:
            flag = "missing"
            missing.append(qid)
        lines.append(
            f"  {qid:8s}  {flag:11s}  bm25={n_bm25:3d}  dense_light={n_dense:3d}  configs={configs}"
        )
    lines.append("")
    lines.append(f"Questions with both BM25 and dense Light-RAG quality scores: {n_complete}/25")
    still_missing_bm25 = [qid for qid in ADDITIONAL_13 if qid in missing]
    if still_missing_bm25:
        lines.append("BM25 quality still missing for: " + ", ".join(still_missing_bm25))
        lines.append(
            "Run those 13 on-device with only bm25_light_rag selected, then "
            "evaluate_financial_quality.py and re-run this script with --extra-quality-csv."
        )
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument(
        "--bm25-json",
        default=str(Path(__file__).resolve().parent / "bm25_light_rag_contexts.json"),
        help="Precomputed BM25 contexts JSON",
    )
    parser.add_argument(
        "--out-dir",
        default=str(DEFAULT_OUT),
        help="Output directory for consolidated CSVs",
    )
    parser.add_argument(
        "--extra-quality-csv",
        action="append",
        default=[],
        help="Additional quality_evaluation_results.csv files (repeatable). "
             "Use this for a new 13-question BM25 on-device batch after evaluation.",
    )
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    bm25_contexts = load_bm25_contexts(Path(args.bm25_json))
    dense = {}
    dense.update(dense_docs_by_query(_first_json(QUALITY_DATA / "bm25_comparison")))
    dense.update(dense_docs_by_query(_first_json(QUALITY_DATA / "thirteen_question_expansion")))

    retrieval = build_retrieval_rows(bm25_contexts, dense)
    retrieval_path = out_dir / "bm25_retrieval_all25.csv"
    write_csv(retrieval_path, retrieval)

    extra_paths = [Path(p) for p in args.extra_quality_csv]
    quality = build_quality_rows(extra_paths)
    quality_path = out_dir / "quality_evaluation_results.csv"
    write_csv(quality_path, quality)

    report = coverage_report(quality)
    (out_dir / "coverage.txt").write_text(report + "\n", encoding="utf-8")

    n_queries = len({r["queryId"] for r in retrieval})
    n_quality_q = len({r["queryId"] for r in quality})
    print(f"Wrote {len(retrieval)} retrieval rows ({n_queries} questions) -> {retrieval_path}")
    print(f"Wrote {len(quality)} quality rows ({n_quality_q} questions) -> {quality_path}")
    print()
    print(report)


if __name__ == "__main__":
    main()
