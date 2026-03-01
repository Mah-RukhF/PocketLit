"""
Model comparison visualizations.

Plots comparing quality metrics across different models:
- Model ranking (LLM-Judge and RAGAS)
- Statistical significance matrices
- Quality-consistency tradeoff
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from matplotlib.lines import Line2D
from scipy import stats

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from ..helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER


def plot_model_ranking(df: pd.DataFrame, output_path: Path):
    """Generate model ranking chart by overall quality."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Calculate mean LLM-as-Judge score per model
    model_scores = df.groupby('model')['llm_judge_overall'].agg(['mean', 'std']).sort_values('mean', ascending=True)

    models = model_scores.index.tolist()
    scores = model_scores['mean'].values
    errors = model_scores['std'].values

    # Get model colors
    model_colors = [qconfig.vizconfig.MODEL_COLORS.get(get_model_key(m), '#95A5A6') for m in models]

    y_pos = range(len(models))
    ax.barh(y_pos, scores, xerr=errors, capsize=5, color=model_colors, edgecolor='black', linewidth=0.5)

    ax.set_yticks(y_pos)
    ax.set_yticklabels([format_model_name(m) for m in models])
    ax.set_xlabel('LLM-as-Judge Score (1-5)')
    ax.set_title('Model Quality Ranking (Average Across All RAG Configs)')
    ax.set_xlim(0, 5)

    qconfig.save_quality_figure(fig, output_path / 'model_ranking_llm_judge.png')
    plt.close(fig)


def plot_model_ranking_ragas(df: pd.DataFrame, output_path: Path):
    """Generate model ranking chart by RAGAS overall quality."""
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
    model_colors = [qconfig.vizconfig.MODEL_COLORS.get(get_model_key(m), '#95A5A6') for m in models]

    y_pos = range(len(models))
    ax.barh(y_pos, scores, xerr=errors, capsize=5, color=model_colors, edgecolor='black', linewidth=0.5)

    ax.set_yticks(y_pos)
    ax.set_yticklabels([format_model_name(m) for m in models])
    ax.set_xlabel('RAGAS Overall Score (0-1)')
    ax.set_title('Model Quality Ranking - RAGAS (Average Across All RAG Configs)')
    ax.set_xlim(0, 1)

    qconfig.save_quality_figure(fig, output_path / 'model_ranking_ragas.png')
    plt.close(fig)


def plot_statistical_significance_matrix(df: pd.DataFrame, output_path: Path):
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
    models = get_models_by_size(df)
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
    model_labels = [format_model_name(m) for m in models]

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
    plot_significance_by_rag(df, output_path, models)


def plot_significance_by_rag(df: pd.DataFrame, output_path: Path, models: list):
    """Generate significance analysis broken down by RAG configuration.

    Shows effect sizes for each model pair within each RAG config.
    """
    n_models = len(models)
    rag_configs = [r for r in RAG_CONFIG_ORDER if r in df['ragConfig'].unique()]

    if len(rag_configs) < 2 or n_models < 2:
        return

    fig, axes = plt.subplots(1, len(rag_configs), figsize=(4*len(rag_configs), 4))
    if len(rag_configs) == 1:
        axes = [axes]

    model_labels = [format_model_name(m) for m in models]

    for idx, rag in enumerate(rag_configs):
        ax = axes[idx]
        df_rag = df[df['ragConfig'] == rag]

        effect_sizes = np.zeros((n_models, n_models))

        for i, model_i in enumerate(models):
            scores_i = df_rag[df_rag['model'] == model_i]['llm_judge_overall'].dropna()

            for j, model_j in enumerate(models):
                if i == j:
                    continue

                scores_j = df_rag[df_rag['model'] == model_j]['llm_judge_overall'].dropna()

                if len(scores_i) < 2 or len(scores_j) < 2:
                    effect_sizes[i, j] = np.nan
                    continue

                pooled_std = np.sqrt(((len(scores_i)-1)*scores_i.std()**2 +
                                     (len(scores_j)-1)*scores_j.std()**2) /
                                    (len(scores_i) + len(scores_j) - 2))
                if pooled_std > 0:
                    cohens_d = (scores_i.mean() - scores_j.mean()) / pooled_std
                else:
                    cohens_d = 0
                effect_sizes[i, j] = cohens_d

        mask_diag = np.eye(n_models, dtype=bool)
        effect_display = effect_sizes.copy()
        np.fill_diagonal(effect_display, np.nan)

        sns.heatmap(effect_display, annot=True, fmt='.2f', cmap='RdBu_r',
                    center=0, vmin=-1.5, vmax=1.5,
                    xticklabels=model_labels, yticklabels=model_labels,
                    ax=ax, mask=mask_diag,
                    cbar_kws={'label': "Cohen's d"} if idx == 3 else {})

        ax.set_title(rag.replace('_', ' ').title())
        ax.set_xlabel('')
        ax.set_ylabel('')

    plt.suptitle("Effect Size by RAG Configuration (Cohen's d: row > col)", y=1.02)
    plt.tight_layout()

    qconfig.save_quality_figure(fig, output_path / 'significance_by_rag.png')
    plt.close(fig)


def plot_quality_consistency_tradeoff(df: pd.DataFrame, output_path: Path):
    """Generate scatter plot showing quality vs consistency tradeoff.

    X-axis: Mean quality score (higher = better quality)
    Y-axis: Coefficient of variation (lower = more consistent)

    Each point is a model × RAG configuration combination.
    Ideal position: top-right (high quality, low CV)

    This visualization helps identify which configurations give both
    high quality AND reliable/predictable responses - critical for production.
    """
    models = get_models_by_size(df)
    rag_configs = RAG_CONFIG_ORDER

    fig, ax = plt.subplots(figsize=(10, 7))

    # Collect data points
    for model in models:
        model_key = get_model_key(model)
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
    legend_handles = []

    # RAG markers
    for rag in rag_configs:
        marker = {'no_rag': 'D', 'light_rag': '^', 'medium_rag': 'o', 'heavy_rag': 's'}[rag]
        legend_handles.append(Line2D([0], [0], marker=marker, color='w', markerfacecolor='gray',
                                    markeredgecolor='black', markersize=10,
                                    label=rag.replace('_', ' ').title()))

    # Model colors
    for model in models:
        model_key = get_model_key(model)
        color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')
        legend_handles.append(Line2D([0], [0], marker='o', color='w', markerfacecolor=color,
                                    markeredgecolor='black', markersize=10,
                                    label=format_model_name(model)))

    ax.legend(handles=legend_handles, loc='upper left', fontsize=8)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'quality_consistency_tradeoff.png')
    plt.close(fig)


def plot_model_size_vs_rag(df: pd.DataFrame, output_path: Path):
    """Visualize relationship between model size and optimal RAG context.

    Key insight from comparative analysis: Smaller models need MORE context.
    This is counterintuitive but makes sense - smaller models have less
    built-in knowledge and rely more heavily on retrieved context.

    Note: With only 3 models, this is descriptive analysis, not statistically
    conclusive. More models needed to establish the trend definitively.

    Args:
        df: DataFrame with evaluation results
        output_path: Path to save output
    """
    models = get_models_by_size(df)
    if len(models) < 2:
        return

    # Model size mapping (approximate parameters in millions)
    # Keys must match get_model_key() return values
    model_sizes = {
        'gemma3_270m': 270, # Gemma-3-270m
        'gemma3n': 2000,    # Gemma-3n-E2B (2B)
        'qwen': 500,        # Qwen2.5-0.5B
        'liquid': 700,      # LFM2-700M
        'llama': 1000,      # Llama-3.2-1B
    }

    # RAG context token mapping
    rag_tokens = {
        'no_rag': 0,
        'light_rag': 615,
        'medium_rag': 1200,
        'heavy_rag': 2400
    }

    fig, ax = plt.subplots(figsize=(10, 6))

    results = []
    for model in models:
        model_key = get_model_key(model)
        model_size = model_sizes.get(model_key, 500)  # Default to 500M if unknown

        # Find optimal RAG config for this model
        model_data = df[df['model'] == model]
        rag_scores = model_data.groupby('ragConfig')['llm_judge_overall'].mean()

        if len(rag_scores) == 0:
            continue

        best_rag = rag_scores.idxmax()
        best_score = rag_scores.max()
        no_rag_score = rag_scores.get('no_rag', 0)
        improvement = best_score - no_rag_score if no_rag_score > 0 else 0

        optimal_tokens = rag_tokens.get(best_rag, 0)

        results.append({
            'model': model,
            'model_key': model_key,
            'model_size': model_size,
            'best_rag': best_rag,
            'optimal_tokens': optimal_tokens,
            'improvement': improvement,
            'best_score': best_score
        })

    if not results:
        plt.close(fig)
        return

    # Plot
    for r in results:
        color = qconfig.vizconfig.MODEL_COLORS.get(r['model_key'], '#95A5A6')

        # Bubble size based on improvement (capped and scaled)
        bubble_size = max(100, min(800, abs(r['improvement']) * 500 + 200))

        ax.scatter(r['model_size'], r['optimal_tokens'], s=bubble_size,
                   c=color, edgecolors='black', linewidth=1, alpha=0.7)

        # Add model label with annotation arrow
        ax.annotate(f"{format_model_name(r['model'])}\n({r['best_rag'].replace('_', ' ')})",
                    xy=(r['model_size'], r['optimal_tokens']),
                    xytext=(r['model_size'] + 100, r['optimal_tokens'] + 200),
                    fontsize=9, ha='left',
                    arrowprops=dict(arrowstyle='->', color='gray', alpha=0.5))

    # Add trend line if 3+ points
    if len(results) >= 3:
        sizes = [r['model_size'] for r in results]
        tokens = [r['optimal_tokens'] for r in results]
        z = np.polyfit(sizes, tokens, 1)
        p = np.poly1d(z)
        x_line = np.linspace(min(sizes), max(sizes), 100)
        ax.plot(x_line, p(x_line), 'k--', alpha=0.5, linewidth=2,
                label=f'Trend (slope: {z[0]:.2f})')
        ax.legend(loc='upper right')

    ax.set_xlabel('Model Size (Millions of Parameters)')
    ax.set_ylabel('Optimal RAG Context (Tokens)')
    ax.set_title('Model Size vs Optimal RAG Context\n(Smaller models → need more context)')

    # Add explanation
    ax.text(0.02, 0.98, 'Bubble size = RAG improvement magnitude\n'
                        f'Note: Limited sample ({len(results)} models) - descriptive only',
            transform=ax.transAxes, fontsize=8, verticalalignment='top',
            style='italic', bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.8))

    # Set reasonable axis limits
    ax.set_xlim(0, max([r['model_size'] for r in results]) * 1.3)
    ax.set_ylim(-100, max([r['optimal_tokens'] for r in results]) * 1.3)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'model_size_vs_rag.png')
    plt.close(fig)
