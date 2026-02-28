"""
Visualization modules for quality reports.

Each module handles a specific category of visualizations:
- rag_comparison: RAG configuration comparison plots
- model_comparison: Model ranking and pairwise comparisons
- pisa_analysis: PISA-aligned analysis (levels, categories, content areas)
- distributions: Score distributions, consistency, correlations
- specialized: Numerical reliability, consumer safety
- dashboard: Executive dashboard (summary view)
"""

from . import rag_comparison
from . import model_comparison
from . import pisa_analysis
from . import distributions
from . import specialized
from . import dashboard

__all__ = [
    'rag_comparison',
    'model_comparison',
    'pisa_analysis',
    'distributions',
    'specialized',
    'dashboard'
]
