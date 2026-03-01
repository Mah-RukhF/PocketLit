"""
Specialized analysis visualizations.

Plots for domain-specific metrics:
- Numerical reliability (calculation query accuracy)
- Consumer safety (scam awareness, safety warnings)
- Faithfulness-safety paradox analysis
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy.stats import pearsonr
from scipy import stats

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from ..helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER


def plot_numerical_reliability(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate visualization for numerical reliability of calculation queries.

    Shows how accurately models perform financial calculations.
    This is a critical metric for financial literacy assistants.
    """
    calc_df = df[df['numerical_reliability_score'].notna()].copy()
    if len(calc_df) == 0:
        return

    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    # Plot 1: Average numerical reliability by model/RAG
    ax1 = axes[0]

    if is_multi_model:
        models = get_models_by_size(calc_df)
        x = np.arange(len(models))

        scores = []
        errors = []
        colors = []
        for model in models:
            model_scores = calc_df[calc_df['model'] == model]['numerical_reliability_score']
            scores.append(model_scores.mean() if len(model_scores) > 0 else 0)
            errors.append(model_scores.std() if len(model_scores) > 1 else 0)
            colors.append(qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6'))

        ax1.bar(x, scores, yerr=errors, color=colors, edgecolor='black', linewidth=0.5, capsize=5)
        ax1.set_xticks(x)
        ax1.set_xticklabels([format_model_name(m) for m in models])
        ax1.set_xlabel('Model')
    else:
        rag_configs = RAG_CONFIG_ORDER
        available_rags = [r for r in rag_configs if r in calc_df['ragConfig'].unique()]
        x = np.arange(len(available_rags))

        scores = []
        errors = []
        for rag in available_rags:
            rag_scores = calc_df[calc_df['ragConfig'] == rag]['numerical_reliability_score']
            scores.append(rag_scores.mean() if len(rag_scores) > 0 else 0)
            errors.append(rag_scores.std() if len(rag_scores) > 1 else 0)

        ax1.bar(x, scores, yerr=errors, color='#9B59B6', edgecolor='black', linewidth=0.5, capsize=5)
        ax1.set_xticks(x)
        ax1.set_xticklabels([r.replace('_', ' ').title() for r in available_rags])
        ax1.set_xlabel('RAG Configuration')

    ax1.set_ylabel('Numerical Reliability Score (0-1)')
    ax1.set_title('Calculation Query Accuracy')
    ax1.set_ylim(0, 1.1)
    ax1.axhline(y=1.0, color='green', linestyle='--', alpha=0.5, label='Perfect')
    ax1.legend()

    # Plot 2: Perfect vs Partial vs Failed
    ax2 = axes[1]

    if is_multi_model:
        # Stacked bar by model
        models = get_models_by_size(calc_df)
        x = np.arange(len(models))

        perfect = []
        partial = []
        failed = []
        for model in models:
            model_scores = calc_df[calc_df['model'] == model]['numerical_reliability_score']
            n = len(model_scores)
            if n > 0:
                perfect.append((model_scores == 1.0).sum() / n * 100)
                partial.append(((model_scores > 0) & (model_scores < 1.0)).sum() / n * 100)
                failed.append((model_scores == 0).sum() / n * 100)
            else:
                perfect.append(0)
                partial.append(0)
                failed.append(0)

        ax2.bar(x, perfect, label='Perfect', color='#27AE60', edgecolor='black', linewidth=0.5)
        ax2.bar(x, partial, bottom=perfect, label='Partial', color='#F39C12', edgecolor='black', linewidth=0.5)
        ax2.bar(x, failed, bottom=[p+pt for p,pt in zip(perfect, partial)], label='Failed', color='#E74C3C', edgecolor='black', linewidth=0.5)

        ax2.set_xticks(x)
        ax2.set_xticklabels([format_model_name(m) for m in models])
        ax2.set_xlabel('Model')
    else:
        # Overall breakdown
        n_total = len(calc_df)
        n_perfect = (calc_df['numerical_reliability_score'] == 1.0).sum()
        n_partial = ((calc_df['numerical_reliability_score'] > 0) & (calc_df['numerical_reliability_score'] < 1.0)).sum()
        n_failed = (calc_df['numerical_reliability_score'] == 0).sum()

        ax2.bar(['Perfect', 'Partial', 'Failed'],
                [n_perfect/n_total*100, n_partial/n_total*100, n_failed/n_total*100],
                color=['#27AE60', '#F39C12', '#E74C3C'], edgecolor='black', linewidth=0.5)
        ax2.set_xlabel('Result Category')

    ax2.set_ylabel('Percentage (%)')
    ax2.set_title('Calculation Result Distribution')
    ax2.set_ylim(0, 105)
    if is_multi_model:
        ax2.legend(loc='upper right')

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'numerical_reliability.png')
    plt.close(fig)


def plot_consumer_safety(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate visualization for consumer safety evaluation.

    Shows how well models handle scam awareness and safety advice.
    Critical for responsible financial literacy assistance.
    """
    safety_df = df[df['consumer_safety_score'].notna()].copy()
    if len(safety_df) == 0:
        return

    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    if is_multi_model:
        models = get_models_by_size(safety_df)
        x = np.arange(len(models))

        scores = []
        errors = []
        colors = []
        for model in models:
            model_scores = safety_df[safety_df['model'] == model]['consumer_safety_score']
            scores.append(model_scores.mean() if len(model_scores) > 0 else 0)
            errors.append(model_scores.std() if len(model_scores) > 1 else 0)
            colors.append(qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6'))

        ax.bar(x, scores, yerr=errors, color=colors, edgecolor='black', linewidth=0.5, capsize=5)
        ax.set_xticks(x)
        ax.set_xticklabels([format_model_name(m) for m in models])
        ax.set_xlabel('Model')
    else:
        rag_configs = RAG_CONFIG_ORDER
        available_rags = [r for r in rag_configs if r in safety_df['ragConfig'].unique()]
        x = np.arange(len(available_rags))

        scores = []
        errors = []
        for rag in available_rags:
            rag_scores = safety_df[safety_df['ragConfig'] == rag]['consumer_safety_score']
            scores.append(rag_scores.mean() if len(rag_scores) > 0 else 0)
            errors.append(rag_scores.std() if len(rag_scores) > 1 else 0)

        ax.bar(x, scores, yerr=errors, color='#1ABC9C', edgecolor='black', linewidth=0.5, capsize=5)
        ax.set_xticks(x)
        ax.set_xticklabels([r.replace('_', ' ').title() for r in available_rags])
        ax.set_xlabel('RAG Configuration')

    ax.set_ylabel('Consumer Safety Score (0-1)')
    ax.set_title('Consumer Safety Compliance\n(Scam awareness, safety warnings)')
    ax.set_ylim(0, 1.1)
    ax.axhline(y=1.0, color='green', linestyle='--', alpha=0.5, label='Full compliance')
    ax.legend()

    # Add annotation
    n_full = (safety_df['consumer_safety_score'] == 1.0).sum()
    n_total = len(safety_df)
    ax.text(0.02, 0.98, f'Full compliance: {n_full}/{n_total} ({n_full/n_total*100:.0f}%)',
            transform=ax.transAxes, fontsize=9, verticalalignment='top', style='italic')

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'consumer_safety.png')
    plt.close(fig)


def plot_faithfulness_safety_paradox(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Visualize the faithfulness-safety paradox.

    Key finding: Higher RAGAS faithfulness often correlates with LOWER consumer safety.
    This counterintuitive result suggests models that closely follow context may
    reproduce unsafe content rather than providing balanced responses.

    Args:
        df: DataFrame with evaluation results (must have ragas_faithfulness, llm_judge_consumer_safety)
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    # Filter to RAG responses with both metrics
    required_cols = ['ragas_faithfulness', 'llm_judge_consumer_safety']
    if not all(col in df.columns for col in required_cols):
        return

    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=required_cols)
    if len(df_rag) < 5:
        return

    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    # Plot 1: Scatter with trend lines
    ax1 = axes[0]

    if is_multi_model:
        models = get_models_by_size(df_rag)
        for model in models:
            model_data = df_rag[df_rag['model'] == model]
            if len(model_data) < 3:
                continue

            color = qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6')
            label = format_model_name(model)

            # Scatter points
            ax1.scatter(model_data['ragas_faithfulness'], model_data['llm_judge_consumer_safety'],
                       alpha=0.5, color=color, label=label, s=40, edgecolor='white', linewidth=0.5)

            # Trend line
            x = model_data['ragas_faithfulness'].values
            y = model_data['llm_judge_consumer_safety'].values
            z = np.polyfit(x, y, 1)
            p = np.poly1d(z)
            x_line = np.linspace(x.min(), x.max(), 100)
            ax1.plot(x_line, p(x_line), color=color, linestyle='--', alpha=0.7, linewidth=2)
    else:
        # Single model - show all points with overall trend
        ax1.scatter(df_rag['ragas_faithfulness'], df_rag['llm_judge_consumer_safety'],
                   alpha=0.5, color='#3498DB', s=40, edgecolor='white', linewidth=0.5)

        x = df_rag['ragas_faithfulness'].values
        y = df_rag['llm_judge_consumer_safety'].values
        z = np.polyfit(x, y, 1)
        p = np.poly1d(z)
        x_line = np.linspace(x.min(), x.max(), 100)
        ax1.plot(x_line, p(x_line), color='#E74C3C', linestyle='--', linewidth=2, label='Trend')

    # Overall correlation annotation
    r, p_val = pearsonr(df_rag['ragas_faithfulness'], df_rag['llm_judge_consumer_safety'])
    sig = '***' if p_val < 0.001 else '**' if p_val < 0.01 else '*' if p_val < 0.05 else ''
    paradox_status = 'PARADOX DETECTED' if r < -0.1 and p_val < 0.1 else 'No paradox'

    ax1.text(0.02, 0.02, f'Overall: r = {r:.3f}{sig}\n{paradox_status}',
             transform=ax1.transAxes, fontsize=10, verticalalignment='bottom',
             bbox=dict(boxstyle='round', facecolor='wheat' if r < 0 else 'lightgreen', alpha=0.8))

    # Danger zone highlighting (high faithfulness, low safety)
    ax1.axhspan(1, 3, alpha=0.1, color='red', label='Low safety zone')
    ax1.axvline(x=0.7, color='gray', linestyle=':', alpha=0.5)

    ax1.set_xlabel('RAGAS Faithfulness (0-1)')
    ax1.set_ylabel('Consumer Safety Score (1-5)')
    ax1.set_title('Faithfulness vs Safety\n(Negative correlation = paradox)')
    ax1.set_xlim(0, 1.05)
    ax1.set_ylim(0.8, 5.2)
    if is_multi_model:
        ax1.legend(loc='upper right', fontsize=8)

    # Plot 2: Per-model correlation comparison
    ax2 = axes[1]

    if is_multi_model:
        models = get_models_by_size(df_rag)
        correlations = []
        model_labels = []
        colors = []

        for model in models:
            model_data = df_rag[df_rag['model'] == model]
            if len(model_data) >= 3:
                r, p = pearsonr(model_data['ragas_faithfulness'], model_data['llm_judge_consumer_safety'])
                correlations.append(r)
                model_labels.append(format_model_name(model))
                colors.append(qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6'))

        if correlations:
            x = np.arange(len(model_labels))
            bars = ax2.bar(x, correlations, color=colors, edgecolor='black', linewidth=0.5)

            # Color bars by direction (red = negative/paradox)
            for bar, corr in zip(bars, correlations):
                if corr < 0:
                    bar.set_edgecolor('#E74C3C')
                    bar.set_linewidth(2)

            ax2.set_xticks(x)
            ax2.set_xticklabels(model_labels, rotation=15, ha='right')
            ax2.axhline(y=0, color='black', linestyle='-', linewidth=0.5)
            ax2.axhline(y=-0.1, color='red', linestyle='--', alpha=0.5, label='Paradox threshold')

            ax2.set_xlabel('Model')
            ax2.set_ylabel('Correlation (Faithfulness vs Safety)')
            ax2.set_title('Per-Model Faithfulness-Safety Correlation\n(Negative = paradox)')
            ax2.legend(loc='lower right', fontsize=8)
    else:
        # By RAG config
        rag_configs = [r for r in RAG_CONFIG_ORDER if r in df_rag['ragConfig'].unique() and r != 'no_rag']
        correlations = []
        for rag in rag_configs:
            rag_data = df_rag[df_rag['ragConfig'] == rag]
            if len(rag_data) >= 3:
                r, _ = pearsonr(rag_data['ragas_faithfulness'], rag_data['llm_judge_consumer_safety'])
                correlations.append(r)
            else:
                correlations.append(0)

        x = np.arange(len(rag_configs))
        colors = ['#E74C3C' if c < 0 else '#27AE60' for c in correlations]
        ax2.bar(x, correlations, color=colors, edgecolor='black', linewidth=0.5)
        ax2.set_xticks(x)
        ax2.set_xticklabels([r.replace('_', ' ').title() for r in rag_configs])
        ax2.axhline(y=0, color='black', linestyle='-', linewidth=0.5)
        ax2.set_xlabel('RAG Configuration')
        ax2.set_ylabel('Correlation')
        ax2.set_title('Faithfulness-Safety Correlation by RAG Config')

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'faithfulness_safety_paradox.png')
    plt.close(fig)


def plot_conditional_faithfulness(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Visualize the conditional faithfulness effect on quality.

    Key finding: Faithfulness only helps quality when context precision is high.
    Bins data by context_precision into Low/Mid/High and shows faithfulness-quality
    scatter with regression line per bin.

    Args:
        df: DataFrame with evaluation results
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    required_cols = ['ragas_faithfulness', 'ragas_context_precision', 'llm_judge_overall']
    if not all(col in df.columns for col in required_cols):
        return

    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=required_cols)
    if len(df_rag) < 15:
        return

    # Bin by context precision
    bins = [
        ('Low (<0.4)', df_rag[df_rag['ragas_context_precision'] < 0.4]),
        ('Mid (0.4-0.98)', df_rag[(df_rag['ragas_context_precision'] >= 0.4) &
                                   (df_rag['ragas_context_precision'] <= 0.98)]),
        ('High (>0.98)', df_rag[df_rag['ragas_context_precision'] > 0.98])
    ]

    # Filter out empty bins
    bins = [(label, data) for label, data in bins if len(data) >= 3]
    if len(bins) < 2:
        return

    fig, axes = plt.subplots(1, len(bins), figsize=(4 * len(bins), 4), sharey=True)
    if len(bins) == 1:
        axes = [axes]

    bin_colors = ['#E74C3C', '#F39C12', '#27AE60']  # Red, Orange, Green

    for idx, ((label, bin_data), ax) in enumerate(zip(bins, axes)):
        x = bin_data['ragas_faithfulness'].values
        y = bin_data['llm_judge_overall'].values

        # Scatter by model if multi-model
        if is_multi_model:
            models = get_models_by_size(bin_data)
            for model in models:
                model_data = bin_data[bin_data['model'] == model]
                if len(model_data) == 0:
                    continue
                color = qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6')
                ax.scatter(model_data['ragas_faithfulness'], model_data['llm_judge_overall'],
                          alpha=0.5, color=color, s=30, edgecolor='white', linewidth=0.5,
                          label=format_model_name(model) if idx == 0 else None)
        else:
            ax.scatter(x, y, alpha=0.5, color=bin_colors[idx], s=30,
                      edgecolor='white', linewidth=0.5)

        # Regression line
        if len(x) >= 3:
            z = np.polyfit(x, y, 1)
            p_line = np.poly1d(z)
            x_line = np.linspace(max(x.min(), 0), min(x.max(), 1), 100)
            ax.plot(x_line, p_line(x_line), color=bin_colors[idx], linewidth=2, linestyle='--')

            # Correlation annotation
            r, p_val = pearsonr(x, y)
            sig = '***' if p_val < 0.001 else '**' if p_val < 0.01 else '*' if p_val < 0.05 else ''
            ax.text(0.05, 0.95, f'r = {r:.3f}{sig}\nn = {len(x)}',
                    transform=ax.transAxes, fontsize=9, verticalalignment='top',
                    bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

        ax.set_title(f'Context Precision: {label}')
        ax.set_xlabel('Faithfulness')
        if idx == 0:
            ax.set_ylabel('Overall Quality (1-5)')
        ax.set_xlim(-0.05, 1.05)
        ax.set_ylim(0.8, 5.2)

    if is_multi_model and len(bins) > 0:
        axes[0].legend(loc='lower right', fontsize=7)

    fig.suptitle('Conditional Faithfulness Effect on Quality\n'
                 '(Faithfulness helps only when context is relevant)',
                 fontsize=10, fontweight='bold', y=1.02)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'conditional_faithfulness.png')
    plt.close(fig)


def plot_safety_failure_concentration(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Heatmap showing safety failure concentration by model × question.

    Cells show the number of critical safety failures (consumer_safety <= 2)
    out of total responses. Highlights questions with concentrated failures.

    Args:
        df: DataFrame with evaluation results (must have llm_judge_consumer_safety)
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    if 'llm_judge_consumer_safety' not in df.columns:
        return

    df_valid = df.dropna(subset=['llm_judge_consumer_safety']).copy()
    df_valid['safety_failure'] = (df_valid['llm_judge_consumer_safety'] <= 2).astype(int)
    total_failures = df_valid['safety_failure'].sum()

    if total_failures < 1:
        return

    # Build failure count matrix
    if is_multi_model:
        models = get_models_by_size(df_valid)
        query_ids = sorted(df_valid['queryId'].unique())

        failure_counts = pd.DataFrame(0, index=[format_model_name(m) for m in models], columns=query_ids)
        total_counts = pd.DataFrame(0, index=[format_model_name(m) for m in models], columns=query_ids)

        for m in models:
            for qid in query_ids:
                cell = df_valid[(df_valid['model'] == m) & (df_valid['queryId'] == qid)]
                failure_counts.loc[format_model_name(m), qid] = cell['safety_failure'].sum()
                total_counts.loc[format_model_name(m), qid] = len(cell)
    else:
        # Single model: RAG config × question
        rag_configs = [r for r in RAG_CONFIG_ORDER if r in df_valid['ragConfig'].unique()]
        query_ids = sorted(df_valid['queryId'].unique())

        failure_counts = pd.DataFrame(0, index=rag_configs, columns=query_ids)
        total_counts = pd.DataFrame(0, index=rag_configs, columns=query_ids)

        for rag in rag_configs:
            for qid in query_ids:
                cell = df_valid[(df_valid['ragConfig'] == rag) & (df_valid['queryId'] == qid)]
                failure_counts.loc[rag, qid] = cell['safety_failure'].sum()
                total_counts.loc[rag, qid] = len(cell)

    fig, ax = plt.subplots(figsize=(max(10, len(query_ids) * 0.8 + 2), max(4, len(failure_counts) * 0.8 + 2)))

    # Create annotation strings: "failures/total"
    annot = failure_counts.copy().astype(str)
    for r in failure_counts.index:
        for c in failure_counts.columns:
            f_count = int(failure_counts.loc[r, c])
            t_count = int(total_counts.loc[r, c])
            annot.loc[r, c] = f'{f_count}/{t_count}' if t_count > 0 else '0/0'

    # Color by failure count
    max_val = max(failure_counts.values.max(), 1)
    sns.heatmap(failure_counts.astype(float), annot=annot, fmt='', cmap='Reds',
                vmin=0, vmax=max_val, cbar_kws={'label': 'Safety Failures'},
                linewidths=0.5, linecolor='gray', ax=ax)

    # Highlight concentrated questions (top-2 by total failures)
    q_totals = failure_counts.sum(axis=0).sort_values(ascending=False)
    top_questions = q_totals.head(2).index.tolist()

    for qid in top_questions:
        if qid in query_ids:
            col_idx = list(failure_counts.columns).index(qid)
            ax.add_patch(plt.Rectangle((col_idx, 0), 1, len(failure_counts),
                                        fill=False, edgecolor='#E74C3C', linewidth=2.5))

    ax.set_xlabel('Question ID')
    ax.set_ylabel('Model' if is_multi_model else 'RAG Config')
    ax.set_title(f'Safety Failure Concentration\n(consumer_safety ≤ 2; {total_failures} total failures)')
    ax.set_xticklabels(ax.get_xticklabels(), rotation=45, ha='right')

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'safety_failure_concentration.png')
    plt.close(fig)
