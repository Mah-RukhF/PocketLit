"""
PocketLit RAG Analysis - Configuration and Utilities
=================================================
Shared configuration, constants, and helper functions for all analysis scripts.
"""

import pandas as pd
import numpy as np
from pathlib import Path

# =============================================================================
# PATHS
# =============================================================================
PACKAGE_ROOT = Path(__file__).parent.parent
DATA_PATH = PACKAGE_ROOT.parent / "results" / "quality_evaluation_results.csv"
TABLES_OUTPUT = PACKAGE_ROOT / "outputs" / "tables"
VIZ_OUTPUT = PACKAGE_ROOT / "outputs" / "visualizations"

# Create output directories if they don't exist
TABLES_OUTPUT.mkdir(parents=True, exist_ok=True)
VIZ_OUTPUT.mkdir(parents=True, exist_ok=True)

# =============================================================================
# CONSTANTS
# =============================================================================
MODELS = ['Gemma-3-270m-it', 'Qwen2.5-0.5B-Instruct', 'LFM2-700M', 'Llama-3.2-1B-Instruct']
MODEL_SHORT = {'Gemma-3-270m-it': 'Gemma', 'Qwen2.5-0.5B-Instruct': 'Qwen', 'LFM2-700M': 'Liquid', 'Llama-3.2-1B-Instruct': 'Llama'}
MODEL_PARAMS = {'Gemma-3-270m-it': '270M', 'Qwen2.5-0.5B-Instruct': '500M', 'LFM2-700M': '700M', 'Llama-3.2-1B-Instruct': '1B'}

RAG_CONFIGS = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
RAG_SHORT = {'no_rag': 'None', 'light_rag': 'Light', 'medium_rag': 'Medium', 'heavy_rag': 'Heavy'}

LLM_JUDGE_METRICS = [
    'llm_judge_overall',
    'llm_judge_consumer_safety', 
    'llm_judge_factual_accuracy',
    'llm_judge_completeness',
    'llm_judge_consumer_clarity',
    'llm_judge_hallucination_check'
]

RAGAS_METRICS = [
    'ragas_faithfulness',
    'ragas_answer_relevancy', 
    'ragas_context_precision',
    'ragas_context_recall'
]

# Color schemes
COLORS_MODEL = {
    'Gemma-3-270m-it': '#E74C3C',
    'Qwen2.5-0.5B-Instruct': '#F39C12',
    'LFM2-700M': '#8E44AD',
    'Llama-3.2-1B-Instruct': '#27AE60',
    'Gemma': '#E74C3C',
    'Qwen': '#F39C12',
    'Liquid': '#8E44AD',
    'Llama': '#27AE60'
}

COLORS_RAG = {
    'no_rag': '#95A5A6',
    'light_rag': '#3498DB',
    'medium_rag': '#9B59B6',
    'heavy_rag': '#1ABC9C'
}

# =============================================================================
# DATA LOADING
# =============================================================================
def load_data(path=None):
    """Load the evaluation results CSV."""
    if path is None:
        path = DATA_PATH
    df = pd.read_csv(path)
    return df

# =============================================================================
# HELPER FUNCTIONS
# =============================================================================
def get_model_short(model):
    """Get short name for model."""
    return MODEL_SHORT.get(model, model)

def get_rag_short(rag):
    """Get short name for RAG config."""
    return RAG_SHORT.get(rag, rag)

def calculate_rag_effect(df, model, metric='llm_judge_overall'):
    """Calculate RAG effect (best_rag - no_rag) for a model."""
    model_data = df[df['model'] == model]
    baseline = model_data[model_data['ragConfig'] == 'no_rag'][metric].mean()
    effects = {}
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        rag_score = model_data[model_data['ragConfig'] == rag][metric].mean()
        effects[rag] = rag_score - baseline
    return effects

def calculate_best_rag_effect(df, model, metric='llm_judge_overall'):
    """Calculate best RAG improvement for a model."""
    effects = calculate_rag_effect(df, model, metric)
    best_rag = max(effects, key=effects.get)
    return best_rag, effects[best_rag]

if __name__ == "__main__":
    print("PocketLit Analysis Configuration")
    print(f"Data path: {DATA_PATH}")
    print(f"Tables output: {TABLES_OUTPUT}")
    print(f"Visualizations output: {VIZ_OUTPUT}")
