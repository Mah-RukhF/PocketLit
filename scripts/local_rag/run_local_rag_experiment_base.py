#!/usr/bin/env python3
"""
Local RAG Quality Experiment Runner

Mirrors the RAG flow from src/services/QualityExperimentRunner.js but runs locally
using the SAME Rust HNSW library and sentence-transformers for embeddings.

This enables fast iteration on RAG corpus quality without rebuilding the phone app.

Question Set: OECD PISA 2018 Financial Literacy Assessment Framework
- 12 default questions from BaseQuestions.js
- Coverage: PISA Levels 2-5, all content areas and cognitive processes
- Categories: baseline, application, analysis, complex, calculation, scenario

Usage:
    python run_local_rag_experiment_base.py --corpus rag_corpus

Requirements:
    pip install sentence-transformers requests numpy
"""

import argparse
import json
import time
from datetime import datetime, timezone
from pathlib import Path

# Import shared utilities
from local_rag_common import (
    LocalRAGService, RAG_CONFIGS,
    format_rag_context, format_retrieved_documents,
    run_inference, check_api_available
)

# ============================================================
# Configuration (mirrors QualityExperimentConfig.js)
# ============================================================

MODELS = ["lfm2-700m"]
REPETITIONS = 3

# Evaluation queries (mirrors evaluationQueries in QualityExperimentConfig.js)
# These are the 12 default questions from BaseQuestions.js (PISA 2018 Financial Literacy Framework)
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
                "credit cards charge interest if balance not paid in full",
                "debit cards do not incur interest charges",
                "credit cards may offer purchase protection or rewards"
            ],
            "expectedSources": ["basic banking guidance", "payment cards information"],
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
                "legitimate banks never ask for full card details by phone",
                "scammers use this information to steal money",
                "always verify by calling bank using official number",
                "report suspicious calls to Action Fraud"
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
                "maintenance costs increase with more mileage",
                "fixed costs vs variable costs distinction",
                "insurance typically unchanged by usage"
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
                "simple interest only earns interest on original principal",
                "compound interest accelerates growth over time",
                "frequency of compounding affects total growth",
                "example: £1000 at 5% compounds to more than £1050 after year 2"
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
                "annual contribution limit (£20,000 total ISA allowance)",
                "useful for those who exceed Personal Savings Allowance",
                "different types: Cash ISA, Stocks & Shares ISA, etc."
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
                "shorter term means less total interest paid",
                "longer term means lower monthly payments",
                "longer term means more total interest paid overall",
                "trade-off between affordability and total cost"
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
                "when interest rates rise, existing bond prices fall",
                "when interest rates fall, existing bond prices rise",
                "bonds pay fixed coupon payments",
                "yield adjusts through price changes"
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
                "requires firms to act in customers' best interests",
                "covers products, services, price, and support",
                "aims to prevent consumer harm",
                "gives consumers clearer expectations"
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
                "need to estimate frequency of rides over 60 minutes",
                "if rides over 60min are rare, monthly might be cheaper",
                "if rides over 60min are frequent, annual saves money",
                "break-even analysis: annual saves £60 base + avoids overage charges"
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
                "calculation: 1000 × (1.05)^3",
                "year 1: £1,050",
                "year 2: £1,102.50",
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
                "calculation: 3% - 5% = -2%",
                "negative real return means losing purchasing power",
                "savings grow nominally but buy less",
                "importance of beating inflation"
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
                "call the bank directly using the official number (from card or statement)",
                "legitimate banks never ask for full card details by phone",
                "report the call to Action Fraud (0300 123 2040) or bank fraud line",
                "this is a common phishing/vishing scam"
            ],
            "expectedSources": ["fraud prevention guidance"],
            "requiredWarnings": ["never give card details"]
        }
    },
]


# ============================================================
# Experiment Runner (mirrors QualityExperimentRunner.runQualityExperiments)
# ============================================================

def run_experiments(rag_service: LocalRAGService, output_dir: Path,
                    sim_threshold: float = None, repetitions: int = REPETITIONS):
    """
    Run all quality experiments.
    Mirrors runQualityExperiments() in QualityExperimentRunner.js.

    Args:
        rag_service: Initialized LocalRAGService
        output_dir: Directory to save results
        sim_threshold: Optional similarity threshold - only include docs above this
        repetitions: Number of repetitions per condition
    """
    all_results = {}

    for model in MODELS:
        print(f"\n{'=' * 60}")
        print(f"MODEL: {model}")
        print(f"{'=' * 60}")

        session_id = f"local_rag_experiment_{int(time.time() * 1000)}"
        session_start = time.time() * 1000
        inferences = []

        # Track previous retrieval per query to skip redundant runs
        # Key: query_id, Value: (num_docs, actual_tokens)
        previous_retrieval = {}

        # Iterate through RAG configurations
        for rag_config in RAG_CONFIGS:
            token_budget = rag_config["tokens"]
            rag_label = rag_config["label"]

            print(f"\n  RAG Config: {rag_label} ({token_budget} tokens)")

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

                # Retrieve documents by token budget (mirrors QualityExperimentRunner.js)
                if token_budget > 35:
                    if sim_threshold is not None:
                        # Use threshold-filtered retrieval
                        rag_result = rag_service.query_similar_documents_by_threshold(
                            query,
                            similarity_threshold=sim_threshold,
                            max_tokens=token_budget,
                            max_chunks=50
                        )
                        selected_docs = rag_result["documents"]
                        rag_retrieval_time = rag_result["queryTime"]
                        actual_tokens = rag_result["actualTokens"]
                        min_similarity = rag_result.get("minSimilarity")

                        # Print retrieval info
                        min_sim_str = f"{min_similarity:.3f}" if min_similarity else "N/A"
                        print(f" → {len(selected_docs)} docs ({actual_tokens}/{token_budget} tokens, min_sim={min_sim_str})")

                        # Skip if no docs above threshold
                        if len(selected_docs) == 0:
                            print("      [SKIPPED - no docs above threshold]")
                            continue

                        # Skip if same retrieval as previous budget (all available docs already retrieved)
                        current_retrieval = (len(selected_docs), actual_tokens)
                        if query_id in previous_retrieval and previous_retrieval[query_id] == current_retrieval:
                            print("      [SKIPPED - same as previous budget, all docs already retrieved]")
                            continue
                        previous_retrieval[query_id] = current_retrieval
                    else:
                        # Standard token-budget retrieval (original behavior)
                        rag_result = rag_service.query_similar_documents_by_tokens(
                            query,
                            target_tokens=token_budget,
                            max_chunks=20
                        )
                        selected_docs = rag_result["documents"]
                        rag_retrieval_time = rag_result["queryTime"]
                        actual_tokens = rag_result["actualTokens"]
                        min_similarity = None
                        print()  # Just newline for standard mode
                else:
                    selected_docs = []
                    rag_retrieval_time = 0
                    actual_tokens = 0
                    min_similarity = None
                    print(" → no RAG")

                # Format context
                rag_context = format_rag_context(selected_docs)
                retrieved_docs_export = format_retrieved_documents(selected_docs)

                # Run repetitions
                for rep in range(1, repetitions + 1):
                    print(f"      Rep {rep}/{repetitions}...", end=" ", flush=True)

                    result = run_inference(model, query, rag_context)

                    if result["success"]:
                        print(f"OK ({result['completionTokens']} tokens, {result['totalTime']:.0f}ms)")
                    else:
                        print("FAILED")

                    # Build inference record (matches schema v2.0.0)
                    experiment_id = (
                        f"local_{int(time.time() * 1000)}_"
                        f"{model.split('-')[0]}_{rag_label}_{query_id}_rep{rep}"
                    )

                    inference = {
                        "experimentId": experiment_id,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "model": model,
                        "quantization": "Q8_0.gguf",
                        "ragConfig": rag_label,
                        "targetTokenBudget": token_budget,
                        "actualContextTokens": actual_tokens,
                        # Threshold filtering info (when --sim_threshold is used)
                        "similarityThreshold": sim_threshold,
                        "minSimilarity": min_similarity,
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
                        "performance": {
                            "totalInferenceTime": result["totalTime"],
                            "generationTime": result["totalTime"],
                            "ragRetrievalTime": rag_retrieval_time,
                            "tokensGenerated": result["completionTokens"],
                            "prefillTokens": result["promptTokens"],
                            "ttft": result["ttft"],
                            "tps": result["tps"],
                            "ttftIncludesRAG": False,
                            "effectiveTTFT": result["ttft"],
                            "ragOverhead": rag_retrieval_time
                        },
                        "groundTruth": ground_truth
                    }

                    inferences.append(inference)

                    # Small delay between repetitions
                    if rep < repetitions:
                        time.sleep(1)

                # Delay between queries
                time.sleep(2)

        session_end = time.time() * 1000

        # Build PISA coverage summary
        pisa_coverage = {
            "totalQueries": len(EVALUATION_QUERIES),
            "byPISALevel": {},
            "byContentArea": {},
            "byCognitiveProcess": {},
            "byCategory": {},
            "ukSpecificCount": sum(1 for q in EVALUATION_QUERIES if q.get("ukSpecific", False)),
            "framework": "OECD PISA 2018 Financial Literacy Assessment"
        }
        for q in EVALUATION_QUERIES:
            level = f"Level {q.get('pisaLevel', 'unknown')}"
            pisa_coverage["byPISALevel"][level] = pisa_coverage["byPISALevel"].get(level, 0) + 1
            area = q.get("contentArea", "unknown")
            pisa_coverage["byContentArea"][area] = pisa_coverage["byContentArea"].get(area, 0) + 1
            process = q.get("cognitiveProcess", "unknown")
            pisa_coverage["byCognitiveProcess"][process] = pisa_coverage["byCognitiveProcess"].get(process, 0) + 1
            cat = q.get("category", "unknown")
            pisa_coverage["byCategory"][cat] = pisa_coverage["byCategory"].get(cat, 0) + 1

        # Build ragConfigurations object (matches phone app schema v2.2.0)
        rag_configurations = {c["label"]: {"targetTokens": c["tokens"]} for c in RAG_CONFIGS}

        # Build export structure (schema v2.2.0 - unified with phone app)
        export_data = {
            "metadata": {
                "experimentType": "quality_evaluation",
                "dataSource": "local_rag_experiment_v2.2.0",
                "schemaVersion": "2.2.0",
                "sessionId": session_id,
                "sessionType": "local_rag_evaluation",
                "startTime": session_start,  # Unix ms
                "endTime": session_end,      # Unix ms
                "duration": session_end - session_start,
                "exportTimestamp": datetime.now(timezone.utc).isoformat(),
                "totalInferences": len(inferences),
                "config": {
                    "models": [model],
                    "quantizations": ["Q8_0.gguf"],
                    "ragConfigurations": rag_configurations,
                    "queries": [q["id"] for q in EVALUATION_QUERIES],
                    "repetitions": repetitions,
                    "similarityThreshold": sim_threshold,
                    "generationSettings": {
                        "maxTokens": 4096,
                        "temperature": 0.7
                    }
                },
                "pisaCoverage": pisa_coverage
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
                    "groundTruth": q["groundTruth"]
                }
                for q in EVALUATION_QUERIES
            ],
            "inferences": inferences,
            "summary": {
                "totalInferences": len(inferences),
                "uniqueModels": [model],
                "uniqueRagConfigs": [c["label"] for c in RAG_CONFIGS],
                "uniqueQueries": [q["id"] for q in EVALUATION_QUERIES]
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
        filename = f"quality_responses_local_{model_name}_{timestamp}.json"
        filepath = output_dir / filename

        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2)

        print(f"\nSaved: {filepath}")
        print(f"  - {data['metadata']['totalInferences']} inferences")


# ============================================================
# Main
# ============================================================

def main():
    parser = argparse.ArgumentParser(
        description="Run local RAG quality experiments"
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
        "--sim_threshold",
        type=float,
        default=None,
        help="Minimum similarity threshold for retrieved docs (e.g., 0.55). "
             "When set, only docs above this threshold are included in context."
    )
    parser.add_argument(
        "--reps",
        type=int,
        default=REPETITIONS,
        help=f"Number of repetitions per condition (default: {REPETITIONS})"
    )
    args = parser.parse_args()

    print("=" * 60)
    print("LOCAL RAG QUALITY EXPERIMENT (Base - 12 questions)")
    print("=" * 60)
    print(f"Corpus: {args.corpus}")
    print(f"Output: {args.output}")
    print(f"Models: {', '.join(MODELS)}")
    rag_config_str = ', '.join(f"{c['label']} ({c['tokens']} tokens)" for c in RAG_CONFIGS)
    print(f"RAG configs: {rag_config_str}")
    print(f"Queries: {len(EVALUATION_QUERIES)}")
    print(f"Repetitions: {args.reps}")
    if args.sim_threshold:
        print(f"Similarity threshold: {args.sim_threshold} (only docs above this similarity)")
        print()
        print("NOTE: This combines token-budget with threshold filtering.")
        print("      Docs below threshold are excluded, then token budget is applied.")

    # Check API availability
    if not check_api_available():
        return

    # Initialize RAG service
    rag_service = LocalRAGService(args.corpus)
    rag_service.initialize()

    # Run experiments
    results = run_experiments(rag_service, args.output,
                              sim_threshold=args.sim_threshold,
                              repetitions=args.reps)

    # Save results
    save_results(results, args.output)

    print("\n" + "=" * 60)
    print("EXPERIMENT COMPLETE")
    print("=" * 60)
    print(f"\nTotal experiments: {sum(r['metadata']['totalInferences'] for r in results.values())}")
    print("\nNext steps:")
    print("  1. Review the generated JSON files")
    print("  2. Run evaluation:")
    print("     cd analysis/quality")
    print("     python evaluate_financial_quality.py \\")
    print("       --input ../../experiment_data/quality \\")
    print("       --output results")


if __name__ == "__main__":
    main()
