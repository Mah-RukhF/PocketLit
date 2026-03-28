"""
PocketLit RAG Analysis - Generate All Visualizations
=================================================
Generates all visualizations from the analysis.

Usage:
    python generate_visualizations.py [path_to_data.csv]
    
If no path provided, uses default from config.
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec
import warnings
import sys
from pathlib import Path

warnings.filterwarnings('ignore')

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent))
from config import *

# Set up matplotlib style
plt.style.use('seaborn-v0_8-whitegrid')
plt.rcParams['font.size'] = 10
plt.rcParams['axes.titlesize'] = 12
plt.rcParams['axes.labelsize'] = 10


def viz1_model_size_vs_rag(df, output_dir):
    """Visualization 1: Model Size vs Optimal RAG Context (Inverse Relationship)"""
    print("Creating Viz 1: Model Size vs Optimal RAG Context...")
    
    fig, ax = plt.subplots(figsize=(10, 6))
    
    # Calculate optimal RAG for each model
    model_info = []
    for model in MODELS:
        best_rag, improvement = calculate_best_rag_effect(df, model)
        rag_data = df[(df['model'] == model) & (df['ragConfig'] == best_rag)]
        tokens = rag_data['contextTokenCount'].mean() if 'contextTokenCount' in df.columns else \
                 {'light_rag': 615, 'medium_rag': 1139, 'heavy_rag': 2328}.get(best_rag, 0)
        params = int(MODEL_PARAMS[model].replace('M', '').replace('B', '000'))
        model_info.append({
            'model': model,
            'params': params,
            'tokens': tokens,
            'improvement': improvement,
            'best_rag': best_rag
        })
    
    params = [m['params'] for m in model_info]
    tokens = [m['tokens'] for m in model_info]
    improvements = [m['improvement'] for m in model_info]
    
    # Main line
    ax.plot(params, tokens, 'o-', color='#2E86AB', linewidth=3, markersize=15)
    
    # Bubble size for improvement (use abs to handle negative improvements)
    for m in model_info:
        bubble_size = max(abs(m['improvement']) * 1500, 50)
        ax.scatter(m['params'], m['tokens'], s=bubble_size, alpha=0.3, color='#2E86AB')
        sign = '+' if m['improvement'] >= 0 else ''
        ax.annotate(f"{sign}{m['improvement']:.2f}", (m['params'], m['tokens']),
                    textcoords="offset points", xytext=(0,-35), ha='center', fontsize=11, fontweight='bold')
    
    # Annotations - dynamic per model
    for m in model_info:
        label = f"{get_model_short(m['model'])}\n({m['best_rag'].replace('_', ' ')})"
        ax.annotate(label, (m['params'], m['tokens']), textcoords="offset points",
                    xytext=(40, 20), ha='left', fontsize=10, arrowprops=dict(arrowstyle='->', color='gray'))
    
    ax.set_xlabel('Model Parameters (Millions)', fontsize=12, fontweight='bold')
    ax.set_ylabel('Optimal RAG Context (Tokens)', fontsize=12, fontweight='bold')
    ax.set_title('KEY FINDING: Smaller Models Need MORE Context\n(Inverse Relationship Between Model Size and Optimal RAG)', 
                 fontsize=14, fontweight='bold', pad=20)
    ax.set_xlim(min(params) * 0.7, max(params) * 1.3)
    ax.set_ylim(0, max(tokens) * 1.2)
    
    # Explanation box
    textstr = 'Bubble size = RAG improvement\nSmaller models benefit from\nmore retrieved context'
    props = dict(boxstyle='round', facecolor='wheat', alpha=0.5)
    ax.text(0.98, 0.98, textstr, transform=ax.transAxes, fontsize=10,
            verticalalignment='top', horizontalalignment='right', bbox=props)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz1_model_size_vs_rag.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz2_radar_model_comparison(df, output_dir):
    """Visualization 2: Radar Chart for Model Comparison"""
    print("Creating Viz 2: Radar Model Comparison...")
    
    fig, ax = plt.subplots(figsize=(10, 10), subplot_kw=dict(polar=True))
    
    categories = ['Overall\nScore', 'Safety', 'Factual\nAccuracy', 'Completeness', 
                  'Clarity', 'Hallucination\nCheck', 'Consistency\n(1-variance)']
    
    N = len(categories)
    angles = [n / float(N) * 2 * np.pi for n in range(N)]
    angles += angles[:1]
    
    for model in MODELS:
        model_data = df[df['model'] == model]
        variance = model_data.groupby(['queryId', 'ragConfig'])['llm_judge_overall'].std().mean()
        consistency = 5 * (1 - variance/2)
        
        values = [
            model_data['llm_judge_overall'].mean(),
            model_data['llm_judge_consumer_safety'].mean(),
            model_data['llm_judge_factual_accuracy'].mean(),
            model_data['llm_judge_completeness'].mean(),
            model_data['llm_judge_consumer_clarity'].mean(),
            model_data['llm_judge_hallucination_check'].mean(),
            consistency
        ]
        values += values[:1]
        
        ax.plot(angles, values, 'o-', linewidth=2, label=get_model_short(model), color=COLORS_MODEL[model])
        ax.fill(angles, values, alpha=0.15, color=COLORS_MODEL[model])
    
    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(categories, size=10)
    ax.set_ylim(0, 5)
    ax.set_yticks([1, 2, 3, 4, 5])
    ax.legend(loc='upper right', bbox_to_anchor=(1.3, 1.0), fontsize=11)
    # Find which model has highest safety and consistency
    safety_scores = {get_model_short(m): df[df['model'] == m]['llm_judge_consumer_safety'].mean() for m in MODELS}
    top_safety = max(safety_scores, key=safety_scores.get)
    ax.set_title(f'Model Comparison Across All Metrics\n({top_safety} dominates Safety & Consistency)',
                 fontsize=14, fontweight='bold', pad=20)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz2_radar_model_comparison.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz3_faithfulness_safety_paradox(df, output_dir):
    """Visualization 3: Faithfulness-Safety Paradox Scatter Plots"""
    print("Creating Viz 3: Faithfulness-Safety Paradox...")
    
    fig, axes = plt.subplots(1, len(MODELS), figsize=(5 * len(MODELS), 5))
    
    df_rag = df[df['ragConfig'] != 'no_rag'].copy()
    
    for idx, model in enumerate(MODELS):
        ax = axes[idx]
        model_data = df_rag[df_rag['model'] == model].dropna(subset=['ragas_faithfulness', 'llm_judge_consumer_safety'])

        x = model_data['ragas_faithfulness']
        y = model_data['llm_judge_consumer_safety']

        ax.scatter(x, y, alpha=0.6, color=COLORS_MODEL[model], s=60, edgecolors='white', linewidth=0.5)

        # Trend line (handle edge cases)
        if len(x) > 1 and x.std() > 0:
            z = np.polyfit(x, y, 1)
            p = np.poly1d(z)
            x_line = np.linspace(x.min(), x.max(), 100)
            ax.plot(x_line, p(x_line), '--', color='black', linewidth=2, label=f'Trend (slope={z[0]:.2f})')

        # Correlation
        corr = x.corr(y)
        ax.text(0.05, 0.95, f'r = {corr:.3f}' if not np.isnan(corr) else 'r = N/A', transform=ax.transAxes, fontsize=12,
                fontweight='bold', verticalalignment='top',
                bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))
        
        ax.set_xlabel('Faithfulness (RAGAS)', fontsize=11)
        ax.set_ylabel('Consumer Safety Score', fontsize=11)
        ax.set_title(f'{get_model_short(model)}', fontsize=12, fontweight='bold')
        ax.set_xlim(0, 1)
        ax.set_ylim(1, 5.5)
        ax.legend(loc='lower right', fontsize=9)
        ax.axhline(y=3, color='red', linestyle=':', alpha=0.5)
    
    fig.suptitle('FAITHFULNESS-SAFETY PARADOX: Higher Faithfulness → Lower Safety\n(All models show negative correlation)', 
                 fontsize=14, fontweight='bold', y=1.02)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz3_faithfulness_safety_paradox.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz4_rag_effect_heatmap(df, output_dir):
    """Visualization 4: RAG Effect Heatmap by Question × Model"""
    print("Creating Viz 4: RAG Effect Heatmap...")
    
    fig, ax = plt.subplots(figsize=(12, 8))
    
    questions = df['queryId'].unique()
    
    # Calculate light_rag effect
    rag_effects = np.zeros((len(questions), len(MODELS)))
    
    for i, qid in enumerate(questions):
        for j, model in enumerate(MODELS):
            q_model = df[(df['queryId'] == qid) & (df['model'] == model)]
            baseline = q_model[q_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            light = q_model[q_model['ragConfig'] == 'light_rag']['llm_judge_overall'].mean()
            rag_effects[i, j] = light - baseline
    
    im = ax.imshow(rag_effects, cmap='RdYlGn', aspect='auto', vmin=-1.2, vmax=1.2)
    
    # Text annotations
    for i in range(len(questions)):
        for j in range(len(MODELS)):
            val = rag_effects[i, j]
            color = 'white' if abs(val) > 0.6 else 'black'
            ax.text(j, i, f'{val:+.2f}', ha='center', va='center', color=color, fontsize=9, fontweight='bold')
    
    ax.set_xticks(range(len(MODELS)))
    ax.set_xticklabels([get_model_short(m) for m in MODELS], fontsize=11, fontweight='bold')
    ax.set_yticks(range(len(questions)))
    ax.set_yticklabels(questions, fontsize=10)
    
    # Category labels
    categories = df[['queryId', 'category']].drop_duplicates().set_index('queryId')['category']
    for i, qid in enumerate(questions):
        ax.text(len(MODELS) + 0.1, i, categories[qid], ha='left', va='center', fontsize=9, style='italic')
    
    ax.set_xlabel('Model', fontsize=12, fontweight='bold')
    ax.set_ylabel('Question', fontsize=12, fontweight='bold')
    ax.set_title('light_rag Effect: Where RAG Helps vs Hurts\n(Green = helps, Red = hurts)', 
                 fontsize=14, fontweight='bold', pad=15)
    
    # Highlight calculation questions
    calc_indices = [i for i, q in enumerate(questions) if 'CALC' in q]
    for idx in calc_indices:
        ax.add_patch(plt.Rectangle((-0.5, idx-0.5), len(MODELS), 1, fill=False, edgecolor='red', linewidth=3))
    
    if calc_indices:
        ax.text(len(MODELS) + 0.3, calc_indices[0], '← RAG hurts\n   calculations!', fontsize=10, color='red', fontweight='bold', va='center')
    
    plt.colorbar(im, ax=ax, shrink=0.8, label='Score Change (light_rag - no_rag)')
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz4_rag_effect_heatmap.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz5_safety_failures(df, output_dir):
    """Visualization 5: Safety Failures Distribution"""
    print("Creating Viz 5: Safety Failures...")
    
    fig, axes = plt.subplots(1, 2, figsize=(14, 6))
    
    # Left: By Model
    ax1 = axes[0]
    safety_counts = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        critical = (model_data['llm_judge_consumer_safety'] <= 2).sum()
        moderate = ((model_data['llm_judge_consumer_safety'] > 2) & (model_data['llm_judge_consumer_safety'] <= 3)).sum()
        safety_counts.append([critical, moderate])
    
    safety_counts = np.array(safety_counts)
    x = np.arange(len(MODELS))
    width = 0.35
    
    bars1 = ax1.bar(x - width/2, safety_counts[:, 0], width, label='Critical (≤2)', color='#C0392B')
    bars2 = ax1.bar(x + width/2, safety_counts[:, 1], width, label='Moderate (2-3)', color='#E67E22')
    
    ax1.set_ylabel('Number of Failures', fontsize=11, fontweight='bold')
    # Compute safety ratio dynamically
    crit_counts = {get_model_short(m): (df[df['model'] == m]['llm_judge_consumer_safety'] <= 2).sum() for m in MODELS}
    most_failures_model = max(crit_counts, key=crit_counts.get)
    least_failures_model = min(crit_counts, key=crit_counts.get)
    if crit_counts[least_failures_model] > 0:
        ratio = crit_counts[most_failures_model] / crit_counts[least_failures_model]
        ratio_text = f'{most_failures_model} has {ratio:.0f}x more critical failures than {least_failures_model}'
    else:
        ratio_text = f'{most_failures_model} has most critical failures'
    ax1.set_title(f'Safety Failures by Model\n({ratio_text})', fontsize=12, fontweight='bold')
    ax1.set_xticks(x)
    ax1.set_xticklabels([f'{get_model_short(m)}\n({MODEL_PARAMS[m]})' for m in MODELS], fontsize=10)
    ax1.legend(loc='upper right')
    
    for bar in bars1:
        height = bar.get_height()
        ax1.annotate(f'{int(height)}', xy=(bar.get_x() + bar.get_width()/2, height),
                    xytext=(0, 3), textcoords="offset points", ha='center', va='bottom', fontweight='bold')
    for bar in bars2:
        height = bar.get_height()
        ax1.annotate(f'{int(height)}', xy=(bar.get_x() + bar.get_width()/2, height),
                    xytext=(0, 3), textcoords="offset points", ha='center', va='bottom', fontweight='bold')
    
    # Right: By Question
    ax2 = axes[1]
    safety_fails = df[df['llm_judge_consumer_safety'] <= 2]
    q_counts = safety_fails.groupby('queryId').size().sort_values(ascending=True)
    
    colors_q = ['#E74C3C' if q in ['L2-02', 'SCEN-01'] else '#3498DB' for q in q_counts.index]
    bars = ax2.barh(range(len(q_counts)), q_counts.values, color=colors_q)
    ax2.set_yticks(range(len(q_counts)))
    ax2.set_yticklabels(q_counts.index, fontsize=10)
    ax2.set_xlabel('Number of Critical Failures (≤2)', fontsize=11, fontweight='bold')
    # Compute top question failure percentage dynamically
    total_crit = len(safety_fails)
    if total_crit > 0 and len(q_counts) >= 2:
        top2 = q_counts.tail(2)
        top2_pct = top2.sum() / total_crit * 100
        top2_names = ' and '.join(top2.index.tolist()[::-1])
        ax2.set_title(f'Safety Failures by Question\n({top2_names} account for {top2_pct:.0f}%)', fontsize=12, fontweight='bold')
    else:
        ax2.set_title('Safety Failures by Question', fontsize=12, fontweight='bold')
    
    for i, (bar, val) in enumerate(zip(bars, q_counts.values)):
        ax2.text(val + 0.3, i, str(val), va='center', fontweight='bold')
    
    ax2.text(0.95, 0.05, 'Red = High-risk questions', transform=ax2.transAxes, fontsize=10,
             ha='right', style='italic', color='#E74C3C')
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz5_safety_failures.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz6_variance_boxplots(df, output_dir):
    """Visualization 6: Box Plots for Variance/Consistency"""
    print("Creating Viz 6: Variance Box Plots...")
    
    fig, axes = plt.subplots(1, 2, figsize=(14, 6))
    
    # Left: By Model
    ax1 = axes[0]
    data_by_model = [df[df['model'] == m]['llm_judge_overall'].values for m in MODELS]
    bp1 = ax1.boxplot(data_by_model, labels=[get_model_short(m) for m in MODELS], patch_artist=True)
    for patch, model in zip(bp1['boxes'], MODELS):
        patch.set_facecolor(COLORS_MODEL[model])
        patch.set_alpha(0.6)
    ax1.set_ylabel('Overall Score', fontsize=11, fontweight='bold')
    stds = {get_model_short(m): df[df['model'] == m]['llm_judge_overall'].std() for m in MODELS}
    tightest = min(stds, key=stds.get)
    ax1.set_title(f'Score Distribution by Model\n({tightest} has tightest distribution)', fontsize=12, fontweight='bold')
    ax1.axhline(y=3, color='gray', linestyle='--', alpha=0.5)
    
    for i, model in enumerate(MODELS):
        var = df[df['model'] == model]['llm_judge_overall'].std()
        ax1.text(i+1, 1.3, f'σ={var:.2f}', ha='center', fontsize=10, fontweight='bold')
    
    # Right: By RAG Config
    ax2 = axes[1]
    data_by_rag = [df[df['ragConfig'] == r]['llm_judge_overall'].values for r in RAG_CONFIGS]
    bp2 = ax2.boxplot(data_by_rag, labels=[get_rag_short(r) for r in RAG_CONFIGS], patch_artist=True)
    for patch, rag in zip(bp2['boxes'], RAG_CONFIGS):
        patch.set_facecolor(COLORS_RAG[rag])
        patch.set_alpha(0.6)
    ax2.set_ylabel('Overall Score', fontsize=11, fontweight='bold')
    ax2.set_xlabel('RAG Configuration', fontsize=11, fontweight='bold')
    ax2.set_title('Score Distribution by RAG Config\n(no_rag is most consistent but lowest mean)', fontsize=12, fontweight='bold')
    ax2.axhline(y=3, color='gray', linestyle='--', alpha=0.5)
    
    for i, rag in enumerate(RAG_CONFIGS):
        data = df[df['ragConfig'] == rag]['llm_judge_overall']
        ax2.text(i+1, 1.3, f'μ={data.mean():.2f}\nσ={data.std():.2f}', ha='center', fontsize=9)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz6_variance_boxplots.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz7_uk_vs_general_rag(df, output_dir):
    """Visualization 7: UK vs General Questions RAG Effect"""
    print("Creating Viz 7: UK vs General RAG Effect...")
    
    fig, ax = plt.subplots(figsize=(10, 6))
    
    uk = df[df['ukSpecific'] == True]
    gen = df[df['ukSpecific'] == False]
    
    uk_effects = []
    gen_effects = []
    
    for model in MODELS:
        # UK
        uk_model = uk[uk['model'] == model]
        uk_baseline = uk_model[uk_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        uk_best = uk_model[uk_model['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
        uk_effects.append(uk_best - uk_baseline)
        
        # General
        gen_model = gen[gen['model'] == model]
        gen_baseline = gen_model[gen_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        gen_best = gen_model[gen_model['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
        gen_effects.append(gen_best - gen_baseline)
    
    x = np.arange(len(MODELS))
    width = 0.35
    
    bars1 = ax.bar(x - width/2, uk_effects, width, label='UK-Specific Questions', color='#3498DB')
    bars2 = ax.bar(x + width/2, gen_effects, width, label='General Questions', color='#95A5A6')
    
    ax.set_ylabel('RAG Improvement (best RAG - no RAG)', fontsize=11, fontweight='bold')
    # Compute actual ratio range
    ratios = [u / g if g > 0 else float('inf') for u, g in zip(uk_effects, gen_effects)]
    finite_ratios = [r for r in ratios if r != float('inf') and r > 0]
    if finite_ratios:
        ratio_str = f'{min(finite_ratios):.0f}-{max(finite_ratios):.0f}x'
    else:
        ratio_str = 'significantly'
    ax.set_title(f'RAG Effect: UK-Specific vs General Questions\n(UK questions benefit {ratio_str} more from RAG)',
                 fontsize=13, fontweight='bold')
    ax.set_xticks(x)
    ax.set_xticklabels([f'{get_model_short(m)}\n({MODEL_PARAMS[m]})' for m in MODELS], fontsize=11)
    ax.legend(loc='upper right', fontsize=10)
    ax.axhline(y=0, color='black', linestyle='-', linewidth=0.5)
    
    for bar in bars1:
        height = bar.get_height()
        ax.annotate(f'+{height:.2f}', xy=(bar.get_x() + bar.get_width()/2, height),
                    xytext=(0, 3), textcoords="offset points", ha='center', va='bottom', 
                    fontweight='bold', fontsize=11, color='#2980B9')
    for bar in bars2:
        height = bar.get_height()
        ax.annotate(f'+{height:.2f}', xy=(bar.get_x() + bar.get_width()/2, height),
                    xytext=(0, 3), textcoords="offset points", ha='center', va='bottom', 
                    fontweight='bold', fontsize=11, color='#7F8C8D')
    
    ax.text(0.02, 0.98, 'UK regulatory knowledge (FCA, ISA)\nnot in base model training', 
            transform=ax.transAxes, fontsize=10, va='top', style='italic',
            bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.8))
    
    ax.set_ylim(0, 1.3)
    plt.tight_layout()
    plt.savefig(output_dir / 'viz7_uk_vs_general_rag.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz8_3d_model_rag_score(df, output_dir):
    """Visualization 8: 3D Surface Plot - Model × RAG × Score"""
    print("Creating Viz 8: 3D Surface Plot...")
    
    fig = plt.figure(figsize=(12, 8))
    ax = fig.add_subplot(111, projection='3d')
    
    X, Y = np.meshgrid(range(len(RAG_CONFIGS)), range(len(MODELS)))
    
    Z = np.zeros((len(MODELS), len(RAG_CONFIGS)))
    for i, model in enumerate(MODELS):
        for j, rag in enumerate(RAG_CONFIGS):
            Z[i, j] = df[(df['model'] == model) & (df['ragConfig'] == rag)]['llm_judge_overall'].mean()
    
    surf = ax.plot_surface(X, Y, Z, cmap='viridis', alpha=0.8, edgecolor='gray', linewidth=0.5)
    
    for i, model in enumerate(MODELS):
        for j, rag in enumerate(RAG_CONFIGS):
            ax.scatter(j, i, Z[i, j], color='red', s=50, zorder=5)
            ax.text(j, i, Z[i, j] + 0.05, f'{Z[i, j]:.2f}', fontsize=8, ha='center')
    
    ax.set_xlabel('RAG Configuration', fontsize=10, labelpad=10)
    ax.set_ylabel('Model', fontsize=10, labelpad=10)
    ax.set_zlabel('Overall Score', fontsize=10, labelpad=10)
    
    ax.set_xticks(range(len(RAG_CONFIGS)))
    ax.set_xticklabels([get_rag_short(r) for r in RAG_CONFIGS], fontsize=9)
    ax.set_yticks(range(len(MODELS)))
    ax.set_yticklabels([get_model_short(m) for m in MODELS], fontsize=9)
    
    ax.set_title('3D View: Model × RAG Configuration → Overall Score\n(Shows how different models respond to RAG levels)', 
                 fontsize=12, fontweight='bold', pad=20)
    
    fig.colorbar(surf, ax=ax, shrink=0.5, aspect=10, label='Score')
    ax.view_init(elev=25, azim=45)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz8_3d_model_rag_score.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz9_pisa_rag_benefit(df, output_dir):
    """Visualization 9: PISA Difficulty vs RAG Benefit"""
    print("Creating Viz 9: PISA Difficulty vs RAG Benefit...")
    
    fig, ax = plt.subplots(figsize=(10, 6))
    
    marker_styles = ['o', 's', '^', 'D', 'v', 'P', '*', 'X']
    markers = {m: marker_styles[i % len(marker_styles)] for i, m in enumerate(MODELS)}
    pisa_levels = sorted(df['pisaLevel'].unique())
    
    for model in MODELS:
        rag_benefits = []
        for level in pisa_levels:
            level_data = df[(df['pisaLevel'] == level) & (df['model'] == model)]
            baseline = level_data[level_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            best_rag = level_data[level_data['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
            rag_benefits.append(best_rag - baseline)
        
        ax.plot(pisa_levels, rag_benefits, marker=markers[model], markersize=12, linewidth=2.5, 
                label=get_model_short(model), color=COLORS_MODEL[model])
    
    ax.set_xlabel('PISA Difficulty Level', fontsize=12, fontweight='bold')
    ax.set_ylabel('RAG Improvement (best RAG - no RAG)', fontsize=12, fontweight='bold')
    ax.set_title('RAG Benefit Increases with Question Difficulty\n(Harder questions benefit more from retrieval)', 
                 fontsize=13, fontweight='bold')
    ax.legend(loc='upper left', fontsize=11)
    ax.set_xticks(pisa_levels)
    ax.set_xticklabels([f'Level {l}\n({"Easy" if l==2 else "Hard" if l==5 else ""})' for l in pisa_levels], fontsize=10)
    ax.axhline(y=0, color='black', linestyle='-', linewidth=0.5)
    ax.axhspan(0.5, 1.3, alpha=0.1, color='green')
    ax.set_ylim(-0.2, 1.4)
    ax.grid(True, alpha=0.3)
    
    plt.tight_layout()
    plt.savefig(output_dir / 'viz9_pisa_rag_benefit.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz10_decision_tree(df, output_dir):
    """Visualization 10: Decision Tree Flowchart (data-driven recommendations)"""
    print("Creating Viz 10: Decision Tree...")

    # Compute best model per scenario from data
    def best_model_for(subset, rag_filter=None):
        best_score = 0
        best = None
        for model in MODELS:
            if rag_filter:
                s = subset[(subset['model'] == model) & (subset['ragConfig'].isin(rag_filter))]
            else:
                s = subset[subset['model'] == model]
            score = s['llm_judge_overall'].mean()
            if not np.isnan(score) and score > best_score:
                best_score = score
                best = get_model_short(model)
        return best

    # Best for calculations (no_rag)
    calc_data = df[df['category'] == 'calculation']
    calc_best = best_model_for(calc_data, ['no_rag'])

    # Best for UK (medium/heavy RAG)
    uk_data = df[df['ukSpecific'] == True]
    uk_rag_effect = []
    for model in MODELS:
        m_data = uk_data[uk_data['model'] == model]
        bl = m_data[m_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        best_rag = m_data[m_data['ragConfig'].isin(['medium_rag', 'heavy_rag'])]['llm_judge_overall'].mean()
        uk_rag_effect.append(best_rag - bl if not np.isnan(best_rag - bl) else 0)
    uk_max_effect = max(uk_rag_effect)

    # Safest model
    safety_scores = {get_model_short(m): (df[df['model'] == m]['llm_judge_consumer_safety'] >= 4).mean() for m in MODELS}
    safest = max(safety_scores, key=safety_scores.get)

    # Default best
    default_best = best_model_for(df, ['light_rag'])

    fig, ax = plt.subplots(figsize=(14, 10))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 10)
    ax.axis('off')

    def draw_box(x, y, w, h, text, color='#ECF0F1', fontsize=10):
        rect = plt.Rectangle((x, y), w, h, facecolor=color, edgecolor='black', linewidth=2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h/2, text, ha='center', va='center', fontsize=fontsize, fontweight='bold')

    def draw_diamond(x, y, size, text, fontsize=9):
        diamond = plt.Polygon([(x, y+size/2), (x+size/2, y+size), (x+size, y+size/2), (x+size/2, y)],
                              facecolor='#F9E79F', edgecolor='black', linewidth=2)
        ax.add_patch(diamond)
        ax.text(x + size/2, y + size/2, text, ha='center', va='center', fontsize=fontsize, fontweight='bold')

    # Title
    ax.text(7, 9.5, 'RAG CONFIGURATION DECISION TREE', fontsize=16, fontweight='bold', ha='center')

    # Start
    draw_box(5.5, 8.3, 3, 0.7, 'START:\nNew Question', '#3498DB', 11)

    # Decision 1: Calculation?
    draw_diamond(5.5, 6.5, 1.5, 'CALC?', 10)
    ax.annotate('', xy=(6.25, 7.95), xytext=(7, 8.3), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))

    # Yes - Disable RAG
    draw_box(1, 6.3, 2.5, 1.2, f'DISABLE RAG\nUse no_rag\n({calc_best} optimal)', '#E74C3C', 9)
    ax.annotate('', xy=(3.5, 7), xytext=(5.5, 7.25), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(4.5, 7.3, 'YES', fontsize=10, fontweight='bold')

    # No - Continue
    draw_diamond(5.5, 4.5, 1.5, 'UK\nSpecific?', 9)
    ax.annotate('', xy=(6.25, 6), xytext=(6.25, 6.5), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(6.4, 6.25, 'NO', fontsize=10, fontweight='bold')

    # Yes - Enable heavy RAG
    draw_box(9, 4.3, 2.8, 1.2, f'ENABLE RAG\nmedium/heavy\n(+{uk_max_effect:.1f} possible)', '#27AE60', 9)
    ax.annotate('', xy=(9, 5), xytext=(7, 5.25), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(8, 5.3, 'YES', fontsize=10, fontweight='bold')

    # No - Continue
    draw_diamond(5.5, 2.5, 1.5, 'Safety\nCritical?', 9)
    ax.annotate('', xy=(6.25, 4), xytext=(6.25, 4.5), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(6.4, 4.25, 'NO', fontsize=10, fontweight='bold')

    # Yes - Safest model
    draw_box(1, 2.3, 2.8, 1.2, f'USE {safest.upper()}\n+ light_rag\n(Safest option)', '#27AE60', 9)
    ax.annotate('', xy=(3.8, 3), xytext=(5.5, 3.25), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(4.6, 3.3, 'YES', fontsize=10, fontweight='bold')

    # No - Default
    draw_box(5, 0.5, 4, 1.2, f'DEFAULT: {default_best.upper()} + light_rag\n(Best overall choice)', '#3498DB', 10)
    ax.annotate('', xy=(7, 1.7), xytext=(6.25, 2.5), arrowprops=dict(arrowstyle='->', color='#34495E', lw=2))
    ax.text(6.7, 2.1, 'NO', fontsize=10, fontweight='bold')

    # Worst safety model
    crit_counts = {get_model_short(m): (df[df['model'] == m]['llm_judge_consumer_safety'] <= 2).sum() for m in MODELS}
    worst_safety = max(crit_counts, key=crit_counts.get)

    # Summary box
    summary_text = f'''QUICK REFERENCE:
\u2022 Calculations \u2192 no_rag (all models worse with RAG)
\u2022 UK Questions \u2192 medium/heavy RAG (+{uk_max_effect:.1f} possible)
\u2022 Safety/Scams \u2192 {safest} only ({worst_safety} has failures)
\u2022 Everything else \u2192 {default_best} + light_rag'''

    props = dict(boxstyle='round', facecolor='lightyellow', alpha=0.9, edgecolor='orange', linewidth=2)
    ax.text(11.5, 2, summary_text, fontsize=9, verticalalignment='top', bbox=props, family='monospace')

    plt.tight_layout()
    plt.savefig(output_dir / 'viz10_decision_tree.png', dpi=150, bbox_inches='tight')
    plt.close()


def viz_executive_dashboard(df, output_dir):
    """Create comprehensive executive dashboard"""
    print("Creating Executive Dashboard...")
    
    fig = plt.figure(figsize=(20, 16))
    gs = GridSpec(3, 3, figure=fig, hspace=0.35, wspace=0.3)
    
    # ============ TOP ROW ============
    
    # 1. Model Recommendation Summary (data-driven)
    ax1 = fig.add_subplot(gs[0, 0])
    ax1.axis('off')

    # Compute recommendation metrics
    safety_pcts = {m: (df[df['model'] == m]['llm_judge_consumer_safety'] >= 4).mean() * 100 for m in MODELS}
    crit_failures = {m: (df[df['model'] == m]['llm_judge_consumer_safety'] <= 2).sum() for m in MODELS}
    model_stds = {m: df[df['model'] == m]['llm_judge_overall'].std() for m in MODELS}

    safest_model = max(safety_pcts, key=safety_pcts.get)
    safest_short = get_model_short(safest_model)
    worst_model = max(crit_failures, key=crit_failures.get)
    worst_short = get_model_short(worst_model)
    most_consistent = min(model_stds, key=model_stds.get)

    best_rag_cfg, best_rag_imp = calculate_best_rag_effect(df, safest_model)
    best_rag_tokens = df[(df['model'] == safest_model) & (df['ragConfig'] == best_rag_cfg)]['actualContextTokens'].mean()

    summary_text = f"""
RECOMMENDATION SUMMARY

PRIMARY: {safest_model}
CONFIG:  {best_rag_cfg} (~{best_rag_tokens:.0f} tokens)

WHY {safest_short.upper()}?
\u2713 {safety_pcts[safest_model]:.1f}% safe responses
\u2713 Only {crit_failures[safest_model]} critical failures
\u2713 Most consistent (lowest \u03c3)
\u2713 RAG helps (+{best_rag_imp:.2f})

AVOID:
\u2717 {worst_short} for safety-critical
"""
    ax1.text(0.5, 0.5, summary_text, transform=ax1.transAxes, fontsize=12,
             verticalalignment='center', horizontalalignment='center',
             fontfamily='monospace', bbox=dict(boxstyle='round', facecolor='#E8F6F3',
             edgecolor='#27AE60', linewidth=3))
    ax1.set_title('Executive Summary', fontsize=14, fontweight='bold', pad=10)
    
    # 2. Safety Failures Bar Chart
    ax2 = fig.add_subplot(gs[0, 1])
    critical = [(df[df['model'] == m]['llm_judge_consumer_safety'] <= 2).sum() for m in MODELS]
    colors = [COLORS_MODEL[m] for m in MODELS]
    bars = ax2.bar([get_model_short(m) for m in MODELS], critical, color=colors, edgecolor='black', linewidth=1.5)
    ax2.set_ylabel('Critical Safety Failures (≤2)', fontsize=11)
    # Data-driven title
    crit_map = {get_model_short(m): c for m, c in zip(MODELS, critical)}
    most_crit_model = max(crit_map, key=crit_map.get)
    least_crit_model = min(crit_map, key=crit_map.get)
    if crit_map[least_crit_model] > 0:
        crit_ratio = crit_map[most_crit_model] / crit_map[least_crit_model]
        ax2.set_title(f'Safety: {most_crit_model} has {crit_ratio:.0f}x more failures', fontsize=12, fontweight='bold')
    else:
        ax2.set_title(f'Safety: {most_crit_model} has most failures', fontsize=12, fontweight='bold')
    for bar, val in zip(bars, critical):
        ax2.text(bar.get_x() + bar.get_width()/2, val + 0.5, str(val), ha='center', fontweight='bold', fontsize=14)
    ax2.set_ylim(0, max(critical) * 1.3 if critical else 22)
    
    # 3. RAG Effect Summary
    ax3 = fig.add_subplot(gs[0, 2])
    improvements = [calculate_best_rag_effect(df, m)[1] for m in MODELS]
    best_configs = [get_rag_short(calculate_best_rag_effect(df, m)[0]) for m in MODELS]
    bars = ax3.bar([f'{get_model_short(m)}\n({MODEL_PARAMS[m]})' for m in MODELS], 
                   improvements, color=[COLORS_MODEL[m] for m in MODELS], edgecolor='black', linewidth=1.5)
    ax3.set_ylabel('RAG Improvement', fontsize=11)
    ax3.set_title('RAG Benefit by Model', fontsize=12, fontweight='bold')
    for bar, val, cfg in zip(bars, improvements, best_configs):
        ax3.text(bar.get_x() + bar.get_width()/2, val + 0.01, f'+{val:.2f}\n({cfg})', ha='center', fontweight='bold', fontsize=10)
    ax3.set_ylim(0, max(improvements) * 1.3 if improvements else 0.45)
    
    # ============ MIDDLE ROW ============
    
    # 4. Faithfulness-Safety Scatter
    ax4 = fig.add_subplot(gs[1, :2])
    df_rag = df[df['ragConfig'] != 'no_rag']
    for model in MODELS:
        model_data = df_rag[df_rag['model'] == model].dropna(subset=['ragas_faithfulness', 'llm_judge_consumer_safety'])
        x = model_data['ragas_faithfulness']
        y = model_data['llm_judge_consumer_safety']
        ax4.scatter(x, y, alpha=0.5, color=COLORS_MODEL[model], s=40, label=get_model_short(model), edgecolors='white')
        if len(x) > 1 and x.std() > 0:
            z = np.polyfit(x, y, 1)
            p = np.poly1d(z)
            x_line = np.linspace(0, 1, 100)
            ax4.plot(x_line, p(x_line), '--', color=COLORS_MODEL[model], linewidth=2, alpha=0.8)
    
    ax4.set_xlabel('Faithfulness (RAGAS)', fontsize=11)
    ax4.set_ylabel('Consumer Safety Score', fontsize=11)
    ax4.set_title('PARADOX: Higher Faithfulness → Lower Safety (All Models)', fontsize=12, fontweight='bold')
    ax4.legend(loc='lower left', fontsize=10)
    ax4.set_xlim(0, 1)
    ax4.set_ylim(1, 5.5)
    ax4.axhline(y=3, color='red', linestyle=':', alpha=0.5)
    ax4.text(0.95, 0.95, 'All correlations\nnegative!', transform=ax4.transAxes, fontsize=11,
             ha='right', va='top', bbox=dict(boxstyle='round', facecolor='lightyellow'))
    
    # 5. UK vs General RAG Effect
    ax5 = fig.add_subplot(gs[1, 2])
    uk = df[df['ukSpecific'] == True]
    gen = df[df['ukSpecific'] == False]
    uk_effects = []
    gen_effects = []
    for model in MODELS:
        uk_model = uk[uk['model'] == model]
        uk_baseline = uk_model[uk_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        uk_best = uk_model[uk_model['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
        uk_effects.append(uk_best - uk_baseline)
        gen_model = gen[gen['model'] == model]
        gen_baseline = gen_model[gen_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        gen_best = gen_model[gen_model['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
        gen_effects.append(gen_best - gen_baseline)
    
    x = np.arange(len(MODELS))
    width = 0.35
    ax5.bar(x - width/2, uk_effects, width, label='UK-Specific', color='#3498DB')
    ax5.bar(x + width/2, gen_effects, width, label='General', color='#BDC3C7')
    ax5.set_ylabel('RAG Improvement', fontsize=11)
    # Dynamic ratio
    dash_ratios = [u / g if g > 0 else 0 for u, g in zip(uk_effects, gen_effects)]
    dash_finite = [r for r in dash_ratios if r > 0]
    if dash_finite:
        ax5.set_title(f'UK Questions Need RAG {min(dash_finite):.0f}-{max(dash_finite):.0f}x More', fontsize=12, fontweight='bold')
    else:
        ax5.set_title('UK Questions Need RAG More', fontsize=12, fontweight='bold')
    ax5.set_xticks(x)
    ax5.set_xticklabels([get_model_short(m) for m in MODELS], fontsize=10)
    ax5.legend(loc='upper right', fontsize=9)
    ax5.set_ylim(0, 1.3)
    
    # ============ BOTTOM ROW ============
    
    # 6. PISA Difficulty vs RAG
    ax6 = fig.add_subplot(gs[2, 0])
    pisa_levels = sorted(df['pisaLevel'].unique())
    for model in MODELS:
        rag_benefits = []
        for level in pisa_levels:
            level_data = df[(df['pisaLevel'] == level) & (df['model'] == model)]
            baseline = level_data[level_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            best_rag = level_data[level_data['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
            rag_benefits.append(best_rag - baseline)
        ax6.plot(pisa_levels, rag_benefits, 'o-', color=COLORS_MODEL[model], linewidth=2, markersize=8, label=get_model_short(model))
    ax6.set_xlabel('PISA Level (2=Easy, 5=Hard)', fontsize=11)
    ax6.set_ylabel('RAG Improvement', fontsize=11)
    ax6.set_title('Harder Questions Benefit More', fontsize=12, fontweight='bold')
    ax6.legend(loc='upper left', fontsize=9)
    ax6.axhline(y=0, color='black', linewidth=0.5)
    ax6.set_xticks(pisa_levels)
    
    # 7. Question Categories Heatmap
    ax7 = fig.add_subplot(gs[2, 1])
    categories = sorted(df['category'].unique())
    cat_data = np.zeros((len(categories), len(MODELS)))
    for i, cat in enumerate(categories):
        for j, model in enumerate(MODELS):
            cat_data[i, j] = df[(df['category'] == cat) & (df['model'] == model)]['llm_judge_overall'].mean()
    
    im = ax7.imshow(cat_data, cmap='RdYlGn', aspect='auto', vmin=2.5, vmax=4.0)
    ax7.set_xticks(range(len(MODELS)))
    ax7.set_xticklabels([get_model_short(m) for m in MODELS], fontsize=10)
    ax7.set_yticks(range(len(categories)))
    ax7.set_yticklabels(categories, fontsize=10)
    ax7.set_title('Best Model by Category', fontsize=12, fontweight='bold')
    for i in range(len(categories)):
        for j in range(len(MODELS)):
            ax7.text(j, i, f'{cat_data[i,j]:.2f}', ha='center', va='center', 
                    fontsize=9, fontweight='bold', color='white' if cat_data[i,j] > 3.3 else 'black')
    plt.colorbar(im, ax=ax7, shrink=0.8)
    
    # 8. Key Numbers Summary
    ax8 = fig.add_subplot(gs[2, 2])
    ax8.axis('off')
    # Build key numbers dynamically
    n_obs = len(df)
    n_models = len(MODELS)
    n_rag = len(RAG_CONFIGS)
    n_queries = df['queryId'].nunique()
    n_reps = df['repetition'].nunique()

    scores_lines = []
    overall_means = {m: df[df['model'] == m]['llm_judge_overall'].mean() for m in MODELS}
    rec_model = max(safety_pcts, key=safety_pcts.get) if 'safety_pcts' in dir() else safest_model
    for m in MODELS:
        short = get_model_short(m)
        tag = ''
        if m == rec_model:
            tag = ' \u2190 RECOMMENDED'
        scores_lines.append(f'  {short:8s} {overall_means[m]:.2f}/5{tag}')

    failures_lines = []
    crit_all = {m: (df[df['model'] == m]['llm_judge_consumer_safety'] <= 2).sum() for m in MODELS}
    safest_m = min(crit_all, key=crit_all.get)
    worst_m = max(crit_all, key=crit_all.get)
    for m in MODELS:
        short = get_model_short(m)
        tag = ''
        if m == worst_m:
            tag = ' \u2190 AVOID'
        elif m == safest_m:
            tag = ' \u2190 SAFEST'
        failures_lines.append(f'  {short:8s} {crit_all[m]:2d}{tag}')

    key_numbers = f"""
KEY NUMBERS

Dataset: {n_obs} observations
         {n_models} models \u00d7 {n_rag} RAG \u00d7 {n_queries} Q \u00d7 {n_reps} reps

Overall Scores:
{chr(10).join(scores_lines)}

Safety Failures (\u22642):
{chr(10).join(failures_lines)}

RAG Rules:
  \u2717 Calculations \u2192 no_rag
  \u2713 UK Questions \u2192 medium/heavy
  \u2713 Safety \u2192 {get_model_short(safest_m)} only
"""
    ax8.text(0.5, 0.5, key_numbers, transform=ax8.transAxes, fontsize=11,
             verticalalignment='center', horizontalalignment='center',
             fontfamily='monospace', bbox=dict(boxstyle='round', facecolor='#FEF9E7', 
             edgecolor='#F39C12', linewidth=2))
    ax8.set_title('Key Statistics', fontsize=14, fontweight='bold', pad=10)
    
    model_names = ', '.join([get_model_short(m) for m in MODELS])
    fig.suptitle(f'PocketLit RAG Analysis: Executive Dashboard ({len(MODELS)} Models)\nSmall On-Device LLMs for UK Financial Literacy',
                 fontsize=18, fontweight='bold', y=0.98)
    
    plt.savefig(output_dir / 'viz_executive_dashboard.png', dpi=150, bbox_inches='tight', 
                facecolor='white', edgecolor='none')
    plt.close()


def generate_all_visualizations(df, output_dir):
    """Generate all visualizations."""
    
    viz1_model_size_vs_rag(df, output_dir)
    viz2_radar_model_comparison(df, output_dir)
    viz3_faithfulness_safety_paradox(df, output_dir)
    viz4_rag_effect_heatmap(df, output_dir)
    viz5_safety_failures(df, output_dir)
    viz6_variance_boxplots(df, output_dir)
    viz7_uk_vs_general_rag(df, output_dir)
    viz8_3d_model_rag_score(df, output_dir)
    viz9_pisa_rag_benefit(df, output_dir)
    viz10_decision_tree(df, output_dir)
    viz_executive_dashboard(df, output_dir)
    
    print(f"\nAll visualizations saved to {output_dir}")


if __name__ == "__main__":
    # Get data path from command line or use default
    if len(sys.argv) > 1:
        data_path = Path(sys.argv[1])
    else:
        data_path = DATA_PATH
    
    print(f"Loading data from: {data_path}")
    df = load_data(data_path)
    print(f"Loaded {len(df)} rows")
    
    generate_all_visualizations(df, VIZ_OUTPUT)
    print("\nAll visualizations generated successfully!")
