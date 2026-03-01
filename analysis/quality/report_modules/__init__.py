"""
Report modules for quality analysis.

This package provides modular components for generating quality reports:
- data_loader: Load and validate evaluation CSV files
- aggregations: Aggregate metrics by various dimensions
- statistical_analysis: Statistical hypothesis testing (ANCOVA, Tukey HSD, etc.)
- visualizations: Publication-quality visualization modules
"""

from .data_loader import load_results
from .aggregations import (
    aggregate_by_rag_config,
    aggregate_by_model,
    aggregate_by_pisa_level,
    aggregate_by_content_area,
    aggregate_by_category,
    aggregate_by_uk_specificity,
    aggregate_rag_effect_by_question,
    aggregate_variance_analysis
)
from .helpers import get_model_key, format_model_name, get_models_by_size

__all__ = [
    'load_results',
    'aggregate_by_rag_config',
    'aggregate_by_model',
    'aggregate_by_pisa_level',
    'aggregate_by_content_area',
    'aggregate_by_category',
    'aggregate_by_uk_specificity',
    'aggregate_rag_effect_by_question',
    'aggregate_variance_analysis',
    'get_model_key',
    'format_model_name',
    'get_models_by_size'
]
