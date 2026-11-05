"""
RAG configuration comparison visualizations.

Plots comparing quality metrics across different RAG configurations:
- LLM-as-Judge comparisons (single and multi-model)
- RAGAS metric comparisons
- Hallucination rates
- RAG benefit analysis
- Radar charts for metric profiles
"""

from pathlib import Path
from math import pi

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from ..helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER


def plot_rag_comparison_llm_judge(df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path):
    """Generate bar chart comparing LLM-as-Judge scores across RAG configs (single model)."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Get model for color scheme (single-model case)
    model_name = df['model'].iloc[0] if 'model' in df.columns else 'gemma'
    model_key = get_model_key(model_name)
    rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

    # Extract LLM-as-Judge metrics - use canonical order (not alphabetical)
    rag_configs = [r for r in RAG_CONFIG_ORDER if r in rag_summary.index]
    judge_overall = [rag_summary.loc[rag, ('llm_judge_overall', 'mean')] for rag in rag_configs]
    judge_overall_std = [rag_summary.loc[rag, ('llm_judge_overall', 'std')] for rag in rag_configs]

    # Get colors from model's RAG scheme
    colors = [rag_scheme.get(rag, rag_scheme.get('no_rag', {})).get('color', '#95A5A6') for rag in rag_configs]

    x = range(len(rag_configs))
    ax.bar(x, judge_overall, yerr=judge_overall_std, capsize=5, color=colors, edgecolor='black', linewidth=0.5)

    ax.set_xticks(x)
    ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
    ax.set_ylabel('LLM-as-Judge Score (1-5)')
    ax.set_title(f'Quality Assessment by RAG Configuration ({format_model_name(model_name)})')
    ax.set_ylim(0, 5)

    qconfig.save_quality_figure(fig, output_path / 'rag_comparison_llm_judge.png')
    plt.close(fig)


def plot_rag_comparison_ragas(df: pd.DataFrame, rag_summary: pd.DataFrame, output_path: Path):
    """Generate grouped bar chart comparing RAGAS metrics across RAG configs (single model)."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Get model for color scheme (single-model case)
    model_name = df['model'].iloc[0] if 'model' in df.columns else 'gemma'
    model_key = get_model_key(model_name)
    rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

    # Extract RAGAS metrics - use canonical order (not alphabetical)
    rag_configs = [r for r in RAG_CONFIG_ORDER if r in rag_summary.index]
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
    ax.set_title(f'RAGAS Metrics by RAG Configuration ({format_model_name(model_name)})')
    ax.set_ylim(0, 1)
    ax.legend(title='RAG Config')

    qconfig.save_quality_figure(fig, output_path / 'rag_comparison_ragas.png')
    plt.close(fig)


def plot_hallucination_rates(df: pd.DataFrame, output_path: Path):
    """Generate bar chart showing hallucination rates by RAG config (single model)."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Calculate hallucination rates - use canonical order
    hall_by_rag = df.groupby('ragConfig')['hallucination_detected'].agg(['mean', 'std'])
    rag_configs = [r for r in RAG_CONFIG_ORDER if r in hall_by_rag.index]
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


def plot_rag_comparison_llm_judge_multimodel(df: pd.DataFrame, output_path: Path):
    """Generate grouped bar chart comparing LLM-as-Judge scores across models and RAG configs.

    Each model's bar uses that model's RAG-specific color scheme.
    """
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Group data
    grouped = df.groupby(['ragConfig', 'model'])['llm_judge_overall'].agg(['mean', 'std']).reset_index()

    rag_configs = RAG_CONFIG_ORDER
    models = get_models_by_size(df)

    x = np.arange(len(rag_configs))
    width = 0.8 / len(models)

    for i, model in enumerate(models):
        model_data = grouped[grouped['model'] == model]
        model_key = get_model_key(model)
        rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

        scores = []
        errors = []
        colors = []
        for rag in rag_configs:
            rag_rows = model_data[model_data['ragConfig'] == rag]
            scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
            errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
            colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

        ax.bar(x + i*width, scores, width, yerr=errors, label=format_model_name(model),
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
            model_key = get_model_key(model)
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
                  label=format_model_name(model) if idx == 0 else "",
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
    plot_llm_judge_radar_charts(df, output_path, rag_configs, models)


def plot_llm_judge_radar_charts(df: pd.DataFrame, output_path: Path, rag_configs: list, models: list):
    """Generate radar charts showing LLM-Judge metric profiles.

    One radar per RAG config, with all models overlaid.
    Shows how models compare on the 4 quality criteria for each RAG intensity.
    """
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
            model_key = get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
            color = rag_scheme.get(rag, {}).get('color', '#95A5A6')

            # Get mean values for this model × RAG combo
            mask = (df['model'] == model) & (df['ragConfig'] == rag)
            values = [df.loc[mask, m].mean() for m in metrics]
            values += values[:1]  # Complete the loop

            ax.plot(angles, values, 'o-', linewidth=2, color=color,
                   label=format_model_name(model), markersize=4)
            ax.fill(angles, values, alpha=0.15, color=color)

        ax.set_title(rag.replace('_', ' ').title(), fontsize=11, fontweight='bold', pad=15)

    # Add legend to first subplot
    axes[0].legend(loc='upper right', bbox_to_anchor=(1.3, 1.1), fontsize=8)

    plt.suptitle('LLM-as-Judge Quality Profiles by RAG Configuration', fontsize=12, y=1.02)
    plt.tight_layout()

    qconfig.save_quality_figure(fig, output_path / 'llm_judge_radar_multimodel.png')
    plt.close(fig)


def plot_ragas_radar_charts(df: pd.DataFrame, output_path: Path, rag_configs: list, models: list):
    """Generate radar charts showing RAGAS metric profiles.

    One radar per RAG config (excluding no_rag since context metrics are undefined),
    with all models overlaid.

    Note: Context Precision and Context Recall are only available for RAG-enabled configs.
    For no_rag, these metrics are NaN, so we exclude that config entirely.
    """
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
            model_key = get_model_key(model)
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
                   label=format_model_name(model), markersize=4)
            ax.fill(angles, values, alpha=0.15, color=color)

        ax.set_title(rag.replace('_', ' ').title(), fontsize=11, fontweight='bold', pad=15)

    # Add legend to first subplot
    axes[0].legend(loc='upper right', bbox_to_anchor=(0.3, 1.15), fontsize=8)

    plt.suptitle('RAGAS Quality Profiles by RAG Configuration', fontsize=12, y=1.02)
    plt.tight_layout()

    qconfig.save_quality_figure(fig, output_path / 'ragas_radar_multimodel.png')
    plt.close(fig)


def plot_rag_comparison_ragas_multimodel(df: pd.DataFrame, output_path: Path):
    """Generate RAGAS metrics comparison for multi-model dataset.

    Each model's bar uses that model's RAG-specific color scheme.
    """
    fig, axes = plt.subplots(2, 2, figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)
    axes = axes.flatten()

    metrics = ['ragas_faithfulness', 'ragas_answer_relevancy', 'ragas_context_precision', 'ragas_context_recall']
    titles = ['Faithfulness', 'Answer Relevancy', 'Context Precision', 'Context Recall']

    rag_configs = RAG_CONFIG_ORDER
    models = get_models_by_size(df)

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
            model_key = get_model_key(model)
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
                  label=format_model_name(model) if idx == 0 else "",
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
            model_key = get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)

            scores = []
            errors = []
            colors = []
            for rag in rag_configs:
                rag_rows = model_data[model_data['ragConfig'] == rag]
                scores.append(rag_rows['mean'].values[0] if len(rag_rows) > 0 else 0)
                errors.append(rag_rows['std'].values[0] if len(rag_rows) > 0 else 0)
                colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

            ax.bar(x + i*width, scores, width, yerr=errors, label=format_model_name(model),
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
    plot_ragas_radar_charts(df, output_path, rag_configs, models)


def plot_hallucination_rates_multimodel(df: pd.DataFrame, output_path: Path):
    """Generate hallucination rates comparison for multi-model dataset."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Calculate hallucination rates
    grouped = df.groupby(['ragConfig', 'model'])['hallucination_detected'].mean().reset_index()
    grouped['hallucination_detected'] = grouped['hallucination_detected'] * 100

    rag_configs = RAG_CONFIG_ORDER
    models = get_models_by_size(df)

    x = np.arange(len(rag_configs))
    width = 0.8 / len(models)

    for i, model in enumerate(models):
        model_data = grouped[grouped['model'] == model]
        rates = [model_data[model_data['ragConfig'] == rag]['hallucination_detected'].values[0]
                if len(model_data[model_data['ragConfig'] == rag]) > 0 else 0
                for rag in rag_configs]

        color = qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6')
        ax.bar(x + i*width, rates, width, label=format_model_name(model),
              color=color, alpha=0.7, edgecolor='black', linewidth=0.5)

    ax.set_xticks(x + width * (len(models)-1) / 2)
    ax.set_xticklabels([rag.replace('_', ' ').title() for rag in rag_configs])
    ax.set_ylabel('Hallucination Rate (%)')
    ax.set_title('Hallucination Detection by Model and RAG Configuration')
    ax.legend(loc='best')

    qconfig.save_quality_figure(fig, output_path / 'hallucination_rates_multimodel.png')
    plt.close(fig)


def plot_rag_benefit_analysis(df: pd.DataFrame, output_path: Path):
    """Generate visualization showing quality improvement from RAG for each model.

    Shows the delta (change) from no_rag baseline to each RAG level.
    Reveals whether smaller models benefit more from RAG than larger ones.
    """
    models = get_models_by_size(df)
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
        model_key = get_model_key(model)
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

        ax.bar(x + offsets[i], deltas, width, yerr=errors, label=format_model_name(model),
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


def plot_question_rag_heatmap(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate heatmap showing RAG effect for each question × model.

    Key insight: Identifies specific questions where RAG helps vs hurts.
    Calculation questions typically show negative RAG effect (RAG hurts).

    Args:
        df: DataFrame with evaluation results
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    if 'no_rag' not in df['ragConfig'].unique():
        # This plot measures RAG effect relative to a no_rag baseline; skip
        # gracefully for datasets that don't include one (e.g. the BM25
        # comparison batch, which only has bm25_light_rag vs light_rag).
        print("  ⏭️  Skipping question×RAG heatmap: no 'no_rag' baseline in this dataset")
        return

    # Calculate RAG effect per question × model
    results = []

    models = get_models_by_size(df) if is_multi_model else [df['model'].iloc[0]]
    questions = df['queryId'].unique()

    for qid in questions:
        q_data = df[df['queryId'] == qid]
        q_meta = q_data.iloc[0] if len(q_data) > 0 else None
        category = q_meta['category'] if q_meta is not None and 'category' in q_data.columns else 'unknown'
        query_text = q_meta['query'][:30] + '...' if q_meta is not None and 'query' in q_data.columns and len(str(q_meta['query'])) > 30 else str(q_meta.get('query', qid))

        for model in models:
            model_q = q_data[q_data['model'] == model]

            # Get no_rag baseline
            no_rag = model_q[model_q['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()

            # Get best RAG score
            rag_data = model_q[model_q['ragConfig'] != 'no_rag']
            if len(rag_data) == 0:
                continue

            best_rag = rag_data['llm_judge_overall'].mean()

            # RAG effect = rag_mean - no_rag
            rag_effect = best_rag - no_rag if not np.isnan(no_rag) else np.nan

            results.append({
                'queryId': qid,
                'query_short': query_text,
                'category': category,
                'model': model,
                'rag_effect': rag_effect
            })

    if not results:
        return

    effect_df = pd.DataFrame(results)

    # Create pivot for heatmap
    if is_multi_model:
        pivot = effect_df.pivot_table(
            values='rag_effect',
            index='queryId',
            columns='model',
            aggfunc='mean'
        )

        # Format model names
        pivot.columns = [format_model_name(m) for m in pivot.columns]

        # Add category info for sorting
        category_map = effect_df.drop_duplicates('queryId').set_index('queryId')['category']
        pivot['_category'] = pivot.index.map(category_map)
        pivot = pivot.sort_values('_category')

        # Store categories for later
        categories = pivot['_category'].values
        pivot = pivot.drop(columns='_category')

        figsize = (10, max(8, len(pivot) * 0.4))
    else:
        # Single model: Questions × RAG configs
        pivot = df.pivot_table(
            values='llm_judge_overall',
            index='queryId',
            columns='ragConfig',
            aggfunc='mean'
        )

        # Calculate effect vs no_rag
        if 'no_rag' in pivot.columns:
            for col in pivot.columns:
                if col != 'no_rag':
                    pivot[col] = pivot[col] - pivot['no_rag']
            pivot = pivot.drop(columns='no_rag')

        # Add category info
        category_map = df.drop_duplicates('queryId').set_index('queryId')['category']
        pivot['_category'] = pivot.index.map(category_map)
        pivot = pivot.sort_values('_category')
        categories = pivot['_category'].values
        pivot = pivot.drop(columns='_category')

        figsize = (8, max(8, len(pivot) * 0.4))

    fig, ax = plt.subplots(figsize=figsize)

    # Use diverging colormap: red (negative/hurts) - white (neutral) - green (positive/helps)
    cmap = sns.diverging_palette(10, 130, as_cmap=True)  # Red to Green

    # Determine vmin/vmax symmetrically around 0
    vmax = max(abs(pivot.values.min()), abs(pivot.values.max()), 0.5)
    vmin = -vmax

    hm = sns.heatmap(pivot, annot=True, fmt='.2f', cmap=cmap, center=0,
                     vmin=vmin, vmax=vmax, cbar_kws={'label': 'RAG Effect (Δ Score)'},
                     ax=ax, linewidths=0.5, linecolor='lightgray')

    # Add category labels on the right side
    if len(categories) > 0:
        ax2 = ax.secondary_yaxis('right')
        ax2.set_yticks(np.arange(len(categories)) + 0.5)
        ax2.set_yticklabels(categories, fontsize=8)
        ax2.set_ylabel('Category', fontsize=9)

    # Highlight calculation questions (known to be hurt by RAG)
    for i, cat in enumerate(categories):
        if cat == 'calculation':
            ax.add_patch(plt.Rectangle((0, i), len(pivot.columns), 1,
                                       fill=False, edgecolor='red', linewidth=2))

    ax.set_xlabel('Model' if is_multi_model else 'RAG Configuration')
    ax.set_ylabel('Question ID')
    ax.set_title('RAG Effect by Question\n(Red = RAG hurts, Green = RAG helps)')

    # Add legend note for calculation highlight
    ax.text(0.02, -0.02, '🔴 Red border = Calculation questions (typically hurt by RAG)',
            transform=ax.transAxes, fontsize=8, verticalalignment='top', style='italic')

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'question_rag_heatmap.png')
    plt.close(fig)
