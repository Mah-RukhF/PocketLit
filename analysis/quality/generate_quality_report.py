#!/usr/bin/env python3
"""
Generate quality analysis reports and visualizations from evaluation results.
PISA-Aligned Financial Literacy Assessment

This script loads CSV results from evaluate_financial_quality.py and generates:
- Summary statistics by RAG configuration and model
- PISA-aligned analysis (by level, content area, cognitive process)
- Numerical reliability analysis for calculation queries
- Consumer safety analysis for scenario queries
- Statistical hypothesis testing (ANCOVA, Tukey HSD, effect sizes)
- Publication-quality visualizations
- Aggregated reports

Framework: OECD PISA 2018 Financial Literacy Assessment

Usage:
    python generate_quality_report.py --input quality_evaluation_results.csv --output reports/

This is the "cheap" counterpart to evaluate_financial_quality.py - no API calls,
just local processing for iterating on visualizations and reports.
"""

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

# Import quality config for styling (PRESERVED)
import quality_config as qconfig

# Import modular components
from report_modules.data_loader import load_results
from report_modules.aggregations import (
    aggregate_by_rag_config,
    aggregate_by_model,
    aggregate_by_pisa_level,
    aggregate_by_content_area,
    aggregate_by_category
)
from report_modules.statistical_analysis import run_full_analysis
from report_modules.helpers import get_models_by_size

# Import visualization modules
from report_modules.visualizations import rag_comparison
from report_modules.visualizations import model_comparison
from report_modules.visualizations import pisa_analysis
from report_modules.visualizations import distributions
from report_modules.visualizations import specialized
from report_modules.visualizations import dashboard


class QualityReportGenerator:
    """Generate reports and visualizations from quality evaluation results."""

    def __init__(self, generate_dashboard: bool = False):
        self.generate_dashboard = generate_dashboard

    def generate_report(self, df: pd.DataFrame, output_dir: str):
        """Generate all outputs: summaries, visualizations, statistical analysis."""
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)

        print(f"\n  Generating outputs in: {output_dir}")

        # 1. Aggregate by RAG config
        rag_summary = aggregate_by_rag_config(df)
        rag_summary_path = output_path / 'rag_config_summary.csv'
        rag_summary.to_csv(rag_summary_path)
        print(f"  Saved RAG config summary: {rag_summary_path}")

        # 2. Aggregate by model
        model_summary = aggregate_by_model(df)
        model_summary_path = output_path / 'model_summary.csv'
        model_summary.to_csv(model_summary_path)
        print(f"  Saved model summary: {model_summary_path}")

        # 3. PISA-aligned aggregations
        pisa_level_summary = aggregate_by_pisa_level(df)
        if not pisa_level_summary.empty:
            pisa_level_path = output_path / 'pisa_level_summary.csv'
            pisa_level_summary.to_csv(pisa_level_path)
            print(f"  Saved PISA level summary: {pisa_level_path}")

        content_area_summary = aggregate_by_content_area(df)
        if not content_area_summary.empty:
            content_area_path = output_path / 'content_area_summary.csv'
            content_area_summary.to_csv(content_area_path)
            print(f"  Saved content area summary: {content_area_path}")

        category_summary = aggregate_by_category(df)
        if not category_summary.empty:
            category_path = output_path / 'category_summary.csv'
            category_summary.to_csv(category_path)
            print(f"  Saved category summary: {category_path}")

        # 4. Generate visualizations
        figures_path = output_path / 'figures'
        figures_path.mkdir(exist_ok=True)
        self.generate_visualizations(df, rag_summary, figures_path, self.generate_dashboard)
        print(f"  Saved visualizations: {figures_path}")

        # 5. Run statistical analysis
        stats_path = output_path / 'statistics'
        stats_path.mkdir(exist_ok=True)
        run_full_analysis(df, stats_path, verbose=True)
        print(f"  Saved statistical analysis: {stats_path}")

        print("\n  Report generation complete!")

    def generate_visualizations(self, df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path,
                                   generate_dashboard: bool = False):
        """Generate publication-quality visualizations."""
        # Apply quality visualization style
        qconfig.apply_quality_viz_style()

        print("  Generating visualizations...")

        # Detect if multi-model dataset
        num_models = df['model'].nunique()
        is_multi_model = num_models > 1

        if is_multi_model:
            print(f"    Multi-model dataset detected ({num_models} models)")

        # ========== MODEL COMPARISON PLOTS ==========

        # 1. Model Ranking (multi-model only)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            model_comparison.plot_model_ranking(df, output_path)

        # 1b. RAGAS Model Ranking (multi-model only)
        if is_multi_model and 'ragas_faithfulness' in df.columns:
            model_comparison.plot_model_ranking_ragas(df, output_path)

        # ========== RAG COMPARISON PLOTS ==========

        # 2. RAG Comparison - LLM-as-Judge Scores
        if 'llm_judge_overall' in df.columns and not df['llm_judge_overall'].isna().all():
            if is_multi_model:
                rag_comparison.plot_rag_comparison_llm_judge_multimodel(df, output_path)
            else:
                rag_comparison.plot_rag_comparison_llm_judge(df, rag_summary, output_path)

        # 3. RAG Comparison - RAGAS Metrics
        if 'ragas_faithfulness' in df.columns and not df['ragas_faithfulness'].isna().all():
            if is_multi_model:
                rag_comparison.plot_rag_comparison_ragas_multimodel(df, output_path)
            else:
                rag_comparison.plot_rag_comparison_ragas(df, rag_summary, output_path)

        # 4. Hallucination Rates
        if 'hallucination_detected' in df.columns:
            if is_multi_model:
                rag_comparison.plot_hallucination_rates_multimodel(df, output_path)
            else:
                rag_comparison.plot_hallucination_rates(df, output_path)

        # 5. Query Category Performance Heatmap (single model only for clarity)
        if 'queryCategory' in df.columns and 'llm_judge_overall' in df.columns and not is_multi_model:
            pisa_analysis.plot_query_category_heatmap(df, output_path)

        # ========== DISTRIBUTION PLOTS ==========

        # 6. Score Distribution Box Plots (shows full distribution, not just mean±std)
        if 'llm_judge_overall' in df.columns and not df['llm_judge_overall'].isna().all():
            distributions.plot_score_distributions(df, output_path, is_multi_model)

        # 7. Response Consistency Analysis (coefficient of variation heatmap)
        if 'llm_judge_overall' in df.columns and df.groupby(['model', 'ragConfig']).size().min() >= 2:
            distributions.plot_consistency_analysis(df, output_path)

        # 8. LLM-Judge vs RAGAS Correlation (validation that metrics agree)
        if 'llm_judge_overall' in df.columns and 'ragas_faithfulness' in df.columns:
            distributions.plot_metric_correlation(df, output_path)

        # ========== MODEL ANALYSIS PLOTS ==========

        # 9. RAG Benefit Analysis (how much does RAG help each model?)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            rag_comparison.plot_rag_benefit_analysis(df, output_path)

        # 10. Quality-Consistency Tradeoff (which configs give high quality AND reliability?)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            model_comparison.plot_quality_consistency_tradeoff(df, output_path)

        # 11. Statistical Significance Matrix (pairwise model comparisons)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            model_comparison.plot_statistical_significance_matrix(df, output_path)

        # ========== PISA-ALIGNED VISUALIZATIONS ==========

        # 12. PISA Level Performance Heatmap
        if 'pisaLevel' in df.columns and df['pisaLevel'].notna().any():
            pisa_analysis.plot_pisa_level_heatmap(df, output_path, is_multi_model)

        # 12b. PISA Difficulty × RAG Scaling
        if 'pisaLevel' in df.columns and df['pisaLevel'].notna().any() and 'llm_judge_overall' in df.columns:
            pisa_analysis.plot_pisa_difficulty_rag_scaling(df, output_path, is_multi_model)

        # 13. Category Performance Comparison
        if 'category' in df.columns and df['category'].notna().any():
            pisa_analysis.plot_category_performance(df, output_path, is_multi_model)

        # 14. Numerical Reliability Analysis
        if 'numerical_reliability_score' in df.columns and df['numerical_reliability_score'].notna().any():
            specialized.plot_numerical_reliability(df, output_path, is_multi_model)

        # 15. Consumer Safety Analysis
        if 'consumer_safety_score' in df.columns and df['consumer_safety_score'].notna().any():
            specialized.plot_consumer_safety(df, output_path, is_multi_model)

        # 15b. Safety Failure Concentration Heatmap
        if 'llm_judge_consumer_safety' in df.columns and df['llm_judge_consumer_safety'].notna().any():
            specialized.plot_safety_failure_concentration(df, output_path, is_multi_model)

        # 16. PISA Content Area Performance
        if 'contentArea' in df.columns and df['contentArea'].notna().any():
            pisa_analysis.plot_content_area_performance(df, output_path, is_multi_model)

        # ========== NEW INTEGRATED VISUALIZATIONS ==========

        # 17. Faithfulness-Safety Paradox Analysis
        if 'ragas_faithfulness' in df.columns and 'llm_judge_consumer_safety' in df.columns:
            specialized.plot_faithfulness_safety_paradox(df, output_path, is_multi_model)

        # 17b. Conditional Faithfulness Effect
        if ('ragas_faithfulness' in df.columns and 'ragas_context_precision' in df.columns
                and 'llm_judge_overall' in df.columns):
            specialized.plot_conditional_faithfulness(df, output_path, is_multi_model)

        # 18. UK vs General RAG Effect
        if 'ukSpecific' in df.columns:
            pisa_analysis.plot_uk_vs_general_rag(df, output_path, is_multi_model)

        # 19. Question-Level RAG Effect Heatmap
        if 'queryId' in df.columns and 'llm_judge_overall' in df.columns:
            rag_comparison.plot_question_rag_heatmap(df, output_path, is_multi_model)

        # 20. Variance Comparison (multi-model only)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            distributions.plot_variance_comparison(df, output_path, is_multi_model)

        # 21. Model Size vs RAG Optimal Context (multi-model only)
        if is_multi_model:
            model_comparison.plot_model_size_vs_rag(df, output_path)

        # ========== EXECUTIVE DASHBOARD (optional) ==========

        # 22. Executive Dashboard (only if --dashboard flag)
        if generate_dashboard:
            print("    Generating executive dashboard...")
            dashboard.plot_executive_dashboard(df, output_path)

        print("    Visualizations complete")


def main():
    parser = argparse.ArgumentParser(
        description='Generate quality reports and visualizations from evaluation results (no API calls)'
    )
    parser.add_argument(
        '--input',
        type=str,
        required=True,
        help='Path to quality_evaluation_results.csv file'
    )
    parser.add_argument(
        '--output',
        type=str,
        default=None,
        help='Output directory for reports (default: same directory as input)'
    )
    parser.add_argument(
        '--dashboard',
        action='store_true',
        help='Generate executive dashboard (comprehensive single-page summary)'
    )

    args = parser.parse_args()

    # Default output to same directory as input
    if args.output is None:
        args.output = str(Path(args.input).parent)

    print("=" * 80)
    print("GENERATING QUALITY REPORT")
    print("=" * 80)
    print(f"  Input: {args.input}")
    print(f"  Output: {args.output}")
    if args.dashboard:
        print("  Dashboard: ENABLED")
    print("=" * 80)

    generator = QualityReportGenerator(generate_dashboard=args.dashboard)

    # Load results
    print(f"\n  Loading evaluation results...")
    df = load_results(args.input)

    # Generate report
    generator.generate_report(df, args.output)

    print("\n" + "=" * 80)
    print("REPORT GENERATION COMPLETE")
    print("=" * 80)
    print(f"\nOutputs saved to: {args.output}/")
    print("\nGenerated files:")
    print("  - rag_config_summary.csv - Aggregated by RAG configuration")
    print("  - model_summary.csv - Aggregated by model")
    print("  - figures/*.png - Publication-quality visualizations (500 DPI)")
    print("  - statistics/ - Statistical analysis results")


if __name__ == '__main__':
    main()
