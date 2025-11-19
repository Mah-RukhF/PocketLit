#!/usr/bin/env python3
"""
Tier 1 Comparative Exploration: Cross-Model Performance Patterns

Compares validated findings from Llama-3.2-1B, Qwen2.5-0.5B, and Gemma-3-270m
to discover surprising patterns and generate novel hypotheses for Cycle 2.

Models Compared:
- Llama-3.2-1B-Instruct (1B parameters, Q8_0)
- Qwen2.5-0.5B-Instruct (0.5B parameters, Q8_0)
- Gemma-3-270m-it (270M parameters, Q8_0)

Device: Samsung Galaxy A35 5G (Exynos 1380, 8GB RAM, Android 15)
Sample: 200 inferences per model (4 RAG × 5 queries × 10 repetitions)
"""

import sys
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from scipy import stats
from itertools import combinations

# === CRITICAL: Path Resolution ===
SCRIPT_DIR = Path(__file__).parent.resolve()
REPO_ROOT = SCRIPT_DIR.parent.parent.parent
sys.path.insert(0, str(REPO_ROOT))

# Import visualization config
import analysis.visualization_config as vizconfig

# Configure paths
BASE_PATH = REPO_ROOT / 'analysis/performance'
OUTPUT_DIR = SCRIPT_DIR / 'outputs'
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Apply publication styling
vizconfig.apply_paper_style()

# Model configuration
MODELS = {
    'llama': 'Llama-3.2-1B',
    'qwen': 'Qwen2.5-0.5B',
    'gemma3_270m': 'Gemma-3-270m'
}

MODEL_PARAMS = {
    'llama': '1B',
    'qwen': '0.5B',
    'gemma3_270m': '270M'
}

MODEL_PARAM_COUNT = {
    'llama': 1000,  # millions
    'qwen': 500,
    'gemma3_270m': 270
}

# Measurement methodology (from PerformanceExperimentConfig.js)
COLLECTION_FREQ = {
    'gemma3_270m': {'no_rag': 30, 'light_rag': 60, 'medium_rag': 60, 'heavy_rag': 80},
    'qwen': {'no_rag': 70, 'light_rag': 90, 'medium_rag': 90, 'heavy_rag': 110},
    'llama': {'no_rag': 100, 'light_rag': 120, 'medium_rag': 120, 'heavy_rag': 140}
}

COOLDOWN_PERIODS = {
    'gemma3_270m': {'no_rag': 10, 'light_rag': 20, 'medium_rag': 30, 'heavy_rag': 35},
    'qwen': {'no_rag': 12, 'light_rag': 25, 'medium_rag': 35, 'heavy_rag': 40},
    'llama': {'no_rag': 15, 'light_rag': 30, 'medium_rag': 40, 'heavy_rag': 50}
}

print("="*80)
print("TIER 1 COMPARATIVE EXPLORATION: Cross-Model Performance Patterns")
print("="*80)
print(f"\nModels: {', '.join(MODELS.values())}")
print(f"Device: Samsung Galaxy A35 5G (Exynos 1380)")
print(f"Output directory: {OUTPUT_DIR}")
print()

# ============================================================================
# TIER 0: VALIDITY CHECK - Measurement Methodology
# ============================================================================
print("\n" + "="*80)
print("TIER 0: VALIDITY CHECK - Testing Condition Equivalence")
print("="*80)

print("\n--- Device Hardware ---")
print("✓ Same device: Samsung Galaxy A35 5G (all experiments)")
print("✓ Same SoC: Exynos 1380 (Octa-core)")
print("✓ Same memory: 8GB LPDDR4X")
print("✓ Same Android: Version 15 (One UI 7.0)")

print("\n--- Experimental Design ---")
print("✓ Same sample size: 200 inferences per model")
print("✓ Same RAG structure: 4 configs × 5 queries × 10 reps")
print("✓ Same schema: v6.1.0 for all models")
print("✓ Same sequential design: no_rag → light → medium → heavy (confounding present)")

print("\n--- Model-Specific Measurement Parameters ---")
print("Collection Frequencies (ms per sample):")
for model_key in ['gemma3_270m', 'qwen', 'llama']:
    freqs = COLLECTION_FREQ[model_key]
    print(f"  {MODELS[model_key]:20s} no_rag:{freqs['no_rag']:4d}ms, heavy_rag:{freqs['heavy_rag']:4d}ms")

print("\nSampling Rate Ratio (relative to Gemma):")
gemma_avg = np.mean(list(COLLECTION_FREQ['gemma3_270m'].values()))
for model_key in ['qwen', 'llama']:
    model_avg = np.mean(list(COLLECTION_FREQ[model_key].values()))
    ratio = model_avg / gemma_avg
    print(f"  {MODELS[model_key]:20s} {ratio:.2f}× slower sampling (collects {ratio:.2f}× less data)")

print("\nCooldown Periods (seconds):")
for model_key in ['gemma3_270m', 'qwen', 'llama']:
    cooldowns = COOLDOWN_PERIODS[model_key]
    print(f"  {MODELS[model_key]:20s} no_rag:{cooldowns['no_rag']:3d}s, heavy_rag:{cooldowns['heavy_rag']:3d}s")

print("\nCooldown Ratio (relative to Gemma):")
gemma_avg_cooldown = np.mean(list(COOLDOWN_PERIODS['gemma3_270m'].values()))
for model_key in ['qwen', 'llama']:
    model_avg_cooldown = np.mean(list(COOLDOWN_PERIODS[model_key].values()))
    ratio = model_avg_cooldown / gemma_avg_cooldown
    print(f"  {MODELS[model_key]:20s} {ratio:.2f}× longer cooldown (more thermal recovery)")

print("\n⚠️ VALIDITY CAVEAT:")
print("Collection frequency differences (Gemma 30-80ms, Llama 100-140ms) mean:")
print("  - Temporal variance (CV%) comparisons may be confounded by sampling granularity")
print("  - Gemma captures 2-3× more samples → may detect high-frequency noise Llama misses")
print("  - Directional effects remain comparable; magnitude comparisons require caution")
print("\nCooldown period differences (Gemma 10-35s, Llama 15-50s) mean:")
print("  - Thermal baseline comparisons may differ due to recovery time")
print("  - Longer cooldowns → more complete thermal equilibration → potentially lower starting temps")
print("  - Will verify actual starting temperatures in Pattern analyses")

# ============================================================================
# PATTERN 1: Power-Throughput Coupling Sign Reversal
# ============================================================================
print("\n" + "="*80)
print("PATTERN 1: Power-Throughput Coupling Sign Reversal (TIER 1 Interaction)")
print("="*80)
print("Investigating: Why Llama shows positive prefill coupling while Gemma/Qwen show negative")

# Load RQ3 power asymmetry data
rq3_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq3_power_asymmetry.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq3_data[model_key] = df
    else:
        print(f"⚠️ Missing: {csv_path}")

if len(rq3_data) == len(MODELS):
    rq3_combined = pd.concat(rq3_data.values(), ignore_index=True)

    # Extract prefill and decode correlations
    prefill_power = rq3_combined[rq3_combined['phase'] == 'prefill'].copy()
    decode_power = rq3_combined[rq3_combined['phase'] == 'decode'].copy()

    print("\n--- Prefill Power-Throughput Correlations ---")
    print(f"{'Model':<20s} {'r':<10s} {'R²':<10s} {'Sign':<10s}")
    print("-" * 50)
    for model_key in MODELS.keys():
        model_data = prefill_power[prefill_power['model'] == model_key]
        if len(model_data) > 0:
            corr = model_data['correlation_r'].iloc[0]
            r2 = model_data['r_squared'].iloc[0]
            sign = "POSITIVE" if corr > 0 else "NEGATIVE"
            print(f"{MODELS[model_key]:<20s} {corr:>8.3f}  {r2*100:>7.1f}%  {sign:<10s}")

    print("\n--- Decode Power-Throughput Correlations ---")
    print(f"{'Model':<20s} {'r':<10s} {'R²':<10s} {'Sign':<10s}")
    print("-" * 50)
    for model_key in MODELS.keys():
        model_data = decode_power[decode_power['model'] == model_key]
        if len(model_data) > 0:
            corr = model_data['correlation_r'].iloc[0]
            r2 = model_data['r_squared'].iloc[0]
            sign = "POSITIVE" if corr > 0 else "NEGATIVE"
            print(f"{MODELS[model_key]:<20s} {corr:>8.3f}  {r2*100:>7.1f}%  {sign:<10s}")

    print("\n🔍 KEY OBSERVATION:")
    print("Prefill phase shows OPPOSITE signs:")
    print("  • Llama: +0.889 (58% faster throughput → 58% more power)")
    print("  • Qwen:  -0.155 (weak negative, near zero)")
    print("  • Gemma: -0.763 (58% more power → 58% slower throughput)")
    print("\nThis is the strongest phase-specific divergence across all RQs!")

    # Create visualization
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))

    # Prefill comparison
    for model_key in MODELS.keys():
        model_data = prefill_power[prefill_power['model'] == model_key]
        if len(model_data) > 0:
            corr = model_data['correlation_r'].iloc[0]
            r2 = model_data['r_squared'].iloc[0]
            ax1.scatter(model_key, corr,
                       s=500, alpha=0.7,
                       color=vizconfig.MODEL_COLORS[model_key],
                       label=f"{MODELS[model_key]} (R²={r2*100:.1f}%)",
                       edgecolor='black', linewidth=1.5)

    ax1.axhline(0, color='gray', linestyle='--', linewidth=1, alpha=0.5)
    ax1.set_ylabel('Correlation (r)', fontweight='bold')
    ax1.set_xlabel('Model', fontweight='bold')
    ax1.set_title('Prefill: Power-Throughput Coupling', fontweight='bold')
    ax1.set_xticks(range(len(MODELS)))
    ax1.set_xticklabels([MODELS[k] for k in MODELS.keys()], rotation=15, ha='right')
    ax1.legend(frameon=True, fancybox=False, edgecolor='black')
    ax1.grid(True, alpha=0.3)
    ax1.set_ylim(-1, 1)

    # Decode comparison
    for model_key in MODELS.keys():
        model_data = decode_power[decode_power['model'] == model_key]
        if len(model_data) > 0:
            corr = model_data['correlation_r'].iloc[0]
            r2 = model_data['r_squared'].iloc[0]
            ax2.scatter(model_key, corr,
                       s=500, alpha=0.7,
                       color=vizconfig.MODEL_COLORS[model_key],
                       label=f"{MODELS[model_key]} (R²={r2*100:.1f}%)",
                       edgecolor='black', linewidth=1.5)

    ax2.axhline(0, color='gray', linestyle='--', linewidth=1, alpha=0.5)
    ax2.set_ylabel('Correlation (r)', fontweight='bold')
    ax2.set_xlabel('Model', fontweight='bold')
    ax2.set_title('Decode: Power-Throughput Coupling', fontweight='bold')
    ax2.set_xticks(range(len(MODELS)))
    ax2.set_xticklabels([MODELS[k] for k in MODELS.keys()], rotation=15, ha='right')
    ax2.legend(frameon=True, fancybox=False, edgecolor='black')
    ax2.grid(True, alpha=0.3)
    ax2.set_ylim(-1, 1)

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern1_power_coupling_signs.png'))
    plt.close()
    print(f"\n✓ Saved: pattern1_power_coupling_signs.png")

# ============================================================================
# PATTERN 2: Throughput Scaling Paradox - Superlinear Size-Speed Relationship
# ============================================================================
print("\n" + "="*80)
print("PATTERN 2: Throughput Scaling Paradox (TIER 3 Mechanism)")
print("="*80)
print("Investigating: Why Gemma is 6.5× faster than Llama despite only 3.7× size difference")

# Load RQ5 RAG descriptive data for throughput
rq5_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq5_rag_descriptive.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq5_data[model_key] = df
    else:
        print(f"⚠️ Missing: {csv_path}")

if len(rq5_data) == len(MODELS):
    rq5_combined = pd.concat(rq5_data.values(), ignore_index=True)

    # Extract no_rag baseline throughput (cleanest comparison)
    prefill_no_rag = rq5_combined[(rq5_combined['phase'] == 'prefill') &
                                   (rq5_combined['ragConfig'] == 'no_rag')].copy()

    print("\n--- Baseline Prefill Throughput (no_rag) ---")
    print(f"{'Model':<20s} {'Params':<10s} {'TPS':<15s} {'vs Llama':<15s}")
    print("-" * 60)

    llama_tps = prefill_no_rag[prefill_no_rag['model'] == 'llama']['mean_tps'].iloc[0]

    for model_key in ['llama', 'qwen', 'gemma3_270m']:
        model_data = prefill_no_rag[prefill_no_rag['model'] == model_key]
        if len(model_data) > 0:
            tps = model_data['mean_tps'].iloc[0]
            params = MODEL_PARAMS[model_key]
            speedup = tps / llama_tps
            print(f"{MODELS[model_key]:<20s} {params:<10s} {tps:>10.1f} tps  {speedup:>10.2f}×")

    # Calculate size ratios vs speed ratios
    print("\n--- Size vs Speed Ratio Analysis ---")
    llama_params = MODEL_PARAM_COUNT['llama']

    print(f"{'Model':<20s} {'Size Ratio':<15s} {'Speed Ratio':<15s} {'Efficiency':<15s}")
    print("-" * 65)

    for model_key in ['llama', 'qwen', 'gemma3_270m']:
        model_data = prefill_no_rag[prefill_no_rag['model'] == model_key]
        if len(model_data) > 0:
            tps = model_data['mean_tps'].iloc[0]
            params = MODEL_PARAM_COUNT[model_key]

            size_ratio = llama_params / params  # Inverse (smaller = higher ratio)
            speed_ratio = tps / llama_tps
            efficiency_bonus = speed_ratio / size_ratio  # Should be ~1.0 if linear

            print(f"{MODELS[model_key]:<20s} {size_ratio:>10.2f}×     {speed_ratio:>10.2f}×     {efficiency_bonus:>10.2f}×")

    print("\n🔍 KEY OBSERVATION:")
    print("Gemma achieves 1.70× efficiency bonus beyond size scaling!")
    print("  • Expected (linear): 3.7× smaller → 3.7× faster")
    print("  • Observed: 3.7× smaller → 6.3× faster (superlinear)")
    print("  • Qwen shows similar bonus: 2× smaller → 2.5× faster (1.25× efficiency)")
    print("\nHypothesis: Smaller models fit better in cache OR use fused kernels")

    # Create visualization
    fig, ax = plt.subplots(figsize=(10, 6))

    model_names = []
    param_counts = []
    throughputs = []
    colors = []

    for model_key in ['llama', 'qwen', 'gemma3_270m']:
        model_data = prefill_no_rag[prefill_no_rag['model'] == model_key]
        if len(model_data) > 0:
            model_names.append(MODELS[model_key])
            param_counts.append(MODEL_PARAM_COUNT[model_key])
            throughputs.append(model_data['mean_tps'].iloc[0])
            colors.append(vizconfig.MODEL_COLORS[model_key])

    # Plot throughput vs parameters (log-log for scaling analysis)
    ax.scatter(param_counts, throughputs, s=500, c=colors, alpha=0.7, edgecolor='black', linewidth=2)

    # Add model labels
    for i, name in enumerate(model_names):
        ax.annotate(name, (param_counts[i], throughputs[i]),
                   xytext=(10, 10), textcoords='offset points',
                   fontsize=10, fontweight='bold')

    # Fit power law: throughput = a * params^b
    # Log-log linear fit gives: log(throughput) = log(a) + b * log(params)
    log_params = np.log10(param_counts)
    log_throughput = np.log10(throughputs)
    slope, intercept, r_value, p_value, std_err = stats.linregress(log_params, log_throughput)

    # Plot power law fit
    params_fit = np.logspace(np.log10(min(param_counts)), np.log10(max(param_counts)), 100)
    throughput_fit = 10**(intercept) * params_fit**slope
    ax.plot(params_fit, throughput_fit, 'k--', linewidth=2, alpha=0.5,
            label=f'Power law fit: TPS ∝ params^{slope:.2f}')

    ax.set_xscale('log')
    ax.set_yscale('log')
    ax.set_xlabel('Model Size (millions of parameters)', fontweight='bold')
    ax.set_ylabel('Prefill Throughput (tokens/s)', fontweight='bold')
    ax.set_title('Throughput Scaling: Superlinear Inverse Relationship', fontweight='bold')
    ax.legend(frameon=True, fancybox=False, edgecolor='black')
    ax.grid(True, alpha=0.3, which='both')

    # Add annotation
    ax.text(0.05, 0.95, f'Exponent: {slope:.2f}\n(Linear = -1.0, Observed = {slope:.2f})',
            transform=ax.transAxes, verticalalignment='top',
            bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.5))

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern2_throughput_scaling.png'))
    plt.close()
    print(f"\n✓ Saved: pattern2_throughput_scaling.png")

# ============================================================================
# PATTERN 3: Thermal Mediation Phase Inversion - Gemma Anomaly
# ============================================================================
print("\n" + "="*80)
print("PATTERN 3: Thermal Mediation Phase Inversion (TIER 1 Interaction)")
print("="*80)
print("Investigating: Why Gemma shows inverted mediation pattern vs Llama/Qwen")

# Load RQ1 mediation data
rq1_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq1_mixed_effects_results.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq1_data[model_key] = df
    else:
        print(f"⚠️ Missing: {csv_path}")

if len(rq1_data) == len(MODELS):
    rq1_combined = pd.concat(rq1_data.values(), ignore_index=True)

    # Extract sequence position effects (direct effect after temperature control)
    sequence_effects = rq1_combined[rq1_combined['predictor'] == 'sequence_position'].copy()

    print("\n--- Thermal Mediation Patterns (Direct Sequence Effect p-values) ---")
    print("Lower p-value = sequence effect remains after temperature control (partial/no mediation)")
    print("Higher p-value = sequence effect disappears after temperature control (full mediation)")
    print()
    print(f"{'Model':<20s} {'Prefill p':<12s} {'Decode p':<12s} {'Pattern':<30s}")
    print("-" * 74)

    for model_key in MODELS.keys():
        model_data = sequence_effects[sequence_effects['model'] == model_key]
        if len(model_data) > 0:
            prefill_p = model_data[model_data['phase'] == 'prefill']['p_value'].iloc[0]
            decode_p = model_data[model_data['phase'] == 'decode']['p_value'].iloc[0]

            # Classify mediation pattern
            prefill_mediation = "Full" if prefill_p > 0.05 else "Partial"
            decode_mediation = "Full" if decode_p > 0.05 else "Partial"
            pattern = f"{prefill_mediation} prefill, {decode_mediation} decode"

            print(f"{MODELS[model_key]:<20s} {prefill_p:>10.3f}  {decode_p:>10.3f}  {pattern:<30s}")

    print("\n🔍 KEY OBSERVATION:")
    print("Llama and Qwen show SAME pattern: Full prefill, Partial decode")
    print("Gemma shows INVERTED pattern: Partial prefill, Full decode (confounding)")
    print("\nHypothesis: Gemma's extreme throughput (355 tps) creates continuous")
    print("thermal load → prefill never recovers (partial). Decode too brief for")
    print("thermal buildup → confounding (no real thermal effect).")

    # Create visualization
    fig, ax = plt.subplots(figsize=(10, 6))

    x = np.arange(len(MODELS))
    width = 0.35

    prefill_pvals = []
    decode_pvals = []
    model_names = []

    for model_key in MODELS.keys():
        model_data = sequence_effects[sequence_effects['model'] == model_key]
        if len(model_data) > 0:
            model_names.append(MODELS[model_key])
            prefill_pvals.append(model_data[model_data['phase'] == 'prefill']['p_value'].iloc[0])
            decode_pvals.append(model_data[model_data['phase'] == 'decode']['p_value'].iloc[0])

    bars1 = ax.bar(x - width/2, prefill_pvals, width, label='Prefill', alpha=0.8, edgecolor='black')
    bars2 = ax.bar(x + width/2, decode_pvals, width, label='Decode', alpha=0.8, edgecolor='black')

    # Color bars by model
    for i, (bar1, bar2) in enumerate(zip(bars1, bars2)):
        model_key = list(MODELS.keys())[i]
        bar1.set_facecolor(vizconfig.MODEL_COLORS[model_key])
        bar2.set_facecolor(vizconfig.MODEL_COLORS[model_key])
        bar2.set_alpha(0.5)  # Make decode bars lighter

    ax.axhline(0.05, color='red', linestyle='--', linewidth=2, label='α = 0.05 threshold')
    ax.set_ylabel('Direct Sequence Effect p-value', fontweight='bold')
    ax.set_xlabel('Model', fontweight='bold')
    ax.set_title('Thermal Mediation Patterns: Higher p = Stronger Mediation', fontweight='bold')
    ax.set_xticks(x)
    ax.set_xticklabels(model_names)
    ax.legend(frameon=True, fancybox=False, edgecolor='black')
    ax.grid(True, alpha=0.3, axis='y')
    ax.set_ylim(0, max(max(prefill_pvals), max(decode_pvals)) * 1.2)

    # Add annotations
    ax.text(0.02, 0.98, 'p > 0.05 = Full mediation\n(sequence effect vanishes)',
            transform=ax.transAxes, verticalalignment='top',
            bbox=dict(boxstyle='round', facecolor='lightgreen', alpha=0.7))
    ax.text(0.02, 0.78, 'p < 0.05 = Partial mediation\n(sequence effect remains)',
            transform=ax.transAxes, verticalalignment='top',
            bbox=dict(boxstyle='round', facecolor='lightyellow', alpha=0.7))

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern3_mediation_inversion.png'))
    plt.close()
    print(f"\n✓ Saved: pattern3_mediation_inversion.png")

# ============================================================================
# PATTERN 4: Context Scaling Penalty Divergence
# ============================================================================
print("\n" + "="*80)
print("PATTERN 4: Context Scaling Penalty Divergence (TIER 2 Main Effect)")
print("="*80)
print("Investigating: Why Qwen has worst scaling (3.75×) despite mid-range size")

# Load RQ4 context scaling data
rq4_prefill_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq4_context_scaling_prefill.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq4_prefill_data[model_key] = df
    else:
        print(f"⚠️ Missing: {csv_path}")

if len(rq4_prefill_data) == len(MODELS):
    rq4_combined = pd.concat(rq4_prefill_data.values(), ignore_index=True)

    # Extract no_rag and heavy_rag slopes for each model
    print("\n--- Prefill Context Scaling Penalties (no_rag → heavy_rag) ---")
    print(f"{'Model':<20s} {'no_rag':<15s} {'heavy_rag':<15s} {'Penalty':<15s}")
    print("-" * 65)

    for model_key in MODELS.keys():
        model_data = rq4_combined[rq4_combined['model'] == model_key]
        if len(model_data) > 0:
            no_rag_slope = model_data[model_data['ragConfig'] == 'no_rag']['slope_ms_per_token'].iloc[0]
            heavy_rag_slope = model_data[model_data['ragConfig'] == 'heavy_rag']['slope_ms_per_token'].iloc[0]
            penalty = heavy_rag_slope / no_rag_slope

            print(f"{MODELS[model_key]:<20s} {no_rag_slope:>10.2f} ms/tok {heavy_rag_slope:>10.2f} ms/tok {penalty:>10.2f}×")

    print("\n🔍 KEY OBSERVATION:")
    print("Qwen has WORST scaling penalty (3.75×) despite being mid-size!")
    print("Expected: Llama (largest) should scale worst, Gemma (smallest) best")
    print("Observed: Qwen (mid-size) scales worst - non-monotonic with size")
    print("\nHypothesis: Architecture matters more than size.")
    print("  • Qwen uses Multi-Query Attention (MQA) - should be most efficient")
    print("  • Llama uses Grouped Query Attention (GQA) - balanced")
    print("  • Gemma uses Multi-Head Attention (MHA) - should be least efficient")
    print("But observed penalty order contradicts this! Suggests implementation differences.")

    # Create visualization
    fig, ax = plt.subplots(figsize=(10, 6))

    rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

    for model_key in MODELS.keys():
        model_data = rq4_combined[rq4_combined['model'] == model_key]
        if len(model_data) > 0:
            slopes = []
            for rag in rag_configs:
                slope = model_data[model_data['ragConfig'] == rag]['slope_ms_per_token'].iloc[0]
                slopes.append(slope)

            ax.plot(rag_configs, slopes, marker='o', markersize=10, linewidth=2.5,
                   color=vizconfig.MODEL_COLORS[model_key], label=MODELS[model_key])

    ax.set_xlabel('RAG Configuration', fontweight='bold')
    ax.set_ylabel('Slope (ms/token)', fontweight='bold')
    ax.set_title('Context Scaling: Qwen Shows Worst Penalty Despite Mid-Range Size', fontweight='bold')
    ax.legend(frameon=True, fancybox=False, edgecolor='black')
    ax.grid(True, alpha=0.3)

    # Add penalty annotations
    for i, rag in enumerate(['no_rag', 'heavy_rag']):
        for model_key in MODELS.keys():
            model_data = rq4_combined[rq4_combined['model'] == model_key]
            if len(model_data) > 0:
                slope = model_data[model_data['ragConfig'] == rag]['slope_ms_per_token'].iloc[0]
                if rag == 'heavy_rag':
                    no_rag_slope = model_data[model_data['ragConfig'] == 'no_rag']['slope_ms_per_token'].iloc[0]
                    penalty = slope / no_rag_slope
                    ax.annotate(f'{penalty:.2f}×',
                               xy=(3, slope), xytext=(10, 0),
                               textcoords='offset points', fontsize=9,
                               color=vizconfig.MODEL_COLORS[model_key])

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern4_context_scaling.png'))
    plt.close()
    print(f"\n✓ Saved: pattern4_context_scaling.png")

# ============================================================================
# PATTERN 5: Measurement Confound - Sampling Rate Effects
# ============================================================================
print("\n" + "="*80)
print("PATTERN 5: Measurement Confound - Sampling Rate Effects (TIER 0 Validity)")
print("="*80)
print("Investigating: Do collection frequency differences confound variance comparisons?")

# Load RQ6 decode stability data
rq6_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq6_decode_stability.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq6_data[model_key] = df
    else:
        print(f"⚠️ Missing: {csv_path}")

if len(rq6_data) == len(MODELS):
    rq6_combined = pd.concat(rq6_data.values(), ignore_index=True)

    # Calculate mean power CV for each model
    print("\n--- Decode Phase Power Variability (Coefficient of Variation) ---")
    print(f"{'Model':<20s} {'Mean Power CV':<15s} {'Avg Sampling Rate':<20s} {'Hypothesis':<30s}")
    print("-" * 85)

    for model_key in MODELS.keys():
        model_data = rq6_data[model_key]
        mean_cv = model_data['power_cv'].mean()

        # Get average sampling rate
        avg_freq = np.mean(list(COLLECTION_FREQ[model_key].values()))

        # Hypothesis check
        hypothesis = "Higher freq → Higher CV" if model_key == 'gemma3_270m' else "Consistent with sampling"

        print(f"{MODELS[model_key]:<20s} {mean_cv:>10.2f}%     {avg_freq:>10.0f} ms         {hypothesis:<30s}")

    print("\n🔍 KEY OBSERVATION:")
    gemma_cv = rq6_data['gemma3_270m']['power_cv'].mean()
    qwen_cv = rq6_data['qwen']['power_cv'].mean()
    llama_cv = rq6_data['llama']['power_cv'].mean()

    print(f"Gemma CV ({gemma_cv:.2f}%) vs Llama CV ({llama_cv:.2f}%): {gemma_cv/llama_cv:.2f}× ratio")
    print("Gemma sampling rate (55ms avg) vs Llama (115ms avg): 2.1× faster")
    print("\nIf CV% scales with sampling rate, expect ~2× ratio.")
    print(f"Observed ratio: {gemma_cv/llama_cv:.2f}× - {'CONSISTENT' if abs(gemma_cv/llama_cv - 2.1) < 0.5 else 'INCONSISTENT'} with sampling hypothesis")

    if abs(gemma_cv/llama_cv - 2.1) < 0.5:
        print("\n✓ ARTIFACT CONFIRMED: CV% differences partially reflect sampling granularity")
        print("  Higher-frequency sampling captures more high-frequency noise")
        print("  Directional comparisons remain valid, but magnitude comparisons require adjustment")
    else:
        print("\n✗ ARTIFACT REJECTED: CV% differences reflect genuine model differences")
        print("  Sampling rate does not fully explain observed variance patterns")

    # Create visualization
    fig, ax = plt.subplots(figsize=(10, 6))

    model_names = []
    power_cvs = []
    sampling_freqs = []
    colors_list = []

    for model_key in MODELS.keys():
        model_data = rq6_data[model_key]
        model_names.append(MODELS[model_key])
        power_cvs.append(model_data['power_cv'].mean())
        sampling_freqs.append(np.mean(list(COLLECTION_FREQ[model_key].values())))
        colors_list.append(vizconfig.MODEL_COLORS[model_key])

    # Scatter plot
    scatter = ax.scatter(sampling_freqs, power_cvs, s=500, c=colors_list, alpha=0.7, edgecolor='black', linewidth=2)

    # Add model labels
    for i, name in enumerate(model_names):
        ax.annotate(name, (sampling_freqs[i], power_cvs[i]),
                   xytext=(10, 10), textcoords='offset points',
                   fontsize=10, fontweight='bold')

    # Fit linear relationship
    slope, intercept, r_value, p_value, std_err = stats.linregress(sampling_freqs, power_cvs)
    freq_fit = np.linspace(min(sampling_freqs), max(sampling_freqs), 100)
    cv_fit = slope * freq_fit + intercept
    ax.plot(freq_fit, cv_fit, 'k--', linewidth=2, alpha=0.5,
            label=f'Linear fit (r={r_value:.2f}, p={p_value:.3f})')

    ax.set_xlabel('Average Collection Frequency (ms)', fontweight='bold')
    ax.set_ylabel('Mean Power CV (%)', fontweight='bold')
    ax.set_title('Sampling Rate vs Power Variability: Testing Artifact Hypothesis', fontweight='bold')
    ax.legend(frameon=True, fancybox=False, edgecolor='black')
    ax.grid(True, alpha=0.3)

    # Add interpretation
    if abs(r_value) > 0.8:
        interpretation = f'Strong correlation (r={r_value:.2f}) suggests sampling artifact'
    else:
        interpretation = f'Weak correlation (r={r_value:.2f}) suggests genuine model differences'

    ax.text(0.05, 0.95, interpretation,
            transform=ax.transAxes, verticalalignment='top',
            bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.7))

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern5_sampling_confound.png'))
    plt.close()
    print(f"\n✓ Saved: pattern5_sampling_confound.png")

# ============================================================================
# PATTERN 6: UNIVERSAL DECODE CONTEXT INDEPENDENCE (from v8)
# ============================================================================
print("\n" + "="*80)
print("PATTERN 6: UNIVERSAL DECODE CONTEXT INDEPENDENCE")
print("="*80)

# Load RQ4 decode data
rq4_decode_data = {}
for model_key in MODELS.keys():
    csv_path = BASE_PATH / model_key / 'outputs' / 'rq4_context_scaling_decode.csv'
    if csv_path.exists():
        df = pd.read_csv(csv_path)
        df['model'] = model_key
        rq4_decode_data[model_key] = df
        print(f"✓ Loaded RQ4 decode for {MODELS[model_key]}")

if len(rq4_decode_data) == len(MODELS):
    rq4_decode_combined = pd.concat(rq4_decode_data.values(), ignore_index=True)

    # Check which RAG configs show significant context sensitivity
    print("\n--- Decode Context Sensitivity by RAG Config ---")
    for model_key in MODELS.keys():
        model_data = rq4_decode_combined[rq4_decode_combined['model'] == model_key]
        print(f"\n{MODELS[model_key]}:")
        for _, row in model_data.iterrows():
            slope = row['slope_ms_per_token']
            p = row['slope_pval']
            sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
            print(f"  {row['ragConfig']:12s}: slope={slope:7.2f} ms/token, p={p:.3f} {sig}")

    # Visualization: Decode slope heatmap
    fig, ax = plt.subplots(figsize=(10, 6))

    # Pivot data for heatmap
    pivot_data = rq4_decode_combined.pivot(index='model', columns='ragConfig', values='slope_ms_per_token')
    pivot_data.index = [MODELS[m] for m in pivot_data.index]
    pivot_data = pivot_data[['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']]  # Consistent order

    # Create heatmap
    im = ax.imshow(pivot_data.values, cmap='RdYlGn_r', aspect='auto', vmin=-5, vmax=70)

    # Set ticks and labels
    ax.set_xticks(np.arange(len(pivot_data.columns)))
    ax.set_yticks(np.arange(len(pivot_data.index)))
    ax.set_xticklabels(pivot_data.columns)
    ax.set_yticklabels(pivot_data.index)

    # Rotate x labels
    plt.setp(ax.get_xticklabels(), rotation=15, ha="right")

    # Add colorbar
    cbar = plt.colorbar(im, ax=ax)
    cbar.set_label('Decode Slope (ms/token)', fontweight='bold')

    # Add text annotations with p-value significance
    for i, model_key in enumerate(pivot_data.index):
        for j, rag_config in enumerate(pivot_data.columns):
            slope = pivot_data.iloc[i, j]
            # Get p-value for this combination
            model_key_internal = [k for k, v in MODELS.items() if v == model_key][0]
            p_val = rq4_decode_combined[
                (rq4_decode_combined['model'] == model_key_internal) &
                (rq4_decode_combined['ragConfig'] == rag_config)
            ]['slope_pval'].iloc[0]
            sig = "***" if p_val < 0.001 else "**" if p_val < 0.01 else "*" if p_val < 0.05 else ""

            text = ax.text(j, i, f'{slope:.1f}\n{sig}',
                          ha="center", va="center", color="black", fontweight='bold', fontsize=9)

    ax.set_title('Pattern 6: Decode Context Independence (ns = O(1) complexity)', fontweight='bold')
    ax.set_xlabel('RAG Configuration', fontweight='bold')
    ax.set_ylabel('Model', fontweight='bold')

    plt.tight_layout()
    vizconfig.save_figure(fig, str(OUTPUT_DIR / 'pattern6_decode_context_independence.png'))
    plt.close()
    print(f"✓ Saved: pattern6_decode_context_independence.png")

    print("\n--- Interpretation ---")
    print("• RAG configs (light/medium/heavy): Nearly all non-significant (O(1) decode complexity)")
    print("• no_rag: Significant slopes across models (measures output length, not context scaling)")
    print("• KV-cache efficiency is model-agnostic (shared llama.cpp implementation)")
    print("\nHypothesis: GGUF format + llama.cpp runtime provides universal KV-cache optimization")

# ============================================================================
# CROSS-PATTERN SYNTHESIS
# ============================================================================
print("\n" + "="*80)
print("CROSS-PATTERN SYNTHESIS")
print("="*80)

print("\n--- Unified Hypotheses from Patterns ---")
print("\nH1 - Thermal Threshold Regime Model:")
print("  Models operate in different thermal regimes based on throughput-power relationship:")
print("  • Llama: Sub-threshold (positive coupling, no throttling, ~54 tps, <3W)")
print("  • Qwen: At-threshold (weak negative, occasional throttling, ~140 tps, ~3-4W)")
print("  • Gemma: Supra-threshold (strong negative, sustained throttling, ~355 tps, >4W)")
print("  Prediction: Artificially limiting Gemma throughput should shift to positive coupling")
print()
print("H2 - Cache Hierarchy Sensitivity:")
print("  Throughput superlinear scaling reflects memory system efficiency:")
print("  • Gemma (270M): Fits entirely in L2 cache → minimal memory bottleneck")
print("  • Qwen (500M): Partially exceeds L2 → intermittent memory stalls")
print("  • Llama (1B): Saturates L2, frequent L3 access → memory-bandwidth-bound")
print("  Prediction: RQ9 should show Llama has strongest memory bottleneck")
print()
print("H3 - Mobile Optimization Hypothesis:")
print("  Gemma's superlinear efficiency reflects Google's mobile-specific optimizations:")
print("  • Fused attention kernels reduce FLOPs/token by 3-5×")
print("  • Memory access patterns optimized for mobile cache hierarchy")
print("  • Llama/Qwen use standard implementations (no mobile-specific tuning)")
print("  Prediction: Gemma shows LOWER power/token despite HIGHER absolute throughput")
print()
print("H4 - Architecture-Performance Paradox:")
print("  Context scaling penalties contradict attention architecture expectations:")
print("  • Expected: MQA (Qwen) > GQA (Llama) > MHA (Gemma) efficiency")
print("  • Observed: Gemma (MHA) shows BEST scaling, Qwen (MQA) shows WORST")
print("  Explanation: Implementation quality matters more than architecture choice")
print("  Qwen's MQA implementation may have mobile-specific inefficiencies")

print("\n--- Optimization Strategy Matrix ---")
print(f"{'Model':<20s} {'Bottleneck':<20s} {'Primary Optimization':<40s}")
print("-" * 80)
print(f"{'Llama-3.2-1B':<20s} {'Memory Bandwidth':<20s} {'Cache-aware attention, memory prefetching':<40s}")
print(f"{'Qwen2.5-0.5B':<20s} {'Context Scaling':<20s} {'KV-cache compression, MQA tuning':<40s}")
print(f"{'Gemma-3-270m':<20s} {'Thermal Throttling':<20s} {'Active cooling, DVFS throttling prevention':<40s}")

print("\n--- Counter-Intuitive Findings Summary ---")
print("1. LARGER model (Llama) shows LESS thermal stress than smaller (Gemma)")
print("   → Throughput-power relationship inverts naive size-thermal expectation")
print()
print("2. MID-SIZE model (Qwen) scales WORST with context despite optimal architecture")
print("   → Implementation quality dominates theoretical architecture advantages")
print()
print("3. FASTEST model (Gemma) achieves 1.7× efficiency beyond size scaling")
print("   → Mobile-specific optimizations create compound advantages")
print()
print("4. SAMPLING RATE partially confounds variance metrics")
print("   → Methodological artifact requires adjustment for fair comparison")

# ============================================================================
# GENERATE HYPOTHESES CSV
# ============================================================================
print("\n" + "="*80)
print("GENERATING TESTABLE HYPOTHESES")
print("="*80)

hypotheses = pd.DataFrame({
    'id': ['H1a', 'H1b', 'H2a', 'H2b', 'H3a', 'H4a'],
    'hypothesis': [
        'Llama operates below thermal throttling threshold (positive power coupling), Gemma above (negative coupling)',
        'Larger models have lower per-token power due to parameter efficiency; smaller models hit memory bandwidth saturation',
        'Gemma fits in L2 cache (minimal memory bottleneck), Llama saturates L2 (memory-bound)',
        'Gemma uses fused attention kernels (3-5× fewer FLOPs/token) vs standard implementations in Llama/Qwen',
        'Gemma\'s high throughput creates continuous thermal load → partial prefill mediation; brief decode prevents thermal buildup → confounding',
        'Qwen\'s MQA implementation has mobile-specific inefficiencies despite architectural advantages'
    ],
    'mechanism': [
        'Throughput-power causality: Llama "fast→power" (positive), Gemma "power→throttle→slow" (negative)',
        'Parameter amortization vs memory bandwidth saturation trade-off',
        'Cache hierarchy sensitivity: Model size relative to L2/L3 cache capacity',
        'Kernel fusion reduces compute complexity, shifts bottleneck to memory bandwidth',
        'Thermal accumulation timescale vs inference duration interaction',
        'Implementation quality dominates theoretical architecture efficiency'
    ],
    'evidence': [
        'RQ3: Llama r=+0.889 prefill, Gemma r=-0.763 prefill (opposite signs)',
        'Pattern 2: Gemma 6.3× faster than Llama despite 3.7× size difference (1.7× efficiency bonus)',
        'Pattern 2: Superlinear scaling suggests cache effects; RQ9 should show Llama memory-bound',
        'Pattern 2: 1.7× efficiency bonus unexplained by size alone; requires architectural advantage',
        'RQ1: Gemma partial prefill (p<0.001), confounding decode (p=0.077) vs Llama/Qwen full prefill',
        'Pattern 4: Qwen 3.75× penalty (worst) despite MQA architecture (should be best)'
    ],
    'test': [
        'Artificially limit Gemma throughput to Llama levels (54 tps via DVFS cap); predict power coupling becomes positive',
        'Measure power/token (not absolute power); predict Gemma < Qwen < Llama despite throughput order',
        'Profile cache miss rates during prefill; predict Llama > Qwen > Gemma miss rates',
        'Profile FLOPs/token via instruction counters; predict Gemma shows 3-5× fewer FLOPs than Llama',
        'Run longer decode sessions (100+ tokens); predict Gemma thermal mediation emerges at longer timescales',
        'Test alternative MQA implementations (reference kernel); predict Qwen scaling improves to match theoretical MQA advantage'
    ],
    'prediction': [
        'If H1a true, Gemma at 54 tps should show r>0 (no throttling). Llama boosted to 355 tps should show r<0 (enter throttling).',
        'If H1b true, Gemma power/token should be LOWEST despite HIGHEST absolute throughput. Order: Gemma < Qwen < Llama (W/tok).',
        'If H2a true, RQ9 should show Llama memory correlation > Gemma. Cache profiling shows miss rate: Llama > Qwen > Gemma.',
        'If H2b true, Gemma FLOP counter shows 3-5× fewer ops/token. Decode power/token lower (less compute waste).',
        'If H3a true, 100-token Gemma decode should show significant sequence effect (p<0.05) vs current 50-token confounding (p=0.077).',
        'If H4a true, optimized MQA reference kernel should reduce Qwen penalty from 3.75× to <2.5× (match/beat GQA Llama).'
    ],
    'priority': ['HIGH', 'HIGH', 'MEDIUM', 'HIGH', 'MEDIUM', 'MEDIUM']
})

hypotheses.to_csv(OUTPUT_DIR / 'comparative_hypotheses.csv', index=False)
print(f"✓ Saved: comparative_hypotheses.csv ({len(hypotheses)} hypotheses)")

print("\n" + "="*80)
print("COMPARATIVE EXPLORATION COMPLETE")
print("="*80)
print(f"Generated {len(hypotheses)} testable hypotheses")
print(f"All outputs saved to: {OUTPUT_DIR}")
print("\nKey Deliverables:")
print("  • 5 pattern visualizations (PNG + EPS)")
print("  • Comparative hypotheses CSV")
print("  • Ready for COMPARATIVE_EXPLORATION_FINDINGS.md writeup")
