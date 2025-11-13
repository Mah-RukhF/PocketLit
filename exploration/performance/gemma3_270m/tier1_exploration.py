#!/usr/bin/env python3
"""
Tier 1 Exploration: Gemma-3-270m-it Performance Dataset
========================================================

Hypothesis-generating investigation of on-device LLM inference performance
across RAG configurations.

Model: Gemma-3-270m-it (270M parameters)
Quantization: Q8_0
Dataset: 200 inferences (4 RAG configs × 5 queries × 10 reps)
"""

import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats
from typing import Dict, List, Tuple

# Add parent directories to path for imports
sys.path.append('../../../analysis')
sys.path.append('../../../analysis/performance')
import visualization_config as vizconfig
from metrics_utils import (
    calculate_power_consumption,
    calculate_frequency_statistics,
    calculate_frequency_variance,
    enrich_readings_dataframe
)

# Apply publication-quality styling
vizconfig.apply_paper_style()

# Configuration
DATASET_PATH = Path('../../../experiment_data/performance/merged/performance_experiment_Gemma-3-270m-it_Q8_0_1762429076788.json')
OUTPUT_DIR = Path('outputs')
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Get consistent colors
RAG_COLORS = vizconfig.get_rag_colors()
PHASE_COLORS = vizconfig.get_phase_colors()

print("="*80)
print("TIER 1 EXPLORATION: Gemma-3-270m-it Performance Dataset")
print("="*80)
print(f"Dataset: {DATASET_PATH.name}")
print(f"Output directory: {OUTPUT_DIR}")
print()

# =============================================================================
# STEP 1: LOAD AND VALIDATE DATA
# =============================================================================

print("Step 1: Loading dataset...")
with open(DATASET_PATH) as f:
    data = json.load(f)

metadata = data['metadata']
inferences = data['inferences']

print(f"✓ Schema version: {metadata['schemaVersion']}")
print(f"✓ Total inferences: {len(inferences)}")
print(f"✓ Session duration: {metadata['duration']/1000/60:.1f} minutes")
print(f"✓ RAG configurations: {list(metadata['config']['ragConfigurations'].keys())}")
print()

# =============================================================================
# STEP 2: FLATTEN DATA AND COMPUTE DERIVED METRICS
# =============================================================================

print("Step 2: Flattening data and computing derived metrics...")

# Create inference-level DataFrame
inference_records = []
for inf in inferences:
    record = {
        'experimentId': inf['experimentId'],
        'model': inf['model'],
        'ragConfig': inf['ragConfig'],
        'contextLength': inf['actualContextLength'],
        'totalDuration': inf['totalDuration'],
        'startTime': inf['startTime'],
        'endTime': inf['endTime'],

        # Prefill phase
        'prefill_duration': inf['phases']['prefill']['duration'],
        'prefill_tokens': inf['phases']['prefill']['tokenCount'],
        'prefill_tps': inf['phases']['prefill']['tokensPerSecond'],
        'prefill_reading_count': len(inf['phases']['prefill']['readings']),

        # Decode phase
        'decode_duration': inf['phases']['decode']['duration'],
        'decode_tokens': inf['phases']['decode']['tokenCount'],
        'decode_tps': inf['phases']['decode']['tokensPerSecond'],
        'decode_reading_count': len(inf['phases']['decode']['readings']),

        # Extract query from prompt (last message)
        'query': inf['prompt'][-1]['content'] if inf['prompt'] else None,
    }
    inference_records.append(record)

df_inferences = pd.DataFrame(inference_records)

# Add sequence position for temporal analysis
df_inferences['sequence_position'] = range(len(df_inferences))

print(f"✓ Created inference-level DataFrame: {len(df_inferences)} rows")
print(f"  - RAG configs: {df_inferences['ragConfig'].unique()}")
print(f"  - Context lengths: min={df_inferences['contextLength'].min()}, max={df_inferences['contextLength'].max()}")
print()

# Create reading-level DataFrame with computed metrics
print("Computing reading-level metrics (this may take a moment)...")
reading_records = []

for inf in inferences:
    for phase_name in ['prefill', 'decode']:
        phase = inf['phases'][phase_name]

        for i, reading in enumerate(phase['readings']):
            if not reading:  # Skip null readings
                continue

            record = {
                'experimentId': inf['experimentId'],
                'ragConfig': inf['ragConfig'],
                'contextLength': inf['actualContextLength'],
                'phase': phase_name,
                'reading_index': i,
                'timestamp': reading.get('timestamp'),

                # Raw metrics (directly from data)
                'cpu': reading.get('cpu'),
                'memory_system': reading.get('memory', {}).get('system'),
                'memory_process': reading.get('memory', {}).get('process'),
                'battery_level': reading.get('battery', {}).get('level'),
                'battery_current': reading.get('battery', {}).get('currentDraw'),
                'battery_voltage': reading.get('battery', {}).get('voltage'),
                'battery_temp': reading.get('battery', {}).get('temperature'),
                'thermal_status': reading.get('thermal', {}).get('deviceStatus'),
                'thermal_throttling': reading.get('thermal', {}).get('throttlingActive'),
                'dvfs_frequencies': reading.get('dvfs', {}).get('frequenciesKhz'),
            }

            # Compute derived metrics using metrics_utils
            if record['battery_current'] is not None and record['battery_voltage'] is not None:
                record['battery_power'] = calculate_power_consumption(
                    record['battery_current'],
                    record['battery_voltage']
                )
            else:
                record['battery_power'] = None

            # Compute DVFS statistics
            if record['dvfs_frequencies'] is not None and len(record['dvfs_frequencies']) > 0:
                freq_stats = calculate_frequency_statistics(record['dvfs_frequencies'])
                record['dvfs_freq_mean'] = freq_stats['mean']
                record['dvfs_freq_max'] = freq_stats['max']
                record['dvfs_freq_min'] = freq_stats['min']
                record['dvfs_freq_std'] = freq_stats['std']
                record['dvfs_freq_variance'] = calculate_frequency_variance(record['dvfs_frequencies'])
            else:
                record['dvfs_freq_mean'] = None
                record['dvfs_freq_max'] = None
                record['dvfs_freq_min'] = None
                record['dvfs_freq_std'] = None
                record['dvfs_freq_variance'] = None

            reading_records.append(record)

df_readings = pd.DataFrame(reading_records)
print(f"✓ Created reading-level DataFrame: {len(df_readings)} rows")
print(f"  - Prefill readings: {len(df_readings[df_readings['phase']=='prefill'])}")
print(f"  - Decode readings: {len(df_readings[df_readings['phase']=='decode'])}")
print()

# =============================================================================
# INVESTIGATION AREA 1: SYSTEM COUPLING ANALYSIS (HIGH PRIORITY)
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 1: System Coupling Analysis")
print("="*80)
print("Looking for mismatches between workload demand and system response...")
print()

# 1.1: CPU Utilization vs Frequency Response
print("1.1: CPU Utilization vs CPU Frequency Response")
print("-" * 60)

fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

# Scatter plot by phase
for phase_name, phase_color in PHASE_COLORS.items():
    phase_data = df_readings[df_readings['phase'] == phase_name]
    valid_data = phase_data.dropna(subset=['cpu', 'dvfs_freq_mean'])

    if len(valid_data) > 0:
        axes[0].scatter(valid_data['cpu'], valid_data['dvfs_freq_mean']/1000,
                       alpha=0.3, s=10, color=phase_color, label=phase_name.capitalize())

axes[0].set_xlabel('CPU Utilization (%)')
axes[0].set_ylabel('Mean CPU Frequency (MHz)')
axes[0].set_title('System Response vs Workload\n(by Phase)')
axes[0].legend()
axes[0].grid(True, alpha=0.3)

# Scatter plot by RAG config
for rag_config, rag_color in RAG_COLORS.items():
    rag_data = df_readings[df_readings['ragConfig'] == rag_config]
    valid_data = rag_data.dropna(subset=['cpu', 'dvfs_freq_mean'])

    if len(valid_data) > 0:
        axes[1].scatter(valid_data['cpu'], valid_data['dvfs_freq_mean']/1000,
                       alpha=0.3, s=10, color=rag_color,
                       label=rag_config.replace('_', ' ').title())

axes[1].set_xlabel('CPU Utilization (%)')
axes[1].set_ylabel('Mean CPU Frequency (MHz)')
axes[1].set_title('System Response vs Workload\n(by RAG Configuration)')
axes[1].legend(fontsize=7)
axes[1].grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / 'coupling_cpu_freq_scatter.png')
print(f"✓ Saved: coupling_cpu_freq_scatter.png")
plt.close()

# Compute correlations
valid_readings = df_readings.dropna(subset=['cpu', 'dvfs_freq_mean'])
if len(valid_readings) > 10:
    r_overall, p_overall = stats.pearsonr(valid_readings['cpu'], valid_readings['dvfs_freq_mean'])
    print(f"  Overall correlation (CPU vs Freq): r={r_overall:.3f}, p={p_overall:.3e}")

    # Per-phase correlations
    for phase_name in ['prefill', 'decode']:
        phase_valid = df_readings[(df_readings['phase'] == phase_name)].dropna(subset=['cpu', 'dvfs_freq_mean'])
        if len(phase_valid) > 10:
            r_phase, p_phase = stats.pearsonr(phase_valid['cpu'], phase_valid['dvfs_freq_mean'])
            print(f"  {phase_name.capitalize()} phase: r={r_phase:.3f}, p={p_phase:.3e}")

print()

# 1.2: Power Consumption vs Workload Intensity
print("1.2: Power Consumption vs Workload Intensity")
print("-" * 60)

fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

# Power vs CPU utilization
for phase_name, phase_color in PHASE_COLORS.items():
    phase_data = df_readings[df_readings['phase'] == phase_name]
    valid_data = phase_data.dropna(subset=['cpu', 'battery_power'])

    if len(valid_data) > 0:
        axes[0].scatter(valid_data['cpu'], valid_data['battery_power'],
                       alpha=0.3, s=10, color=phase_color, label=phase_name.capitalize())

axes[0].set_xlabel('CPU Utilization (%)')
axes[0].set_ylabel('Power Consumption (W)')
axes[0].set_title('Power Response vs Workload\n(by Phase)')
axes[0].legend()
axes[0].grid(True, alpha=0.3)

# Power vs frequency
for phase_name, phase_color in PHASE_COLORS.items():
    phase_data = df_readings[df_readings['phase'] == phase_name]
    valid_data = phase_data.dropna(subset=['dvfs_freq_mean', 'battery_power'])

    if len(valid_data) > 0:
        axes[1].scatter(valid_data['dvfs_freq_mean']/1000, valid_data['battery_power'],
                       alpha=0.3, s=10, color=phase_color, label=phase_name.capitalize())

axes[1].set_xlabel('Mean CPU Frequency (MHz)')
axes[1].set_ylabel('Power Consumption (W)')
axes[1].set_title('Power vs Frequency\n(by Phase)')
axes[1].legend()
axes[1].grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / 'coupling_power_workload.png')
print(f"✓ Saved: coupling_power_workload.png")
plt.close()

# Compute correlations
if len(valid_readings) > 10:
    valid_power = df_readings.dropna(subset=['cpu', 'battery_power'])
    if len(valid_power) > 10:
        r_power_cpu, p_power_cpu = stats.pearsonr(valid_power['cpu'], valid_power['battery_power'])
        print(f"  Power vs CPU: r={r_power_cpu:.3f}, p={p_power_cpu:.3e}")

    valid_power_freq = df_readings.dropna(subset=['dvfs_freq_mean', 'battery_power'])
    if len(valid_power_freq) > 10:
        r_power_freq, p_power_freq = stats.pearsonr(valid_power_freq['dvfs_freq_mean'],
                                                      valid_power_freq['battery_power'])
        print(f"  Power vs Freq: r={r_power_freq:.3f}, p={p_power_freq:.3e}")

print()

# =============================================================================
# INVESTIGATION AREA 2: PHASE TRANSITION DYNAMICS
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 2: Phase Transition Dynamics")
print("="*80)
print("Examining system behavior during prefill → decode transitions...")
print()

# For each inference, extract readings around the phase boundary
transition_data = []

for inf in inferences:
    prefill_readings = inf['phases']['prefill']['readings']
    decode_readings = inf['phases']['decode']['readings']

    # Get last 2 prefill readings and first 2 decode readings
    if len(prefill_readings) >= 2 and len(decode_readings) >= 2:
        for i, reading in enumerate(prefill_readings[-2:]):
            if reading:
                transition_data.append({
                    'experimentId': inf['experimentId'],
                    'ragConfig': inf['ragConfig'],
                    'relative_position': i - 2,  # -2, -1 (before transition)
                    'phase': 'prefill',
                    'cpu': reading.get('cpu'),
                    'power': calculate_power_consumption(
                        reading.get('battery', {}).get('currentDraw'),
                        reading.get('battery', {}).get('voltage')
                    ),
                    'freq_mean': calculate_frequency_statistics(
                        reading.get('dvfs', {}).get('frequenciesKhz', [])
                    )['mean'],
                })

        for i, reading in enumerate(decode_readings[:2]):
            if reading:
                transition_data.append({
                    'experimentId': inf['experimentId'],
                    'ragConfig': inf['ragConfig'],
                    'relative_position': i,  # 0, 1 (after transition)
                    'phase': 'decode',
                    'cpu': reading.get('cpu'),
                    'power': calculate_power_consumption(
                        reading.get('battery', {}).get('currentDraw'),
                        reading.get('battery', {}).get('voltage')
                    ),
                    'freq_mean': calculate_frequency_statistics(
                        reading.get('dvfs', {}).get('frequenciesKhz', [])
                    )['mean'],
                })

df_transitions = pd.DataFrame(transition_data)

if len(df_transitions) > 0:
    print(f"✓ Extracted {len(df_transitions)} readings around phase transitions")

    # Aggregate by relative position
    transition_stats = df_transitions.groupby('relative_position').agg({
        'cpu': ['mean', 'std'],
        'power': ['mean', 'std'],
        'freq_mean': ['mean', 'std']
    }).reset_index()

    fig, axes = plt.subplots(1, 3, figsize=(vizconfig.FIGSIZE_DOUBLE[0] * 1.5, vizconfig.FIGSIZE_DOUBLE[1]))

    # CPU utilization transition
    axes[0].errorbar(transition_stats['relative_position'],
                     transition_stats['cpu']['mean'],
                     yerr=transition_stats['cpu']['std'],
                     marker='o', linewidth=2, capsize=5)
    axes[0].axvline(x=-0.5, color='red', linestyle='--', alpha=0.5, label='Transition')
    axes[0].set_xlabel('Reading Position Relative to Transition')
    axes[0].set_ylabel('CPU Utilization (%)')
    axes[0].set_title('CPU Transition Profile')
    axes[0].legend()
    axes[0].grid(True, alpha=0.3)

    # Power consumption transition
    axes[1].errorbar(transition_stats['relative_position'],
                     transition_stats['power']['mean'],
                     yerr=transition_stats['power']['std'],
                     marker='o', linewidth=2, capsize=5, color='orange')
    axes[1].axvline(x=-0.5, color='red', linestyle='--', alpha=0.5, label='Transition')
    axes[1].set_xlabel('Reading Position Relative to Transition')
    axes[1].set_ylabel('Power Consumption (W)')
    axes[1].set_title('Power Transition Profile')
    axes[1].legend()
    axes[1].grid(True, alpha=0.3)

    # Frequency transition
    axes[2].errorbar(transition_stats['relative_position'],
                     transition_stats['freq_mean']['mean']/1000,
                     yerr=transition_stats['freq_mean']['std']/1000,
                     marker='o', linewidth=2, capsize=5, color='green')
    axes[2].axvline(x=-0.5, color='red', linestyle='--', alpha=0.5, label='Transition')
    axes[2].set_xlabel('Reading Position Relative to Transition')
    axes[2].set_ylabel('Mean CPU Frequency (MHz)')
    axes[2].set_title('Frequency Transition Profile')
    axes[2].legend()
    axes[2].grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'phase_transition_dynamics.png')
    print(f"✓ Saved: phase_transition_dynamics.png")
    plt.close()

    # Calculate transition magnitude
    prefill_avg = df_transitions[df_transitions['phase'] == 'prefill']['cpu'].mean()
    decode_avg = df_transitions[df_transitions['phase'] == 'decode']['cpu'].mean()
    transition_magnitude = abs(decode_avg - prefill_avg) / prefill_avg * 100
    print(f"  CPU transition magnitude: {transition_magnitude:.1f}% change")
    print()
else:
    print("⚠ Insufficient data for transition analysis")
    print()

# =============================================================================
# INVESTIGATION AREA 3: MULTI-METRIC CORRELATION ANALYSIS
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 3: Multi-Metric Correlation Analysis")
print("="*80)
print("Identifying expected and unexpected correlations...")
print()

# Select key metrics for correlation (avoiding raw list columns)
correlation_metrics = [
    'cpu', 'dvfs_freq_mean', 'dvfs_freq_variance',
    'battery_power', 'battery_temp', 'memory_process'
]

# Compute correlation matrix
corr_data = df_readings[correlation_metrics].dropna()

if len(corr_data) > 10:
    corr_matrix = corr_data.corr()

    # Save full correlation matrix to CSV
    corr_matrix.to_csv(OUTPUT_DIR / 'correlation_matrix_full.csv')
    print(f"✓ Saved: correlation_matrix_full.csv")

    # Create heatmap of strong correlations (|r| > 0.3)
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    # Mask weak correlations
    mask = np.abs(corr_matrix) < 0.3
    masked_corr = corr_matrix.copy()
    masked_corr[mask] = np.nan

    # Create heatmap
    sns.heatmap(masked_corr, annot=True, fmt='.2f', cmap='coolwarm', center=0,
                vmin=-1, vmax=1, square=True, linewidths=0.5,
                cbar_kws={'label': 'Correlation Coefficient'},
                ax=ax)

    ax.set_title('Strong Correlations (|r| > 0.3)')
    plt.xticks(rotation=45, ha='right', fontsize=7)
    plt.yticks(rotation=0, fontsize=7)
    plt.tight_layout()

    vizconfig.save_figure(fig, OUTPUT_DIR / 'correlation_matrix_strong.png')
    print(f"✓ Saved: correlation_matrix_strong.png")
    plt.close()

    # Report strongest correlations
    print("\nStrongest positive correlations:")
    # Get upper triangle
    corr_pairs = []
    for i in range(len(corr_matrix.columns)):
        for j in range(i+1, len(corr_matrix.columns)):
            corr_pairs.append((corr_matrix.columns[i], corr_matrix.columns[j],
                             corr_matrix.iloc[i, j]))

    corr_pairs.sort(key=lambda x: abs(x[2]), reverse=True)
    for var1, var2, r in corr_pairs[:5]:
        print(f"  {var1} ↔ {var2}: r={r:.3f}")

    print()
else:
    print("⚠ Insufficient data for correlation analysis")
    print()

# =============================================================================
# INVESTIGATION AREA 4: TEMPORAL DYNAMICS WITHIN OPERATIONS
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 4: Temporal Dynamics Within Decode Phase")
print("="*80)
print("Examining consistency vs degradation across token generation...")
print()

# Analyze decode phase temporal patterns
decode_temporal = []

for inf in inferences:
    decode_readings = inf['phases']['decode']['readings']

    for i, reading in enumerate(decode_readings):
        if reading:
            decode_temporal.append({
                'experimentId': inf['experimentId'],
                'ragConfig': inf['ragConfig'],
                'token_position': i,
                'tps': inf['phases']['decode']['tokensPerSecond'],
                'cpu': reading.get('cpu'),
                'power': calculate_power_consumption(
                    reading.get('battery', {}).get('currentDraw'),
                    reading.get('battery', {}).get('voltage')
                ),
                'temp': reading.get('battery', {}).get('temperature'),
                'freq_mean': calculate_frequency_statistics(
                    reading.get('dvfs', {}).get('frequenciesKhz', [])
                )['mean'],
            })

df_decode_temporal = pd.DataFrame(decode_temporal)

if len(df_decode_temporal) > 0:
    print(f"✓ Analyzing {len(df_decode_temporal)} decode readings")

    # Group by token position and compute statistics
    position_stats = df_decode_temporal.groupby('token_position').agg({
        'cpu': ['mean', 'std'],
        'power': ['mean', 'std'],
        'temp': ['mean', 'std'],
        'freq_mean': ['mean', 'std']
    }).reset_index()

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

    # CPU consistency
    axes[0, 0].plot(position_stats['token_position'], position_stats['cpu']['mean'],
                    marker='o', markersize=3, linewidth=1.5)
    axes[0, 0].fill_between(position_stats['token_position'],
                           position_stats['cpu']['mean'] - position_stats['cpu']['std'],
                           position_stats['cpu']['mean'] + position_stats['cpu']['std'],
                           alpha=0.3)
    axes[0, 0].set_xlabel('Token Position')
    axes[0, 0].set_ylabel('CPU Utilization (%)')
    axes[0, 0].set_title('CPU Consistency Across Tokens')
    axes[0, 0].grid(True, alpha=0.3)

    # Power consistency
    axes[0, 1].plot(position_stats['token_position'], position_stats['power']['mean'],
                    marker='o', markersize=3, linewidth=1.5, color='orange')
    axes[0, 1].fill_between(position_stats['token_position'],
                           position_stats['power']['mean'] - position_stats['power']['std'],
                           position_stats['power']['mean'] + position_stats['power']['std'],
                           alpha=0.3, color='orange')
    axes[0, 1].set_xlabel('Token Position')
    axes[0, 1].set_ylabel('Power Consumption (W)')
    axes[0, 1].set_title('Power Consistency Across Tokens')
    axes[0, 1].grid(True, alpha=0.3)

    # Temperature trend
    axes[1, 0].plot(position_stats['token_position'], position_stats['temp']['mean'],
                    marker='o', markersize=3, linewidth=1.5, color='red')
    axes[1, 0].fill_between(position_stats['token_position'],
                           position_stats['temp']['mean'] - position_stats['temp']['std'],
                           position_stats['temp']['mean'] + position_stats['temp']['std'],
                           alpha=0.3, color='red')
    axes[1, 0].set_xlabel('Token Position')
    axes[1, 0].set_ylabel('Temperature (°C)')
    axes[1, 0].set_title('Thermal Buildup Across Tokens')
    axes[1, 0].grid(True, alpha=0.3)

    # Frequency stability
    axes[1, 1].plot(position_stats['token_position'], position_stats['freq_mean']['mean']/1000,
                    marker='o', markersize=3, linewidth=1.5, color='green')
    axes[1, 1].fill_between(position_stats['token_position'],
                           (position_stats['freq_mean']['mean'] - position_stats['freq_mean']['std'])/1000,
                           (position_stats['freq_mean']['mean'] + position_stats['freq_mean']['std'])/1000,
                           alpha=0.3, color='green')
    axes[1, 1].set_xlabel('Token Position')
    axes[1, 1].set_ylabel('Mean CPU Frequency (MHz)')
    axes[1, 1].set_title('Frequency Stability Across Tokens')
    axes[1, 1].grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'decode_temporal_consistency.png')
    print(f"✓ Saved: decode_temporal_consistency.png")
    plt.close()

    # Compute consistency metrics (coefficient of variation)
    cpu_cv = position_stats['cpu']['mean'].std() / position_stats['cpu']['mean'].mean()
    power_cv = position_stats['power']['mean'].std() / position_stats['power']['mean'].mean()
    print(f"  CPU coefficient of variation: {cpu_cv:.3f} (lower = more consistent)")
    print(f"  Power coefficient of variation: {power_cv:.3f}")

    # Check for degradation trend
    if len(position_stats) > 5:
        first_half_cpu = position_stats.iloc[:len(position_stats)//2]['cpu']['mean'].mean()
        second_half_cpu = position_stats.iloc[len(position_stats)//2:]['cpu']['mean'].mean()
        cpu_drift = (second_half_cpu - first_half_cpu) / first_half_cpu * 100
        print(f"  CPU drift (first half → second half): {cpu_drift:+.1f}%")

    print()
else:
    print("⚠ Insufficient decode temporal data")
    print()

# =============================================================================
# INVESTIGATION AREA 5: GRANULARITY EFFECTS (Context Length Impact)
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 5: Granularity Effects (Context Length Impact)")
print("="*80)
print("Examining within-group variance and context sensitivity...")
print()

# For each RAG config, analyze context length effects
print("Context length distribution per RAG config:")
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    rag_inferences = df_inferences[df_inferences['ragConfig'] == rag_config]
    unique_contexts = rag_inferences['contextLength'].unique()
    print(f"  {rag_config}: {len(unique_contexts)} unique contexts, "
          f"range [{unique_contexts.min()}-{unique_contexts.max()}] tokens")

print()

# Regression analysis: context length vs performance within each RAG config
fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)
axes = axes.flatten()

for idx, rag_config in enumerate(['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']):
    rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]

    if len(rag_data) > 5:
        # Scatter plot
        axes[idx].scatter(rag_data['contextLength'], rag_data['prefill_tps'],
                         alpha=0.5, color=RAG_COLORS[rag_config], s=30)

        # Linear regression
        valid_data = rag_data[['contextLength', 'prefill_tps']].dropna()
        if len(valid_data) > 3:
            slope, intercept, r_value, p_value, std_err = stats.linregress(
                valid_data['contextLength'], valid_data['prefill_tps']
            )

            x_line = np.array([valid_data['contextLength'].min(),
                              valid_data['contextLength'].max()])
            y_line = slope * x_line + intercept
            axes[idx].plot(x_line, y_line, 'r--', linewidth=2, alpha=0.7)

            axes[idx].text(0.05, 0.95, f'R²={r_value**2:.3f}\np={p_value:.3e}',
                          transform=axes[idx].transAxes,
                          verticalalignment='top',
                          bbox=dict(boxstyle='round', facecolor='white', alpha=0.8),
                          fontsize=7)

    axes[idx].set_xlabel('Context Length (tokens)')
    axes[idx].set_ylabel('Prefill Throughput (tokens/s)')
    axes[idx].set_title(f'{rag_config.replace("_", " ").title()}')
    axes[idx].grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / 'context_length_granularity.png')
print(f"✓ Saved: context_length_granularity.png")
plt.close()

# Report R² for each config
print("\nContext length impact (R² from linear regression):")
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
    valid_data = rag_data[['contextLength', 'prefill_tps']].dropna()

    if len(valid_data) > 3:
        _, _, r_value, p_value, _ = stats.linregress(
            valid_data['contextLength'], valid_data['prefill_tps']
        )
        print(f"  {rag_config}: R²={r_value**2:.3f}, p={p_value:.3e}")

print()

# =============================================================================
# INVESTIGATION AREA 6: SEQUENTIAL & TEMPORAL PATTERNS
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 6: Sequential & Temporal Patterns")
print("="*80)
print("Investigating warm-up effects, drift, and systematic changes...")
print()

# Analyze performance by sequence position
fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

# 6.1: Throughput over time
for rag_config, rag_color in RAG_COLORS.items():
    rag_data = df_inferences[df_inferences['ragConfig'] == rag_config].sort_values('sequence_position')
    if len(rag_data) > 0:
        axes[0, 0].plot(rag_data['sequence_position'], rag_data['decode_tps'],
                       alpha=0.6, linewidth=1.5, color=rag_color,
                       label=rag_config.replace('_', ' ').title())

axes[0, 0].set_xlabel('Sequence Position')
axes[0, 0].set_ylabel('Decode Throughput (tokens/s)')
axes[0, 0].set_title('Performance Drift Over Experiment')
axes[0, 0].legend(fontsize=6)
axes[0, 0].grid(True, alpha=0.3)

# 6.2: Temperature trend
axes[0, 1].scatter(df_inferences['sequence_position'],
                  df_inferences.apply(lambda row: np.mean([
                      r.get('battery', {}).get('temperature', np.nan)
                      for inf in inferences if inf['experimentId'] == row['experimentId']
                      for r in inf['phases']['decode']['readings'] if r
                  ]), axis=1),
                  alpha=0.5, s=20, color='red')
axes[0, 1].set_xlabel('Sequence Position')
axes[0, 1].set_ylabel('Average Temperature (°C)')
axes[0, 1].set_title('Thermal Accumulation Over Experiment')
axes[0, 1].grid(True, alpha=0.3)

# 6.3: Memory usage trend
axes[1, 0].scatter(df_inferences['sequence_position'],
                  df_inferences.apply(lambda row: np.mean([
                      r.get('memory', {}).get('process', np.nan)
                      for inf in inferences if inf['experimentId'] == row['experimentId']
                      for r in inf['phases']['decode']['readings'] if r
                  ]), axis=1),
                  alpha=0.5, s=20, color='purple')
axes[1, 0].set_xlabel('Sequence Position')
axes[1, 0].set_ylabel('Process Memory (MB)')
axes[1, 0].set_title('Memory Usage Over Experiment')
axes[1, 0].grid(True, alpha=0.3)

# 6.4: Total duration trend
axes[1, 1].scatter(df_inferences['sequence_position'], df_inferences['totalDuration']/1000,
                  alpha=0.5, s=20, c=df_inferences['contextLength'], cmap='viridis')
axes[1, 1].set_xlabel('Sequence Position')
axes[1, 1].set_ylabel('Total Duration (seconds)')
axes[1, 1].set_title('Inference Duration Over Experiment')
cbar = plt.colorbar(axes[1, 1].collections[0], ax=axes[1, 1])
cbar.set_label('Context Length', fontsize=7)
axes[1, 1].grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / 'sequential_temporal_patterns.png')
print(f"✓ Saved: sequential_temporal_patterns.png")
plt.close()

# Compute temporal correlations
print("\nTemporal correlations (sequence position vs metrics):")
temporal_metrics = ['decode_tps', 'prefill_tps', 'totalDuration']
for metric in temporal_metrics:
    valid_data = df_inferences[['sequence_position', metric]].dropna()
    if len(valid_data) > 10:
        r, p = stats.pearsonr(valid_data['sequence_position'], valid_data[metric])
        print(f"  {metric}: r={r:.3f}, p={p:.3e}")

print()

# =============================================================================
# INVESTIGATION AREA 7: OUTLIER & ANOMALY INVESTIGATION
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 7: Outlier & Anomaly Investigation")
print("="*80)
print("Identifying unusual performance patterns...")
print()

# Define outliers as 2+ std deviations from mean
outlier_records = []

for metric in ['decode_tps', 'prefill_tps', 'totalDuration']:
    mean = df_inferences[metric].mean()
    std = df_inferences[metric].std()
    threshold = 2 * std

    outliers = df_inferences[
        (df_inferences[metric] < mean - threshold) |
        (df_inferences[metric] > mean + threshold)
    ]

    if len(outliers) > 0:
        print(f"Found {len(outliers)} outliers in {metric}:")
        for _, outlier in outliers.iterrows():
            deviation = (outlier[metric] - mean) / std
            outlier_records.append({
                'experimentId': outlier['experimentId'],
                'metric': metric,
                'value': outlier[metric],
                'deviation_sigma': deviation,
                'ragConfig': outlier['ragConfig'],
                'contextLength': outlier['contextLength'],
                'sequence_position': outlier['sequence_position']
            })
            print(f"  {outlier['experimentId']}: {metric}={outlier[metric]:.2f} "
                  f"(σ={deviation:+.2f}, {outlier['ragConfig']}, pos={outlier['sequence_position']})")
        print()

# Save outlier report
if outlier_records:
    df_outliers = pd.DataFrame(outlier_records)
    df_outliers.to_csv(OUTPUT_DIR / 'outliers_report.csv', index=False)
    print(f"✓ Saved: outliers_report.csv ({len(outlier_records)} outliers)")
    print()

# =============================================================================
# INVESTIGATION AREA 8: EXPERIMENTAL CONFOUND DETECTION
# =============================================================================

print("="*80)
print("INVESTIGATION AREA 8: Experimental Confound Detection")
print("="*80)
print("Checking for systematic patterns that could affect comparisons...")
print()

# 8.1: Temporal drift in key metrics
confound_metrics = {
    'decode_tps': 'Decode Throughput (tokens/s)',
    'prefill_tps': 'Prefill Throughput (tokens/s)',
    'totalDuration': 'Total Duration (ms)'
}

print("Temporal drift analysis:")
for metric, label in confound_metrics.items():
    valid_data = df_inferences[['sequence_position', metric]].dropna()
    if len(valid_data) > 10:
        r, p = stats.pearsonr(valid_data['sequence_position'], valid_data[metric])

        magnitude = "weak" if abs(r) < 0.3 else ("moderate" if abs(r) < 0.7 else "strong")
        print(f"  {label}:")
        print(f"    Correlation: r={r:.3f}, p={p:.3e} ({magnitude})")

        if abs(r) > 0.3 and p < 0.05:
            # Estimate practical impact
            first_10_pct = valid_data.iloc[:int(len(valid_data)*0.1)][metric].mean()
            last_10_pct = valid_data.iloc[-int(len(valid_data)*0.1):][metric].mean()
            pct_change = (last_10_pct - first_10_pct) / first_10_pct * 100
            print(f"    Practical impact: {pct_change:+.1f}% change (early → late)")
        print()

# 8.2: Check if RAG configs tested sequentially (confounding risk)
print("Experimental order analysis:")
rag_order = df_inferences.groupby('ragConfig')['sequence_position'].agg(['min', 'max', 'mean'])
print(rag_order)
print()

# Check for sequential testing (strong confound indicator)
is_sequential = True
last_max = -1
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    if rag_config in rag_order.index:
        if rag_order.loc[rag_config, 'min'] < last_max:
            is_sequential = False
            break
        last_max = rag_order.loc[rag_config, 'max']

if is_sequential:
    print("⚠ RAG configs appear to be tested SEQUENTIALLY")
    print("  This creates potential for temporal confounding")
    print("  (later configs may be affected by thermal accumulation, etc.)")
else:
    print("✓ RAG configs appear to be INTERLEAVED")
    print("  Temporal confounding is less likely")

print()

# =============================================================================
# SUMMARY STATISTICS AND DATA EXPORT
# =============================================================================

print("="*80)
print("EXPORTING SUMMARY STATISTICS")
print("="*80)

# Overall performance by RAG config
summary_stats = df_inferences.groupby('ragConfig').agg({
    'contextLength': ['mean', 'std', 'min', 'max'],
    'prefill_duration': ['mean', 'std'],
    'prefill_tps': ['mean', 'std'],
    'decode_duration': ['mean', 'std'],
    'decode_tps': ['mean', 'std'],
    'totalDuration': ['mean', 'std']
}).round(2)

summary_stats.to_csv(OUTPUT_DIR / 'summary_statistics_by_rag.csv')
print(f"✓ Saved: summary_statistics_by_rag.csv")
print()
print(summary_stats)
print()

# Phase-specific statistics
phase_stats = df_readings.groupby(['ragConfig', 'phase']).agg({
    'cpu': ['mean', 'std'],
    'battery_power': ['mean', 'std'],
    'battery_temp': ['mean', 'std'],
    'dvfs_freq_mean': ['mean', 'std'],
    'memory_process': ['mean', 'std']
}).round(2)

phase_stats.to_csv(OUTPUT_DIR / 'phase_statistics.csv')
print(f"✓ Saved: phase_statistics.csv")
print()

print("="*80)
print("EXPLORATION COMPLETE")
print("="*80)
print(f"All outputs saved to: {OUTPUT_DIR}")
print()
print("Next steps:")
print("1. Review visualizations for unexpected patterns")
print("2. Read EXPLORATION_FINDINGS.md (to be generated)")
print("3. Formulate research questions for tier 2 analysis")
print()
