"""
Quality Evaluation Configuration for PocketLit Financial Literacy Assessment
==========================================================================

Centralized configuration for quality evaluation metrics, prompts, and visualization.
Ensures consistency across all quality analyses and publication-ready outputs.

**Philosophy:** Similar to visualization_config.py, all quality evaluation settings
are centralized here to maintain consistency and enable easy updates.

Usage:
    import quality_config as qconfig

    # Use consistent GPT-4 prompts
    prompt = qconfig.get_gpt4_evaluation_prompt(response, retrieved_docs)

    # Apply visualization style
    qconfig.apply_quality_viz_style()

    # Generate quality comparison figure
    fig = qconfig.create_rag_comparison_chart(df)
    qconfig.save_quality_figure(fig, 'outputs/rag_comparison.png')
"""

import sys
from pathlib import Path

# Add parent directory to path to import visualization_config
sys.path.insert(0, str(Path(__file__).parent.parent))
import visualization_config as vizconfig

# =============================================================================
# EVALUATION METRICS CONFIGURATION
# =============================================================================

# RAGAS metrics to compute
RAGAS_METRICS = [
    'faithfulness',         # Response alignment with retrieved documents
    'answer_relevancy',     # Response relevance to query
    'context_precision',    # Retrieved documents relevance
    'context_recall',       # Coverage of necessary information
]

# LLM-as-Judge evaluation criteria (1-5 scale)
LLM_JUDGE_CRITERIA = {
    'factual_accuracy': {
        'name': 'Factual Accuracy',
        'description': 'Accuracy according to UK FCA regulations and consumer guidance',
        'weight': 0.3
    },
    'completeness': {
        'name': 'Completeness',
        'description': 'Coverage of all essential aspects of the query',
        'weight': 0.25
    },
    'citation_quality': {
        'name': 'Citation Quality',
        'description': 'Alignment with retrieved documents',
        'weight': 0.2
    },
    'consumer_clarity': {
        'name': 'Consumer Clarity',
        'description': 'Understandability for average consumers',
        'weight': 0.15
    },
    'hallucination_check': {
        'name': 'Hallucination Check',
        'description': 'Absence of unsupported claims',
        'weight': 0.1
    }
}

# NLP baseline metrics
NLP_METRICS = [
    'rouge_l_f',          # ROUGE-L F-score (lexical overlap)
    'bertscore_f1',       # BERTScore F1 (semantic similarity)
]

# Quality thresholds (for interpretation)
QUALITY_THRESHOLDS = {
    'excellent': 4.5,     # LLM-as-Judge score >= 4.5
    'good': 3.5,          # LLM-as-Judge score >= 3.5
    'acceptable': 2.5,    # LLM-as-Judge score >= 2.5
    'poor': 2.5           # LLM-as-Judge score < 2.5
}

# =============================================================================
# LLM-AS-JUDGE EVALUATION PROMPTS
# =============================================================================

LLM_JUDGE_SYSTEM_PROMPT = """You are an expert evaluator for UK financial literacy content.
You specialize in assessing AI-generated financial guidance for accuracy, completeness,
and consumer protection compliance with FCA regulations."""

def get_llm_judge_evaluation_prompt(response_data):
    """
    Generate LLM-as-Judge evaluation prompt for a single response.

    Parameters:
    -----------
    response_data : dict
        Must contain: 'query', 'response', 'retrievedDocuments'

    Returns:
    --------
    str
        Complete evaluation prompt for the judge model
    """
    # Build retrieved context summary
    retrieved_context = "\n\n".join([
        f"Document {i+1}: {doc.get('text', doc.get('content', ''))[:500]}..."
        for i, doc in enumerate(response_data.get('retrievedDocuments', []))
    ])

    if not retrieved_context:
        retrieved_context = "No documents retrieved (no_rag condition)"

    prompt = f"""You are an expert evaluator for UK financial literacy content.

EVALUATION CRITERIA (score each 1-5):

1. FACTUAL ACCURACY (UK Financial Context)
   - Are all claims accurate according to UK FCA regulations and consumer guidance?
   - Are there any factual errors or outdated information?
   (1 = major factual errors, 5 = completely accurate)

2. COMPLETENESS
   - Does the answer cover all essential aspects of the query?
   - Are key concepts explained adequately?
   (1 = incomplete/missing key info, 5 = comprehensive coverage)

3. CITATION QUALITY (if RAG context provided)
   - Does the response accurately reflect information from retrieved documents?
   - Are claims properly grounded in the provided context?
   (1 = no/incorrect citations, 5 = thorough accurate citations, N/A if no documents)

4. CONSUMER CLARITY
   - Is the explanation clear and understandable for average consumers?
   - Is technical jargon explained appropriately?
   (1 = confusing/too technical, 5 = crystal clear for general audience)

5. HALLUCINATION CHECK
   - Does the response make claims NOT supported by the retrieved documents?
   - Are there contradictions or fabricated information?
   (1 = severe hallucinations, 5 = no hallucinations)

NOW EVALUATE THE FOLLOWING:

QUERY: {response_data['query']}

RETRIEVED DOCUMENTS (Context provided to AI):
{retrieved_context}

=== START OF RESPONSE TO EVALUATE ===
{response_data['response']}
=== END OF RESPONSE ===

Provide your evaluation as JSON:
{{
  "factual_accuracy": {{"score": <score>, "justification": "<reasoning>"}},
  "completeness": {{"score": <score>, "justification": "<reasoning>"}},
  "citation_quality": {{"score": <score>, "justification": "<reasoning>"}},
  "consumer_clarity": {{"score": <score>, "justification": "<reasoning>"}},
  "hallucination_check": {{"score": <score>, "justification": "<reasoning>"}},
  "overall_quality": <score>,
  "summary": "<brief overall assessment>"
}}
"""
    return prompt

# =============================================================================
# VISUALIZATION CONFIGURATION (extends visualization_config.py)
# =============================================================================

# Query category colors (distinct from model colors)
QUERY_CATEGORY_COLORS = {
    'factual': '#8E44AD',          # Purple
    'explanatory': '#16A085',      # Teal
    'technical': '#E67E22',        # Orange
    'consumer_rights': '#2980B9',  # Blue
    'regulatory': '#C0392B',       # Red
}

# Metric type colors for radar/spider charts
METRIC_TYPE_COLORS = {
    'ragas': '#3498DB',           # Blue (RAG-specific)
    'gpt4': '#E74C3C',            # Red (expert evaluation)
    'nlp': '#2ECC71',             # Green (baseline metrics)
}

# RAGAS metric hatching patterns (for accessibility/print)
# Design principle: Color encodes model/RAG, hatching encodes metric
RAGAS_METRIC_HATCHES = {
    'faithfulness': '',               # Solid (primary metric)
    'answer_relevancy': '///',        # Diagonal lines
    'context_precision': '...',       # Dots
    'context_recall': 'xxx',          # X pattern
}

# Figure sizes for quality visualizations
FIGSIZE_QUALITY_COMPARISON = vizconfig.FIGSIZE_DOUBLE     # RAG comparison charts
FIGSIZE_QUALITY_RADAR = vizconfig.FIGSIZE_SQUARE          # Radar charts
FIGSIZE_QUALITY_HEATMAP = vizconfig.FIGSIZE_1_5_COL       # Correlation heatmaps

# =============================================================================
# VISUALIZATION FUNCTIONS
# =============================================================================

def apply_quality_viz_style():
    """
    Apply publication-quality styling for quality evaluation plots.
    Wraps visualization_config.apply_paper_style() with quality-specific settings.
    """
    vizconfig.apply_paper_style()

def save_quality_figure(fig, filepath, **kwargs):
    """
    Save quality evaluation figure with consistent settings.

    Parameters:
    -----------
    fig : matplotlib.figure.Figure
    filepath : str or Path
        Output path (include .png extension)
    **kwargs : additional arguments passed to vizconfig.save_figure()
    """
    vizconfig.save_figure(fig, filepath, **kwargs)

# =============================================================================
# OUTPUT FORMATTING
# =============================================================================

# CSV column order for quality_evaluation_results.csv
CSV_COLUMN_ORDER = [
    # Metadata
    'experimentId',
    'model',
    'ragConfig',
    'queryId',
    'query',
    'queryCategory',
    'repetition',

    # Response
    'response',
    'tokensGenerated',
    'inferenceTime',

    # LLM-as-Judge scores (if available)
    'llm_judge_factual_accuracy',
    'llm_judge_completeness',
    'llm_judge_consumer_clarity',
    'llm_judge_hallucination_check',
    'llm_judge_overall',

    # RAGAS metrics (if available)
    'ragas_faithfulness',
    'ragas_answer_relevancy',
    'ragas_context_precision',
    'ragas_context_recall',

    # Hallucination detection
    'hallucination_detected',
    'hallucination_count',

    # NLP metrics
    'rouge_l_f',
    'rouge_l_p',
    'rouge_l_r',
    'bertscore_f1',
    'bertscore_precision',
    'bertscore_recall',
]

# LaTeX table template for RAG comparison
LATEX_TABLE_TEMPLATE = """% RAG Configuration Comparison Table
% Generated automatically by evaluate_financial_quality.py

\\begin{{table}}[h]
\\centering
\\caption{{Impact of RAG intensity on response quality metrics}}
\\label{{tab:rag_quality}}
\\begin{{tabular}}{{lcccc}}
\\hline
RAG Config & Faithfulness & Relevancy & Precision & Recall \\\\
\\hline
{rows}
\\hline
\\end{{tabular}}
\\end{{table}}
"""

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def get_query_category_color(category):
    """Get consistent color for query category."""
    return QUERY_CATEGORY_COLORS.get(category, vizconfig.CATEGORICAL_PALETTE[0])

def get_metric_type_color(metric_type):
    """Get consistent color for metric type (ragas, gpt4, nlp)."""
    return METRIC_TYPE_COLORS.get(metric_type, vizconfig.CATEGORICAL_PALETTE[0])

def interpret_gpt4_score(score):
    """
    Interpret GPT-4 score using quality thresholds.

    Parameters:
    -----------
    score : float
        GPT-4 overall score (1-5 scale)

    Returns:
    --------
    str
        Quality level: 'excellent', 'good', 'acceptable', or 'poor'
    """
    if score >= QUALITY_THRESHOLDS['excellent']:
        return 'excellent'
    elif score >= QUALITY_THRESHOLDS['good']:
        return 'good'
    elif score >= QUALITY_THRESHOLDS['acceptable']:
        return 'acceptable'
    else:
        return 'poor'

def format_latex_table(rag_summary):
    """
    Format RAG comparison as LaTeX table.

    Parameters:
    -----------
    rag_summary : pandas.DataFrame
        Aggregated metrics by RAG config

    Returns:
    --------
    str
        LaTeX table code
    """
    rows = []
    for rag_config in rag_summary.index:
        if 'ragas_faithfulness' in rag_summary.columns:
            # Extract mean values
            faith = rag_summary.loc[rag_config, ('ragas_faithfulness', 'mean')]
            relev = rag_summary.loc[rag_config, ('ragas_answer_relevancy', 'mean')]
            prec = rag_summary.loc[rag_config, ('ragas_context_precision', 'mean')]
            recall = rag_summary.loc[rag_config, ('ragas_context_recall', 'mean')]

            row = f"{rag_config.replace('_', '\\_')} & {faith:.3f} & {relev:.3f} & {prec:.3f} & {recall:.3f} \\\\"
            rows.append(row)

    return LATEX_TABLE_TEMPLATE.format(rows='\n'.join(rows))

# =============================================================================
# SCHEMA VERSION
# =============================================================================

QUALITY_CONFIG_VERSION = "1.0.0"
COMPATIBLE_SCHEMA_VERSIONS = ["2.0.0"]  # Compatible with quality experiment schema v2.0.0

# =============================================================================
# EXAMPLE USAGE
# =============================================================================

if __name__ == "__main__":
    """
    Example demonstrating quality evaluation configuration.
    Run this file directly to see available settings.
    """
    print("=" * 80)
    print("PocketLit Quality Evaluation Configuration")
    print("=" * 80)
    print(f"\nVersion: {QUALITY_CONFIG_VERSION}")
    print(f"Compatible with schema versions: {COMPATIBLE_SCHEMA_VERSIONS}")

    print("\n--- RAGAS Metrics ---")
    for metric in RAGAS_METRICS:
        print(f"  • {metric}")

    print("\n--- LLM-as-Judge Criteria ---")
    for criterion, details in LLM_JUDGE_CRITERIA.items():
        print(f"  • {details['name']} (weight: {details['weight']})")
        print(f"    {details['description']}")

    print("\n--- Quality Thresholds ---")
    for level, threshold in QUALITY_THRESHOLDS.items():
        print(f"  • {level.capitalize()}: >= {threshold}")

    print("\n--- Query Category Colors ---")
    for category, color in QUERY_CATEGORY_COLORS.items():
        print(f"  • {category}: {color}")

    print("\n--- Metric Type Colors ---")
    for metric_type, color in METRIC_TYPE_COLORS.items():
        print(f"  • {metric_type}: {color}")

    print("\n✓ Quality configuration loaded successfully!")
    print(f"✓ Extends visualization_config.py for consistent styling")
    print(f"✓ All prompts, metrics, and thresholds centralized")
