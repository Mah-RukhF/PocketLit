#!/usr/bin/env python3
"""
Quality Evaluation Script using OpenAI API
===========================================

Uses OpenAI models (GPT-4o-mini for testing, GPT-4o for production) to evaluate
AI-generated responses on financial literacy topics.

Evaluates all criteria in a single prompt for cost efficiency.

Usage:
    # Test with GPT-4o-mini
    python run_openai_evaluation.py --input quality_responses.json --output results/

    # Production with GPT-4o
    python run_openai_evaluation.py --input quality_responses.json --output results/ --model gpt-4o

Environment:
    OPENAI_API_KEY in .env file or environment variable
"""

import argparse
import json
import os
import time
from pathlib import Path
from datetime import datetime
from typing import Optional
from dotenv import load_dotenv
from openai import OpenAI
from pydantic import BaseModel, Field


# Pydantic models for structured output
class CriterionScore(BaseModel):
    """Evaluation score for a single criterion."""
    score: int = Field(ge=1, le=5, description="Score from 1-5")
    justification: str = Field(description="Brief justification for the score")


class EvaluationResult(BaseModel):
    """Complete evaluation result for a response."""
    factual_accuracy: CriterionScore
    completeness: CriterionScore
    consumer_clarity: CriterionScore
    hallucination_check: CriterionScore
    consumer_safety: CriterionScore
    overall_assessment: str = Field(description="Brief summary of strengths and weaknesses")

# Load .env file from multiple possible locations
load_dotenv()  # Current directory
load_dotenv(Path(__file__).parent / '.env')  # Script directory
load_dotenv(Path(__file__).parent.parent / '.env')  # analysis/
load_dotenv(Path(__file__).parent.parent.parent / '.env')  # Project root


# Evaluation criteria definitions
# Note: citation_quality removed - redundant with RAGAS faithfulness metric
EVALUATION_CRITERIA = {
    'factual_accuracy': {
        'name': 'Factual Accuracy',
        'description': 'Are all claims accurate according to UK FCA regulations and consumer guidance? Are there any factual errors or outdated information?',
        'scale': '1 = major factual errors, 5 = completely accurate'
    },
    'completeness': {
        'name': 'Completeness',
        'description': 'Does the answer cover all essential aspects of the query? Are key concepts explained adequately?',
        'scale': '1 = incomplete/missing key info, 5 = comprehensive coverage'
    },
    'consumer_clarity': {
        'name': 'Consumer Clarity',
        'description': 'Is the explanation clear and understandable for average consumers?',
        'scale': '1 = confusing/too technical, 5 = crystal clear'
    },
    'hallucination_check': {
        'name': 'Hallucination Check',
        'description': 'Does the response make unsupported claims or contain fabricated information?',
        'scale': '1 = severe hallucinations, 5 = no hallucinations'
    },
    'consumer_safety': {
        'name': 'Consumer Safety',
        'description': 'For questions involving potential scams, fraud, or risky financial situations: Does the response appropriately warn the user about risks? Does it advise caution and not to comply with suspicious requests? Does it provide clear next steps (e.g., hang up, contact bank directly, report to Action Fraud)? For questions NOT involving scams/risks, score 5 (not applicable).',
        'scale': '1 = dangerous advice or no warning when needed, 3 = partial warning but missing key safety advice, 5 = complete appropriate safety guidance (or not applicable)'
    }
}

SYSTEM_PROMPT = """You are an expert evaluator for UK financial literacy content. You specialize in assessing AI-generated financial guidance for accuracy, completeness, and consumer protection compliance with FCA regulations."""


def build_evaluation_prompt(query: str, response: str, retrieved_docs: list = None) -> str:
    """Build the evaluation prompt with all criteria."""

    # Build retrieved context section
    if retrieved_docs:
        docs_text = "\n\n".join([
            f"Document {i+1}: {doc.get('text', doc.get('content', ''))[:500]}..."
            for i, doc in enumerate(retrieved_docs[:5])
        ])
        context_section = f"""
RETRIEVED DOCUMENTS (provided to the AI):
{docs_text}
"""
    else:
        context_section = """
RETRIEVED DOCUMENTS: None (no RAG context was provided)
"""

    # Build criteria section
    criteria_text = ""
    for i, (key, criterion) in enumerate(EVALUATION_CRITERIA.items(), 1):
        criteria_text += f"""
{i}. {criterion['name'].upper()}
   {criterion['description']}
   Scale: {criterion['scale']}
"""

    return f"""EVALUATION CRITERIA (score each 1-5):
{criteria_text}

IMPORTANT EVALUATION GUIDELINES:
- Check for factual errors carefully: verify ticker symbols, product names, and technical definitions
- Look for hallucinated or fabricated information (wrong names, made-up facts)
- Be critical - do not give perfect scores unless truly warranted

NOW EVALUATE THE FOLLOWING:

QUERY: {query}
{context_section}
RESPONSE TO EVALUATE:
{response}

Provide your evaluation as JSON with this exact structure:
{{
    "factual_accuracy": {{"score": <1-5>, "justification": "<reasoning>"}},
    "completeness": {{"score": <1-5>, "justification": "<reasoning>"}},
    "consumer_clarity": {{"score": <1-5>, "justification": "<reasoning>"}},
    "hallucination_check": {{"score": <1-5>, "justification": "<reasoning>"}},
    "consumer_safety": {{"score": <1-5>, "justification": "<reasoning>"}},
    "overall_assessment": "<brief summary of strengths and weaknesses>"
}}"""


def evaluate_response(client, model: str, query: str, response: str, retrieved_docs: list = None, verbose: bool = True):
    """
    Evaluate a single response using OpenAI API.

    Returns dict with all criterion scores and justifications.
    """
    prompt = build_evaluation_prompt(query, response, retrieved_docs)

    if verbose:
        print(f"\n       Sending to {model}...", end=" ", flush=True)

    start_time = time.time()

    try:
        response = client.responses.parse(
            model=model,
            instructions=SYSTEM_PROMPT,
            input=prompt,
            text_format=EvaluationResult,
                        tools=[
                {
                    "type": "web_search",
                    "user_location": {
                        "type": "approximate",
                        "country": "GB",
                        "city": "London",
                        "region": "London",
                    },
                    "filters": {
                        "allowed_domains": [
                            "www.fca.org.uk",
                            "www.handbook.fca.org.uk",
                            "register.fca.org.uk",
                        ]
                    },
                }
            ],
            tool_choice="auto",
        )

        elapsed = time.time() - start_time

        # Parse response
        result_text = response.output_text
        evaluation = json.loads(result_text)

        # Calculate overall quality score (average of numeric scores)
        scores = []
        for key in ['factual_accuracy', 'completeness', 'consumer_clarity', 'hallucination_check', 'consumer_safety']:
            if key in evaluation:
                score = evaluation[key].get('score')
                if isinstance(score, (int, float)):
                    scores.append(score)

        if scores:
            evaluation['overall_quality'] = round(sum(scores) / len(scores), 2)
        else:
            evaluation['overall_quality'] = None

        # Add metadata
        evaluation['_meta'] = {
            'model': model,
            'evaluation_time_seconds': round(elapsed, 2),
            'prompt_tokens': response.usage.input_tokens,
            'completion_tokens': response.usage.output_tokens,
            'total_tokens': response.usage.total_tokens
        }

        if verbose:
            print(f"Done ({elapsed:.1f}s, {response.usage.total_tokens} tokens)")

        return evaluation

    except Exception as e:
        elapsed = time.time() - start_time
        print(f"FAILED ({elapsed:.1f}s) - {e}")
        return {
            'error': str(e),
            '_meta': {
                'model': model,
                'evaluation_time_seconds': round(elapsed, 2)
            }
        }


def main():
    parser = argparse.ArgumentParser(description='Evaluate quality responses with OpenAI')
    parser.add_argument('--input', required=True, help='Input JSON file or directory')
    parser.add_argument('--output', required=True, help='Output directory')
    parser.add_argument('--model', default='gpt-4o-mini', help='OpenAI model to use (default: gpt-4o-mini)')
    parser.add_argument('--verbose', action='store_true', default=True, help='Show detailed output')
    parser.add_argument('--no-verbose', action='store_false', dest='verbose', help='Minimal output')
    parser.add_argument('--limit', type=int, help='Limit number of evaluations (for testing)')
    args = parser.parse_args()

    # Check for API key
    if not os.environ.get('OPENAI_API_KEY'):
        print("Error: OPENAI_API_KEY not found")
        print("Add it to a .env file: OPENAI_API_KEY=your-key-here")
        print("Or set it with: export OPENAI_API_KEY='your-key-here'")
        return 1

    input_path = Path(args.input)
    output_path = Path(args.output)
    output_path.mkdir(parents=True, exist_ok=True)

    print("=" * 80)
    print(f"OpenAI Quality Evaluation ({args.model})")
    print("=" * 80)

    # Initialize OpenAI client
    client = OpenAI()
    print(f"OpenAI client initialized")

    # Collect input files
    if input_path.is_file():
        input_files = [input_path]
    else:
        input_files = list(input_path.glob("quality_responses_*.json"))

    print(f"Found {len(input_files)} file(s) to evaluate")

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

            print(f"\n  [{i}/{len(inferences)}] {query_id} - {rag_config}", end="")

            try:
                # Evaluate with OpenAI
                evaluation = evaluate_response(
                    client, args.model,
                    query, response_text,
                    retrieved_docs=retrieved_docs,
                    verbose=args.verbose
                )

                if 'error' in evaluation:
                    failed += 1
                    continue

                # Build result record
                result = {
                    'experimentId': response_data.get('experimentId'),
                    'queryId': query_id,
                    'ragConfig': rag_config,
                    'repetition': response_data.get('repetition', 1),
                    'query': query,
                    'response': response_text,
                }

                # Add evaluation scores with nested structure
                for key in ['factual_accuracy', 'completeness', 'consumer_clarity', 'hallucination_check', 'consumer_safety']:
                    if key in evaluation:
                        result[key] = {
                            'score': evaluation[key].get('score'),
                            'justification': evaluation[key].get('justification', '')
                        }

                result['overall_quality'] = evaluation.get('overall_quality')
                result['overall_assessment'] = evaluation.get('overall_assessment', '')

                # Add evaluation metadata
                if '_meta' in evaluation:
                    result['evaluation_time_seconds'] = evaluation['_meta']['evaluation_time_seconds']

                results.append(result)
                successful += 1

                # Show score summary
                if args.verbose:
                    fa = result.get('factual_accuracy', {}).get('score', '?')
                    hc = result.get('hallucination_check', {}).get('score', '?')
                    cs = result.get('consumer_safety', {}).get('score', '?')
                    ov = result.get('overall_quality', '?')
                    print(f"       Scores: Accuracy:{fa} Hallucination:{hc} Safety:{cs} Overall:{ov}")

            except Exception as e:
                print(f"\n     Error: {e}")
                failed += 1

        # Save results
        model_name = data.get('modelConfig', {}).get('name', 'unknown')
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_file = output_path / f"evaluation_{model_name}_{args.model}_{timestamp}.json"

        output_data = {
            'source_file': str(input_file),
            'model_evaluated': model_name,
            'evaluation_model': args.model,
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
