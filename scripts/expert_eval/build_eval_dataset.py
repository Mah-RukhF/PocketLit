#!/usr/bin/env python3
"""Merge all quality-experiment response files into a blinded item pool for
expert human evaluation, mirroring the exact context/response the GPT judge saw.

Outputs:
  items_public.json  - blinded (no model/ragConfig identity), for the public eval webpage
  mapping_private.json - blinded_id -> full metadata (model, ragConfig, source file), kept private
"""
import json, glob, random
from pathlib import Path

SHUFFLE_SEED = 20260903  # fixed seed: reproducible order, but not grouped by model/file

REPO_ROOT = Path(__file__).resolve().parents[2]
BASE = REPO_ROOT / "experiment_data" / "quality"

FILES = {
    "original": sorted(glob.glob(str(BASE / "quality_responses_*.json"))),
    "bm25_comparison": sorted(glob.glob(str(BASE / "bm25_comparison" / "*.json"))),
    "thirteen_question_expansion": sorted(glob.glob(str(BASE / "thirteen_question_expansion" / "*.json"))),
}

def format_context(retrieved_docs):
    """Mirror build_evaluation_prompt() in run_openai_evaluation.py exactly."""
    if not retrieved_docs:
        return None
    docs_text = "\n\n".join([
        f"Document {i+1}: {(doc.get('text') or doc.get('content') or '')[:500]}..."
        for i, doc in enumerate(retrieved_docs[:5])
    ])
    return docs_text

items_public = []
mapping_private = {}
seen_ids = set()

counter = 0
for batch, files in FILES.items():
    for fpath in files:
        data = json.load(open(fpath))
        for inf in data["inferences"]:
            counter += 1
            blinded_id = f"R{counter:04d}"
            assert blinded_id not in seen_ids
            seen_ids.add(blinded_id)

            context_text = format_context(inf.get("retrievedDocuments"))

            items_public.append({
                "id": blinded_id,
                "query": inf.get("query", ""),
                "context": context_text,   # null when no_rag
                "response": inf.get("response", ""),
            })

            mapping_private[blinded_id] = {
                "batch": batch,
                "source_file": Path(fpath).name,
                "model": inf.get("model"),
                "quantization": inf.get("quantization"),
                "ragConfig": inf.get("ragConfig"),
                "queryId": inf.get("queryId"),
                "pisaLevel": inf.get("pisaLevel"),
                "contentArea": inf.get("contentArea"),
                "cognitiveProcess": inf.get("cognitiveProcess"),
                "ukSpecific": inf.get("ukSpecific"),
                "repetition": inf.get("repetition"),
                "groundTruth": inf.get("groundTruth"),
                "experimentId": inf.get("experimentId"),
            }

print(f"Total items: {len(items_public)}")

# Shuffle so consecutive items in the pool don't come from the same model/file —
# a rater working through the list sequentially would otherwise rate the same
# model dozens of times in a row, weakening blind review. Blinded IDs are
# unaffected (they're tied to content, not position), so this is safe to do
# even after some test ratings exist.
rng = random.Random(SHUFFLE_SEED)
rng.shuffle(items_public)

# items_public.json goes to the PUBLIC eval webpage repo (pass its path as argv[1]),
# mapping_private.json stays here in the private PocketLit repo.
import sys
public_out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "items_public.json"
public_out.write_text(json.dumps(items_public, ensure_ascii=False))
(Path(__file__).parent / "mapping_private.json").write_text(json.dumps(mapping_private, ensure_ascii=False, indent=2))

size_kb = public_out.stat().st_size / 1024
print(f"items_public.json ({public_out}) size: {size_kb:.1f} KB")
print(f"mapping_private.json (kept in this private repo) written.")
