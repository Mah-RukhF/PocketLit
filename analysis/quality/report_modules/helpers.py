"""
Helper utilities shared across report modules.

These functions are used by multiple visualization and analysis modules
for consistent model naming, ordering, and color mapping.
"""

import pandas as pd


def get_model_key(model_name: str) -> str:
    """Map model name to visualization_config key.

    Args:
        model_name: Raw model name from data

    Returns:
        Key for looking up colors/styles in quality_config.vizconfig
    """
    name_lower = model_name.lower()
    if 'llama' in name_lower:
        return 'llama'
    elif 'qwen' in name_lower:
        return 'qwen'
    elif 'lfm2' in name_lower or 'liquid' in name_lower:
        return 'liquid'
    elif 'gemma' in name_lower and '270m' in name_lower:
        return 'gemma3_270m'
    elif 'gemma' in name_lower and 'e2b' in name_lower:
        return 'gemma3n'
    else:
        return 'gemma'  # default


def format_model_name(model_name: str) -> str:
    """Format model name for display in plots and tables.

    Args:
        model_name: Raw model name from data

    Returns:
        Human-readable formatted name
    """
    replacements = {
        'Llama-3.2-1B-Instruct': 'Llama 3.2 1B',
        'Qwen2.5-0.5B-Instruct': 'Qwen 2.5 0.5B',
        'LFM2-700M': 'LFM2 700M',
        'Gemma-3-270m-it': 'Gemma 3 270M',
        'gemma-3-270m-it': 'Gemma 3 270M',
        'Gemma-3n-E2B-it': 'Gemma 3n E2B'
    }
    return replacements.get(model_name, model_name)


def get_models_by_size(df: pd.DataFrame) -> list:
    """Get models ordered by size (smallest to largest).

    Order: Gemma 270M -> Qwen 0.5B -> LFM2 700M -> Llama 1B

    Args:
        df: DataFrame containing 'model' column

    Returns:
        List of model names ordered by parameter count
    """
    available = df['model'].unique().tolist()

    # Define size order (smallest first)
    size_order = ['Gemma-3-270m-it', 'gemma-3-270m-it', 'Qwen2.5-0.5B-Instruct', 'LFM2-700M', 'Llama-3.2-1B-Instruct']

    # Filter to available models, maintaining size order
    ordered = [m for m in size_order if m in available]

    # Add any models not in our predefined order (fallback)
    for m in available:
        if m not in ordered:
            ordered.append(m)

    return ordered


# Canonical RAG config ordering
RAG_CONFIG_ORDER = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

# Category ordering (easiest to hardest)
CATEGORY_ORDER = ['baseline', 'application', 'analysis', 'complex', 'calculation', 'scenario']

# Content area ordering
CONTENT_AREA_ORDER = ['money_and_transactions', 'planning_and_managing', 'risk_and_reward', 'financial_landscape']
CONTENT_AREA_LABELS = ['Money &\nTransactions', 'Planning &\nManaging', 'Risk &\nReward', 'Financial\nLandscape']
