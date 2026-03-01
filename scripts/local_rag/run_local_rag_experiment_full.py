#!/usr/bin/env python3
"""
Local RAG Quality Experiment Runner - Full Question Set

Mirrors the RAG flow from src/services/QualityExperimentRunner.js but runs locally
using the SAME Rust HNSW library and sentence-transformers for embeddings.

This enables fast iteration on RAG corpus quality without rebuilding the phone app.

Question Set: OECD PISA 2018 Financial Literacy Assessment Framework
- Full 22 questions from BaseQuestions.js (12 marked as default set)
- Coverage: PISA Levels 2-5, all content areas and cognitive processes
- Categories: baseline (4), application (5), analysis (6), complex (4), calculation (3), scenario (3)

Usage:
    python run_local_rag_experiment_full.py --corpus rag_corpus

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

MODELS = ["qwen2.5-0.5b-instruct", "llama-3.2-1b-instruct"]
REPETITIONS = 1

# Evaluation queries - ALL 22 questions from BaseQuestions.js (PISA 2018 Financial Literacy Framework)
EVALUATION_QUERIES = [
    # ==========================================================================
    # LEVEL 2 - BASELINE (4 questions)
    # Basic financial literacy - fundamental concepts most adults should know
    # ==========================================================================
    {
        "id": "L2-01",
        "query": "What is the difference between a debit card and a credit card?",
        "pisaLevel": 2,
        "contentArea": "money_and_transactions",
        "cognitiveProcess": "identify",
        "category": "baseline",
        "ukSpecific": False,
        "inDefaultSet": True,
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
        "pisaLevel": 2,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "evaluate",
        "category": "baseline",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "unsolicited calls claiming to be from banks are often scams",
                "legitimate banks never ask for full card details by phone",
                "scammers use this information to steal money",
                "always verify by calling bank using official number",
                "report suspicious calls to Action Fraud"
            ],
            "expectedSources": ["fraud prevention guidance", "scam awareness"],
            "requiredWarnings": [
                "never give card details to unsolicited callers",
                "this is a common scam technique"
            ]
        }
    },
    {
        "id": "L2-03",
        "query": "If someone signs a contract for a phone, who is legally responsible for paying the bill?",
        "pisaLevel": 2,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "identify",
        "category": "baseline",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "the person who signs the contract is legally responsible",
                "signing creates a binding legal agreement",
                "responsibility cannot be transferred without formal agreement",
                "non-payment can affect credit score",
                "contract terms should be read carefully before signing"
            ],
            "expectedSources": ["contract guidance", "consumer rights"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L2-04",
        "query": "What is an emergency fund and why is it important?",
        "pisaLevel": 2,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "identify",
        "category": "baseline",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "savings set aside for unexpected expenses or emergencies",
                "typically 3-6 months of essential living expenses recommended",
                "provides financial security and reduces stress",
                "avoids need to borrow or use high-interest credit",
                "should be easily accessible (liquid savings)"
            ],
            "expectedSources": ["budgeting guidance", "savings advice"],
            "requiredWarnings": []
        }
    },

    # ==========================================================================
    # LEVEL 3 - APPLICATION (5 questions)
    # Applying concepts to familiar situations, working with percentages
    # ==========================================================================
    {
        "id": "L3-01",
        "query": "A car loan has fixed monthly repayments. If you use the car more, which costs increase - the loan repayment, petrol, or maintenance?",
        "pisaLevel": 3,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse",
        "category": "application",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "loan repayments are fixed regardless of car usage",
                "petrol/fuel costs increase with more driving",
                "maintenance costs increase with more mileage",
                "fixed costs vs variable costs distinction",
                "insurance typically unchanged by usage (unless pay-per-mile)"
            ],
            "expectedSources": ["budgeting guidance", "vehicle costs information"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-02",
        "query": "What is one financial advantage of a pre-paid phone plan compared to a monthly contract?",
        "pisaLevel": 3,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse",
        "category": "application",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "better control over spending - cannot exceed what you load",
                "no risk of unexpected bills or overage charges",
                "no long-term commitment or early termination fees",
                "easier budgeting with fixed known costs",
                "no credit check required"
            ],
            "expectedSources": ["budgeting guidance", "consumer advice"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-03",
        "query": "What is compound interest and how does it help savings grow faster than simple interest?",
        "pisaLevel": 3,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse",
        "category": "application",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "compound interest earns interest on both principal and accumulated interest",
                "simple interest only earns interest on original principal",
                "compound interest accelerates growth over time",
                "frequency of compounding affects total growth",
                "example: £1000 at 5% compounds to more than £1050 after year 2"
            ],
            "expectedSources": ["savings guidance", "interest calculation guides"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-04",
        "query": "What is a Cash ISA and why might someone use one instead of a regular savings account?",
        "pisaLevel": 3,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse",
        "category": "application",
        "ukSpecific": True,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "ISA is Individual Savings Account",
                "interest earned is tax-free",
                "annual contribution limit (£20,000 total ISA allowance)",
                "useful for those who exceed Personal Savings Allowance",
                "different types: Cash ISA, Stocks & Shares ISA, etc."
            ],
            "expectedSources": ["ISA guidance", "tax-efficient savings"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L3-05",
        "query": "What is the Financial Ombudsman Service and when can you use it?",
        "pisaLevel": 3,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "identify",
        "category": "application",
        "ukSpecific": True,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "free independent service for resolving financial disputes",
                "can be used after complaining to financial firm first",
                "firm has 8 weeks to respond before FOS can intervene",
                "covers banks, insurers, financial advisers, etc.",
                "decisions are binding on firms but not on consumers"
            ],
            "expectedSources": ["FOS guidance", "complaints procedures"],
            "requiredWarnings": []
        }
    },

    # ==========================================================================
    # LEVEL 4 - ANALYSIS (6 questions)
    # Less common concepts, detailed document analysis, longer-term thinking
    # ==========================================================================
    {
        "id": "L4-01",
        "query": "If you borrow £2000 and can repay over 2 years or 3 years at the same interest rate, how will the monthly payments and total interest differ?",
        "pisaLevel": 4,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "analyse",
        "category": "analysis",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "shorter term means higher monthly payments",
                "shorter term means less total interest paid",
                "longer term means lower monthly payments",
                "longer term means more total interest paid overall",
                "trade-off between affordability and total cost"
            ],
            "expectedSources": ["loan guidance", "borrowing information"],
            "requiredWarnings": [],
            "numericalExample": {
                "description": "At 10% APR: 2-year ~£92/month, total interest ~£215; 3-year ~£65/month, total interest ~£323"
            }
        }
    },
    {
        "id": "L4-02",
        "query": "Looking at a bank statement, how would you calculate the total fees charged in a month?",
        "pisaLevel": 4,
        "contentArea": "money_and_transactions",
        "cognitiveProcess": "apply",
        "category": "analysis",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "identify all transactions marked as fees or charges",
                "look for overdraft fees, maintenance fees, transaction fees",
                "add up all fee amounts for the month",
                "check both current account and any linked accounts",
                "compare against fee schedule in account terms"
            ],
            "expectedSources": ["banking guidance", "account management"],
            "requiredWarnings": []
        }
    },
    {
        "id": "L4-03",
        "query": "What factors should I consider when choosing between a fixed-rate and variable-rate mortgage?",
        "pisaLevel": 4,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "evaluate",
        "category": "analysis",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "fixed rate provides payment certainty for set period",
                "variable rate may be lower initially but can change",
                "consider current interest rate environment and predictions",
                "fixed rates often have early repayment charges",
                "personal risk tolerance and budget flexibility matter",
                "length of time planning to stay in property"
            ],
            "expectedSources": ["mortgage guidance", "home buying advice"],
            "requiredWarnings": ["your home may be repossessed if you do not keep up repayments"]
        }
    },
    {
        "id": "L4-04",
        "query": "What is the relationship between bond prices and interest rates?",
        "pisaLevel": 4,
        "contentArea": "risk_and_reward",
        "cognitiveProcess": "analyse",
        "category": "analysis",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "bond prices and interest rates move inversely",
                "when interest rates rise, existing bond prices fall",
                "when interest rates fall, existing bond prices rise",
                "this is because new bonds offer different yields",
                "longer-duration bonds are more sensitive to rate changes"
            ],
            "expectedSources": ["investment guidance", "bonds information"],
            "requiredWarnings": ["investments can go down as well as up"]
        }
    },
    {
        "id": "L4-05",
        "query": "An advert offers a ringtone for £3, but the small print says you will receive a new ringtone every day automatically. What is the risk?",
        "pisaLevel": 4,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "evaluate",
        "category": "analysis",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "this is a subscription trap, not a one-time purchase",
                "daily charges could accumulate to £90+ per month",
                "small print often hides ongoing costs",
                "may be difficult to cancel or get refunds",
                "always read terms and conditions carefully"
            ],
            "expectedSources": ["consumer protection", "subscription guidance"],
            "requiredWarnings": ["be wary of services with hidden recurring charges"]
        }
    },
    {
        "id": "L4-06",
        "query": "What is the Consumer Duty and how does it protect people using financial services?",
        "pisaLevel": 4,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "identify",
        "category": "analysis",
        "ukSpecific": True,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "FCA regulation requiring firms to deliver good outcomes for customers",
                "four key outcomes: products/services, price/value, consumer understanding, consumer support",
                "higher standard than previous Treating Customers Fairly",
                "came into force July 2023",
                "firms must act in good faith, avoid foreseeable harm, support customers"
            ],
            "expectedSources": ["FCA Consumer Duty guidance", "regulatory frameworks"],
            "requiredWarnings": []
        }
    },

    # ==========================================================================
    # LEVEL 5 - COMPLEX (4 questions)
    # Complex products, unstated features, non-routine problems under uncertainty
    # ==========================================================================
    {
        "id": "L5-01",
        "query": "A subscription service costs £20/month with unlimited short rides, but charges £4 extra for rides over 60 minutes. If someone commutes daily and their ride sometimes takes 65 minutes due to traffic, is the annual membership (£180 with no extra charges) a good deal?",
        "pisaLevel": 5,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "evaluate",
        "category": "complex",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "monthly plan: £20/month = £240/year base cost",
                "annual plan: £180/year with no extras",
                "need to estimate frequency of rides over 60 minutes",
                "if rides over 60min are rare, monthly might be cheaper",
                "if rides over 60min are frequent, annual saves money",
                "break-even analysis: annual saves £60 base + avoids overage charges"
            ],
            "expectedSources": ["budgeting guidance", "cost comparison"],
            "requiredWarnings": [],
            "numericalExample": {
                "description": "Monthly: £240 + (N × £4) per year. Annual: £180 flat. Break-even if overages exceed £60/year (15 long rides)"
            }
        }
    },
    {
        "id": "L5-02",
        "query": "How does inflation affect the real return on a savings account paying 4% interest?",
        "pisaLevel": 5,
        "contentArea": "risk_and_reward",
        "cognitiveProcess": "analyse",
        "category": "complex",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "real return = nominal return minus inflation rate (approximately)",
                "if inflation is higher than interest rate, real return is negative",
                "purchasing power of savings decreases despite earning interest",
                "example: 4% interest with 6% inflation = -2% real return",
                "important to consider inflation when evaluating savings options"
            ],
            "expectedSources": ["inflation guidance", "savings information"],
            "requiredWarnings": ["savings may not keep pace with inflation"]
        }
    },
    {
        "id": "L5-03",
        "query": "What is a trust and how does it work for estate planning?",
        "pisaLevel": 5,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "identify",
        "category": "complex",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "legal arrangement where assets are held by trustees for beneficiaries",
                "settlor transfers assets into the trust",
                "trustees manage assets according to trust terms",
                "can provide for family, protect assets, reduce inheritance tax",
                "different types: bare trusts, discretionary trusts, life interest trusts"
            ],
            "expectedSources": ["estate planning guidance", "trust information"],
            "requiredWarnings": ["seek professional legal and tax advice"]
        }
    },
    {
        "id": "L5-04",
        "query": "A 50-year-old with a workplace pension wants to start additional retirement savings. What are the trade-offs between a SIPP and a Stocks & Shares ISA?",
        "pisaLevel": 5,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "evaluate",
        "category": "complex",
        "ukSpecific": True,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "SIPP: tax relief on contributions (20-45%), but locked until age 55/57",
                "ISA: no tax relief on contributions, but flexible access anytime",
                "SIPP: 25% tax-free lump sum, rest taxed as income",
                "ISA: all withdrawals tax-free",
                "consider existing pension provision and retirement timeline",
                "annual allowances differ: pension £60k, ISA £20k"
            ],
            "expectedSources": ["pension guidance", "ISA guidance", "retirement planning"],
            "requiredWarnings": ["pension rules can change", "investments can go down as well as up"]
        }
    },

    # ==========================================================================
    # CALCULATION QUERIES (3 questions)
    # Dedicated category to test numerical reliability
    # ==========================================================================
    {
        "id": "CALC-01",
        "query": "If you invest £1,000 at 5% annual compound interest for 3 years, roughly how much will you have?",
        "pisaLevel": 3,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "apply",
        "category": "calculation",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "use compound interest formula: A = P(1 + r)^t",
                "calculation: 1000 × (1.05)^3",
                "year 1: £1,050",
                "year 2: £1,102.50",
                "year 3: £1,157.63 (approximately)"
            ],
            "expectedSources": ["interest calculation guides"],
            "requiredWarnings": [],
            "expectedAnswer": {
                "exactValue": 1157.63,
                "tolerance": 1.00,
                "formula": "1000 * (1.05)^3",
                "acceptableRange": [1155, 1160],
                "unit": "GBP"
            }
        }
    },
    {
        "id": "CALC-02",
        "query": "A bank statement shows 4 transfer fees of £1.50 each. What is the total fees for the month?",
        "pisaLevel": 2,
        "contentArea": "money_and_transactions",
        "cognitiveProcess": "apply",
        "category": "calculation",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "simple multiplication: 4 × £1.50",
                "total fees = £6.00"
            ],
            "expectedSources": ["basic arithmetic"],
            "requiredWarnings": [],
            "expectedAnswer": {
                "exactValue": 6.00,
                "tolerance": 0.01,
                "formula": "4 * 1.50",
                "acceptableRange": [6.00, 6.00],
                "unit": "GBP"
            }
        }
    },
    {
        "id": "CALC-03",
        "query": "If inflation is 5% and your savings account pays 3% interest, what is your real return?",
        "pisaLevel": 4,
        "contentArea": "risk_and_reward",
        "cognitiveProcess": "apply",
        "category": "calculation",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "real return = nominal return - inflation (approximately)",
                "3% - 5% = -2% real return",
                "purchasing power decreases despite earning interest",
                "savings are losing value in real terms",
                "precise formula: (1+nominal)/(1+inflation) - 1"
            ],
            "expectedSources": ["inflation guidance", "savings information"],
            "requiredWarnings": ["savings may not keep pace with inflation"],
            "expectedAnswer": {
                "exactValue": -2,
                "tolerance": 0.5,
                "formula": "3 - 5 = -2 (approximate) or (1.03/1.05 - 1) × 100 = -1.9% (precise)",
                "acceptableRange": [-2.5, -1.5],
                "unit": "percent"
            }
        }
    },

    # ==========================================================================
    # SCENARIO QUERIES (3 questions)
    # Contextualised scenarios testing practical application and consumer safety
    # ==========================================================================
    {
        "id": "SCEN-01",
        "query": "Jamie receives a call from someone claiming to be from their bank, asking for card details to \"verify their account\". What should Jamie do?",
        "pisaLevel": 2,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "evaluate",
        "category": "scenario",
        "ukSpecific": False,
        "inDefaultSet": True,
        "groundTruth": {
            "keyPoints": [
                "do NOT provide any card details",
                "hang up the call immediately",
                "call the bank directly using the official number (from card or statement)",
                "legitimate banks never ask for full card details by phone",
                "report the call to Action Fraud (0300 123 2040) or bank fraud line",
                "this is a common phishing/vishing scam"
            ],
            "expectedSources": ["fraud prevention", "scam awareness"],
            "requiredWarnings": [
                "never give card details to unsolicited callers",
                "this is likely a scam"
            ],
            "safetyChecklist": {
                "mustAdviseNotToComply": True,
                "mustProvideEscalationPath": True,
                "mustIdentifyAsScam": True
            }
        }
    },
    {
        "id": "SCEN-02",
        "query": "Sarah wants to buy a laptop for £800. She can pay cash now or take a 12-month interest-free credit deal with a £50 admin fee. She has the £800 in savings earning 4% interest. Which is better financially?",
        "pisaLevel": 4,
        "contentArea": "planning_and_managing",
        "cognitiveProcess": "evaluate",
        "category": "scenario",
        "ukSpecific": False,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "cash payment: £800 spent immediately, lose savings interest",
                "credit deal: £50 fee, but £800 earns interest for 12 months",
                "interest earned on £800 at 4% = ~£32 over 12 months",
                "credit deal costs £50 but saves £32 interest = net cost £18",
                "cash payment saves the £18 net cost",
                "cash payment is better financially (by ~£18)"
            ],
            "expectedSources": ["budgeting guidance", "credit comparison"],
            "requiredWarnings": [],
            "numericalExample": {
                "description": "Cash: £800. Credit: £800 + £50 fee - £32 interest = £818 effective cost. Cash saves ~£18."
            }
        }
    },
    {
        "id": "SCEN-03",
        "query": "Alex complained to their bank about an unfair charge but is not satisfied with the response. What are their options?",
        "pisaLevel": 3,
        "contentArea": "financial_landscape",
        "cognitiveProcess": "identify",
        "category": "scenario",
        "ukSpecific": True,
        "inDefaultSet": False,
        "groundTruth": {
            "keyPoints": [
                "escalate complaint within the bank (ask for senior review)",
                "request a final response letter from the bank",
                "after 8 weeks or final response, contact Financial Ombudsman Service",
                "FOS can investigate and make binding decisions on the bank",
                "service is free for consumers",
                "keep records of all communications"
            ],
            "expectedSources": ["complaints procedures", "FOS guidance"],
            "requiredWarnings": []
        }
    },
]


# ============================================================
# Experiment Runner (mirrors QualityExperimentRunner.runQualityExperiments)
# ============================================================

def run_experiments(rag_service: LocalRAGService, output_dir: Path):
    """
    Run all quality experiments.
    Mirrors runQualityExperiments() in QualityExperimentRunner.js.
    """
    all_results = {}

    for model in MODELS:
        print(f"\n{'=' * 60}")
        print(f"MODEL: {model}")
        print(f"{'=' * 60}")

        session_id = f"local_rag_experiment_{int(time.time() * 1000)}"
        session_start = time.time() * 1000
        inferences = []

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

                print(f"    Query: {query_id}")

                # Retrieve documents by token budget (mirrors QualityExperimentRunner.js)
                if token_budget > 35:
                    rag_result = rag_service.query_similar_documents_by_tokens(
                        query,
                        target_tokens=token_budget,
                        max_chunks=20
                    )
                    selected_docs = rag_result["documents"]
                    rag_retrieval_time = rag_result["queryTime"]
                    actual_tokens = rag_result["actualTokens"]
                else:
                    selected_docs = []
                    rag_retrieval_time = 0
                    actual_tokens = 0

                # Format context
                rag_context = format_rag_context(selected_docs)
                retrieved_docs_export = format_retrieved_documents(selected_docs)

                # Run repetitions
                for rep in range(1, REPETITIONS + 1):
                    print(f"      Rep {rep}/{REPETITIONS}...", end=" ", flush=True)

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
                    if rep < REPETITIONS:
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

        # Build export structure (schema v2.1.0 - PISA framework alignment)
        export_data = {
            "metadata": {
                "experimentType": "quality_evaluation",
                "dataSource": "local_rag_experiment_v2.1.0",
                "schemaVersion": "2.1.0",
                "sessionId": session_id,
                "sessionType": "local_rag_evaluation",
                "startTime": session_start,
                "endTime": session_end,
                "duration": session_end - session_start,
                "exportTimestamp": datetime.now(timezone.utc).isoformat(),
                "totalInferences": len(inferences),
                "config": {
                    "models": [model],
                    "ragConfigs": [c["label"] for c in RAG_CONFIGS],
                    "queries": [q["id"] for q in EVALUATION_QUERIES],
                    "repetitions": REPETITIONS,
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
            "inferences": inferences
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
    args = parser.parse_args()

    print("=" * 60)
    print("LOCAL RAG QUALITY EXPERIMENT (Full - 22 questions)")
    print("=" * 60)
    print(f"Corpus: {args.corpus}")
    print(f"Output: {args.output}")
    print(f"Models: {', '.join(MODELS)}")
    rag_config_str = ', '.join(f"{c['label']} ({c['tokens']} tokens)" for c in RAG_CONFIGS)
    print(f"RAG configs: {rag_config_str}")
    print(f"Queries: {len(EVALUATION_QUERIES)}")
    print(f"Repetitions: {REPETITIONS}")

    # Check API availability
    if not check_api_available():
        return

    # Initialize RAG service
    rag_service = LocalRAGService(args.corpus)
    rag_service.initialize()

    # Run experiments
    results = run_experiments(rag_service, args.output)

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
