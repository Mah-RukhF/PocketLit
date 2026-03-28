#!/usr/bin/env python3
"""
Latin Squares Performance Experiment — Visualizations
=====================================================

Reads the inference-level CSV produced by latin_squares_analysis.py
and generates publication-quality figures.

Usage:
    conda activate pocketlit
    python latin_squares_analysis.py        # first: produces CSV + stats
    python latin_squares_visualizations.py  # then:  produces figures

Outputs (all in results/figures/):
    fig_forest_plot.png          — Mixed-effects coefficients
    fig_session_trajectories.png — Within-session decode TPS (ICC spaghetti)
    fig_response_length.png      — Response-length confound analysis
    fig_model_rag_interaction.png— Model × RAG interaction effect
    fig_time_budget.png          — Prefill vs decode time breakdown
    fig_variance_decomposition.png — Variance attribution + Cohen's d
    fig_dvfs_throughput.png      — DVFS–throughput mechanism evidence
"""

from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import statsmodels.formula.api as smf
from scipy import stats
import warnings

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import visualization_config as vizconfig

warnings.filterwarnings('ignore')

# Apply publication-quality styling
vizconfig.apply_paper_style()

# ── Paths ──────────────────────────────────────────────────────
RESULTS_DIR = Path(__file__).resolve().parent / 'results'
FIGURES_DIR = RESULTS_DIR / 'figures'
FIGURES_DIR.mkdir(parents=True, exist_ok=True)
DATA_PATH = RESULTS_DIR / 'inference_data.csv'

# ── Constants (full-name-keyed for CSV data matching) ──
MODEL_COLORS = {vizconfig.MODEL_FULL_NAMES[k]: vizconfig.MODEL_COLORS[k] for k in vizconfig.MODEL_ORDER}
MODEL_SHORT = {vizconfig.MODEL_FULL_NAMES[k]: vizconfig.MODEL_DISPLAY_NAMES[k] for k in vizconfig.MODEL_ORDER}
MODEL_ORDER = [vizconfig.MODEL_FULL_NAMES[k] for k in vizconfig.MODEL_ORDER]
RAG_ORDER = vizconfig.RAG_ORDER
RAG_LABELS = vizconfig.RAG_LABELS


# ── Data loading ───────────────────────────────────────────────

def load_data():
    df = pd.read_csv(DATA_PATH)
    df['rag'] = pd.Categorical(df['context_config'], categories=RAG_ORDER, ordered=True)
    df['model_cat'] = pd.Categorical(df['model'], categories=MODEL_ORDER, ordered=True)
    df['log_prefill_duration'] = np.log(df['prefill_duration_ms'] + 1)
    df['rag_numeric'] = df['context_config'].map(
        {'no_rag': 0, 'light_rag': 1, 'medium_rag': 2, 'heavy_rag': 3})
    return df


def fit_decode_model(df):
    """Fit the additive mixed model used for the forest plot."""
    return smf.mixedlm(
        "decode_tps ~ C(rag, Treatment('no_rag')) "
        "+ C(model_cat, Treatment('Gemma-3-270m-it')) + latin_position + C(pisa_level)",
        data=df, groups=df["unique_session_id"]
    ).fit(method='lbfgs')


# ============================================================
# FIGURE 1: Forest plot of mixed-effects coefficients
# ============================================================

def fig_forest_plot(decode_result):
    """Fixed-effect estimates with 95% CIs.
    Key insight: model effects are 3–4x larger than even the heaviest RAG."""
    fig, ax = plt.subplots(figsize=(vizconfig.FIGSIZE_DOUBLE[0], 5.0))

    # RAG gradient: red-brown (distinct from all model colors: green, blue, orange, purple)
    param_map = {
        "C(rag, Treatment('no_rag'))[T.light_rag]":     ('Light RAG', '#e74c3c'),
        "C(rag, Treatment('no_rag'))[T.medium_rag]":    ('Medium RAG', '#c0392b'),
        "C(rag, Treatment('no_rag'))[T.heavy_rag]":     ('Heavy RAG', '#922b21'),
        "C(model_cat, Treatment('Gemma-3-270m-it'))[T.Qwen2.5-0.5B-Instruct]": ('Qwen-0.5B', MODEL_COLORS['Qwen2.5-0.5B-Instruct']),
        "C(model_cat, Treatment('Gemma-3-270m-it'))[T.LFM2-700M]":             ('LFM2-700M', MODEL_COLORS['LFM2-700M']),
        "C(model_cat, Treatment('Gemma-3-270m-it'))[T.Llama-3.2-1B-Instruct]": ('Llama-1B', MODEL_COLORS['Llama-3.2-1B-Instruct']),
        "latin_position": ('Position (per step)', '#7f8c8d'),
    }

    labels, estimates, ci_low, ci_high, colors = [], [], [], [], []
    param_keys = []
    for param_name, (label, color) in param_map.items():
        if param_name in decode_result.fe_params:
            est = decode_result.fe_params[param_name]
            se = decode_result.bse[param_name]
            labels.append(label)
            estimates.append(est)
            ci_low.append(est - 1.96 * se)
            ci_high.append(est + 1.96 * se)
            colors.append(color)
            param_keys.append(param_name)

    y_pos = np.arange(len(labels))

    for i in range(len(labels)):
        ax.plot([ci_low[i], ci_high[i]], [y_pos[i], y_pos[i]],
                color=colors[i], linewidth=2.5, solid_capstyle='round')
        ax.plot(estimates[i], y_pos[i], 'o', color=colors[i],
                markersize=10, markeredgecolor='white', markeredgewidth=1.5, zorder=5)

    ax.axvline(x=0, color='#2c3e50', linestyle='-', linewidth=0.8, alpha=0.5)
    ax.set_yticks(y_pos)
    ax.set_yticklabels(labels)
    ax.set_xlabel('Change in Decode Throughput (tokens/second)')
    ax.set_title('Mixed-Effects Coefficients: Decode Throughput\n(reference: Gemma-270M, No RAG)')
    ax.invert_yaxis()

    ax.axhline(y=2.5, color='grey', linestyle=':', linewidth=0.8, alpha=0.5)
    ax.text(-19.5, 0.8, 'RAG effects', fontsize=9, fontstyle='italic', color='#555')
    ax.text(-19.5, 4.0, 'Model effects', fontsize=9, fontstyle='italic', color='#555')

    for i in range(len(labels)):
        pval = decode_result.pvalues[param_keys[i]]
        sig = '***' if pval < 0.001 else '**' if pval < 0.01 else '*' if pval < 0.05 else 'ns'
        ax.annotate(f'{estimates[i]:+.2f} {sig}',
                    xy=(ci_high[i], y_pos[i]),
                    xytext=(10, -3), textcoords='offset points',
                    fontsize=9, color=colors[i], fontweight='bold')

    ax.set_xlim(min(ci_low) - 2, max(max(ci_high) + 2, 2))
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_forest_plot.png')
    plt.close()


# ============================================================
# FIGURE 2: Session-level spaghetti plot (ICC visualization)
# ============================================================

def fig_session_trajectories(df, decode_result):
    """Each thin line = one session; vertical spread = between-session variance."""
    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_2x2)

    # Compute ICC from the fitted mixed model
    var_re = decode_result.cov_re.iloc[0, 0]
    var_e = decode_result.scale
    icc = var_re / (var_re + var_e) if (var_re + var_e) > 0 else 0

    for idx, model in enumerate(MODEL_ORDER):
        ax = axes[idx // 2, idx % 2]
        model_df = df[df['model'] == model]
        sessions = model_df['unique_session_id'].unique()

        for sess in sessions:
            sess_df = model_df[model_df['unique_session_id'] == sess]
            means = sess_df.groupby('context_config')['decode_tps'].mean().reindex(RAG_ORDER)
            ax.plot(range(4), means.values, '-o', alpha=0.25, color=MODEL_COLORS[model],
                    markersize=3, linewidth=0.8)

        overall = model_df.groupby('context_config')['decode_tps'].mean().reindex(RAG_ORDER)
        ax.plot(range(4), overall.values, '-s', color='#2c3e50',
                markersize=8, linewidth=2.5, label='Grand mean', zorder=10)

        ax.set_xticks(range(4))
        ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
        ax.set_ylabel('Decode TPS')
        ax.set_title(MODEL_SHORT[model], fontweight='bold')

        session_means = model_df.groupby('unique_session_id')['decode_tps'].mean()
        ax.text(0.02, 0.97, f'n={len(sessions)} sessions\nSession SD={session_means.std():.1f}',
                transform=ax.transAxes, fontsize=8, verticalalignment='top',
                bbox=vizconfig.ANNOTATION_BBOX)

    plt.suptitle(
        'Within-Session Decode Trajectories\n'
        'Each thin line = one session  |  Thick line = grand mean  |  '
        f'Vertical spread = between-session variance (ICC={icc:.2f})',
        fontsize=12, y=1.02)
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_session_trajectories.png')
    plt.close()


# ============================================================
# FIGURE 3: Response length confound
# ============================================================

def fig_response_length(df):
    """Response length varies by model and RAG config, confounding duration.
    Split into three separate figures for readability."""

    # ── Figure A: Decode tokens distribution by RAG config (per-model boxplots) ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    positions_all = []
    colors_all = []
    data_all = []
    tick_positions = []
    tick_labels = []
    n_models = len(MODEL_ORDER)
    group_width = n_models + 1  # spacing between RAG groups

    for gi, rag in enumerate(RAG_ORDER):
        for mi, model in enumerate(MODEL_ORDER):
            pos = gi * group_width + mi
            vals = df[(df['context_config'] == rag) & (df['model'] == model)]['decode_tokens']
            data_all.append(vals.values)
            positions_all.append(pos)
            colors_all.append(MODEL_COLORS[model])
        tick_positions.append(gi * group_width + (n_models - 1) / 2)
        tick_labels.append(RAG_LABELS[rag])

    bplot = ax.boxplot(data_all, positions=positions_all, widths=0.7,
                       **vizconfig.BOXPLOT_STYLE)
    for patch, color in zip(bplot['boxes'], colors_all):
        patch.set_facecolor(color)
        patch.set_alpha(0.6)

    ax.set_xticks(tick_positions)
    ax.set_xticklabels(tick_labels)
    ax.set_ylabel('Decode Tokens Generated')
    ax.set_title('Response Length Distribution by RAG Config and Model')

    # Legend
    handles = [mpatches.Patch(facecolor=MODEL_COLORS[m], alpha=0.6,
               label=MODEL_SHORT[m]) for m in MODEL_ORDER]
    ax.legend(handles=handles)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_response_length_a_distribution.png')
    plt.close()

    # ── Figure B: Decode duration vs tokens (the confound) ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    for model in MODEL_ORDER:
        model_df = df[df['model'] == model]
        ax.scatter(model_df['decode_tokens'], model_df['decode_duration_ms'] / 1000,
                   alpha=0.4, s=20, color=MODEL_COLORS[model], label=MODEL_SHORT[model])
    ax.set_xlabel('Decode Tokens Generated')
    ax.set_ylabel('Decode Duration (seconds)')
    ax.set_title('Duration Scales with Response Length')
    ax.legend()

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_response_length_b_confound.png')
    plt.close()

    # ── Figure C: Per-model response length by RAG ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    x = np.arange(4)
    width = 0.2
    for i, model in enumerate(MODEL_ORDER):
        model_df = df[df['model'] == model]
        means = model_df.groupby('context_config')['decode_tokens'].mean().reindex(RAG_ORDER)
        sems = model_df.groupby('context_config')['decode_tokens'].sem().reindex(RAG_ORDER)
        offset = (i - 1.5) * width
        ax.bar(x + offset, means, width, yerr=sems * 1.96, capsize=2,
               color=MODEL_COLORS[model], alpha=0.7, label=MODEL_SHORT[model])

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER])
    ax.set_ylabel('Mean Decode Tokens (\u00b1 95% CI)')
    ax.set_title('Response Length Varies by Model')
    ax.legend()

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_response_length_c_by_model.png')
    plt.close()


# ============================================================
# FIGURE 4: Model x RAG interaction
# ============================================================

def fig_model_rag_interaction(df):
    """RAG penalty is not uniform: some models degrade disproportionately.
    Includes formal likelihood-ratio interaction test."""

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    # Fit interaction model
    print("\n  Running model x RAG interaction test...")
    interaction_model = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) * C(model_cat, {ref_model})",
        data=df, groups=df["unique_session_id"]
    ).fit(method='lbfgs')

    interaction_params = {k: v for k, v in interaction_model.fe_params.items() if ':' in k}
    interaction_pvals = {k: interaction_model.pvalues[k] for k in interaction_params}

    print("  Interaction terms:")
    for k, pval in sorted(interaction_pvals.items(), key=lambda x: x[1]):
        coef = interaction_params[k]
        sig = "***" if pval < 0.001 else "**" if pval < 0.01 else "*" if pval < 0.05 else "ns"
        parts = k.split(':')
        rag_part = parts[0].split('[T.')[1].rstrip(']') if '[T.' in parts[0] else parts[0]
        model_part = parts[1].split('[T.')[1].rstrip(']') if '[T.' in parts[1] else parts[1]
        short_model = MODEL_SHORT.get(model_part, model_part)
        print(f"    {rag_part} x {short_model}: B={coef:+.3f}, p={pval:.4f} {sig}")

    # Likelihood-ratio test vs additive model
    base_model = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model})",
        data=df, groups=df["unique_session_id"]
    ).fit(method='lbfgs')

    lr_stat = 2 * (interaction_model.llf - base_model.llf)
    df_diff = len(interaction_model.fe_params) - len(base_model.fe_params)
    lr_pval = 1 - stats.chi2.cdf(lr_stat, df_diff)
    print(f"\n  Likelihood ratio test: LR={lr_stat:.2f}, df={df_diff}, p={lr_pval:.2e}")

    # Net heavy_rag penalty per model
    coefs = interaction_model.fe_params
    heavy_base = coefs.get(f"C(rag, {ref_rag})[T.heavy_rag]", 0)
    print(f"\n  Net heavy_rag penalty on decode TPS:")
    print(f"    Gemma-270M (baseline): {heavy_base:+.2f}")
    for model_name, short in [('Qwen2.5-0.5B-Instruct', 'Qwen-0.5B'),
                               ('LFM2-700M', 'LFM2-700M'),
                               ('Llama-3.2-1B-Instruct', 'Llama-1B')]:
        int_key = f"C(rag, {ref_rag})[T.heavy_rag]:C(model_cat, {ref_model})[T.{model_name}]"
        int_coef = coefs.get(int_key, 0)
        net = heavy_base + int_coef
        print(f"    {short}: {net:+.2f} (base {heavy_base:+.2f} + interaction {int_coef:+.2f})")

    # --- Create the figure ---
    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_1x2)

    # Panel A: Percentage decode TPS loss
    ax = axes[0]
    for model in MODEL_ORDER:
        model_df = df[df['model'] == model]
        baseline = model_df[model_df['context_config'] == 'no_rag']['decode_tps'].mean()
        pct_loss = []
        pct_ci = []
        for rag in RAG_ORDER:
            rag_data = model_df[model_df['context_config'] == rag]['decode_tps']
            mean_loss = (baseline - rag_data.mean()) / baseline * 100
            losses = (baseline - rag_data) / baseline * 100
            se = losses.std() / np.sqrt(len(losses))
            pct_loss.append(mean_loss)
            pct_ci.append(se * 1.96)

        ax.errorbar(range(4), pct_loss, yerr=pct_ci, fmt='-o',
                    color=MODEL_COLORS[model], label=MODEL_SHORT[model],
                    linewidth=2, markersize=8, capsize=3)

    ax.set_xticks(range(4))
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Decode TPS Loss (% relative to No RAG)')
    ax.set_title('A) RAG Penalty is Model-Dependent')
    ax.legend(loc='upper left')
    ax.axhline(y=0, color='grey', linestyle='-', linewidth=0.5)
    ax.set_ylim(-5, 50)

    ax.text(0.98, 0.03, f"Model x RAG interaction: p={lr_pval:.1e}",
            transform=ax.transAxes, fontsize=9, ha='right', va='bottom',
            bbox=vizconfig.CALLOUT_BBOX)

    # Panel B: Absolute values with convergence highlighted
    ax = axes[1]
    for model in MODEL_ORDER:
        model_df = df[df['model'] == model]
        means = model_df.groupby('context_config')['decode_tps'].mean().reindex(RAG_ORDER)
        sems = model_df.groupby('context_config')['decode_tps'].sem().reindex(RAG_ORDER)
        ax.errorbar(range(4), means, yerr=sems * 1.96, fmt='o-',
                    color=MODEL_COLORS[model], label=MODEL_SHORT[model],
                    linewidth=2, markersize=8, capsize=4)

    ax.set_xticks(range(4))
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Decode TPS (mean \u00b1 95% CI)')
    ax.set_title('B) Absolute Decode TPS by Model x RAG')
    ax.legend(loc='upper right')

    qwen_heavy = df[(df['model'] == 'Qwen2.5-0.5B-Instruct') &
                     (df['context_config'] == 'heavy_rag')]['decode_tps'].mean()
    lfm2_heavy = df[(df['model'] == 'LFM2-700M') &
                     (df['context_config'] == 'heavy_rag')]['decode_tps'].mean()
    converge_y = (qwen_heavy + lfm2_heavy) / 2
    ax.annotate('Qwen & LFM2\nconverge here',
                xy=(3, converge_y),
                xytext=(1.8, converge_y - 3),
                fontsize=8, ha='center',
                arrowprops=dict(arrowstyle='->', color='grey', lw=1.2),
                bbox=vizconfig.CALLOUT_BBOX)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_model_rag_interaction.png')
    plt.close()


# ============================================================
# FIGURE 5: Time budget breakdown
# ============================================================

def fig_time_budget(df):
    """Prefill becomes the bottleneck for heavy RAG configs."""
    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_1x2)

    # Panel A: Stacked bars
    ax = axes[0]
    x = np.arange(4)
    width = 0.18

    for i, model in enumerate(MODEL_ORDER):
        model_df = df[df['model'] == model]
        prefill_s = model_df.groupby('context_config')['prefill_duration_ms'].mean().reindex(RAG_ORDER) / 1000
        decode_s = model_df.groupby('context_config')['decode_duration_ms'].mean().reindex(RAG_ORDER) / 1000

        offset = (i - 1.5) * width
        ax.bar(x + offset, prefill_s, width, color=MODEL_COLORS[model], alpha=0.9)
        ax.bar(x + offset, decode_s, width, bottom=prefill_s,
               color=MODEL_COLORS[model], alpha=0.35, hatch=vizconfig.HATCH_SECONDARY)

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Duration (seconds)')
    ax.set_title('A) Prefill + Decode Time Budget')

    handles = []
    for model in MODEL_ORDER:
        handles.append(mpatches.Patch(color=MODEL_COLORS[model], alpha=0.9,
                                      label=MODEL_SHORT[model]))
    handles.append(mpatches.Patch(color='grey', alpha=0.9, label='Prefill (solid)'))
    handles.append(mpatches.Patch(color='grey', alpha=0.35, label='Decode (hatched)'))
    ax.legend(handles=handles, fontsize=8, loc='upper left', ncol=2)

    # Panel B: Prefill as % of total
    ax = axes[1]
    for model in MODEL_ORDER:
        model_df = df[df['model'] == model]
        prefill_pct = []
        for rag in RAG_ORDER:
            rag_df = model_df[model_df['context_config'] == rag]
            pct = (rag_df['prefill_duration_ms'] / rag_df['total_duration_ms'] * 100).mean()
            prefill_pct.append(pct)
        ax.plot(range(4), prefill_pct, '-o', color=MODEL_COLORS[model],
                label=MODEL_SHORT[model], linewidth=2, markersize=8)

    ax.set_xticks(range(4))
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Prefill as % of Total Inference Time')
    ax.set_title('B) Prefill Dominance Grows with Context')
    ax.legend()
    ax.set_ylim(0, 80)
    ax.axhline(y=50, color='grey', linestyle=':', linewidth=0.8, alpha=0.5)
    ax.text(3.05, 50, '50%', fontsize=8, color='grey', va='center')

    ax.annotate('Prefill > 50%:\nRAG retrieval overhead\ndominates user wait time',
                xy=(3.0, 8), fontsize=8, ha='right',
                bbox=vizconfig.CALLOUT_BBOX)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_time_budget.png')
    plt.close()


# ============================================================
# FIGURE 6: Variance decomposition + effect sizes
# ============================================================

def fig_variance_decomposition(df):
    """Model choice explains ~90% of throughput variance; RAG is secondary."""
    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_1x2)

    # Variance decomposition (sum-of-squares approach)
    model_means = df.groupby('model')['decode_tps'].transform('mean')
    ss_model = ((model_means - df['decode_tps'].mean()) ** 2).sum()

    rag_means = df.groupby('context_config')['decode_tps'].transform('mean')
    ss_rag = ((rag_means - df['decode_tps'].mean()) ** 2).sum()

    session_means = df.groupby('unique_session_id')['decode_tps'].transform('mean')
    model_session_resid = session_means - model_means
    ss_session = (model_session_resid ** 2).sum()

    ss_total = ((df['decode_tps'] - df['decode_tps'].mean()) ** 2).sum()

    pct_model = ss_model / ss_total * 100
    pct_rag = ss_rag / ss_total * 100
    pct_session = ss_session / ss_total * 100
    pct_resid = max(0, 100 - pct_model - pct_rag - pct_session)

    # Panel A: Pie chart
    ax = axes[0]
    sizes = [pct_model, pct_rag, pct_session, pct_resid]
    legend_labels = [f'Model choice ({pct_model:.1f}%)',
                     f'RAG config ({pct_rag:.1f}%)',
                     f'Session ({pct_session:.1f}%)',
                     f'Residual ({pct_resid:.1f}%)']
    colors_pie = ['#e74c3c', '#f39c12', '#3498db', '#bdc3c7']
    explode = (0.05, 0.05, 0.02, 0)

    wedges, _ = ax.pie(sizes, colors=colors_pie,
                       explode=explode, startangle=140)
    ax.legend(wedges, legend_labels, loc='lower left', fontsize=8,
              framealpha=0.9)
    ax.set_title('A) Variance Decomposition\n(Decode Throughput)')

    # Panel B: Cohen's d effect sizes (computed dynamically)
    ax = axes[1]

    def _cohens_d(a, b):
        n1, n2 = len(a), len(b)
        pooled = np.sqrt(((n1 - 1) * a.var() + (n2 - 1) * b.var()) / (n1 + n2 - 2))
        return (a.mean() - b.mean()) / pooled if pooled > 0 else 0

    gemma_tps = df[df['model'] == 'Gemma-3-270m-it']['decode_tps']
    no_rag_tps = df[df['context_config'] == 'no_rag']['decode_tps']
    pos0_tps = df[df['latin_position'] == 0]['decode_tps']
    pos3_tps = df[df['latin_position'] == 3]['decode_tps']

    all_items = [
        ('Gemma vs Llama',
         abs(_cohens_d(gemma_tps, df[df['model'] == 'Llama-3.2-1B-Instruct']['decode_tps'])),
         '#e74c3c'),
        ('Gemma vs LFM2',
         abs(_cohens_d(gemma_tps, df[df['model'] == 'LFM2-700M']['decode_tps'])),
         '#e74c3c'),
        ('Gemma vs Qwen',
         abs(_cohens_d(gemma_tps, df[df['model'] == 'Qwen2.5-0.5B-Instruct']['decode_tps'])),
         '#e74c3c'),
        ('', 0, 'white'),
        ('Heavy vs No RAG',
         abs(_cohens_d(no_rag_tps, df[df['context_config'] == 'heavy_rag']['decode_tps'])),
         '#f39c12'),
        ('Medium vs No RAG',
         abs(_cohens_d(no_rag_tps, df[df['context_config'] == 'medium_rag']['decode_tps'])),
         '#f39c12'),
        ('Light vs No RAG',
         abs(_cohens_d(no_rag_tps, df[df['context_config'] == 'light_rag']['decode_tps'])),
         '#f39c12'),
        ('Position 0 vs 3',
         abs(_cohens_d(pos0_tps, pos3_tps)),
         '#7f8c8d'),
    ]

    labels_bar = [x[0] for x in all_items]
    values_bar = [x[1] for x in all_items]
    colors_bar = [x[2] for x in all_items]

    y_pos = np.arange(len(labels_bar))
    ax.barh(y_pos, values_bar, color=colors_bar, edgecolor='white', linewidth=0.5)

    ax.set_yticks(y_pos)
    ax.set_yticklabels(labels_bar, fontsize=9)
    ax.set_xlabel("Cohen's d (effect size)")
    ax.set_title("B) Effect Sizes\n(decode throughput)")
    ax.invert_yaxis()

    for val in [0.2, 0.5, 0.8]:
        ax.axvline(x=val, color='grey', linestyle=':', linewidth=0.7, alpha=0.5)
    ax.text(0.85, len(all_items) - 0.5, 'large', fontsize=7, color='grey')

    for i, (v, _) in enumerate(zip(values_bar, colors_bar)):
        if v > 0:
            ax.text(v + 0.08, i, f'd = {v:.2f}', va='center', fontsize=8, fontweight='bold')

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_variance_decomposition.png')
    plt.close()


# ============================================================
# FIGURE 7: DVFS-throughput relationship
# ============================================================

def fig_dvfs_throughput(df):
    """Big-core DVFS frequency correlates with decode throughput.
    Mechanism evidence for session-level variance (ICC=0.25)."""
    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_1x2)

    freq_col = 'decode_big_freq_mhz'
    temp_col = 'decode_temp_c'

    # Panel A: Scatter of big core freq vs decode TPS
    ax = axes[0]
    if freq_col in df.columns:
        for model in MODEL_ORDER:
            model_df = df[df['model'] == model]
            ax.scatter(model_df[freq_col], model_df['decode_tps'],
                       alpha=0.4, s=20, color=MODEL_COLORS[model],
                       label=MODEL_SHORT[model])

        valid = df[[freq_col, 'decode_tps', 'model']].dropna()
        for model in MODEL_ORDER:
            model_valid = valid[valid['model'] == model]
            if len(model_valid) > 2:
                corr, _ = stats.spearmanr(model_valid[freq_col], model_valid['decode_tps'])
                ax.text(0.02, 0.97 - MODEL_ORDER.index(model) * 0.06,
                        f'{MODEL_SHORT[model]}: \u03c1={corr:.2f}',
                        transform=ax.transAxes, fontsize=8,
                        color=MODEL_COLORS[model], fontweight='bold')

    ax.set_xlabel('Mean Big Core Frequency (MHz)')
    ax.set_ylabel('Decode Throughput (tok/s)')
    ax.set_title('A) CPU Frequency vs Decode Throughput')
    ax.legend(fontsize=8)

    # Panel B: Within-session: temperature rise -> frequency drop
    ax = axes[1]
    if temp_col in df.columns and freq_col in df.columns:
        session_diffs = []
        for sess in df['unique_session_id'].unique():
            sess_df = df[df['unique_session_id'] == sess]
            pos0 = sess_df[sess_df['latin_position'] == 0]
            pos3 = sess_df[sess_df['latin_position'] == 3]
            if len(pos0) > 0 and len(pos3) > 0:
                model = sess_df['model'].iloc[0]
                temp_rise = pos3[temp_col].mean() - pos0[temp_col].mean()
                freq_drop = pos0[freq_col].mean() - pos3[freq_col].mean()
                session_diffs.append({
                    'model': model,
                    'temp_rise': temp_rise,
                    'freq_drop': freq_drop,
                })

        diff_df = pd.DataFrame(session_diffs)

        for model in MODEL_ORDER:
            model_diffs = diff_df[diff_df['model'] == model]
            if len(model_diffs) > 0:
                ax.scatter(model_diffs['temp_rise'], model_diffs['freq_drop'],
                           alpha=0.6, s=40, color=MODEL_COLORS[model],
                           label=MODEL_SHORT[model])

        ax.set_xlabel('Temperature Rise During Session (\u00b0C)')
        ax.set_ylabel('Big Core Frequency Drop (MHz)')
        ax.set_title('B) Within-Session: Heat \u2192 DVFS Throttling')
        ax.legend(fontsize=8)

        corr, pval = stats.spearmanr(diff_df['temp_rise'].dropna(),
                                     diff_df['freq_drop'].dropna())
        ax.text(0.02, 0.03, f'\u03c1 = {corr:.2f}, p = {pval:.3f}',
                transform=ax.transAxes, fontsize=9,
                bbox=vizconfig.CALLOUT_BBOX)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_dvfs_throughput.png')
    plt.close()


# ============================================================
# FIGURE 8: Energy efficiency
# ============================================================

def fig_energy_efficiency(df):
    """Energy per decode token and TPS per watt by model × RAG."""
    if 'energy_per_decode_token_mj' not in df.columns or df['energy_per_decode_token_mj'].isna().all():
        print("  Skipped: fig_energy_efficiency (no energy data)")
        return

    valid = df.dropna(subset=['energy_per_decode_token_mj'])
    if len(valid) == 0:
        print("  Skipped: fig_energy_efficiency (no valid energy data)")
        return

    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_1x2)

    # Panel A: Energy per decode token (mJ) — grouped bar
    ax = axes[0]
    x = np.arange(4)
    width = 0.18
    for i, model in enumerate(MODEL_ORDER):
        model_df = valid[valid['model'] == model]
        means = model_df.groupby('context_config')['energy_per_decode_token_mj'].mean().reindex(RAG_ORDER)
        sems = model_df.groupby('context_config')['energy_per_decode_token_mj'].sem().reindex(RAG_ORDER)
        offset = (i - 1.5) * width
        ax.bar(x + offset, means, width, yerr=sems * 1.96, capsize=2,
               color=MODEL_COLORS[model], alpha=0.7, label=MODEL_SHORT[model])

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Energy per Decode Token (mJ)')
    ax.set_title('A) Energy Cost per Token by Model x RAG')
    ax.legend(fontsize=8)

    # Panel B: TPS per watt — line plot
    ax = axes[1]
    valid_power = valid.dropna(subset=['decode_power_mean_w'])
    valid_power = valid_power[valid_power['decode_power_mean_w'] > 0].copy()
    valid_power['tps_per_watt'] = valid_power['decode_tps'] / valid_power['decode_power_mean_w']

    for model in MODEL_ORDER:
        model_df = valid_power[valid_power['model'] == model]
        means = model_df.groupby('context_config')['tps_per_watt'].mean().reindex(RAG_ORDER)
        sems = model_df.groupby('context_config')['tps_per_watt'].sem().reindex(RAG_ORDER)
        ax.errorbar(range(4), means, yerr=sems * 1.96, fmt='-o',
                    color=MODEL_COLORS[model], label=MODEL_SHORT[model],
                    linewidth=2, markersize=8, capsize=3)

    ax.set_xticks(range(4))
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=9)
    ax.set_ylabel('Decode TPS per Watt')
    ax.set_title('B) Computational Efficiency by Model x RAG')
    ax.legend(fontsize=8)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_energy_efficiency.png')
    plt.close()


# ============================================================
# FIGURE 9: Carryover effects (previous RAG config → current TPS)
# ============================================================

def fig_carryover_effects(df):
    """Grouped bar chart: mean decode TPS by previous RAG config, per model.
    Visualizes the carryover effects statistical test from the analysis script."""

    # Build previous-config column
    df_sorted = df.sort_values(['unique_session_id', 'latin_position'])
    df_sorted['prev_config'] = df_sorted.groupby('unique_session_id')['context_config'].shift(1)
    carry = df_sorted.dropna(subset=['prev_config'])

    if len(carry) == 0:
        print("  Skipped: fig_carryover_effects (no carryover data)")
        return

    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    x = np.arange(len(RAG_ORDER))
    width = 0.18

    for i, model in enumerate(MODEL_ORDER):
        model_df = carry[carry['model'] == model]
        means, cis = [], []
        for rag in RAG_ORDER:
            vals = model_df[model_df['prev_config'] == rag]['decode_tps']
            means.append(vals.mean() if len(vals) > 0 else 0)
            cis.append(vals.sem() * 1.96 if len(vals) > 1 else 0)
        offset = (i - 1.5) * width
        ax.bar(x + offset, means, width, yerr=cis, capsize=2,
               color=MODEL_COLORS[model], alpha=0.8, label=MODEL_SHORT[model])

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER])
    ax.set_xlabel('Previous RAG Config')
    ax.set_ylabel('Mean Decode TPS (\u00b1 95% CI)')
    ax.set_title('Carryover Effects: Decode TPS by Previous RAG Config')
    ax.legend()

    # Overall Kruskal-Wallis p-value
    groups = [carry[carry['prev_config'] == r]['decode_tps'].dropna() for r in RAG_ORDER]
    groups = [g for g in groups if len(g) > 0]
    if len(groups) >= 2:
        h, p = stats.kruskal(*groups)
        ax.text(0.98, 0.03, f"Kruskal-Wallis: H={h:.1f}, p={p:.3f}",
                transform=ax.transAxes, fontsize=9, ha='right', va='bottom',
                bbox=vizconfig.CALLOUT_BBOX)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_carryover_effects.png')
    plt.close()


# ============================================================
# FIGURE 10: Prefill token scaling × model
# ============================================================

def fig_prefill_scaling(df):
    """Scatter of prefill_tokens vs prefill_duration with per-model OLS lines.
    Visualizes Model 3 from the mixed-effects analysis."""
    from scipy.stats import linregress

    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    annotations = []
    for model in MODEL_ORDER:
        model_df = df[df['model'] == model].dropna(subset=['prefill_tokens', 'prefill_duration_ms'])
        if len(model_df) < 3:
            continue

        x_data = model_df['prefill_tokens'].values
        y_data = model_df['prefill_duration_ms'].values / 1000  # convert to seconds

        ax.scatter(x_data, y_data, alpha=0.4, s=20,
                   color=MODEL_COLORS[model], label=MODEL_SHORT[model])

        # OLS fit
        slope, intercept, r_value, _, _ = linregress(x_data, y_data)
        x_fit = np.linspace(x_data.min(), x_data.max(), 100)
        y_fit = slope * x_fit + intercept
        ax.plot(x_fit, y_fit, color=MODEL_COLORS[model], linewidth=2)

        annotations.append(f"{MODEL_SHORT[model]}: {slope*1000:.2f} ms/tok, R\u00b2={r_value**2:.3f}")

    ax.set_xlabel('Prefill Tokens')
    ax.set_ylabel('Prefill Duration (seconds)')
    ax.set_title('Prefill Token Scaling by Model')

    # Combined legend with slope/R² in label text (avoids overlap)
    if annotations:
        # Re-build legend with annotations as labels
        handles, _ = ax.get_legend_handles_labels()
        ax.legend(handles, annotations, loc='upper left', fontsize=7.5)

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_prefill_scaling.png')
    plt.close()


# ============================================================
# MAIN
# ============================================================

def main():
    print("=" * 60)
    print("LATIN SQUARES VISUALIZATIONS")
    print("=" * 60)

    if not DATA_PATH.exists():
        print(f"\nERROR: {DATA_PATH} not found.")
        print("Run latin_squares_analysis.py first to generate the CSV.")
        return

    df = load_data()
    print(f"Loaded {len(df)} inferences from {df['unique_session_id'].nunique()} sessions\n")

    decode_result = fit_decode_model(df)

    print("Generating figures...")
    fig_forest_plot(decode_result)
    fig_session_trajectories(df, decode_result)
    fig_response_length(df)
    fig_model_rag_interaction(df)
    fig_time_budget(df)
    fig_variance_decomposition(df)
    fig_dvfs_throughput(df)
    fig_energy_efficiency(df)
    fig_carryover_effects(df)
    fig_prefill_scaling(df)

    print(f"\nAll figures saved to: {FIGURES_DIR}")
    print("=" * 60)


if __name__ == '__main__':
    main()
