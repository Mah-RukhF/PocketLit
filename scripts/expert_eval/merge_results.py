#!/usr/bin/env python3
"""Merge returned expert-rater JSON exports with the private model/RAG-config
mapping to produce a de-anonymized CSV for analysis (e.g. inter-rater
reliability, agreement with the GPT-judge scores).

Usage:
    python merge_results.py rater_submissions/*.json --out expert_ratings_merged.csv

Each input file is a JSON export downloaded from the public eval webpage:
    {"rater": "...", "exportedAt": "...", "ratings": [
        {"id": "R0001", "scores": {"factual_accuracy": 4, ...}, "comment": "...", "ratedAt": "..."},
        ...
    ]}
"""
import argparse
import csv
import json
from pathlib import Path

CRITERIA = [
    "factual_accuracy",
    "completeness",
    "consumer_clarity",
    "hallucination_check",
    "consumer_safety",
]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("inputs", nargs="+", help="Rater JSON export files")
    parser.add_argument("--out", default="expert_ratings_merged.csv")
    parser.add_argument(
        "--mapping",
        default=str(Path(__file__).parent / "mapping_private.json"),
    )
    args = parser.parse_args()

    mapping = json.load(open(args.mapping))

    rows = []
    for fpath in args.inputs:
        payload = json.load(open(fpath))
        rater = payload.get("rater", Path(fpath).stem)
        for r in payload.get("ratings", []):
            blinded_id = r["id"]
            meta = mapping.get(blinded_id, {})
            scores = r.get("scores", {})
            overall = (
                sum(scores[c] for c in CRITERIA if c in scores) / len(CRITERIA)
                if all(c in scores for c in CRITERIA)
                else None
            )
            rows.append(
                {
                    "rater": rater,
                    "blinded_id": blinded_id,
                    "model": meta.get("model"),
                    "ragConfig": meta.get("ragConfig"),
                    "batch": meta.get("batch"),
                    "queryId": meta.get("queryId"),
                    "pisaLevel": meta.get("pisaLevel"),
                    "contentArea": meta.get("contentArea"),
                    "cognitiveProcess": meta.get("cognitiveProcess"),
                    "ukSpecific": meta.get("ukSpecific"),
                    "repetition": meta.get("repetition"),
                    **{f"expert_{c}": scores.get(c) for c in CRITERIA},
                    "expert_overall": overall,
                    "expert_comment": r.get("comment", ""),
                    "ratedAt": r.get("ratedAt"),
                }
            )

    if not rows:
        print("No ratings found in the given input files.")
        return

    fieldnames = list(rows[0].keys())
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Merged {len(rows)} ratings from {len(args.inputs)} file(s) -> {args.out}")
    unique_items = len({r["blinded_id"] for r in rows})
    unique_raters = len({r["rater"] for r in rows})
    print(f"  {unique_items} unique items rated, by {unique_raters} rater(s).")


if __name__ == "__main__":
    main()
