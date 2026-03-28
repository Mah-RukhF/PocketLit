"""
Executive dashboard visualization.

Comprehensive single-page view of all key findings from the quality evaluation.
This is a communication tool for stakeholders - summarizes the most important results.

Note: Only generated when --dashboard flag is used (not part of default report).
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
from scipy.stats import pearsonr

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from ..helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER


def plot_executive_dashboard(df: pd.DataFrame, output_path: Path):
    """Generate comprehensive executive dashboard with all key findings.

    Layout: 3x3 grid of panels showing:
    1. Recommendation summary (text)
    2. Safety failures by model
    3. RAG benefit by model
    4. Faithfulness-safety scatter
    5. UK vs General comparison
    6. PISA difficulty vs RAG benefit
    7. Category performance heatmap
    8. Key statistics summary (text)
    9. Variance/consistency by model

    Args:
        df: DataFrame with evaluation results
        output_path: Path to save output
    """
    # Create figure with GridSpec layout
    fig = plt.figure(figsize=(18, 14))
    gs = gridspec.GridSpec(3, 3, figure=fig, hspace=0.35, wspace=0.3)

    models = get_models_by_size(df)
    is_multi_model = len(models) > 1

    # Panel 1: Recommendation Summary (text box)
    ax1 = fig.add_subplot(gs[0, 0])
    _draw_recommendation_panel(ax1, df, models)

    # Panel 2: Safety failures by model
    ax2 = fig.add_subplot(gs[0, 1])
    _draw_safety_panel(ax2, df, models)

    # Panel 3: RAG benefit by model
    ax3 = fig.add_subplot(gs[0, 2])
    _draw_rag_benefit_panel(ax3, df, models)

    # Panel 4: Faithfulness-safety scatter
    ax4 = fig.add_subplot(gs[1, 0])
    _draw_faithfulness_safety_panel(ax4, df, models)

    # Panel 5: UK vs General RAG effect
    ax5 = fig.add_subplot(gs[1, 1])
    _draw_uk_vs_general_panel(ax5, df, models)

    # Panel 6: PISA difficulty vs RAG benefit
    ax6 = fig.add_subplot(gs[1, 2])
    _draw_pisa_rag_panel(ax6, df)

    # Panel 7: Category performance
    ax7 = fig.add_subplot(gs[2, 0])
    _draw_category_panel(ax7, df, models)

    # Panel 8: Key statistics
    ax8 = fig.add_subplot(gs[2, 1])
    _draw_statistics_panel(ax8, df)

    # Panel 9: Variance by model
    ax9 = fig.add_subplot(gs[2, 2])
    _draw_variance_panel(ax9, df, models)

    # Add main title
    fig.suptitle('PocketLit Quality Evaluation: Executive Dashboard',
                 fontsize=16, fontweight='bold', y=0.98)

    qconfig.save_quality_figure(fig, output_path / 'executive_dashboard.png')
    plt.close(fig)


def _draw_recommendation_panel(ax, df, models):
    """Draw recommendation summary text box."""
    ax.axis('off')

    # Find best model-RAG combination
    best = df.groupby(['model', 'ragConfig'])['llm_judge_overall'].mean().idxmax()
    best_model, best_rag = best
    best_score = df[(df['model'] == best_model) & (df['ragConfig'] == best_rag)]['llm_judge_overall'].mean()

    # Find safest model
    safety_col = 'llm_judge_consumer_safety' if 'llm_judge_consumer_safety' in df.columns else 'consumer_safety_score'
    if safety_col in df.columns:
        safety_by_model = df.groupby('model')[safety_col].mean()
        safest_model = safety_by_model.idxmax()
        safest_score = safety_by_model.max()
    else:
        safest_model = best_model
        safest_score = None

    text = "RECOMMENDATION\n" + "="*30 + "\n\n"
    text += f"Best Model: {format_model_name(best_model)}\n"
    text += f"Best Config: {best_rag.replace('_', ' ').title()}\n"
    text += f"Quality Score: {best_score:.2f}/5\n\n"

    if safest_score is not None:
        text += f"Safest Model: {format_model_name(safest_model)}\n"
        text += f"Safety Score: {safest_score:.2f}/5\n\n"

    text += "KEY INSIGHTS:\n"
    text += "• UK questions need RAG most\n"
    text += "• Calculations hurt by RAG\n"
    text += "• Smaller models need more context"

    ax.text(0.05, 0.95, text, transform=ax.transAxes, fontsize=10,
            verticalalignment='top', fontfamily='monospace',
            bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.8))
    ax.set_title('Primary Recommendation', fontsize=11, fontweight='bold')


def _draw_safety_panel(ax, df, models):
    """Draw safety failures by model."""
    safety_col = 'llm_judge_consumer_safety' if 'llm_judge_consumer_safety' in df.columns else None

    if safety_col is None or safety_col not in df.columns:
        ax.text(0.5, 0.5, 'Safety data\nnot available', ha='center', va='center')
        ax.set_title('Safety Failures', fontsize=11, fontweight='bold')
        return

    # Count low safety scores (< 3) as "failures"
    failure_counts = []
    for model in models:
        model_data = df[df['model'] == model][safety_col]
        failures = (model_data < 3).sum()
        failure_counts.append(failures)

    colors = [qconfig.vizconfig.MODEL_COLORS.get(get_model_key(m), '#95A5A6') for m in models]

    x = np.arange(len(models))
    ax.bar(x, failure_counts, color=colors, edgecolor='black', linewidth=0.5)
    ax.set_xticks(x)
    ax.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right', fontsize=9)
    ax.set_ylabel('Count')
    ax.set_title('Safety Failures (Score < 3)', fontsize=11, fontweight='bold')

    # Add count labels
    for i, count in enumerate(failure_counts):
        ax.text(i, count + 0.5, str(count), ha='center', fontsize=9, fontweight='bold')


def _draw_rag_benefit_panel(ax, df, models):
    """Draw RAG benefit comparison."""
    x = np.arange(len(models))
    width = 0.6

    benefits = []
    for model in models:
        no_rag = df[(df['model'] == model) & (df['ragConfig'] == 'no_rag')]['llm_judge_overall'].mean()
        with_rag = df[(df['model'] == model) & (df['ragConfig'] != 'no_rag')]['llm_judge_overall'].mean()
        benefits.append(with_rag - no_rag if not np.isnan(no_rag) else 0)

    colors = ['#27AE60' if b > 0 else '#E74C3C' for b in benefits]
    ax.bar(x, benefits, width, color=colors, edgecolor='black', linewidth=0.5)
    ax.axhline(y=0, color='black', linewidth=0.5)
    ax.set_xticks(x)
    ax.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right', fontsize=9)
    ax.set_ylabel('Δ Score')
    ax.set_title('RAG Benefit (vs No RAG)', fontsize=11, fontweight='bold')

    # Add value labels
    for i, b in enumerate(benefits):
        ax.text(i, b + 0.02 if b >= 0 else b - 0.05, f'{b:+.2f}', ha='center', fontsize=8)


def _draw_faithfulness_safety_panel(ax, df, models):
    """Draw faithfulness-safety scatter with trend."""
    required_cols = ['ragas_faithfulness', 'llm_judge_consumer_safety']
    if not all(col in df.columns for col in required_cols):
        ax.text(0.5, 0.5, 'RAGAS metrics\nnot available', ha='center', va='center')
        ax.set_title('Faithfulness-Safety', fontsize=11, fontweight='bold')
        return

    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=required_cols)

    if len(df_rag) < 5:
        ax.text(0.5, 0.5, 'Insufficient\ndata', ha='center', va='center')
        ax.set_title('Faithfulness-Safety', fontsize=11, fontweight='bold')
        return

    for model in models:
        model_data = df_rag[df_rag['model'] == model]
        if len(model_data) < 3:
            continue
        color = qconfig.vizconfig.MODEL_COLORS.get(get_model_key(model), '#95A5A6')
        ax.scatter(model_data['ragas_faithfulness'], model_data['llm_judge_consumer_safety'],
                   alpha=0.5, color=color, s=25, label=format_model_name(model))

    # Overall trend line
    x = df_rag['ragas_faithfulness'].values
    y = df_rag['llm_judge_consumer_safety'].values
    z = np.polyfit(x, y, 1)
    p = np.poly1d(z)
    x_line = np.linspace(x.min(), x.max(), 100)
    ax.plot(x_line, p(x_line), 'r--', linewidth=2, alpha=0.7)

    r, p_val = pearsonr(x, y)
    ax.text(0.02, 0.98, f'r = {r:.2f}', transform=ax.transAxes, fontsize=9,
            verticalalignment='top', bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.8))

    ax.set_xlabel('Faithfulness', fontsize=9)
    ax.set_ylabel('Safety', fontsize=9)
    ax.set_title('Faithfulness-Safety Paradox', fontsize=11, fontweight='bold')
    ax.legend(fontsize=7, loc='lower left')


def _draw_uk_vs_general_panel(ax, df, models):
    """Draw UK vs general RAG effect comparison."""
    if 'ukSpecific' not in df.columns:
        ax.text(0.5, 0.5, 'UK-specific\ndata not available', ha='center', va='center')
        ax.set_title('UK vs General', fontsize=11, fontweight='bold')
        return

    x = np.arange(len(models))
    width = 0.35

    uk_effects = []
    gen_effects = []

    for model in models:
        model_data = df[df['model'] == model]

        # UK effect
        uk_no_rag = model_data[(model_data['ukSpecific'] == True) & (model_data['ragConfig'] == 'no_rag')]['llm_judge_overall'].mean()
        uk_rag = model_data[(model_data['ukSpecific'] == True) & (model_data['ragConfig'] != 'no_rag')]['llm_judge_overall'].mean()
        uk_effects.append(uk_rag - uk_no_rag if not np.isnan(uk_no_rag) and not np.isnan(uk_rag) else 0)

        # General effect
        gen_no_rag = model_data[(model_data['ukSpecific'] == False) & (model_data['ragConfig'] == 'no_rag')]['llm_judge_overall'].mean()
        gen_rag = model_data[(model_data['ukSpecific'] == False) & (model_data['ragConfig'] != 'no_rag')]['llm_judge_overall'].mean()
        gen_effects.append(gen_rag - gen_no_rag if not np.isnan(gen_no_rag) and not np.isnan(gen_rag) else 0)

    ax.bar(x - width/2, uk_effects, width, label='UK', color='#3498DB', edgecolor='black', linewidth=0.5)
    ax.bar(x + width/2, gen_effects, width, label='General', color='#95A5A6', edgecolor='black', linewidth=0.5)
    ax.axhline(y=0, color='black', linewidth=0.5)

    ax.set_xticks(x)
    ax.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right', fontsize=9)
    ax.set_ylabel('RAG Effect', fontsize=9)
    ax.set_title('UK vs General RAG Benefit', fontsize=11, fontweight='bold')
    ax.legend(fontsize=8)


def _draw_pisa_rag_panel(ax, df):
    """Draw PISA difficulty vs RAG benefit."""
    if 'pisaLevel' not in df.columns or df['pisaLevel'].isna().all():
        ax.text(0.5, 0.5, 'PISA data\nnot available', ha='center', va='center')
        ax.set_title('PISA Difficulty', fontsize=11, fontweight='bold')
        return

    levels = sorted(df['pisaLevel'].dropna().unique())

    rag_effects = []
    for level in levels:
        level_data = df[df['pisaLevel'] == level]
        no_rag = level_data[level_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        with_rag = level_data[level_data['ragConfig'] != 'no_rag']['llm_judge_overall'].mean()
        rag_effects.append(with_rag - no_rag if not np.isnan(no_rag) else 0)

    ax.plot(levels, rag_effects, 'o-', color='#9B59B6', linewidth=2, markersize=8)
    ax.axhline(y=0, color='black', linestyle='--', linewidth=0.5)

    ax.set_xlabel('PISA Level', fontsize=9)
    ax.set_ylabel('RAG Effect', fontsize=9)
    ax.set_title('Harder Questions → More RAG Benefit', fontsize=11, fontweight='bold')
    ax.set_xticks(levels)


def _draw_category_panel(ax, df, models):
    """Draw category performance summary."""
    if 'category' not in df.columns:
        ax.text(0.5, 0.5, 'Category data\nnot available', ha='center', va='center')
        ax.set_title('By Category', fontsize=11, fontweight='bold')
        return

    categories = df['category'].unique()
    if len(categories) == 0:
        return

    x = np.arange(len(categories))
    scores = [df[df['category'] == cat]['llm_judge_overall'].mean() for cat in categories]

    colors = ['#3498DB', '#2ECC71', '#F39C12', '#E74C3C', '#9B59B6', '#1ABC9C']
    ax.bar(x, scores, color=colors[:len(categories)], edgecolor='black', linewidth=0.5)
    ax.set_xticks(x)
    ax.set_xticklabels([c[:8] for c in categories], rotation=45, ha='right', fontsize=8)
    ax.set_ylabel('Score', fontsize=9)
    ax.set_ylim(0, 5)
    ax.set_title('Performance by Category', fontsize=11, fontweight='bold')


def _draw_statistics_panel(ax, df):
    """Draw key statistics text box."""
    ax.axis('off')

    total_responses = len(df)
    n_models = df['model'].nunique()
    n_questions = df['queryId'].nunique()

    overall_mean = df['llm_judge_overall'].mean()
    overall_std = df['llm_judge_overall'].std()

    # RAG effect
    no_rag_mean = df[df['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
    rag_mean = df[df['ragConfig'] != 'no_rag']['llm_judge_overall'].mean()
    rag_effect = rag_mean - no_rag_mean if not np.isnan(no_rag_mean) else 0

    text = "KEY STATISTICS\n" + "="*30 + "\n\n"
    text += f"Total Responses: {total_responses}\n"
    text += f"Models Tested: {n_models}\n"
    text += f"Questions: {n_questions}\n\n"
    text += f"Overall Score: {overall_mean:.2f} ± {overall_std:.2f}\n"
    text += f"RAG Effect: {rag_effect:+.2f}\n\n"

    # Safety stats
    safety_col = 'llm_judge_consumer_safety'
    if safety_col in df.columns:
        safety_mean = df[safety_col].mean()
        safe_pct = (df[safety_col] >= 4).sum() / len(df) * 100
        text += f"Safety Score: {safety_mean:.2f}/5\n"
        text += f"Safe Responses: {safe_pct:.0f}%"

    ax.text(0.05, 0.95, text, transform=ax.transAxes, fontsize=10,
            verticalalignment='top', fontfamily='monospace',
            bbox=dict(boxstyle='round', facecolor='lightblue', alpha=0.8))
    ax.set_title('Summary Statistics', fontsize=11, fontweight='bold')


def _draw_variance_panel(ax, df, models):
    """Draw variance/consistency by model."""
    x = np.arange(len(models))

    stds = []
    for model in models:
        model_std = df[df['model'] == model]['llm_judge_overall'].std()
        stds.append(model_std)

    colors = [qconfig.vizconfig.MODEL_COLORS.get(get_model_key(m), '#95A5A6') for m in models]
    ax.bar(x, stds, color=colors, edgecolor='black', linewidth=0.5)
    ax.set_xticks(x)
    ax.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right', fontsize=9)
    ax.set_ylabel('Std Dev', fontsize=9)
    ax.set_title('Response Consistency\n(Lower = More Consistent)', fontsize=11, fontweight='bold')

    # Add value labels
    for i, std in enumerate(stds):
        ax.text(i, std + 0.02, f'{std:.2f}', ha='center', fontsize=8)
