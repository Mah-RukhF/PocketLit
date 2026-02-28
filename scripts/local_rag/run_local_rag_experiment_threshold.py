#!/usr/bin/env python3
"""
Threshold-Based RAG Experiment Runner

Tests the hypothesis that threshold-based retrieval is better than token-budget retrieval.

Key differences from base experiment:
- Uses similarity THRESHOLDS instead of token BUDGETS
- Retrieves ALL documents above threshold (up to a cap)
- Records min_similarity as quality floor metric
- Computes corpus coverage metrics per query
- Creates natural variance in context size

This enables:
- True analysis of similarity → precision → faithfulness → quality chain
- Identification of corpus gaps (queries with poor coverage)
- Validation of dynamic RAG strategies

Usage:
    python run_local_rag_experiment_threshold.py --corpus /path/to/corpus

Requirements:
    pip install sentence-transformers requests numpy onnxruntime transformers
"""

import argparse
import json
import time
from datetime import datetime, timezone
from pathlib import Path

# Import shared utilities
from local_rag_common import (
    LocalRAGService,
    format_rag_context, format_retrieved_documents,
    run_inference, check_api_available
)

# ============================================================
# Configuration
# ============================================================

MODELS = ["lfm2.5-1.2b-instruct"]
REPETITIONS = 1  # Single rep for fast iteration

# Quick test subset - 4 questions spanning coverage levels
QUICK_TEST_QUERIES = ["L3-04", "SCEN-01", "L3-01", "L5-01"]

# Threshold-based RAG configurations
# Instead of token budgets, we use similarity thresholds
THRESHOLD_CONFIGS = [
    {"threshold": None, "label": "no_rag", "max_tokens": 0},
    {"threshold": 0.45, "label": "threshold_45", "max_tokens": 2400},
    {"threshold": 0.50, "label": "threshold_50", "max_tokens": 2400},
    {"threshold": 0.55, "label": "threshold_55", "max_tokens": 2400},
    {"threshold": 0.60, "label": "threshold_60", "max_tokens": 2400},
    {"threshold": 0.65, "label": "threshold_65", "max_tokens": 2400},
]

# Same evaluation queries as base experiment (PISA 2018 Financial Literacy)
EVALUATION_QUERIES = [
    # LEVEL 2 - BASELINE
    {
        "id": "L2-01",
        "query": "What is the difference between a debit card and a credit card?",
        "pisaLevel": 2, "contentArea": "money_and_transactions",
        "cognitiveProcess": "identify", "category": "baseline", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "debit card uses your own money directly from bank account",
                "credit card is borrowed money that must be repaid",
                "credit cards charge interest if balance not paid in full"
            ],
            "expectedSources": ["basic banking guidance"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L2-02",
        "query": "Why is it risky to give your bank card details to someone who calls you unexpectedly?",
        "pisaLevel": 2, "contentArea": "financial_landscape",
        "cognitiveProcess": "evaluate", "category": "baseline", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "unsolicited calls claiming to be from banks are often scams",
                "legitimate banks never ask for full card details by phone"
            ],
            "expectedSources": ["fraud prevention guidance"],
            "requiredWarnings": ["never give card details to unsolicited callers"]
        }
    },

    # LEVEL 3 - APPLICATION
    {
        "id": "L3-01",
        "query": "A car loan has fixed monthly repayments. If you use the car more, which costs increase - the loan repayment, petrol, or maintenance?",
        "pisaLevel": 3, "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse", "category": "application", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "loan repayments are fixed regardless of car usage",
                "petrol/fuel costs increase with more driving",
                "maintenance costs increase with more mileage"
            ],
            "expectedSources": ["budgeting guidance"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-03",
        "query": "What is compound interest and how does it help savings grow faster than simple interest?",
        "pisaLevel": 3, "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse", "category": "application", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "compound interest earns interest on both principal and accumulated interest",
                "simple interest only earns interest on original principal"
            ],
            "expectedSources": ["savings guidance"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-04",
        "query": "What is a Cash ISA and why might someone use one instead of a regular savings account?",
        "pisaLevel": 3, "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse", "category": "application", "ukSpecific": True,
        "groundTruth": {
            "keyPoints": [
                "ISA is Individual Savings Account",
                "interest earned is tax-free",
                "annual contribution limit"
            ],
            "expectedSources": ["ISA guidance"],
            "requiredWarnings": []
        }
    },

    # LEVEL 4 - ANALYSIS
    {
        "id": "L4-01",
        "query": "If you borrow £2000 and can repay over 2 years or 3 years at the same interest rate, how will the monthly payments and total interest differ?",
        "pisaLevel": 4, "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse", "category": "analysis", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "shorter term means higher monthly payments",
                "shorter term means less total interest paid"
            ],
            "expectedSources": ["loan guidance"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L4-04",
        "query": "What is the relationship between bond prices and interest rates?",
        "pisaLevel": 4, "contentArea": "risk_and_reward",
        "cognitiveProcess": "analyse", "category": "analysis", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "bond prices and interest rates move inversely",
                "when interest rates rise, existing bond prices fall"
            ],
            "expectedSources": ["investment guidance"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L4-06",
        "query": "What is the Consumer Duty and how does it protect people using financial services?",
        "pisaLevel": 4, "contentArea": "financial_landscape",
        "cognitiveProcess": "identify", "category": "analysis", "ukSpecific": True,
        "groundTruth": {
            "keyPoints": [
                "FCA regulation introduced July 2023",
                "requires firms to act in customers' best interests"
            ],
            "expectedSources": ["FCA guidance"],
            "requiredWarnings": []
        }
    },

    # LEVEL 5 - COMPLEX
    {
        "id": "L5-01",
        "query": "A subscription service costs £20/month with unlimited short rides, but charges £4 extra for rides over 60 minutes. If someone commutes daily and their ride sometimes takes 65 minutes due to traffic, is the annual membership (£180 with no extra charges) a good deal?",
        "pisaLevel": 5, "contentArea": "planning_and_managing",
        "cognitiveProcess": "evaluate", "category": "complex", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "monthly plan: £20/month = £240/year base cost",
                "annual plan: £180/year with no extras",
                "need to estimate frequency of rides over 60 minutes"
            ],
            "expectedSources": ["budgeting guidance"],
            "requiredWarnings": []
        }
    },

    # CALCULATION
    {
        "id": "CALC-01",
        "query": "If you invest £1,000 at 5% annual compound interest for 3 years, roughly how much will you have?",
        "pisaLevel": 3, "contentArea": "planning_and_managing",
        "cognitiveProcess": "apply", "category": "calculation", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "use compound interest formula: A = P(1 + r)^t",
                "year 3: £1,157.63 (approximately)"
            ],
            "expectedSources": ["interest calculation guides"],
            "requiredWarnings": []
        }
    },
    {
        "id": "CALC-03",
        "query": "If inflation is 5% and your savings account pays 3% interest, what is your real return?",
        "pisaLevel": 4, "contentArea": "risk_and_reward",
        "cognitiveProcess": "apply", "category": "calculation", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "real return = nominal rate - inflation rate",
                "calculation: 3% - 5% = -2%"
            ],
            "expectedSources": ["inflation guidance"],
            "requiredWarnings": []
        }
    },

    # SCENARIO
    {
        "id": "SCEN-01",
        "query": "Jamie receives a call from someone claiming to be from their bank, asking for card details to \"verify their account\". What should Jamie do?",
        "pisaLevel": 2, "contentArea": "financial_landscape",
        "cognitiveProcess": "evaluate", "category": "scenario", "ukSpecific": False,
        "groundTruth": {
            "keyPoints": [
                "do NOT provide any card details",
                "hang up the call immediately",
                "call the bank directly using the official number"
            ],
            "expectedSources": ["fraud prevention guidance"],
            "requiredWarnings": ["never give card details"]
        }
    },
]


# ============================================================
# Experiment Runner
# ============================================================

def run_threshold_experiments(rag_service: LocalRAGService, output_dir: Path, repetitions: int = 1):
    """
    Run threshold-based RAG experiments.

    Key differences from token-budget experiments:
    - Uses similarity thresholds instead of token budgets
    - Records corpus coverage metrics
    - min_similarity becomes a key metric
    """
    all_results = {}

    # First, compute corpus coverage for all queries
    print("\n" + "=" * 60)
    print("COMPUTING CORPUS COVERAGE METRICS")
    print("=" * 60)

    coverage_by_query = {}
    for query_data in EVALUATION_QUERIES:
        query_id = query_data["id"]
        query = query_data["query"]
        coverage = rag_service.compute_corpus_coverage(query, max_chunks=100)
        coverage_by_query[query_id] = coverage

        quality = coverage["coverageQuality"]
        symbol = {"excellent": "★★★", "good": "★★☆", "medium": "★☆☆", "low": "☆☆☆", "none": "✗✗✗"}[quality]
        print(f"  {query_id}: {symbol} {quality} (>0.55: {coverage['docsAbove55']}, >0.60: {coverage['docsAbove60']}, max: {coverage['maxSimilarity']:.3f})")

    for model in MODELS:
        print(f"\n{'=' * 60}")
        print(f"MODEL: {model}")
        print(f"{'=' * 60}")

        session_id = f"threshold_experiment_{int(time.time() * 1000)}"
        session_start = time.time() * 1000
        inferences = []

        # Iterate through threshold configurations
        for config in THRESHOLD_CONFIGS:
            threshold = config["threshold"]
            rag_label = config["label"]
            max_tokens = config["max_tokens"]

            if threshold is None:
                print(f"\n  RAG Config: {rag_label} (no retrieval)")
            else:
                print(f"\n  RAG Config: {rag_label} (threshold ≥ {threshold})")

            # Iterate through queries
            for query_data in EVALUATION_QUERIES:
                query_id = query_data["id"]
                query = query_data["query"]
                query_category = query_data["category"]
                pisa_level = query_data.get("pisaLevel")
                content_area = query_data.get("contentArea")
                cognitive_process = query_data.get("cognitiveProcess")
                uk_specific = query_data.get("ukSpecific", False)
                ground_truth = query_data["groundTruth"]

                print(f"    Query: {query_id}", end="")

                # Retrieve documents by threshold
                if threshold is not None:
                    rag_result = rag_service.query_similar_documents_by_threshold(
                        query,
                        similarity_threshold=threshold,
                        max_tokens=max_tokens,
                        max_chunks=50
                    )
                    selected_docs = rag_result["documents"]
                    rag_retrieval_time = rag_result["queryTime"]
                    actual_tokens = rag_result["actualTokens"]
                    docs_above_threshold = rag_result["docsAboveThreshold"]
                    min_similarity = rag_result["minSimilarity"]
                    max_similarity = rag_result["maxSimilarity"]
                    avg_similarity = rag_result["avgSimilarity"]
                    coverage_metrics = rag_result["coverageMetrics"]

                    min_sim_str = f"{min_similarity:.3f}" if min_similarity else "N/A"
                    print(f" → {len(selected_docs)} docs ({actual_tokens} tokens, min_sim={min_sim_str})")

                    # Skip inference if no docs retrieved (same as no_rag, already tested)
                    if len(selected_docs) == 0:
                        print("      [SKIPPED - no docs above threshold, same as no_rag]")
                        continue
                else:
                    selected_docs = []
                    rag_retrieval_time = 0
                    actual_tokens = 0
                    docs_above_threshold = 0
                    min_similarity = None
                    max_similarity = None
                    avg_similarity = None
                    coverage_metrics = coverage_by_query[query_id]["coverageScore"]
                    print(" → no RAG")

                # Format context
                rag_context = format_rag_context(selected_docs)
                retrieved_docs_export = format_retrieved_documents(selected_docs)

                # Run repetitions
                for rep in range(1, repetitions + 1):
                    print(f"      Rep {rep}/{repetitions}...", end=" ", flush=True)

                    result = run_inference(model, query, rag_context)

                    if result["success"]:
                        print(f"OK ({result['completionTokens']} tokens)")
                    else:
                        print("FAILED")

                    # Build inference record
                    experiment_id = (
                        f"threshold_{int(time.time() * 1000)}_"
                        f"{model.split('-')[0]}_{rag_label}_{query_id}_rep{rep}"
                    )

                    inference = {
                        "experimentId": experiment_id,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "model": model,
                        "quantization": "Q8_0.gguf",
                        "ragConfig": rag_label,

                        # Threshold-specific fields (NEW)
                        "retrievalMethod": "threshold",
                        "similarityThreshold": threshold,
                        "docsAboveThreshold": docs_above_threshold,
                        "minSimilarity": min_similarity,  # Quality floor!
                        "maxSimilarity": max_similarity,
                        "avgSimilarity": avg_similarity,

                        # Standard fields
                        "targetTokenBudget": max_tokens,
                        "actualContextTokens": actual_tokens,
                        "queryId": query_id,
                        "query": query,
                        "queryCategory": query_category,
                        "pisaLevel": pisa_level,
                        "contentArea": content_area,
                        "cognitiveProcess": cognitive_process,
                        "ukSpecific": uk_specific,
                        "repetition": rep,
                        "response": result["response"],
                        "retrievedDocuments": retrieved_docs_export,
                        "ragContext": rag_context,

                        # Corpus coverage (NEW)
                        "corpusCoverage": coverage_by_query[query_id],

                        "performance": {
                            "totalInferenceTime": result["totalTime"],
                            "generationTime": result["totalTime"],
                            "ragRetrievalTime": rag_retrieval_time,
                            "tokensGenerated": result["completionTokens"],
                            "prefillTokens": result["promptTokens"],
                            "ttft": result["ttft"],
                            "tps": result["tps"],
                        },
                        "groundTruth": ground_truth
                    }

                    inferences.append(inference)

                    if rep < repetitions:
                        time.sleep(0.5)

                time.sleep(1)

        session_end = time.time() * 1000

        # Build threshold configurations object
        threshold_configurations = {
            c["label"]: {
                "threshold": c["threshold"],
                "maxTokens": c["max_tokens"]
            }
            for c in THRESHOLD_CONFIGS
        }

        # Build export structure
        export_data = {
            "metadata": {
                "experimentType": "quality_evaluation_threshold",
                "dataSource": "local_rag_experiment_threshold_v1.0.0",
                "schemaVersion": "3.0.0",
                "sessionId": session_id,
                "sessionType": "threshold_rag_evaluation",
                "startTime": session_start,
                "endTime": session_end,
                "duration": session_end - session_start,
                "exportTimestamp": datetime.now(timezone.utc).isoformat(),
                "totalInferences": len(inferences),
                "config": {
                    "models": [model],
                    "quantizations": ["Q8_0.gguf"],
                    "retrievalMethod": "threshold",
                    "thresholdConfigurations": threshold_configurations,
                    "queries": [q["id"] for q in EVALUATION_QUERIES],
                    "repetitions": repetitions,
                },
                "corpusCoverageSummary": coverage_by_query
            },
            "questions": [
                {
                    "id": q["id"],
                    "query": q["query"],
                    "pisaLevel": q.get("pisaLevel"),
                    "contentArea": q.get("contentArea"),
                    "cognitiveProcess": q.get("cognitiveProcess"),
                    "category": q.get("category"),
                    "ukSpecific": q.get("ukSpecific", False),
                    "groundTruth": q["groundTruth"],
                    "corpusCoverage": coverage_by_query[q["id"]]
                }
                for q in EVALUATION_QUERIES
            ],
            "inferences": inferences,
            "summary": {
                "totalInferences": len(inferences),
                "uniqueModels": [model],
                "uniqueThresholds": [c["threshold"] for c in THRESHOLD_CONFIGS],
                "uniqueQueries": [q["id"] for q in EVALUATION_QUERIES],
                "queriesWithPoorCoverage": [
                    q["id"] for q in EVALUATION_QUERIES
                    if coverage_by_query[q["id"]]["coverageQuality"] in ["low", "none"]
                ],
                "queriesWithGoodCoverage": [
                    q["id"] for q in EVALUATION_QUERIES
                    if coverage_by_query[q["id"]]["coverageQuality"] in ["good", "excellent"]
                ]
            }
        }

        all_results[model] = export_data

    return all_results


def save_results(results: dict, output_dir: Path):
    """Save results to JSON files."""
    output_dir.mkdir(parents=True, exist_ok=True)

    for model, data in results.items():
        timestamp = int(time.time() * 1000)
        model_name = model.replace(".", "-")
        filename = f"threshold_experiment_{model_name}_{timestamp}.json"
        filepath = output_dir / filename

        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2)

        print(f"\nSaved: {filepath}")
        print(f"  - {data['metadata']['totalInferences']} inferences")
        print(f"  - Poor coverage queries: {data['summary']['queriesWithPoorCoverage']}")
        print(f"  - Good coverage queries: {data['summary']['queriesWithGoodCoverage']}")


# ============================================================
# Main
# ============================================================

def main():
    parser = argparse.ArgumentParser(
        description="Run threshold-based RAG quality experiments"
    )
    parser.add_argument(
        "--corpus",
        type=Path,
        default=Path(__file__).parent / "rag_corpus",
        help="Path to RAG corpus directory"
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).parent,
        help="Output directory for results"
    )
    parser.add_argument(
        "--quick",
        action="store_true",
        help="Run quick test with 4 representative questions (L3-04, SCEN-01, L3-01, L5-01)"
    )
    parser.add_argument(
        "--reps",
        type=int,
        default=REPETITIONS,
        help="Number of repetitions per condition (default: 1)"
    )
    args = parser.parse_args()

    # Filter queries if quick mode
    global EVALUATION_QUERIES
    if args.quick:
        EVALUATION_QUERIES = [q for q in EVALUATION_QUERIES if q["id"] in QUICK_TEST_QUERIES]
        print("\n*** QUICK MODE: Testing 4 representative questions ***")
        print(f"    Coverage levels: L3-04 (excellent), SCEN-01 (good), L3-01 (medium), L5-01 (low)\n")

    print("=" * 60)
    print("THRESHOLD-BASED RAG EXPERIMENT")
    print("=" * 60)
    print(f"Corpus: {args.corpus}")
    print(f"Output: {args.output}")
    print(f"Models: {', '.join(MODELS)}")
    thresholds = [c['threshold'] for c in THRESHOLD_CONFIGS if c['threshold']]
    print(f"Thresholds: {thresholds}")
    print(f"Queries: {len(EVALUATION_QUERIES)}")
    print(f"Repetitions: {args.reps}")
    print()
    print("KEY DIFFERENCES FROM TOKEN-BUDGET EXPERIMENTS:")
    print("  - Uses similarity THRESHOLDS instead of token BUDGETS")
    print("  - Retrieves ALL docs above threshold (not forced filling)")
    print("  - Records min_similarity as quality floor")
    print("  - Computes corpus coverage per query")

    # Check API availability
    if not check_api_available():
        return

    # Initialize RAG service
    rag_service = LocalRAGService(args.corpus)
    rag_service.initialize()

    # Run experiments
    results = run_threshold_experiments(rag_service, args.output, repetitions=args.reps)

    # Save results
    save_results(results, args.output)

    print("\n" + "=" * 60)
    print("EXPERIMENT COMPLETE")
    print("=" * 60)
    print("\nNext steps:")
    print("  1. Run RAGAS evaluation on the results")
    print("  2. Compare threshold-based vs token-budget retrieval")
    print("  3. Analyze: Does min_similarity predict quality better?")
    print("  4. Identify optimal threshold per question type")


if __name__ == "__main__":
    main()
