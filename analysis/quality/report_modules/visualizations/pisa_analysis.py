"""
PISA-aligned analysis visualizations.

Plots based on the OECD PISA 2018 Financial Literacy Assessment framework:
- PISA level performance heatmaps
- Category performance comparisons
- Content area performance
- Query category heatmaps
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Import quality config for styling (PRESERVED EXACTLY)
import sys
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import quality_config as qconfig

from scipy.stats import spearmanr

from ..helpers import (get_model_key, format_model_name, get_models_by_size,
                       RAG_CONFIG_ORDER, CATEGORY_ORDER, CONTENT_AREA_ORDER, CONTENT_AREA_LABELS)


def plot_query_category_heatmap(df: pd.DataFrame, output_path: Path):
    """Generate heatmap showing performance by query category and RAG config (single model)."""
    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_HEATMAP)

    # Create pivot table
    pivot = df.pivot_table(values='llm_judge_overall', index='queryCategory', columns='ragConfig', aggfunc='mean')

    # Reorder columns for consistency
    col_order = RAG_CONFIG_ORDER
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


def plot_pisa_level_heatmap(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate heatmap showing performance by PISA difficulty level.

    Shows how model quality degrades (or improves) as question difficulty increases.
    This is a key PISA-aligned analysis showing difficulty calibration.
    """
    if 'llm_judge_overall' not in df.columns:
        return

    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_HEATMAP)

    if is_multi_model:
        # Heatmap: Model × PISA Level
        pivot = df.pivot_table(
            values='llm_judge_overall',
            index='model',
            columns='pisaLevel',
            aggfunc='mean'
        )

        # Format model names
        pivot.index = [format_model_name(m) for m in pivot.index]

        # Sort columns by level
        pivot = pivot.reindex(columns=sorted(pivot.columns))

        sns.heatmap(pivot, annot=True, fmt='.2f', cmap='RdYlGn', vmin=1, vmax=5,
                    cbar_kws={'label': 'LLM-as-Judge Score (1-5)'}, ax=ax)

        ax.set_xlabel('PISA Difficulty Level')
        ax.set_ylabel('Model')
        ax.set_title('Quality by PISA Difficulty Level\n(Higher level = More difficult)')
        ax.set_xticklabels([f'Level {int(c)}' for c in pivot.columns])

    else:
        # Single model: RAG Config × PISA Level
        pivot = df.pivot_table(
            values='llm_judge_overall',
            index='ragConfig',
            columns='pisaLevel',
            aggfunc='mean'
        )

        # Reorder RAG configs
        rag_order = RAG_CONFIG_ORDER
        pivot = pivot.reindex([r for r in rag_order if r in pivot.index])

        # Sort columns by level
        pivot = pivot.reindex(columns=sorted(pivot.columns))

        sns.heatmap(pivot, annot=True, fmt='.2f', cmap='RdYlGn', vmin=1, vmax=5,
                    cbar_kws={'label': 'LLM-as-Judge Score (1-5)'}, ax=ax)

        ax.set_xlabel('PISA Difficulty Level')
        ax.set_ylabel('RAG Configuration')
        ax.set_title('Quality by PISA Difficulty Level and RAG Config')
        ax.set_xticklabels([f'Level {int(c)}' for c in pivot.columns])
        ax.set_yticklabels([r.replace('_', ' ').title() for r in pivot.index])

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'pisa_level_heatmap.png')
    plt.close(fig)


def plot_category_performance(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate bar chart showing performance by question category.

    Categories: baseline, application, analysis, complex, calculation, scenario
    This shows how models handle different types of financial literacy tasks.
    """
    if 'llm_judge_overall' not in df.columns:
        return

    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Define category order (from easiest to hardest)
    available_categories = [c for c in CATEGORY_ORDER if c in df['category'].unique()]

    if is_multi_model:
        models = get_models_by_size(df)
        x = np.arange(len(available_categories))
        width = 0.8 / len(models)

        for i, model in enumerate(models):
            model_key = get_model_key(model)
            color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')

            scores = []
            errors = []
            for cat in available_categories:
                cat_scores = df[(df['model'] == model) & (df['category'] == cat)]['llm_judge_overall']
                scores.append(cat_scores.mean() if len(cat_scores) > 0 else 0)
                errors.append(cat_scores.std() if len(cat_scores) > 1 else 0)

            ax.bar(x + i*width, scores, width, yerr=errors, label=format_model_name(model),
                   color=color, edgecolor='black', linewidth=0.5, capsize=3)

        ax.legend(loc='best')
    else:
        # Single model - use category colors
        scores = []
        errors = []
        for cat in available_categories:
            cat_scores = df[df['category'] == cat]['llm_judge_overall']
            scores.append(cat_scores.mean() if len(cat_scores) > 0 else 0)
            errors.append(cat_scores.std() if len(cat_scores) > 1 else 0)

        x = np.arange(len(available_categories))
        colors = ['#3498DB', '#2ECC71', '#F39C12', '#E74C3C', '#9B59B6', '#1ABC9C']
        ax.bar(x, scores, yerr=errors, color=colors[:len(available_categories)],
               edgecolor='black', linewidth=0.5, capsize=5)

    ax.set_xticks(x if not is_multi_model else x + width * (len(models)-1) / 2)
    ax.set_xticklabels([c.title() for c in available_categories], rotation=45, ha='right')
    ax.set_ylabel('LLM-as-Judge Score (1-5)')
    ax.set_title('Quality by Question Category (PISA-Aligned)')
    ax.set_ylim(0, 5)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'category_performance.png')
    plt.close(fig)


def plot_content_area_performance(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Generate visualization for PISA content area performance.

    Content areas: Money & Transactions, Planning & Managing, Risk & Reward, Financial Landscape
    Shows model strengths and weaknesses across financial literacy domains.
    """
    if 'llm_judge_overall' not in df.columns:
        return

    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    # Define content area order and labels
    available_areas = [c for c in CONTENT_AREA_ORDER if c in df['contentArea'].unique()]
    available_labels = [CONTENT_AREA_LABELS[CONTENT_AREA_ORDER.index(c)] for c in available_areas]

    if is_multi_model:
        models = get_models_by_size(df)
        x = np.arange(len(available_areas))
        width = 0.8 / len(models)

        for i, model in enumerate(models):
            model_key = get_model_key(model)
            color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')

            scores = []
            errors = []
            for area in available_areas:
                area_scores = df[(df['model'] == model) & (df['contentArea'] == area)]['llm_judge_overall']
                scores.append(area_scores.mean() if len(area_scores) > 0 else 0)
                errors.append(area_scores.std() if len(area_scores) > 1 else 0)

            ax.bar(x + i*width, scores, width, yerr=errors, label=format_model_name(model),
                   color=color, edgecolor='black', linewidth=0.5, capsize=3)

        ax.set_xticks(x + width * (len(models)-1) / 2)
        ax.legend(loc='best')
    else:
        scores = []
        errors = []
        for area in available_areas:
            area_scores = df[df['contentArea'] == area]['llm_judge_overall']
            scores.append(area_scores.mean() if len(area_scores) > 0 else 0)
            errors.append(area_scores.std() if len(area_scores) > 1 else 0)

        x = np.arange(len(available_areas))
        colors = ['#3498DB', '#2ECC71', '#E74C3C', '#9B59B6']
        ax.bar(x, scores, yerr=errors, color=colors[:len(available_areas)],
               edgecolor='black', linewidth=0.5, capsize=5)
        ax.set_xticks(x)

    ax.set_xticklabels(available_labels)
    ax.set_ylabel('LLM-as-Judge Score (1-5)')
    ax.set_title('Performance by PISA Content Area')
    ax.set_ylim(0, 5)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'content_area_performance.png')
    plt.close(fig)


def plot_uk_vs_general_rag(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Visualize RAG benefit comparison between UK-specific and general questions.

    Key finding: UK regulatory questions benefit 3-5x more from RAG because
    base models lack UK-specific financial knowledge (ISAs, FCA, UK pensions, etc.).

    Args:
        df: DataFrame with evaluation results (must have ukSpecific column)
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    if 'ukSpecific' not in df.columns:
        return

    # Need both UK and general questions
    uk_questions = df[df['ukSpecific'] == True]
    general_questions = df[df['ukSpecific'] == False]

    if len(uk_questions) < 2 or len(general_questions) < 2:
        return

    fig, axes = plt.subplots(1, 2, figsize=(12, 5))

    # Plot 1: RAG Effect comparison (grouped bar)
    ax1 = axes[0]

    def calc_rag_effect(subset):
        """Calculate RAG improvement vs no_rag baseline."""
        baseline = subset[subset['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        rag_scores = subset[subset['ragConfig'] != 'no_rag']['llm_judge_overall']
        if len(rag_scores) == 0:
            return np.nan
        return rag_scores.mean() - baseline

    if is_multi_model:
        models = get_models_by_size(df)
        x = np.arange(len(models))
        width = 0.35

        uk_effects = []
        gen_effects = []
        for model in models:
            uk_model = uk_questions[uk_questions['model'] == model]
            gen_model = general_questions[general_questions['model'] == model]
            uk_effects.append(calc_rag_effect(uk_model))
            gen_effects.append(calc_rag_effect(gen_model))

        bars1 = ax1.bar(x - width/2, uk_effects, width, label='UK-Specific', color='#3498DB',
                        edgecolor='black', linewidth=0.5)
        bars2 = ax1.bar(x + width/2, gen_effects, width, label='General', color='#95A5A6',
                        edgecolor='black', linewidth=0.5)

        ax1.set_xticks(x)
        ax1.set_xticklabels([format_model_name(m) for m in models], rotation=15, ha='right')
        ax1.set_xlabel('Model')

        # Add ratio annotations
        for i, (uk, gen) in enumerate(zip(uk_effects, gen_effects)):
            if gen > 0 and not np.isnan(uk) and not np.isnan(gen):
                ratio = uk / gen
                ax1.annotate(f'{ratio:.1f}x', xy=(x[i], max(uk, gen) + 0.05),
                            ha='center', fontsize=8, fontweight='bold', color='#E74C3C')
    else:
        # By RAG config
        rag_configs = [r for r in RAG_CONFIG_ORDER if r in df['ragConfig'].unique() and r != 'no_rag']
        x = np.arange(len(rag_configs))
        width = 0.35

        uk_baseline = uk_questions[uk_questions['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        gen_baseline = general_questions[general_questions['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()

        uk_effects = []
        gen_effects = []
        for rag in rag_configs:
            uk_rag = uk_questions[uk_questions['ragConfig'] == rag]['llm_judge_overall'].mean()
            gen_rag = general_questions[general_questions['ragConfig'] == rag]['llm_judge_overall'].mean()
            uk_effects.append(uk_rag - uk_baseline if not np.isnan(uk_rag) else 0)
            gen_effects.append(gen_rag - gen_baseline if not np.isnan(gen_rag) else 0)

        ax1.bar(x - width/2, uk_effects, width, label='UK-Specific', color='#3498DB',
                edgecolor='black', linewidth=0.5)
        ax1.bar(x + width/2, gen_effects, width, label='General', color='#95A5A6',
                edgecolor='black', linewidth=0.5)

        ax1.set_xticks(x)
        ax1.set_xticklabels([r.replace('_', ' ').title() for r in rag_configs])
        ax1.set_xlabel('RAG Configuration')

    ax1.axhline(y=0, color='black', linestyle='-', linewidth=0.5)
    ax1.set_ylabel('RAG Effect (Score Improvement)')
    ax1.set_title('RAG Benefit: UK-Specific vs General Questions')
    ax1.legend(loc='upper left')

    # Add explanation text
    ax1.text(0.02, 0.98, 'UK questions benefit more:\nBase models lack UK regulatory knowledge',
             transform=ax1.transAxes, fontsize=8, verticalalignment='top', style='italic',
             bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.8))

    # Plot 2: Distribution comparison
    ax2 = axes[1]

    # Box plots comparing UK vs General
    data_to_plot = []
    labels = []
    colors = []

    # UK no_rag
    uk_no_rag = uk_questions[uk_questions['ragConfig'] == 'no_rag']['llm_judge_overall'].dropna()
    if len(uk_no_rag) > 0:
        data_to_plot.append(uk_no_rag.values)
        labels.append('UK\n(no RAG)')
        colors.append('#3498DB')

    # UK with RAG
    uk_rag = uk_questions[uk_questions['ragConfig'] != 'no_rag']['llm_judge_overall'].dropna()
    if len(uk_rag) > 0:
        data_to_plot.append(uk_rag.values)
        labels.append('UK\n(with RAG)')
        colors.append('#2980B9')

    # General no_rag
    gen_no_rag = general_questions[general_questions['ragConfig'] == 'no_rag']['llm_judge_overall'].dropna()
    if len(gen_no_rag) > 0:
        data_to_plot.append(gen_no_rag.values)
        labels.append('General\n(no RAG)')
        colors.append('#95A5A6')

    # General with RAG
    gen_rag = general_questions[general_questions['ragConfig'] != 'no_rag']['llm_judge_overall'].dropna()
    if len(gen_rag) > 0:
        data_to_plot.append(gen_rag.values)
        labels.append('General\n(with RAG)')
        colors.append('#7F8C8D')

    if data_to_plot:
        bp = ax2.boxplot(data_to_plot, labels=labels, patch_artist=True)
        for patch, color in zip(bp['boxes'], colors):
            patch.set_facecolor(color)
            patch.set_alpha(0.7)

    ax2.set_ylabel('LLM-as-Judge Score (1-5)')
    ax2.set_title('Score Distribution: UK vs General Questions')
    ax2.set_ylim(0.5, 5.5)

    # Add summary statistics
    uk_effect = calc_rag_effect(uk_questions)
    gen_effect = calc_rag_effect(general_questions)
    if gen_effect > 0 and not np.isnan(uk_effect):
        ratio = uk_effect / gen_effect
        summary = f'UK RAG effect: {uk_effect:+.2f}\nGeneral RAG effect: {gen_effect:+.2f}\nRatio: {ratio:.1f}x'
        ax2.text(0.98, 0.02, summary, transform=ax2.transAxes, fontsize=9,
                 verticalalignment='bottom', ha='right',
                 bbox=dict(boxstyle='round', facecolor='white', alpha=0.9))

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'uk_vs_general_rag_effect.png')
    plt.close(fig)


def plot_pisa_difficulty_rag_scaling(df: pd.DataFrame, output_path: Path, is_multi_model: bool):
    """Visualize how RAG benefit scales with PISA question difficulty level.

    Line plot showing RAG delta (best_rag - no_rag) at each PISA level.
    If multi-model, shows one line per model plus a bold aggregate line.
    Annotated with Spearman correlation.

    Args:
        df: DataFrame with evaluation results (must have pisaLevel column)
        output_path: Path to save output
        is_multi_model: Whether multiple models are present
    """
    if 'pisaLevel' not in df.columns or df['pisaLevel'].isna().all():
        return

    if 'llm_judge_overall' not in df.columns:
        return

    df_valid = df.dropna(subset=['llm_judge_overall', 'pisaLevel']).copy()
    pisa_levels = sorted(df_valid['pisaLevel'].unique())

    if len(pisa_levels) < 2:
        return

    fig, ax = plt.subplots(figsize=qconfig.FIGSIZE_QUALITY_COMPARISON)

    def calc_level_deltas(subset):
        """Calculate best_rag - no_rag delta for each PISA level."""
        deltas = {}
        for level in pisa_levels:
            level_data = subset[subset['pisaLevel'] == level]
            no_rag_mean = level_data[level_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            rag_data = level_data[level_data['ragConfig'] != 'no_rag']
            if len(rag_data) > 0 and not np.isnan(no_rag_mean):
                rag_means = rag_data.groupby('ragConfig')['llm_judge_overall'].mean()
                best_rag_mean = rag_means.max()
                deltas[level] = best_rag_mean - no_rag_mean
            else:
                deltas[level] = np.nan
        return deltas

    if is_multi_model:
        models = get_models_by_size(df_valid)
        for model in models:
            model_key = get_model_key(model)
            color = qconfig.vizconfig.MODEL_COLORS.get(model_key, '#95A5A6')
            model_data = df_valid[df_valid['model'] == model]
            deltas = calc_level_deltas(model_data)

            levels = sorted(deltas.keys())
            values = [deltas[l] for l in levels]
            ax.plot(levels, values, 'o-', color=color, alpha=0.6, linewidth=1.5,
                    markersize=6, label=format_model_name(model))

    # Aggregate line (all data)
    agg_deltas = calc_level_deltas(df_valid)
    agg_levels = sorted(agg_deltas.keys())
    agg_values = [agg_deltas[l] for l in agg_levels]

    valid_levels = [l for l, v in zip(agg_levels, agg_values) if not np.isnan(v)]
    valid_values = [v for v in agg_values if not np.isnan(v)]

    ax.plot(valid_levels, valid_values, 's-', color='black', linewidth=2.5,
            markersize=8, label='Aggregate', zorder=5)

    # Spearman correlation annotation
    if len(valid_levels) >= 3:
        rho, p_val = spearmanr(valid_levels, valid_values)
        sig = '***' if p_val < 0.001 else '**' if p_val < 0.01 else '*' if p_val < 0.05 else ''
        ax.text(0.02, 0.98, f'Spearman rho = {rho:.3f}{sig}\np = {p_val:.4f}',
                transform=ax.transAxes, fontsize=10, verticalalignment='top',
                bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.9))

    ax.axhline(y=0, color='gray', linestyle='--', linewidth=0.8, alpha=0.5)
    ax.set_xlabel('PISA Difficulty Level')
    ax.set_ylabel('RAG Benefit (best_rag - no_rag)')
    ax.set_title('RAG Benefit Scales with Question Difficulty')
    ax.set_xticks(pisa_levels)
    ax.set_xticklabels([f'Level {int(l)}' for l in pisa_levels])
    ax.legend(loc='best', fontsize=8)

    plt.tight_layout()
    qconfig.save_quality_figure(fig, output_path / 'pisa_difficulty_rag_scaling.png')
    plt.close(fig)
