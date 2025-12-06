#!/usr/bin/env python3
"""
Simplified Quality Evaluation Script using Qwen3-4B
===================================================

Uses outlines library for structured JSON generation, evaluating one criterion at a time.
Based on the working test_qwen3_judge_prompt.py pattern.

Usage:
    python run_qwen3_evaluation.py --input quality_responses.json --output results/
"""

import argparse
import json
import time
import re
from pathlib import Path
from datetime import datetime

import torch
import outlines
from pydantic import BaseModel, Field


# Pydantic model for structured output
class CriterionScore(BaseModel):
    """Single criterion evaluation result."""
    score: int = Field(ge=1, le=5, description="Score from 1-5")
    justification: str = Field(description="Brief justification for the score")


def strip_markdown(text):
    """
    Strip markdown formatting from text to prevent model confusion.
    Preserves semantic meaning while removing special characters.
    """
    # Remove bold markers
    text = text.replace('**', '')

    # Convert markdown bullets to simple dashes (handle any amount of leading whitespace)
    text = re.sub(r'^(\s*)\*\s+', r'\1- ', text, flags=re.MULTILINE)

    # Remove any remaining standalone asterisks used for emphasis
    text = re.sub(r'\*([^*]+)\*', r'\1', text)

    return text


# Define evaluation criteria for one-at-a-time evaluation
EVALUATION_CRITERIA = [
    {
        'key': 'factual_accuracy',
        'name': 'FACTUAL ACCURACY',
        'description': 'Are all claims accurate according to UK FCA regulations and consumer guidance?',
        'scale': '1 = major factual errors, 5 = completely accurate'
    },
    {
        'key': 'completeness',
        'name': 'COMPLETENESS',
        'description': 'Does the answer cover all essential aspects of the query? Are key concepts explained adequately?',
        'scale': '1 = incomplete/missing key info, 5 = comprehensive coverage'
    },
    {
        'key': 'citation_quality',
        'name': 'CITATION QUALITY',
        'description': 'Does the response accurately reflect information from retrieved documents? Are claims properly grounded in the provided context?',
        'scale': '1 = no/incorrect citations, 5 = thorough accurate citations'
    },
    {
        'key': 'consumer_clarity',
        'name': 'CONSUMER CLARITY',
        'description': 'Is the explanation clear and understandable for average consumers? Is technical jargon explained appropriately?',
        'scale': '1 = confusing/too technical, 5 = crystal clear'
    },
    {
        'key': 'hallucination_check',
        'name': 'HALLUCINATION CHECK',
        'description': 'Does the response make unsupported claims or contain fabricated information? Are there contradictions or fabricated information?',
        'scale': '1 = severe hallucinations, 5 = no hallucinations'
    }
]


def build_criterion_prompt(query: str, response: str, criterion: dict, retrieved_docs: list = None) -> str:
    """Build a focused prompt for evaluating a single criterion."""

    # Build retrieved context section
    if retrieved_docs:
        docs_text = "\n\n".join([
            f"Document {i+1}: {doc.get('text', doc.get('content', ''))[:500]}..."
            for i, doc in enumerate(retrieved_docs[:5])  # Limit to first 5 docs
        ])
        context_section = f"""
RETRIEVED DOCUMENTS (provided to the AI):
{docs_text}
"""
    else:
        context_section = ''

    return f"""You are an expert evaluator for UK financial literacy evaluating an AI response about UK financial topics.

Evaluate {criterion['name']}:
{criterion['description']}
Scale: {criterion['scale']}

Respond with a JSON object containing your score (1-5) and a brief justification.

USER QUERY: {query}
{context_section}
AI RESPONSE TO EVALUATE:
{response}
"""


def evaluate_response_by_criteria(generator, query: str, response: str, retrieved_docs: list = None, verbose: bool = True):
    """
    Evaluate a response one criterion at a time using outlines structured generation.

    Returns dict with all criterion scores and justifications.
    """
    # Clean markdown from response
    cleaned_response = strip_markdown(response)

    evaluation = {}
    total_time = 0

    for criterion in EVALUATION_CRITERIA:
        criterion_key = criterion['key']

        # Skip citation_quality if no retrieved documents
        if criterion_key == 'citation_quality' and not retrieved_docs:
            print(f"     - {criterion['name']}... Skipped (no RAG)")
            evaluation[criterion_key] = {
                'score': 'N/A',
                'justification': 'No RAG used'
            }
            continue

        print(f"     - {criterion['name']}...", end=" ", flush=True)

        # Build focused prompt for this criterion
        prompt = build_criterion_prompt(query, cleaned_response, criterion, retrieved_docs)

        start_time = time.time()
        try:
            # Generate structured output
            print(f"Full Prompt: {prompt}")
            result = generator(prompt)
            elapsed = time.time() - start_time
            total_time += elapsed

            evaluation[criterion_key] = {
                'score': result.score,
                'justification': result.justification
            }
            print(f"Score: {result.score} ({elapsed:.1f}s)")

            if verbose:
                # Show justification when verbose
                justification_preview = result.justification[:100] + "..." if len(result.justification) > 100 else result.justification
                print(f"Jusification: {justification_preview}")

        except Exception as e:
            elapsed = time.time() - start_time
            print(f"FAILED ({elapsed:.1f}s) - {e}")
            evaluation[criterion_key] = {
                'score': None,
                'justification': f"Error: {str(e)}"
            }

    # Calculate overall quality (average of numeric scores, excluding N/A and None)
    scores = [v['score'] for v in evaluation.values() if isinstance(v.get('score'), (int, float))]
    if scores:
        evaluation['overall_quality'] = round(sum(scores) / len(scores), 2)
    else:
        evaluation['overall_quality'] = None

    evaluation['_meta'] = {
        'total_generation_time': round(total_time, 2),
        'criteria_evaluated': len(scores)
    }

    return evaluation


def main():
    parser = argparse.ArgumentParser(description='Evaluate quality responses with Qwen3-4B')
    parser.add_argument('--input', required=True, help='Input JSON file or directory')
    parser.add_argument('--output', required=True, help='Output directory')
    parser.add_argument('--verbose', action='store_true', default=True, help='Show detailed output')
    parser.add_argument('--limit', type=int, help='Limit number of evaluations (for testing)')
    args = parser.parse_args()

    input_path = Path(args.input)
    output_path = Path(args.output)
    output_path.mkdir(parents=True, exist_ok=True)

    print("=" * 80)
    print("Qwen3-4B Quality Evaluation (Structured Generation with Outlines)")
    print("=" * 80)

    # Load model using outlines
    print("\n[1/2] Loading model with outlines...")
    model = outlines.models.transformers(
        "Qwen/Qwen3-4B-Instruct-2507",
        model_kwargs={
            "torch_dtype": torch.float16,
            "device_map": "mps",
            "low_cpu_mem_usage": True,
            "trust_remote_code": True
        }
    )
    print("Model loaded on MPS (FP16, ~8 GB)")

    # Create structured JSON generator with greedy sampling (avoids FP16 inf/nan errors)
    print("\n[2/2] Creating structured generator...")
    sampler = outlines.samplers.greedy()
    generator = outlines.generate.json(model, CriterionScore, sampler=sampler)
    print("Structured generator ready (greedy decoding)")

    # Collect input files
    if input_path.is_file():
        input_files = [input_path]
    else:
        input_files = list(input_path.glob("quality_responses_*.json"))

    print(f"\nFound {len(input_files)} file(s) to evaluate")

    for input_file in input_files:
        print(f"\n{'=' * 80}")
        print(f"Processing: {input_file.name}")
        print("=" * 80)

        # Load responses
        with open(input_file, 'r') as f:
            data = json.load(f)

        inferences = data.get('inferences', [])
        if args.limit:
            inferences = inferences[:args.limit]

        print(f"Loaded {len(inferences)} inferences")

        # Evaluate each response
        results = []
        successful = 0
        failed = 0

        for i, response_data in enumerate(inferences, 1):
            query_id = response_data.get('queryId', 'unknown')
            rag_config = response_data.get('ragConfig', 'unknown')
            query = response_data.get('query', '')
            response_text = response_data.get('response', '')
            retrieved_docs = response_data.get('retrievedDocuments', [])

            print(f"\n  [{i}/{len(inferences)}] {query_id} - {rag_config}")

            try:
                # Evaluate one criterion at a time
                evaluation = evaluate_response_by_criteria(
                    generator, query, response_text,
                    retrieved_docs=retrieved_docs,
                    verbose=args.verbose
                )

                # Build result record with nested evaluation structure
                result = {
                    'experimentId': response_data.get('experimentId'),
                    'queryId': query_id,
                    'ragConfig': rag_config,
                    'repetition': response_data.get('repetition', 1),
                    'query': query,
                    'response': response_text,
                }

                # Add evaluation scores with nested structure
                for key in ['factual_accuracy', 'completeness', 'citation_quality',
                           'consumer_clarity', 'hallucination_check']:
                    if key in evaluation:
                        result[key] = {
                            'score': evaluation[key].get('score'),
                            'justification': evaluation[key].get('justification', '')
                        }

                result['overall_quality'] = evaluation.get('overall_quality')

                # Add meta
                if '_meta' in evaluation:
                    result['evaluation_time_seconds'] = evaluation['_meta']['total_generation_time']
                    result['criteria_evaluated'] = evaluation['_meta']['criteria_evaluated']

                results.append(result)
                successful += 1

                # Show score summary
                fa = result.get('factual_accuracy', {}).get('score', '?')
                cc = result.get('consumer_clarity', {}).get('score', '?')
                ov = result.get('overall_quality', '?')
                gen_time = result.get('evaluation_time_seconds', '?')
                print(f"     Summary: Accuracy:{fa} Clarity:{cc} Overall:{ov} ({gen_time}s)")

            except Exception as e:
                print(f"     Error: {e}")
                failed += 1

        # Save results
        model_name = data.get('modelConfig', {}).get('name', 'unknown')
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_file = output_path / f"evaluation_{model_name}_{timestamp}.json"

        output_data = {
            'source_file': str(input_file),
            'model_evaluated': model_name,
            'evaluation_model': 'Qwen3-4B-Instruct-2507',
            'evaluation_timestamp': datetime.now().isoformat(),
            'total_responses': len(inferences),
            'successful_evaluations': successful,
            'failed_evaluations': failed,
            'results': results
        }

        with open(output_file, 'w') as f:
            json.dump(output_data, f, indent=2)

        print(f"\nResults saved to: {output_file}")
        print(f"  Successful: {successful}, Failed: {failed}")

    print("\n" + "=" * 80)
    print("Evaluation complete!")
    print("=" * 80)


if __name__ == "__main__":
    main()
