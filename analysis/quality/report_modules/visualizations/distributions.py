"""
Score distribution visualizations.

Plots showing full distributions, consistency, and metric correlations:
- Box plots for score distributions
- Consistency analysis (coefficient of variation)
- Metric correlation scatter plots
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from matplotlib.patches import Patch
from matplotlib.lines import Line2D
from scipy import stats

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from ..helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER


def plot_score_distributions(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate box plots showing full score distributions by RAG config.

    Box plots are more informative than bar+error charts because they show:
    - Median (center line)
    - IQR (box)
    - Outliers (individual points)
    - Full range of responses

    For multi-model: Groups by RAG config, with models side-by-side within each group.
    This makes it easy to compare how all models perform under each RAG condition.
    """
    canonical_order = RAG_CONFIG_ORDER

    if is_multi_model:
        # Grouped box plots: RAG config on x-axis, models side-by-side
        models = get_models_by_size(df)
        fig, ax = plt.subplots(figsize=(12, 5))

        # Order data
        df_ordered = df.copy()
        df_ordered['ragConfig'] = pd.Categorical(df_ordered['ragConfig'], categories=canonical_order, ordered=True)

        # Build color palette: each model × RAG combo gets the model's RAG-specific color
        palette = {}
        for model in models:
            model_key = get_model_key(model)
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
            model_key = get_model_key(model)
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
        legend_handles = []
        for model in models:
            model_key = get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
            color = rag_scheme.get('medium_rag', {}).get('color', '#95A5A6')
            legend_handles.append(Patch(facecolor=color, edgecolor='black',
                                       label=format_model_name(model)))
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
                model_key = get_model_key(model)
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
        model_key = get_model_key(model_name)
        rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
        palette = {rag: rag_scheme.get(rag, {}).get('color', '#95A5A6') for rag in canonical_order}

        df_ordered = df.copy()
        df_ordered['ragConfig'] = pd.Categorical(df_ordered['ragConfig'], categories=canonical_order, ordered=True)

        sns.boxplot(data=df_ordered, x='ragConfig', y='llm_judge_overall',
                   hue='ragConfig', palette=palette, ax=ax, order=canonical_order, legend=False)
        ax.set_xlabel('RAG Configuration')
        ax.set_ylabel('LLM-as-Judge Score')
        ax.set_title(f'Quality Score Distribution ({format_model_name(model_name)})')
        ax.set_ylim(0, 5.5)
        ax.set_xticklabels([r.replace('_', ' ').title() for r in canonical_order])

        qconfig.save_quality_figure(fig, output_path / 'score_distributions.png')
        plt.close(fig)


def plot_consistency_analysis(df: pd.DataFrame, output_path: Path):
    """Generate heatmap showing response consistency (coefficient of variation).

    CV = std / mean - lower values indicate more consistent responses.
    This is important for financial advice reliability.
    """
    # Calculate CV for each model × RAG combination
    cv_data = df.groupby(['model', 'ragConfig'])['llm_judge_overall'].agg(['mean', 'std'])
    cv_data['cv'] = cv_data['std'] / cv_data['mean']
    cv_data = cv_data.reset_index()

    # Pivot for heatmap
    pivot = cv_data.pivot(index='model', columns='ragConfig', values='cv')

    # Reorder columns
    col_order = RAG_CONFIG_ORDER
    pivot = pivot[[col for col in col_order if col in pivot.columns]]

    # Format model names for display
    pivot.index = [format_model_name(m) for m in pivot.index]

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


def plot_metric_correlation(df: pd.DataFrame, output_path: Path):
    """Generate scatter plots comparing semantically related metrics.

    Compares metrics that measure similar quality dimensions:
    1. RAGAS Faithfulness ↔ LLM-Judge Factual Accuracy (truthfulness/grounding)
    2. RAGAS Answer Relevancy ↔ LLM-Judge Completeness (response coverage)
    3. Overall RAGAS (average) ↔ LLM-Judge Overall (aggregate quality)

    Each point uses:
    - Color: Model's RAG-specific color (pale→dark for no_rag→heavy_rag)
    - Marker: RAG config marker (D=no_rag, ^=light_rag, o=medium_rag, s=heavy_rag)
    """
    fig, axes = plt.subplots(1, 3, figsize=(15, 5))

    models = get_models_by_size(df)
    rag_configs = RAG_CONFIG_ORDER

    def scatter_with_rag_colors(ax, df_subset, x_col, y_col):
        """Plot scatter with model RAG colors and RAG markers."""
        valid_mask = df_subset[x_col].notna() & df_subset[y_col].notna()
        if valid_mask.sum() <= 2:
            return None, None

        x_all = df_subset.loc[valid_mask, x_col]
        y_all = df_subset.loc[valid_mask, y_col]

        # Plot each model × RAG combination
        for model in models:
            model_key = get_model_key(model)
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
    legend_handles = []

    # RAG config markers (use gray to show shape only)
    for rag in rag_configs:
        marker = {'no_rag': 'D', 'light_rag': '^', 'medium_rag': 'o', 'heavy_rag': 's'}[rag]
        legend_handles.append(Line2D([0], [0], marker=marker, color='w', markerfacecolor='gray',
                                    markeredgecolor='black', markersize=8,
                                    label=rag.replace('_', ' ').title()))

    # Model color families (use medium_rag color as representative)
    for model in models:
        model_key = get_model_key(model)
        rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
        color = rag_scheme.get('medium_rag', {}).get('color', '#95A5A6')
        legend_handles.append(Line2D([0], [0], marker='o', color='w', markerfacecolor=color,
                                    markeredgecolor='black', markersize=8,
                                    label=format_model_name(model)))

    fig.legend(handles=legend_handles, loc='upper center', bbox_to_anchor=(0.5, 0.02),
              ncol=len(rag_configs) + len(models), fontsize=7)

    plt.suptitle('Metric Agreement: LLM-as-Judge vs RAGAS', y=1.02)
    plt.tight_layout()
    plt.subplots_adjust(bottom=0.15)  # Make room for legend
    qconfig.save_quality_figure(fig, output_path / 'metric_correlation.png')
    plt.close(fig)


def plot_variance_comparison(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate visualization comparing response variance across configurations.

    High variance indicates unreliable/inconsistent configurations.
    Shows both overall variance and within-question variance.

    Args:
        df: DataFrame with evaluation results
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    if not is_multi_model:
        return  # Only meaningful for multi-model comparison

    models = get_models_by_size(df)
    rag_configs = RAG_CONFIG_ORDER

    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    # Panel 1: Overall variance by model
    # Each model uses its own color family; RAG intensity varies shade (pale→dark)
    ax1 = axes[0]
    x = np.arange(len(models))
    width = 0.2

    # Track which RAG labels we've added to the legend
    legend_added = set()

    for i, rag in enumerate(rag_configs):
        bar_colors = []
        for model in models:
            model_key = get_model_key(model)
            rag_scheme = qconfig.vizconfig.get_rag_visual_scheme(model_key)
            bar_colors.append(rag_scheme.get(rag, {}).get('color', '#95A5A6'))

        stds = []
        for model in models:
            model_rag = df[(df['model'] == model) & (df['ragConfig'] == rag)]['llm_judge_overall']
            stds.append(model_rag.std() if len(model_rag) > 1 else 0)

        # Plot bars individually to use per-model colors
        for j, (std_val, color) in enumerate(zip(stds, bar_colors)):
            label = rag.replace('_', ' ').title() if rag not in legend_added else None
            ax1.bar(x[j] + i*width, std_val, width, label=label,
                    color=color, edgecolor='black', linewidth=0.5)
            legend_added.add(rag)

    ax1.set_xticks(x + width * 1.5)
    ax1.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right')
    ax1.set_ylabel('Standard Deviation')
    ax1.set_title('Response Variance by Model')
    ax1.legend(fontsize=8)

    # Panel 2: Mean within-question variance
    ax2 = axes[1]

    within_vars = []
    labels = []
    colors = []

    for model in models:
        model_key = get_model_key(model)
        color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')

        within_q_vars = []
        for qid in df['queryId'].unique():
            q_scores = df[(df['model'] == model) & (df['queryId'] == qid)]['llm_judge_overall'].dropna()
            if len(q_scores) >= 2:
                within_q_vars.append(q_scores.var())

        if within_q_vars:
            within_vars.append(np.mean(within_q_vars))
            labels.append(format_model_name(model))
            colors.append(color)

    if within_vars:
        x = np.arange(len(labels))
        ax2.bar(x, within_vars, color=colors, edgecolor='black', linewidth=0.5)
        ax2.set_xticks(x)
        ax2.set_xticklabels(labels, rotation=15, ha='right')
        ax2.set_ylabel('Mean Within-Question Variance')
        ax2.set_title('Response Consistency\n(Lower = More Reliable)')

        # Add value labels
        for i, v in enumerate(within_vars):
            ax2.text(i, v + 0.01, f'{v:.3f}', ha='center', fontsize=8)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'variance_comparison.png')
    plt.close(fig)
