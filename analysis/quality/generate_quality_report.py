#!/usr/bin/env python3
"""
Generate quality analysis reports and visualizations from evaluation results.

This script loads CSV results from evaluate_financial_quality.py and generates:
- Summary statistics by RAG configuration and model
- Publication-quality visualizations
- Aggregated reports

Usage:
    python generate_quality_report.py --input quality_evaluation_results.csv --output reports/

This is the "cheap" counterpart to evaluate_financial_quality.py - no API calls,
just local processing for iterating on visualizations and reports.
"""

import argparse
import pandas as pd
import numpy as np
from pathlib import Path

import quality_config as qconfig


class QualityReportGenerator:
    """Generate reports and visualizations from quality evaluation results."""

    def __init__(self):
        pass

    def load_results(self, input_path: str) -> pd.DataFrame:
        """Load evaluation results from CSV file."""
        path = Path(input_path)

        if not path.exists():
            raise FileNotFoundError(f"Results file not found: {input_path}")

        if path.suffix != '.csv':
            raise ValueError(f"Expected CSV file, got: {path.suffix}")

        df = pd.read_csv(path)
        print(f"  Loaded {len(df)} evaluated responses")
        print(f"  Models: {df['model'].nunique()} ({', '.join(df['model'].unique())})")
        print(f"  RAG configs: {df['ragConfig'].nunique()} ({', '.join(df['ragConfig'].unique())})")

        return df

    def generate_report(self, df: pd.DataFrame, output_dir: str):
        """Generate all outputs: summaries, visualizations."""
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)

        print(f"\n  Generating outputs in: {output_dir}")

        # 1. Aggregate by RAG config
        rag_summary = self.aggregate_by_rag_config(df)
        rag_summary_path = output_path / 'rag_config_summary.csv'
        rag_summary.to_csv(rag_summary_path)
        print(f"  Saved RAG config summary: {rag_summary_path}")

        # 2. Aggregate by model
        model_summary = self.aggregate_by_model(df)
        model_summary_path = output_path / 'model_summary.csv'
        model_summary.to_csv(model_summary_path)
        print(f"  Saved model summary: {model_summary_path}")

        # 3. Generate visualizations
        figures_path = output_path / 'figures'
        figures_path.mkdir(exist_ok=True)
        self.generate_visualizations(df, rag_summary, figures_path)
        print(f"  Saved visualizations: {figures_path}")

        print("\n  Report generation complete!")

    def aggregate_by_rag_config(self, df: pd.DataFrame) -> pd.DataFrame:
        """Aggregate metrics by RAG configuration."""
        metric_cols = [col for col in df.columns if any(x in col for x in [
            'llm_judge_', 'ragas_'
        ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

        if not metric_cols:
            print("  No numeric metrics found for aggregation")
            return pd.DataFrame()

        agg_dict = {col: ['mean', 'std'] for col in metric_cols}
        summary = df.groupby('ragConfig').agg(agg_dict)

        return summary

    def aggregate_by_model(self, df: pd.DataFrame) -> pd.DataFrame:
        """Aggregate metrics by model."""
        metric_cols = [col for col in df.columns if any(x in col for x in [
            'llm_judge_', 'ragas_'
        ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

        if not metric_cols:
            return pd.DataFrame()

        agg_dict = {col: ['mean', 'std'] for col in metric_cols}
        summary = df.groupby('model').agg(agg_dict)

        return summary

    def generate_visualizations(self, df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path):
        """Generate publication-quality visualizations."""
        import matplotlib.pyplot as plt

        # Apply quality visualization style
        qconfig.apply_quality_viz_style()

        print("  Generating visualizations...")

        # Detect if multi-model dataset
        num_models = df['model'].nunique()
        is_multi_model = num_models > 1

        if is_multi_model:
            print(f"    Multi-model dataset detected ({num_models} models)")

        # 1. Model Ranking (multi-model only)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            self._plot_model_ranking(df, output_path)

        # 1b. RAGAS Model Ranking (multi-model only)
        if is_multi_model and 'ragas_faithfulness' in df.columns:
            self._plot_model_ranking_ragas(df, output_path)

        # 2. RAG Comparison - LLM-as-Judge Scores
        if 'llm_judge_overall' in df.columns and not df['llm_judge_overall'].isna().all():
            if is_multi_model:
                self._plot_rag_comparison_llm_judge_multimodel(df, output_path)
            else:
                self._plot_rag_comparison_llm_judge(df, rag_summary, output_path)

        # 3. RAG Comparison - RAGAS Metrics
        if 'ragas_faithfulness' in df.columns and not df['ragas_faithfulness'].isna().all():
            if is_multi_model:
                self._plot_rag_comparison_ragas_multimodel(df, output_path)
            else:
                self._plot_rag_comparison_ragas(df, rag_summary, output_path)

        # 4. Hallucination Rates
        if 'hallucination_detected' in df.columns:
            if is_multi_model:
                self._plot_hallucination_rates_multimodel(df, output_path)
            else:
                self._plot_hallucination_rates(df, output_path)

        # 5. Query Category Performance Heatmap (single model only for clarity)
        if 'queryCategory' in df.columns and 'llm_judge_overall' in df.columns and not is_multi_model:
            self._plot_query_category_heatmap(df, output_path)

        # 6. Score Distribution Box Plots (shows full distribution, not just mean±std)
        if 'llm_judge_overall' in df.columns and not df['llm_judge_overall'].isna().all():
            self._plot_score_distributions(df, output_path, is_multi_model)

        # 7. Response Consistency Analysis (coefficient of variation heatmap)
        if 'llm_judge_overall' in df.columns and df.groupby(['model', 'ragConfig']).size().min() >= 2:
            self._plot_consistency_analysis(df, output_path)

        # 8. LLM-Judge vs RAGAS Correlation (validation that metrics agree)
        if 'llm_judge_overall' in df.columns and 'ragas_faithfulness' in df.columns:
            self._plot_metric_correlation(df, output_path)

        # 9. RAG Benefit Analysis (how much does RAG help each model?)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            self._plot_rag_benefit_analysis(df, output_path)

        # 10. Quality-Consistency Tradeoff (which configs give high quality AND reliability?)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            self._plot_quality_consistency_tradeoff(df, output_path)

        # 11. Statistical Significance Matrix (pairwise model comparisons)
        if is_multi_model and 'llm_judge_overall' in df.columns:
            self._plot_statistical_significance_matrix(df, output_path)

        print("    Visualizations complete")

    def _plot_rag_comparison_llm_judge(self, df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path):
        """Generate bar chart comparing LLM-as-Judge scores across RAG configs."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Get model for color scheme (single-model case)
        model_name = df['model'].iloc[0] if 'model' in df.columns else 'gemma'
        model_key = self._get_model_key(model_name)
        rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

        # Extract LLM-as-Judge metrics - use canonical order (not alphabetical)
        canonical_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        rag_configs = [r for r in canonical_order if r in rag_summary.index]
        judge_overall = [rag_summary.loc[rag, ('llm_judge_overall', 'mean')] for rag in rag_configs]
        judge_overall_std = [rag_summary.loc[rag, ('llm_judge_overall', 'std')] for rag in rag_configs]

        # Get colors from model's RAG scheme
        colors = [rag_scheme.get(rag, rag_scheme.get('no_rag', {})).get('color', '#95A5A6') for rag in rag_configs]

        x = range(len(rag_configs))
        ax.bar(x, judge_overall, yerr=judge_overall_std, capsize=5, color=colors, edgecolor='black', linewidth=0.5)

        ax.set_xticks(x)
        ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
        ax.set_ylabel('LLM-as-Judge Score (1-5)')
        ax.set_title(f'Quality Assessment by RAG Configuration ({self._format_model_name(model_name)})')
        ax.set_ylim(0, 5)

        qconfig.save_quality_figure(fig, output_path / 'rag_comparison_llm_judge.png')
        plt.close(fig)

    def _plot_rag_comparison_ragas(self, df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path):
        """Generate grouped bar chart comparing RAGAS metrics across RAG configs."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Get model for color scheme (single-model case)
        model_name = df['model'].iloc[0] if 'model' in df.columns else 'gemma'
        model_key = self._get_model_key(model_name)
        rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

        # Extract RAGAS metrics - use canonical order (not alphabetical)
        canonical_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        rag_configs = [r for r in canonical_order if r in rag_summary.index]
        metrics = ['faithfulness', 'answer_relevancy', 'context_precision', 'context_recall']
        metric_labels = ['Faithfulness', 'Relevancy', 'Precision', 'Recall']

        x = np.arange(len(metrics))  # Group by metric, not RAG config
        width = 0.8 / len(rag_configs)

        # Plot bars: each RAG config as a group, metrics on x-axis
        for i, rag in enumerate(rag_configs):
            values = []
            for metric in metrics:
                col_name = f'ragas_{metric}'
                if col_name in rag_summary.columns:
                    val = rag_summary.loc[rag, (col_name, 'mean')]
                    values.append(val if not np.isnan(val) else 0)
                else:
                    values.append(0)

            # Get RAG-specific color from model's scheme
            rag_color = rag_scheme.get(rag, rag_scheme.get('no_rag', {})).get('color', '#95A5A6')

            ax.bar(x + i*width, values, width,
                   label=rag.replace('_', ' ').title(),
                   color=rag_color, edgecolor='black', linewidth=0.5)

        ax.set_xticks(x + width * (len(rag_configs)-1) / 2)
        ax.set_xticklabels(metric_labels)
        ax.set_ylabel('RAGAS Score (0-1)')
        ax.set_title(f'RAGAS Metrics by RAG Configuration ({self._format_model_name(model_name)})')
        ax.set_ylim(0, 1)
        ax.legend(title='RAG Config')

        qconfig.save_quality_figure(fig, output_path / 'rag_comparison_ragas.png')
        plt.close(fig)

    def _plot_hallucination_rates(self, df: pd.DataFrame, output_path: Path):
        """Generate bar chart showing hallucination rates by RAG config."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Calculate hallucination rates - use canonical order
        canonical_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        hall_by_rag = df.groupby('ragConfig')['hallucination_detected'].agg(['mean', 'std'])
        rag_configs = [r for r in canonical_order if r in hall_by_rag.index]
        rates = [hall_by_rag.loc[rag, 'mean'] * 100 for rag in rag_configs]
        stds = [hall_by_rag.loc[rag, 'std'] * 100 for rag in rag_configs]

        x = range(len(rag_configs))
        ax.bar(x, rates, yerr=stds, capsize=5, color='#E74C3C', alpha=0.7, edgecolor='black', linewidth=0.5)

        ax.set_xticks(x)
        ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
        ax.set_ylabel('Hallucination Rate (%)')
        ax.set_title('Hallucination Detection by RAG Configuration')
        ax.set_ylim(0, max(rates) * 1.2 if len(rates) > 0 and max(rates) > 0 else 100)

        qconfig.save_quality_figure(fig, output_path / 'hallucination_rates.png')
        plt.close(fig)

    def _plot_query_category_heatmap(self, df: pd.DataFrame, output_path: Path):
        """Generate heatmap showing performance by query category and RAG config."""
        import matplotlib.pyplot as plt
        import seaborn as sns

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_HEATMAP)

        # Create pivot table
        pivot = df.pivot_table(values='llm_judge_overall', index='queryCategory', columns='ragConfig', aggfunc='mean')

        # Reorder columns for consistency
        col_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        pivot = pivot[[col for col in col_order if col in pivot.columns]]

        # Create heatmap
        sns.heatmap(pivot, annot=True, fmt='.2f', cmap='RdYlGn', vmin=1, vmax=5,
                    cbar_kws={'label': 'LLM-as-Judge Score'}, ax=ax)

        ax.set_xlabel('RAG Configuration')
        ax.set_ylabel('Query Category')
        ax.set_title('Quality by Query Category and RAG Config')
        ax.set_xticklabels([col.replace('_', ' ').title() for col in pivot.columns], rotation=45)

        qconfig.save_quality_figure(fig, output_path / 'query_category_performance.png')
        plt.close(fig)

    # Multi-model visualization methods

    def _plot_model_ranking(self, df: pd.DataFrame, output_path: Path):
        """Generate model ranking chart by overall quality."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Calculate mean LLM-as-Judge score per model
        model_scores = df.groupby('model')['llm_judge_overall'].agg(['mean', 'std']).sort_values('mean', ascending=True)

        models = model_scores.index.tolist()
        scores = model_scores['mean'].values
        errors = model_scores['std'].values

        # Get model colors
        model_colors = [qconfig.vizconfig.MODEL_COLORS.get(self._get_model_key(m), '#95A5A6') for m in models]

        y_pos = range(len(models))
        ax.barh(y_pos, scores, xerr=errors, capsize=5, color=model_colors, edgecolor='black', linewidth=0.5)

        ax.set_yticks(y_pos)
        ax.set_yticklabels([self._format_model_name(m) for m in models])
        ax.set_xlabel('LLM-as-Judge Score (1-5)')
        ax.set_title('Model Quality Ranking (Average Across All RAG Configs)')
        ax.set_xlim(0, 5)

        qconfig.save_quality_figure(fig, output_path / 'model_ranking_llm_judge.png')
        plt.close(fig)

    def _plot_model_ranking_ragas(self, df: pd.DataFrame, output_path: Path):
        """Generate model ranking chart by RAGAS overall quality."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Calculate RAGAS overall (average of faithfulness + answer_relevancy)
        ragas_cols = ['ragas_faithfulness', 'ragas_answer_relevancy']
        available_ragas = [c for c in ragas_cols if c in df.columns]
        if not available_ragas:
            plt.close(fig)
            return

        df_temp = df.copy()
        df_temp['ragas_overall'] = df_temp[available_ragas].mean(axis=1)

        # Calculate mean RAGAS score per model
        model_scores = df_temp.groupby('model')['ragas_overall'].agg(['mean', 'std']).sort_values('mean', ascending=True)

        models = model_scores.index.tolist()
        scores = model_scores['mean'].values
        errors = model_scores['std'].values

        # Get model colors
        model_colors = [qconfig.vizconfig.MODEL_COLORS.get(self._get_model_key(m), '#95A5A6') for m in models]

        y_pos = range(len(models))
        ax.barh(y_pos, scores, xerr=errors, capsize=5, color=model_colors, edgecolor='black', linewidth=0.5)

        ax.set_yticks(y_pos)
        ax.set_yticklabels([self._format_model_name(m) for m in models])
        ax.set_xlabel('RAGAS Overall Score (0-1)')
        ax.set_title('Model Quality Ranking - RAGAS (Average Across All RAG Configs)')
        ax.set_xlim(0, 1)

        qconfig.save_quality_figure(fig, output_path / 'model_ranking_ragas.png')
        plt.close(fig)

    def _plot_rag_comparison_llm_judge_multimodel(self, df: pd.DataFrame, output_path: Path):
        """Generate grouped bar chart comparing LLM-as-Judge scores across models and RAG configs.

        Each model's bar uses that model's RAG-specific color scheme.
        """
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Group data
        grouped = df.groupby(['ragConfig', 'model'])['llm_judge_overall'].agg(['mean', 'std']).reset_index()

        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        models = self._get_models_by_size(df)

        x = np.arange(len(rag_configs))
        width = 0.8 / len(models)

        for i, model in enumerate(models):
            model_data = grouped[grouped['model'] == model]
            model_key = self._get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

            scores = []
            errors = []
            colors = []
            for rag in rag_configs:
                rag_rows = model_data[model_data['ragConfig'] == rag]
                scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
                errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
                colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

            ax.bar(x + i*width, scores, width, yerr=errors, label=self._format_model_name(model),
                  color=colors, edgecolor='black', linewidth=0.5, capsize=3)

        ax.set_xticks(x + width * (len(models)-1) / 2)
        ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
        ax.set_ylabel('LLM-as-Judge Score (1-5)')
        ax.set_title('Quality by RAG Configuration and Model')
        ax.set_ylim(0, 5)
        ax.legend(loc='best')

        qconfig.save_quality_figure(fig, output_path / 'rag_comparison_llm_judge_multimodel.png')
        plt.close(fig)

        # Also generate individual LLM-Judge metrics breakdown (matching RAGAS format)
        fig, axes = plt.subplots(2, 2, figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)
        axes = axes.flatten()

        metrics = ['llm_judge_factual_accuracy', 'llm_judge_completeness',
                   'llm_judge_consumer_clarity', 'llm_judge_hallucination_check']
        titles = ['Factual Accuracy', 'Completeness', 'Consumer Clarity', 'Hallucination Check']

        for idx, (metric, title) in enumerate(zip(metrics, titles)):
            ax = axes[idx]

            if metric not in df.columns:
                ax.text(0.5, 0.5, 'Metric not available', ha='center', va='center')
                ax.set_title(title)
                continue

            grouped = df.groupby(['ragConfig', 'model'])[metric].agg(['mean', 'std']).reset_index()

            x = np.arange(len(rag_configs))
            width = 0.8 / len(models)

            for i, model in enumerate(models):
                model_data = grouped[grouped['model'] == model]
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                scores = []
                errors = []
                colors = []
                for rag in rag_configs:
                    rag_rows = model_data[model_data['ragConfig'] == rag]
                    scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
                    errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
                    colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

                ax.bar(x + i*width, scores, width, yerr=errors,
                      label=self._format_model_name(model) if idx == 0 else "",
                      color=colors, edgecolor='black', linewidth=0.5, capsize=2)

            ax.set_xticks(x + width * (len(models)-1) / 2)
            ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs], rotation=45, ha='right')
            ax.set_ylabel('Score (1-5)')
            ax.set_title(title)
            ax.set_ylim(0, 5)

        axes[0].legend(loc='upper left', fontsize=7)
        plt.tight_layout()

        qconfig.save_quality_figure(fig, output_path / 'rag_comparison_llm_judge_metrics_multimodel.png')
        plt.close(fig)

        # Also generate radar charts - one per RAG config, 3 models overlaid
        self._plot_llm_judge_radar_charts(df, output_path, rag_configs, models)

    def _plot_llm_judge_radar_charts(self, df: pd.DataFrame, output_path, rag_configs: list, models: list):
        """Generate radar charts showing LLM-Judge metric profiles.

        One radar per RAG config, with all models overlaid.
        Shows how models compare on the 4 quality criteria for each RAG intensity.
        """
        import matplotlib.pyplot as plt
        from math import pi

        metrics = ['llm_judge_factual_accuracy', 'llm_judge_completeness',
                   'llm_judge_consumer_clarity', 'llm_judge_hallucination_check']
        metric_labels = ['Factual\nAccuracy', 'Completeness', 'Consumer\nClarity', 'Hallucination\nCheck']

        # Check all metrics exist
        if not all(m in df.columns for m in metrics):
            return

        fig, axes = plt.subplots(2, 2, figsize=(10, 10), subplot_kw=dict(polar=True))
        axes = axes.flatten()

        # Number of variables
        N = len(metrics)
        angles = [n / float(N) * 2 * pi for n in range(N)]
        angles += angles[:1]  # Complete the loop

        for idx, rag in enumerate(rag_configs):
            ax = axes[idx]

            # Set up the radar chart
            ax.set_theta_offset(pi / 2)
            ax.set_theta_direction(-1)
            ax.set_xticks(angles[:-1])
            ax.set_xticklabels(metric_labels, fontsize=8)

            # Set y-axis limits (1-5 scale)
            ax.set_ylim(0, 5)
            ax.set_yticks([1, 2, 3, 4, 5])
            ax.set_yticklabels(['1', '2', '3', '4', '5'], fontsize=7)

            # Plot each model
            for model in models:
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
                color = rag_scheme.get(rag, {}).get('color', '#95A5A6')

                # Get mean values for this model × RAG combo
                mask = (df['model'] == model) & (df['ragConfig'] == rag)
                values = [df.loc[mask, m].mean() for m in metrics]
                values += values[:1]  # Complete the loop

                ax.plot(angles, values, 'o-', linewidth=2, color=color,
                       label=self._format_model_name(model), markersize=4)
                ax.fill(angles, values, alpha=0.15, color=color)

            ax.set_title(rag.replace('_', ' ').title(), fontsize=11, fontweight='bold', pad=15)

        # Add legend to first subplot
        axes[0].legend(loc='upper right', bbox_to_anchor=(1.3, 1.1), fontsize=8)

        plt.suptitle('LLM-as-Judge Quality Profiles by RAG Configuration', fontsize=12, y=1.02)
        plt.tight_layout()

        qconfig.save_quality_figure(fig, output_path / 'llm_judge_radar_multimodel.png')
        plt.close(fig)

    def _plot_ragas_radar_charts(self, df: pd.DataFrame, output_path, rag_configs: list, models: list):
        """Generate radar charts showing RAGAS metric profiles.

        One radar per RAG config (excluding no_rag since context metrics are undefined),
        with all models overlaid.

        Note: Context Precision and Context Recall are only available for RAG-enabled configs.
        For no_rag, these metrics are NaN, so we exclude that config entirely.
        """
        import matplotlib.pyplot as plt
        from math import pi

        metrics = ['ragas_faithfulness', 'ragas_answer_relevancy',
                   'ragas_context_precision', 'ragas_context_recall']
        metric_labels = ['Faithfulness', 'Answer\nRelevancy', 'Context\nPrecision', 'Context\nRecall']

        # Check all metrics exist
        if not all(m in df.columns for m in metrics):
            return

        # Only use RAG-enabled configs (no_rag has NaN for context metrics)
        rag_enabled = [r for r in rag_configs if r != 'no_rag']

        if len(rag_enabled) == 0:
            return

        # Create 1x3 layout for light/medium/heavy RAG
        fig, axes = plt.subplots(1, len(rag_enabled), figsize=(12, 5), subplot_kw=dict(polar=True))
        if len(rag_enabled) == 1:
            axes = [axes]

        # Number of variables
        N = len(metrics)
        angles = [n / float(N) * 2 * pi for n in range(N)]
        angles += angles[:1]  # Complete the loop

        for idx, rag in enumerate(rag_enabled):
            ax = axes[idx]

            # Set up the radar chart
            ax.set_theta_offset(pi / 2)
            ax.set_theta_direction(-1)
            ax.set_xticks(angles[:-1])
            ax.set_xticklabels(metric_labels, fontsize=8)

            # Set y-axis limits (0-1 scale for RAGAS)
            ax.set_ylim(0, 1)
            ax.set_yticks([0.2, 0.4, 0.6, 0.8, 1.0])
            ax.set_yticklabels(['0.2', '0.4', '0.6', '0.8', '1.0'], fontsize=7)

            # Plot each model
            for model in models:
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
                color = rag_scheme.get(rag, {}).get('color', '#95A5A6')

                # Get mean values for this model × RAG combo
                mask = (df['model'] == model) & (df['ragConfig'] == rag)
                values = [df.loc[mask, m].mean() for m in metrics]

                # Skip if any values are NaN
                if any(np.isnan(v) for v in values):
                    continue

                values += values[:1]  # Complete the loop

                ax.plot(angles, values, 'o-', linewidth=2, color=color,
                       label=self._format_model_name(model), markersize=4)
                ax.fill(angles, values, alpha=0.15, color=color)

            ax.set_title(rag.replace('_', ' ').title(), fontsize=11, fontweight='bold', pad=15)

        # Add legend to first subplot
        axes[0].legend(loc='upper right', bbox_to_anchor=(0.3, 1.15), fontsize=8)

        plt.suptitle('RAGAS Quality Profiles by RAG Configuration', fontsize=12, y=1.02)
        plt.tight_layout()

        qconfig.save_quality_figure(fig, output_path / 'ragas_radar_multimodel.png')
        plt.close(fig)

    def _plot_rag_comparison_ragas_multimodel(self, df: pd.DataFrame, output_path: Path):
        """Generate RAGAS metrics comparison for multi-model dataset.

        Each model's bar uses that model's RAG-specific color scheme.
        """
        import matplotlib.pyplot as plt

        fig, axes = plt.subplots(2, 2, figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)
        axes = axes.flatten()

        metrics = ['ragas_faithfulness', 'ragas_answer_relevancy', 'ragas_context_precision', 'ragas_context_recall']
        titles = ['Faithfulness', 'Answer Relevancy', 'Context Precision', 'Context Recall']

        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        models = self._get_models_by_size(df)

        for idx, (metric, title) in enumerate(zip(metrics, titles)):
            ax = axes[idx]

            if metric not in df.columns:
                ax.text(0.5, 0.5, 'Metric not available', ha='center', va='center')
                ax.set_title(title)
                continue

            grouped = df.groupby(['ragConfig', 'model'])[metric].agg(['mean', 'std']).reset_index()

            x = np.arange(len(rag_configs))
            width = 0.8 / len(models)

            for i, model in enumerate(models):
                model_data = grouped[grouped['model'] == model]
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                scores = []
                errors = []
                colors = []
                for rag in rag_configs:
                    rag_rows = model_data[model_data['ragConfig'] == rag]
                    scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
                    errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
                    colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

                ax.bar(x + i*width, scores, width, yerr=errors,
                      label=self._format_model_name(model) if idx == 0 else "",
                      color=colors, edgecolor='black', linewidth=0.5, capsize=2)

            ax.set_xticks(x + width * (len(models)-1) / 2)
            ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs], rotation=45, ha='right')
            ax.set_ylabel('Score (0-1)')
            ax.set_title(title)
            ax.set_ylim(0, 1)

        axes[0].legend(loc='upper left', fontsize=7)
        plt.tight_layout()

        qconfig.save_quality_figure(fig, output_path / 'rag_comparison_ragas_multimodel.png')
        plt.close(fig)

        # Also generate RAGAS overall bar chart (matching LLM-Judge format)
        ragas_cols = ['ragas_faithfulness', 'ragas_answer_relevancy']
        available_ragas = [c for c in ragas_cols if c in df.columns]
        if available_ragas:
            df_temp = df.copy()
            df_temp['ragas_overall'] = df_temp[available_ragas].mean(axis=1)

            fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

            grouped = df_temp.groupby(['ragConfig', 'model'])['ragas_overall'].agg(['mean', 'std']).reset_index()

            x = np.arange(len(rag_configs))
            width = 0.8 / len(models)

            for i, model in enumerate(models):
                model_data = grouped[grouped['model'] == model]
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                scores = []
                errors = []
                colors = []
                for rag in rag_configs:
                    rag_rows = model_data[model_data['ragConfig'] == rag]
                    scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
                    errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
                    colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

                ax.bar(x + i*width, scores, width, yerr=errors, label=self._format_model_name(model),
                      color=colors, edgecolor='black', linewidth=0.5, capsize=3)

            ax.set_xticks(x + width * (len(models)-1) / 2)
            ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
            ax.set_ylabel('RAGAS Overall Score (0-1)')
            ax.set_title('RAGAS Quality by RAG Configuration and Model')
            ax.set_ylim(0, 1)
            ax.legend(loc='best')

            qconfig.save_quality_figure(fig, output_path / 'rag_comparison_ragas_overall_multimodel.png')
            plt.close(fig)

        # Generate RAGAS radar charts for RAG-enabled configs only
        # (no_rag doesn't have context metrics, making radar less meaningful)
        self._plot_ragas_radar_charts(df, output_path, rag_configs, models)

    def _plot_hallucination_rates_multimodel(self, df: pd.DataFrame, output_path: Path):
        """Generate hallucination rates comparison for multi-model dataset."""
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

        # Calculate hallucination rates
        grouped = df.groupby(['ragConfig', 'model'])['hallucination_detected'].mean().reset_index()
        grouped['hallucination_detected'] = grouped['hallucination_detected'] * 100

        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        models = self._get_models_by_size(df)

        x = np.arange(len(rag_configs))
        width = 0.8 / len(models)

        for i, model in enumerate(models):
            model_data = grouped[grouped['model'] == model]
            rates = [model_data[model_data['ragConfig'] == rag]['hallucination_detected'].values[0]
                    if len(model_data[model_data['ragConfig'] == rag]) > 0 else 0
                    for rag in rag_configs]

            color = qconfig.vizconfig.MODEL_COLORS.get(self._get_model_key(model), '#95A5A6')
            ax.bar(x + i*width, rates, width, label=self._format_model_name(model),
                  color=color, alpha=0.7, edgecolor='black', linewidth=0.5)

        ax.set_xticks(x + width * (len(models)-1) / 2)
        ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
        ax.set_ylabel('Hallucination Rate (%)')
        ax.set_title('Hallucination Detection by Model and RAG Configuration')
        ax.legend(loc='best')

        qconfig.save_quality_figure(fig, output_path / 'hallucination_rates_multimodel.png')
        plt.close(fig)

    def _plot_score_distributions(self, df: pd.DataFrame, output_path: Path, is_multi_model: bool):
        """Generate box plots showing full score distributions by RAG config.

        Box plots are more informative than bar+error charts because they show:
        - Median (center line)
        - IQR (box)
        - Outliers (individual points)
        - Full range of responses

        For multi-model: Groups by RAG config, with models side-by-side within each group.
        This makes it easy to compare how all models perform under each RAG condition.
        """
        import matplotlib.pyplot as plt
        import seaborn as sns

        canonical_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

        if is_multi_model:
            # Grouped box plots: RAG config on x-axis, models side-by-side
            models = self._get_models_by_size(df)
            fig, ax = plt.subplots(figsize=(12, 5))

            # Order data
            df_ordered = df.copy()
            df_ordered['ragConfig'] = pd.Categorical(df_ordered['ragConfig'], categories=canonical_order, ordered=True)

            # Build color palette: each model × RAG combo gets the model's RAG-specific color
            palette = {}
            for model in models:
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
                for rag in canonical_order:
                    # Key format matches what seaborn uses for hue
                    palette[model] = palette.get(model, {})
                    palette[model][rag] = rag_scheme.get(rag, {}).get('color', '#95A5A6')

            # For seaborn boxplot with hue, we need a flat palette keyed by model
            # Each box at a given x position (RAG) for a model should use that model's RAG color
            # Use a custom approach with manual positioning

            x_positions = np.arange(len(canonical_order)) * 0.7  # Reduce spacing between groups
            width = 0.15  # Width of each box (narrower for cleaner look)
            offsets = np.linspace(-width * 1.2, width * 1.2, len(models))

            for i, model in enumerate(models):
                model_df = df_ordered[df_ordered['model'] == model]
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                for j, rag in enumerate(canonical_order):
                    rag_data = model_df[model_df['ragConfig'] == rag]['llm_judge_overall'].dropna()
                    if len(rag_data) == 0:
                        continue

                    color = rag_scheme.get(rag, {}).get('color', '#95A5A6')
                    pos = x_positions[j] + offsets[i]

                    bp = ax.boxplot([rag_data], positions=[pos], widths=width * 0.8,
                                   patch_artist=True, manage_ticks=False)
                    bp['boxes'][0].set_facecolor(color)
                    bp['boxes'][0].set_edgecolor('black')
                    bp['boxes'][0].set_linewidth(0.5)
                    for whisker in bp['whiskers']:
                        whisker.set_color('black')
                        whisker.set_linewidth(0.5)
                    for cap in bp['caps']:
                        cap.set_color('black')
                        cap.set_linewidth(0.5)
                    for median in bp['medians']:
                        median.set_color('black')
                        median.set_linewidth(1)

            # Add legend for models (using medium_rag color as representative)
            from matplotlib.patches import Patch
            legend_handles = []
            for model in models:
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
                color = rag_scheme.get('medium_rag', {}).get('color', '#95A5A6')
                legend_handles.append(Patch(facecolor=color, edgecolor='black',
                                           label=self._format_model_name(model)))
            ax.legend(handles=legend_handles, loc='upper right')

            ax.set_xticks(x_positions)
            ax.set_xticklabels([r.replace('_', ' ').title() for r in canonical_order])
            ax.set_xlabel('RAG Configuration')
            ax.set_ylabel('LLM-as-Judge Overall Score (1-5)')
            ax.set_title('Quality Score Distributions by RAG Configuration')
            ax.set_ylim(0, 5.5)
            ax.set_xlim(x_positions[0] - 0.35, x_positions[-1] + 0.35)

            plt.tight_layout()
            qconfig.save_quality_figure(fig, output_path / 'score_distributions_llm_judge.png')
            plt.close(fig)

            # Also generate RAGAS overall score distribution
            ragas_cols = ['ragas_faithfulness', 'ragas_answer_relevancy']
            available_ragas = [c for c in ragas_cols if c in df.columns]
            if available_ragas:
                df_ragas = df.copy()
                df_ragas['ragas_overall'] = df_ragas[available_ragas].mean(axis=1)
                df_ragas['ragConfig'] = pd.Categorical(df_ragas['ragConfig'], categories=canonical_order, ordered=True)

                fig, ax = plt.subplots(figsize=(12, 5))

                for i, model in enumerate(models):
                    model_df = df_ragas[df_ragas['model'] == model]
                    model_key = self._get_model_key(model)
                    rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                    for j, rag in enumerate(canonical_order):
                        rag_data = model_df[model_df['ragConfig'] == rag]['ragas_overall'].dropna()
                        if len(rag_data) == 0:
                            continue

                        color = rag_scheme.get(rag, {}).get('color', '#95A5A6')
                        pos = x_positions[j] + offsets[i]

                        bp = ax.boxplot([rag_data], positions=[pos], widths=width * 0.8,
                                       patch_artist=True, manage_ticks=False)
                        bp['boxes'][0].set_facecolor(color)
                        bp['boxes'][0].set_edgecolor('black')
                        bp['boxes'][0].set_linewidth(0.5)
                        for whisker in bp['whiskers']:
                            whisker.set_color('black')
                            whisker.set_linewidth(0.5)
                        for cap in bp['caps']:
                            cap.set_color('black')
                            cap.set_linewidth(0.5)
                        for median in bp['medians']:
                            median.set_color('black')
                            median.set_linewidth(1)

                # Reuse legend handles from above
                ax.legend(handles=legend_handles, loc='upper right')

                ax.set_xticks(x_positions)
                ax.set_xticklabels([r.replace('_', ' ').title() for r in canonical_order])
                ax.set_xlabel('RAG Configuration')
                ax.set_ylabel('RAGAS Overall Score (0-1)')
                ax.set_title('RAGAS Score Distributions by RAG Configuration')
                ax.set_ylim(0, 1.1)
                ax.set_xlim(x_positions[0] - 0.35, x_positions[-1] + 0.35)

                plt.tight_layout()
                qconfig.save_quality_figure(fig, output_path / 'score_distributions_ragas.png')
                plt.close(fig)

        else:
            # Single model box plot
            fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

            model_name = df['model'].iloc[0] if 'model' in df.columns else 'gemma'
            model_key = self._get_model_key(model_name)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
            palette = {rag: rag_scheme.get(rag, {}).get('color', '#95A5A6') for rag in canonical_order}

            df_ordered = df.copy()
            df_ordered['ragConfig'] = pd.Categorical(df_ordered['ragConfig'], categories=canonical_order, ordered=True)

            sns.boxplot(data=df_ordered, x='ragConfig', y='llm_judge_overall',
                       hue='ragConfig', palette=palette, ax=ax, order=canonical_order, legend=False)
            ax.set_xlabel('RAG Configuration')
            ax.set_ylabel('LLM-as-Judge Score')
            ax.set_title(f'Quality Score Distribution ({self._format_model_name(model_name)})')
            ax.set_ylim(0, 5.5)
            ax.set_xticklabels([r.replace('_', ' ').title() for r in canonical_order])

            qconfig.save_quality_figure(fig, output_path / 'score_distributions.png')
            plt.close(fig)

    def _plot_consistency_analysis(self, df: pd.DataFrame, output_path: Path):
        """Generate heatmap showing response consistency (coefficient of variation).

        CV = std / mean - lower values indicate more consistent responses.
        This is important for financial advice reliability.
        """
        import matplotlib.pyplot as plt
        import seaborn as sns

        # Calculate CV for each model × RAG combination
        cv_data = df.groupby(['model', 'ragConfig'])['llm_judge_overall'].agg(['mean', 'std'])
        cv_data['cv'] = cv_data['std'] / cv_data['mean']
        cv_data = cv_data.reset_index()

        # Pivot for heatmap
        pivot = cv_data.pivot(index='model', columns='ragConfig', values='cv')

        # Reorder columns
        col_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        pivot = pivot[[col for col in col_order if col in pivot.columns]]

        # Format model names for display
        pivot.index = [self._format_model_name(m) for m in pivot.index]

        fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_HEATMAP)

        # Lower CV is better (more consistent), so use reverse colormap
        sns.heatmap(pivot, annot=True, fmt='.2f', cmap='RdYlGn_r', vmin=0, vmax=0.5,
                    cbar_kws={'label': 'Coefficient of Variation (lower = more consistent)'}, ax=ax)

        ax.set_xlabel('RAG Configuration')
        ax.set_ylabel('Model')
        ax.set_title('Response Consistency by Model and RAG Config')
        ax.set_xticklabels([col.replace('_', ' ').title() for col in pivot.columns], rotation=45)

        qconfig.save_quality_figure(fig, output_path / 'consistency_analysis.png')
        plt.close(fig)

    def _plot_metric_correlation(self, df: pd.DataFrame, output_path: Path):
        """Generate scatter plots comparing semantically related metrics.

        Compares metrics that measure similar quality dimensions:
        1. RAGAS Faithfulness ↔ LLM-Judge Factual Accuracy (truthfulness/grounding)
        2. RAGAS Answer Relevancy ↔ LLM-Judge Completeness (response coverage)
        3. Overall RAGAS (average) ↔ LLM-Judge Overall (aggregate quality)

        Each point uses:
        - Color: Model's RAG-specific color (pale→dark for no_rag→heavy_rag)
        - Marker: RAG config marker (D=no_rag, ^=light_rag, o=medium_rag, s=heavy_rag)
        """
        import matplotlib.pyplot as plt
        from scipy import stats

        fig, axes = plt.subplots(1, 3, figsize=(15, 5))

        models = self._get_models_by_size(df)
        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

        def scatter_with_rag_colors(ax, df_subset, x_col, y_col):
            """Plot scatter with model RAG colors and RAG markers."""
            valid_mask = df_subset[x_col].notna() & df_subset[y_col].notna()
            if valid_mask.sum() <= 2:
                return None, None

            x_all = df_subset.loc[valid_mask, x_col]
            y_all = df_subset.loc[valid_mask, y_col]

            # Plot each model × RAG combination
            for model in models:
                model_key = self._get_model_key(model)
                rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

                for rag in rag_configs:
                    mask = valid_mask & (df_subset['model'] == model) & (df_subset['ragConfig'] == rag)
                    if mask.sum() == 0:
                        continue

                    x = df_subset.loc[mask, x_col]
                    y = df_subset.loc[mask, y_col]
                    rag_props = rag_scheme.get(rag, {})
                    color = rag_props.get('color', '#95A5A6')
                    marker = rag_props.get('marker', 'o')
                    markersize = rag_props.get('markersize', 6)

                    ax.scatter(x, y, c=color, marker=marker,
                              alpha=0.8, edgecolors='black', linewidth=0.5,
                              s=markersize**2 * 2)  # Scale marker size for scatter

            # Add regression line
            slope, intercept, r_value, p_value, std_err = stats.linregress(x_all, y_all)
            line_x = np.array([x_all.min(), x_all.max()])
            ax.plot(line_x, slope * line_x + intercept, 'k--', alpha=0.5,
                   linewidth=1.5)

            return r_value, p_value

        # Plot 1: RAGAS Faithfulness vs LLM-Judge Factual Accuracy
        ax1 = axes[0]
        if 'ragas_faithfulness' in df.columns and 'llm_judge_factual_accuracy' in df.columns:
            r, p = scatter_with_rag_colors(ax1, df, 'llm_judge_factual_accuracy', 'ragas_faithfulness')
            ax1.set_xlabel('LLM-Judge Factual Accuracy (1-5)')
            ax1.set_ylabel('RAGAS Faithfulness (0-1)')
            title = 'Truthfulness Comparison'
            if r is not None:
                title += f'\n(r={r:.2f}, p={p:.3f})'
            ax1.set_title(title)
            ax1.set_xlim(0.5, 5.5)
            ax1.set_ylim(-0.05, 1.05)

        # Plot 2: RAGAS Answer Relevancy vs LLM-Judge Completeness
        ax2 = axes[1]
        if 'ragas_answer_relevancy' in df.columns and 'llm_judge_completeness' in df.columns:
            r, p = scatter_with_rag_colors(ax2, df, 'llm_judge_completeness', 'ragas_answer_relevancy')
            ax2.set_xlabel('LLM-Judge Completeness (1-5)')
            ax2.set_ylabel('RAGAS Answer Relevancy (0-1)')
            title = 'Response Coverage Comparison'
            if r is not None:
                title += f'\n(r={r:.2f}, p={p:.3f})'
            ax2.set_title(title)
            ax2.set_xlim(0.5, 5.5)
            ax2.set_ylim(-0.05, 1.05)

        # Plot 3: Overall RAGAS vs LLM-Judge Overall
        ax3 = axes[2]
        ragas_cols = ['ragas_faithfulness', 'ragas_answer_relevancy']
        available_ragas = [c for c in ragas_cols if c in df.columns]
        if available_ragas and 'llm_judge_overall' in df.columns:
            df_temp = df.copy()
            df_temp['ragas_overall'] = df_temp[available_ragas].mean(axis=1)
            r, p = scatter_with_rag_colors(ax3, df_temp, 'llm_judge_overall', 'ragas_overall')
            ax3.set_xlabel('LLM-Judge Overall (1-5)')
            ax3.set_ylabel('RAGAS Overall (0-1)')
            title = 'Overall Quality Comparison'
            if r is not None:
                title += f'\n(r={r:.2f}, p={p:.3f})'
            ax3.set_title(title)
            ax3.set_xlim(0.5, 5.5)
            ax3.set_ylim(-0.05, 1.05)

        # Add legend showing RAG markers and model color families
        # Create custom legend handles
        from matplotlib.lines import Line2D
        legend_handles = []

        # RAG config markers (use gray to show shape only)
        for rag in rag_configs:
            marker = {'no_rag': 'D', 'light_rag': '^', 'medium_rag': 'o', 'heavy_rag': 's'}[rag]
            legend_handles.append(Line2D([0], [0], marker=marker, color='w', markerfacecolor='gray',
                                        markeredgecolor='black', markersize=8,
                                        label=rag.replace('_', ' ').title()))

        # Model color families (use medium_rag color as representative)
        for model in models:
            model_key = self._get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
            color = rag_scheme.get('medium_rag', {}).get('color', '#95A5A6')
            legend_handles.append(Line2D([0], [0], marker='o', color='w', markerfacecolor=color,
                                        markeredgecolor='black', markersize=8,
                                        label=self._format_model_name(model)))

        fig.legend(handles=legend_handles, loc='upper center', bbox_to_anchor=(0.5, 0.02),
                  ncol=len(rag_configs) + len(models), fontsize=7)

        plt.suptitle('Metric Agreement: LLM-as-Judge vs RAGAS', y=1.02)
        plt.tight_layout()
        plt.subplots_adjust(bottom=0.15)  # Make room for legend
        qconfig.save_quality_figure(fig, output_path / 'metric_correlation.png')
        plt.close(fig)

    def _plot_rag_benefit_analysis(self, df: pd.DataFrame, output_path: Path):
        """Generate visualization showing quality improvement from RAG for each model.

        Shows the delta (change) from no_rag baseline to each RAG level.
        Reveals whether smaller models benefit more from RAG than larger ones.
        """
        import matplotlib.pyplot as plt

        models = self._get_models_by_size(df)
        rag_configs = ['light_rag', 'medium_rag', 'heavy_rag']  # Exclude no_rag (baseline)

        # Calculate baseline (no_rag) scores for each model
        baselines = {}
        for model in models:
            no_rag_scores = df[(df['model'] == model) & (df['ragConfig'] == 'no_rag')]['llm_judge_overall']
            baselines[model] = no_rag_scores.mean() if len(no_rag_scores) > 0 else 0

        fig, ax = plt.subplots(figsize=(10, 6))

        x = np.arange(len(rag_configs))
        width = 0.25
        offsets = np.linspace(-width, width, len(models))

        for i, model in enumerate(models):
            model_key = self._get_model_key(model)
            color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')
            baseline = baselines[model]

            deltas = []
            errors = []
            for rag in rag_configs:
                rag_scores = df[(df['model'] == model) & (df['ragConfig'] == rag)]['llm_judge_overall']
                if len(rag_scores) > 0:
                    delta = rag_scores.mean() - baseline
                    # Error propagation: sqrt(var_rag + var_baseline) / sqrt(n)
                    # Simplified: just use std of RAG scores
                    error = rag_scores.std()
                else:
                    delta = 0
                    error = 0
                deltas.append(delta)
                errors.append(error)

            ax.bar(x + offsets[i], deltas, width, yerr=errors, label=self._format_model_name(model),
                   color=color, edgecolor='black', linewidth=0.5, capsize=3)

        # Add reference line at 0
        ax.axhline(y=0, color='black', linestyle='-', linewidth=0.5)

        ax.set_xticks(x)
        ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
        ax.set_xlabel('RAG Configuration')
        ax.set_ylabel('Quality Improvement vs No RAG (Δ Score)')
        ax.set_title('RAG Benefit by Model Size\n(Positive = RAG Improves Quality)')
        ax.legend(loc='best')

        # Add annotation about baseline
        ax.text(0.02, 0.98, 'Baseline: No RAG', transform=ax.transAxes,
                fontsize=8, verticalalignment='top', style='italic', color='gray')

        plt.tight_layout()
        qconfig.save_quality_figure(fig, output_path / 'rag_benefit_analysis.png')
        plt.close(fig)

    def _plot_quality_consistency_tradeoff(self, df: pd.DataFrame, output_path: Path):
        """Generate scatter plot showing quality vs consistency tradeoff.

        X-axis: Mean quality score (higher = better quality)
        Y-axis: Coefficient of variation (lower = more consistent)

        Each point is a model × RAG configuration combination.
        Ideal position: top-right (high quality, low CV)

        This visualization helps identify which configurations give both
        high quality AND reliable/predictable responses - critical for production.
        """
        import matplotlib.pyplot as plt

        models = self._get_models_by_size(df)
        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

        fig, ax = plt.subplots(figsize=(10, 7))

        # Collect data points
        for model in models:
            model_key = self._get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

            for rag in rag_configs:
                mask = (df['model'] == model) & (df['ragConfig'] == rag)
                scores = df.loc[mask, 'llm_judge_overall']

                if len(scores) < 2:
                    continue

                mean_score = scores.mean()
                cv = scores.std() / scores.mean() if scores.mean() > 0 else 0

                rag_props = rag_scheme.get(rag, {})
                color = rag_props.get('color', '#95A5A6')
                marker = rag_props.get('marker', 'o')

                ax.scatter(mean_score, cv, c=color, marker=marker,
                          s=150, edgecolors='black', linewidth=0.5, alpha=0.8)

        # Add quadrant annotations
        ax.axhline(y=0.2, color='gray', linestyle='--', linewidth=0.5, alpha=0.5)
        ax.axvline(x=3.0, color='gray', linestyle='--', linewidth=0.5, alpha=0.5)

        # Label quadrants
        ax.text(4.0, 0.05, 'IDEAL\nHigh Quality\nConsistent', ha='center', va='bottom',
                fontsize=9, color='green', fontweight='bold', alpha=0.7)
        ax.text(2.0, 0.05, 'Consistent but\nLow Quality', ha='center', va='bottom',
                fontsize=9, color='orange', alpha=0.7)
        ax.text(4.0, 0.4, 'High Quality but\nInconsistent', ha='center', va='bottom',
                fontsize=9, color='orange', alpha=0.7)
        ax.text(2.0, 0.4, 'AVOID\nLow Quality\nInconsistent', ha='center', va='bottom',
                fontsize=9, color='red', fontweight='bold', alpha=0.7)

        ax.set_xlabel('Mean Quality Score (LLM-as-Judge, 1-5)')
        ax.set_ylabel('Coefficient of Variation (lower = more consistent)')
        ax.set_title('Quality-Consistency Tradeoff by Model and RAG Configuration')
        ax.set_xlim(1, 5)
        ax.set_ylim(0, 0.5)

        # Invert y-axis so "better" (lower CV) is at top
        ax.invert_yaxis()

        # Create legend
        from matplotlib.lines import Line2D
        legend_handles = []

        # RAG markers
        for rag in rag_configs:
            marker = {'no_rag': 'D', 'light_rag': '^', 'medium_rag': 'o', 'heavy_rag': 's'}[rag]
            legend_handles.append(Line2D([0], [0], marker=marker, color='w', markerfacecolor='gray',
                                        markeredgecolor='black', markersize=10,
                                        label=rag.replace('_', ' ').title()))

        # Model colors
        for model in models:
            model_key = self._get_model_key(model)
            color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')
            legend_handles.append(Line2D([0], [0], marker='o', color='w', markerfacecolor=color,
                                        markeredgecolor='black', markersize=10,
                                        label=self._format_model_name(model)))

        ax.legend(handles=legend_handles, loc='upper left', fontsize=8)

        plt.tight_layout()
        qconfig.save_quality_figure(fig, output_path / 'quality_consistency_tradeoff.png')
        plt.close(fig)

    def _plot_statistical_significance_matrix(self, df: pd.DataFrame, output_path: Path):
        """Generate statistical significance matrix for pairwise model comparisons.

        Shows:
        - Upper triangle: Effect size (Cohen's d) - magnitude of difference
        - Lower triangle: p-value from Mann-Whitney U test (non-parametric)
        - Diagonal: Model sample sizes

        Cohen's d interpretation:
        - |d| < 0.2: negligible
        - 0.2 ≤ |d| < 0.5: small
        - 0.5 ≤ |d| < 0.8: medium
        - |d| ≥ 0.8: large

        Uses Mann-Whitney U instead of t-test because:
        - Small sample sizes per cell
        - Non-normal distributions possible
        - More robust to outliers
        """
        import matplotlib.pyplot as plt
        import seaborn as sns
        from scipy import stats

        models = self._get_models_by_size(df)
        n_models = len(models)

        if n_models < 2:
            return

        # Create matrices for effect sizes and p-values
        effect_sizes = np.zeros((n_models, n_models))
        p_values = np.zeros((n_models, n_models))
        sample_sizes = np.zeros(n_models)

        for i, model_i in enumerate(models):
            scores_i = df[df['model'] == model_i]['llm_judge_overall'].dropna()
            sample_sizes[i] = len(scores_i)

            for j, model_j in enumerate(models):
                if i == j:
                    continue

                scores_j = df[df['model'] == model_j]['llm_judge_overall'].dropna()

                if len(scores_i) < 2 or len(scores_j) < 2:
                    effect_sizes[i, j] = np.nan
                    p_values[i, j] = np.nan
                    continue

                # Cohen's d (positive = model_i > model_j)
                pooled_std = np.sqrt(((len(scores_i)-1)*scores_i.std()**2 +
                                     (len(scores_j)-1)*scores_j.std()**2) /
                                    (len(scores_i) + len(scores_j) - 2))
                if pooled_std > 0:
                    cohens_d = (scores_i.mean() - scores_j.mean()) / pooled_std
                else:
                    cohens_d = 0
                effect_sizes[i, j] = cohens_d

                # Mann-Whitney U test (non-parametric)
                try:
                    stat, p = stats.mannwhitneyu(scores_i, scores_j, alternative='two-sided')
                    p_values[i, j] = p
                except:
                    p_values[i, j] = np.nan

        # Create figure with two subplots
        fig, axes = plt.subplots(1, 2, figsize=(14, 6))

        # Format model names for display
        model_labels = [self._format_model_name(m) for m in models]

        # Plot 1: Effect Size Matrix (Cohen's d)
        ax1 = axes[0]
        mask_diag = np.eye(n_models, dtype=bool)

        # Custom colormap: red (negative) -> white (zero) -> blue (positive)
        effect_display = effect_sizes.copy()
        np.fill_diagonal(effect_display, np.nan)

        sns.heatmap(effect_display, annot=True, fmt='.2f', cmap='RdBu_r',
                    center=0, vmin=-1.5, vmax=1.5,
                    xticklabels=model_labels, yticklabels=model_labels,
                    ax=ax1, mask=mask_diag,
                    cbar_kws={'label': "Cohen's d (row > col)"})

        # Add sample sizes on diagonal
        for i in range(n_models):
            ax1.text(i + 0.5, i + 0.5, f'n={int(sample_sizes[i])}',
                    ha='center', va='center', fontsize=10, fontweight='bold')

        ax1.set_title("Effect Size (Cohen's d)\nPositive = Row model scores higher than column model")
        ax1.set_xlabel('Model')
        ax1.set_ylabel('Model')

        # Add interpretation guide
        ax1.text(0.5, -0.15, '|d|: <0.2 negligible, 0.2-0.5 small, 0.5-0.8 medium, ≥0.8 large',
                transform=ax1.transAxes, ha='center', fontsize=8, style='italic', color='gray')

        # Plot 2: P-value Matrix
        ax2 = axes[1]

        p_display = p_values.copy()
        np.fill_diagonal(p_display, np.nan)

        # Custom annotation function to show significance stars
        def p_to_stars(p):
            if np.isnan(p):
                return ''
            elif p < 0.001:
                return f'{p:.3f}***'
            elif p < 0.01:
                return f'{p:.3f}**'
            elif p < 0.05:
                return f'{p:.3f}*'
            else:
                return f'{p:.3f}'

        # Create annotation matrix
        annot_matrix = np.empty((n_models, n_models), dtype=object)
        for i in range(n_models):
            for j in range(n_models):
                if i == j:
                    annot_matrix[i, j] = f'n={int(sample_sizes[i])}'
                else:
                    annot_matrix[i, j] = p_to_stars(p_values[i, j])

        # Use log scale for p-values (capped at 1)
        p_log = -np.log10(np.clip(p_display, 1e-10, 1))

        sns.heatmap(p_log, annot=annot_matrix, fmt='', cmap='YlOrRd',
                    vmin=0, vmax=3,  # 0 = p=1, 3 = p=0.001
                    xticklabels=model_labels, yticklabels=model_labels,
                    ax=ax2, mask=mask_diag,
                    cbar_kws={'label': '-log₁₀(p-value)'})

        ax2.set_title('Statistical Significance (Mann-Whitney U)\n* p<0.05, ** p<0.01, *** p<0.001')
        ax2.set_xlabel('Model')
        ax2.set_ylabel('Model')

        plt.tight_layout()
        qconfig.save_quality_figure(fig, output_path / 'statistical_significance_matrix.png')
        plt.close(fig)

        # Also generate per-RAG config significance analysis
        self._plot_significance_by_rag(df, output_path, models)

    def _plot_significance_by_rag(self, df: pd.DataFrame, output_path: Path, models: list):
        """Generate significance analysis broken down by RAG configuration.

        Shows effect sizes for each model pair within each RAG config.
        Helps identify if model ranking changes across RAG levels.
        """
        import matplotlib.pyplot as plt
        import seaborn as sns

        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        n_models = len(models)
        model_labels = [self._format_model_name(m) for m in models]

        fig, axes = plt.subplots(1, 4, figsize=(16, 4))

        for idx, rag in enumerate(rag_configs):
            ax = axes[idx]
            rag_df = df[df['ragConfig'] == rag]

            effect_sizes = np.zeros((n_models, n_models))

            for i, model_i in enumerate(models):
                scores_i = rag_df[rag_df['model'] == model_i]['llm_judge_overall'].dropna()

                for j, model_j in enumerate(models):
                    if i == j:
                        continue

                    scores_j = rag_df[rag_df['model'] == model_j]['llm_judge_overall'].dropna()

                    if len(scores_i) < 2 or len(scores_j) < 2:
                        effect_sizes[i, j] = np.nan
                        continue

                    pooled_std = np.sqrt(((len(scores_i)-1)*scores_i.std()**2 +
                                         (len(scores_j)-1)*scores_j.std()**2) /
                                        (len(scores_i) + len(scores_j) - 2))
                    if pooled_std > 0:
                        effect_sizes[i, j] = (scores_i.mean() - scores_j.mean()) / pooled_std
                    else:
                        effect_sizes[i, j] = 0

            mask_diag = np.eye(n_models, dtype=bool)
            effect_display = effect_sizes.copy()
            np.fill_diagonal(effect_display, np.nan)

            sns.heatmap(effect_display, annot=True, fmt='.2f', cmap='RdBu_r',
                        center=0, vmin=-2, vmax=2,
                        xticklabels=model_labels, yticklabels=model_labels if idx == 0 else False,
                        ax=ax, mask=mask_diag, cbar=idx == 3,
                        cbar_kws={'label': "Cohen's d"} if idx == 3 else {})

            ax.set_title(rag.replace('_', ' ').title())
            ax.set_xlabel('')

        axes[0].set_ylabel('Model')
        plt.suptitle("Effect Size by RAG Configuration (Cohen's d: row > col)", y=1.02)
        plt.tight_layout()

        qconfig.save_quality_figure(fig, output_path / 'significance_by_rag.png')
        plt.close(fig)

    def _get_model_key(self, model_name: str) -> str:
        """Map model name to visualization_config key."""
        name_lower = model_name.lower()
        if 'llama' in name_lower:
            return 'llama'
        elif 'qwen' in name_lower:
            return 'qwen'
        elif 'gemma' in name_lower and '270m' in name_lower:
            return 'gemma3_270m'
        elif 'gemma' in name_lower and 'e2b' in name_lower:
            return 'gemma3n'
        else:
            return 'gemma'  # default

    def _format_model_name(self, model_name: str) -> str:
        """Format model name for display."""
        replacements = {
            'Llama-3.2-1B-Instruct': 'Llama 3.2 1B',
            'Qwen2.5-0.5B-Instruct': 'Qwen 2.5 0.5B',
            'Gemma-3-270m-it': 'Gemma 3 270M',
            'gemma-3-270m-it': 'Gemma 3 270M',
            'Gemma-3n-E2B-it': 'Gemma 3n E2B'
        }
        return replacements.get(model_name, model_name)

    def _get_models_by_size(self, df: pd.DataFrame) -> list:
        """Get models ordered by size (smallest to largest).

        Order: Gemma 270M -> Qwen 0.5B -> Llama 1B
        """
        available = df['model'].unique().tolist()

        # Define size order (smallest first)
        size_order = ['Gemma-3-270m-it', 'gemma-3-270m-it', 'Qwen2.5-0.5B-Instruct', 'Llama-3.2-1B-Instruct']

        # Filter to available models, maintaining size order
        ordered = [m for m in size_order if m in available]

        # Add any models not in our predefined order (fallback)
        for m in available:
            if m not in ordered:
                ordered.append(m)

        return ordered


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

    args = parser.parse_args()

    # Default output to same directory as input
    if args.output is None:
        args.output = str(Path(args.input).parent)

    print("=" * 80)
    print("GENERATING QUALITY REPORT")
    print("=" * 80)
    print(f"  Input: {args.input}")
    print(f"  Output: {args.output}")
    print("=" * 80)

    generator = QualityReportGenerator()

    # Load results
    print(f"\n  Loading evaluation results...")
    df = generator.load_results(args.input)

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


if __name__ == '__main__':
    main()
