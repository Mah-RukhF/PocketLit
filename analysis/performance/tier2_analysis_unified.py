#!/usr/bin/env python3
"""
Tier 2 Analysis: Unified Comprehensive Hypothesis Testing
PARAMETERIZED VERSION - Works with any model (qwen, llama, gemma3_270m)

Statistical validation of exploration findings using rigorous hypothesis testing.
Tests thermal degradation, system coupling patterns, context scaling, RAG effects, memory behavior,
CPU dynamics, and memory bottleneck analysis.

Research Questions:
- RQ1: Temporal degradation (temperature mediation)
- RQ2: CPU frequency → throughput (temperature-adjusted)
- RQ3: Power-throughput asymmetry by phase
- RQ4: Context length scaling linearity (prefill + decode)
- RQ5: RAG effects (descriptive only - no causal inference due to confounding)
- RQ6: Token-to-token stability in decode phase
- RQ7: Memory-temperature coupling by phase
- RQ8: CPU utilization ↔ frequency coupling
- RQ9: Memory bottleneck analysis (prefill + decode)

Total: 9 comprehensive research questions (consistent naming with a/b suffixes)

Usage:
    python tier2_analysis_unified.py <model_name> --data <json_file> [--output <dir>]

    model_name: 'qwen', 'llama', or 'gemma3_270m'
    --data: Path to performance experiment JSON file
    --output: Output directory (default: outputs/)

Examples:
    python tier2_analysis_unified.py qwen --data ../../experiment_data/performance/merged/qwen.json
    python tier2_analysis_unified.py llama --data ../../experiment_data/performance/merged/llama.json
    python tier2_analysis_unified.py gemma3_270m --data ../../experiment_data/performance/merged/gemma.json
"""

import json
import sys
import argparse
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats
from scipy.stats import pearsonr, spearmanr
import statsmodels.api as sm
import statsmodels.formula.api as smf

# Add parent directories to path for imports
sys.path.append('../..')  # For visualization_config (analysis/)
import analysis.visualization_config as vizconfig

# metrics_utils is in current directory (analysis/performance/)
import metrics_utils

# Import helper modules
from mediation_helpers import determine_mediation_type, draw_mediation_diagram
from legend_helpers import format_legend_smart
from mixed_effects_helpers import (
    create_query_grouping_variable,
    check_multicollinearity,
    print_mixed_model_diagnostics
)

# ============================================================================
# COMMAND-LINE ARGUMENT PARSING
# ============================================================================

def parse_arguments():
    parser = argparse.ArgumentParser(
        description='Tier 2 Statistical Analysis - Unified across models',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__
    )
    parser.add_argument(
        'model',
        choices=['qwen', 'llama', 'gemma3_270m'],
        help='Model name for visualization configuration'
    )
    parser.add_argument(
        '--data',
        required=True,
        type=Path,
        help='Path to performance experiment JSON file'
    )
    parser.add_argument(
        '--output',
        type=Path,
        default=Path('outputs'),
        help='Output directory for results and visualizations (default: outputs/)'
    )
    return parser.parse_args()

args = parse_arguments()

# Configuration from arguments
MODEL_NAME = args.model
DATASET_PATH = args.data
OUTPUT_DIR = args.output
OUTPUT_DIR.mkdir(exist_ok=True, parents=True)

# Apply publication-quality styling
vizconfig.apply_paper_style()

print("="*80)
print(f"Tier 2 Statistical Analysis: {MODEL_NAME.upper()}")
print("="*80)
print(f"Dataset: {DATASET_PATH.name}")
print(f"Output directory: {OUTPUT_DIR}")
print()

# ============================================================================
# DATA LOADING AND PREPARATION
# ============================================================================

print("Loading dataset...")
with open(DATASET_PATH) as f:
    data = json.load(f)

print(f"✓ Loaded {len(data['inferences'])} inferences")
print(f"  Schema version: {data['metadata']['schemaVersion']}")
print(f"  Session duration: {data['metadata']['duration']/1000:.1f} seconds")
print()

# Create inference-level DataFrame
inferences = []
for inf in data['inferences']:
    # Extract key fields
    record = {
        'experimentId': inf['experimentId'],
        'ragConfig': inf['ragConfig'],
        'actualContextLength': inf['actualContextLength'],
        'totalDuration': inf['totalDuration'],
        'startTime': inf['startTime'],
        'endTime': inf['endTime'],

        # Prefill phase
        'prefill_duration': inf['phases']['prefill']['duration'],
        'prefill_tokens': inf['phases']['prefill']['tokenCount'],
        'prefill_tps': inf['phases']['prefill']['tokensPerSecond'],

        # Decode phase
        'decode_duration': inf['phases']['decode']['duration'],
        'decode_tokens': inf['phases']['decode']['tokenCount'],
        'decode_tps': inf['phases']['decode']['tokensPerSecond'],
    }

    # Compute average metrics from readings (will use metrics_utils)
    # Prefill phase averages
    prefill_readings = inf['phases']['prefill']['readings']
    if prefill_readings:
        # Temperature (first reading = pre-inference baseline)
        record['pre_inference_temp'] = prefill_readings[0].get('battery', {}).get('temperature')

        # Average across prefill
        temps = [r['battery']['temperature'] for r in prefill_readings if r.get('battery')]
        currents = [r['battery']['currentDraw'] for r in prefill_readings if r.get('battery')]
        voltages = [r['battery']['voltage'] for r in prefill_readings if r.get('battery')]
        freqs_arrays = [r['dvfs']['frequenciesKhz'] for r in prefill_readings if r.get('dvfs')]

        record['prefill_temp_avg'] = np.mean(temps) if temps else None

        # Compute power using metrics_utils
        powers = [metrics_utils.calculate_power_consumption(c, v)
                 for c, v in zip(currents, voltages)]
        powers = [p for p in powers if p is not None]
        record['prefill_power_avg'] = np.mean(powers) if powers else None

        # Compute CPU frequency statistics
        avg_freqs = []
        for freq_array in freqs_arrays:
            stats_dict = metrics_utils.calculate_frequency_statistics(freq_array)
            avg_freqs.append(stats_dict['mean'])
        record['prefill_cpu_freq_avg'] = np.mean(avg_freqs) if avg_freqs else None

        # CPU utilization (process-level only) and memory (for RQ8, RQ9)
        # Schema v6.1.0+: cpu.process is app-specific CPU usage (not system-wide)
        cpu_utils = [r.get('cpu', {}).get('process') for r in prefill_readings
                     if r.get('cpu', {}).get('process') is not None]
        record['prefill_cpu_util_avg'] = np.mean(cpu_utils) if cpu_utils else None

        memories = [r.get('memory', {}).get('process') for r in prefill_readings
                   if r.get('memory', {}).get('process') is not None]
        record['prefill_memory_avg'] = np.mean(memories) if memories else None

    # Decode phase averages
    decode_readings = inf['phases']['decode']['readings']
    if decode_readings:
        temps = [r['battery']['temperature'] for r in decode_readings if r.get('battery')]
        currents = [r['battery']['currentDraw'] for r in decode_readings if r.get('battery')]
        voltages = [r['battery']['voltage'] for r in decode_readings if r.get('battery')]
        freqs_arrays = [r['dvfs']['frequenciesKhz'] for r in decode_readings if r.get('dvfs')]

        record['decode_temp_avg'] = np.mean(temps) if temps else None

        # Compute power
        powers = [metrics_utils.calculate_power_consumption(c, v)
                 for c, v in zip(currents, voltages)]
        powers = [p for p in powers if p is not None]
        record['decode_power_avg'] = np.mean(powers) if powers else None

        # Compute CPU frequency
        avg_freqs = []
        for freq_array in freqs_arrays:
            stats_dict = metrics_utils.calculate_frequency_statistics(freq_array)
            avg_freqs.append(stats_dict['mean'])
        record['decode_cpu_freq_avg'] = np.mean(avg_freqs) if avg_freqs else None

        # CPU utilization (process-level only) and memory (for RQ8, RQ9)
        # Schema v6.1.0+: cpu.process is app-specific CPU usage (not system-wide)
        cpu_utils = [r.get('cpu', {}).get('process') for r in decode_readings
                     if r.get('cpu', {}).get('process') is not None]
        record['decode_cpu_util_avg'] = np.mean(cpu_utils) if cpu_utils else None

        memories = [r.get('memory', {}).get('process') for r in decode_readings
                   if r.get('memory', {}).get('process') is not None]
        record['decode_memory_avg'] = np.mean(memories) if memories else None

    inferences.append(record)

df = pd.DataFrame(inferences)

# Add sequence position for temporal analysis
df['sequence_position'] = range(len(df))

# Add query identifier for mixed-effects models (RQ4)
# Each unique context length within a RAG config represents one query repeated 10 times
df['queryId'] = df['ragConfig'] + '_' + df['actualContextLength'].astype(str)

# Add query grouping variable for mixed-effects models (accounts for pseudoreplication)
df = create_query_grouping_variable(df)

print(f"✓ Created inference-level DataFrame: {len(df)} rows")
print(f"  Columns: {list(df.columns)}")
print()

# ============================================================================
# CREATE READINGS-LEVEL DATAFRAME (needed for RQ8)
# ============================================================================

print("Creating readings-level DataFrame for memory analysis...")
readings = []

for inf in data['inferences']:
    exp_id = inf['experimentId']

    # Prefill readings
    for reading in inf['phases']['prefill']['readings']:
        if reading.get('battery') and reading.get('memory'):
            record = {
                'experimentId': exp_id,
                'phase': 'prefill',
                'battery_temperature': reading['battery'].get('temperature'),
                'memory_process': reading.get('memory', {}).get('process')
            }
            if record['battery_temperature'] and record['memory_process']:
                readings.append(record)

    # Decode readings
    for reading in inf['phases']['decode']['readings']:
        if reading.get('battery') and reading.get('memory'):
            record = {
                'experimentId': exp_id,
                'phase': 'decode',
                'battery_temperature': reading['battery'].get('temperature'),
                'memory_process': reading.get('memory', {}).get('process')
            }
            if record['battery_temperature'] and record['memory_process']:
                readings.append(record)

readings_df = pd.DataFrame(readings)
print(f"✓ Created readings-level DataFrame: {len(readings_df)} rows")
print(f"  Prefill: {len(readings_df[readings_df['phase']=='prefill'])}, Decode: {len(readings_df[readings_df['phase']=='decode'])}")
print()

# ============================================================================
# RQ1: TEMPORAL DEGRADATION - MEDIATION VS CONFOUNDING
# ============================================================================

print("="*80)
print("RQ1: Temporal Degradation - Temperature Mediation vs Confounding")
print("="*80)
print()
print("Hypothesis:")
print("H₀: Temperature is a confound (spurious correlation) in both prefill and decode phases")
print("H₁: Temperature is a mediator (thermal degradation is real) in both prefill and decode phases")
print("Note: Testing prefill and decode separately to identify phase-specific mediation patterns")
print()
print("Three-check framework:")
print("1. Temporal sequence: sequence → temperature → throughput?")
print("2. Aggregate level: Does correlation persist at inference level?")
print("3. Mechanism: Plausible thermal → throttling pathway?")
print()

# Check 1: Temporal sequence
print("Check 1: Temporal Sequence")
print("-" * 40)

# Sequence → Temperature
r_seq_temp, p_seq_temp = pearsonr(df['sequence_position'], df['pre_inference_temp'].dropna())
print(f"Sequence → Temperature: r={r_seq_temp:.3f}, p={p_seq_temp:.2e}")

# Temperature → Throughput
r_temp_tps, p_temp_tps = pearsonr(df['pre_inference_temp'].dropna(),
                                    df.loc[df['pre_inference_temp'].notna(), 'decode_tps'])
print(f"Temperature → Throughput: r={r_temp_tps:.3f}, p={p_temp_tps:.2e}")

# Sequence → Throughput (total effect)
r_seq_tps, p_seq_tps = pearsonr(df['sequence_position'], df['decode_tps'])
print(f"Sequence → Throughput (total): r={r_seq_tps:.3f}, p={p_seq_tps:.2e}")
print()

temporal_conclusion = "X→Z→Y" if (r_seq_temp > 0.5 and r_temp_tps < -0.3) else "Unclear"
print(f"Temporal pattern: {temporal_conclusion}")
print()

# Check 2: Aggregate level (already at inference level, so check persistence)
print("Check 2: Aggregate-Level Correlation")
print("-" * 40)
print(f"Inference-level (n={len(df)}): r={r_seq_tps:.3f}")
print("✓ This IS the aggregate level (per-inference)")
print()

# Check 3: Mechanism plausibility
print("Check 3: Mechanism Plausibility")
print("-" * 40)
print("Expected pathway: Sequence → Heat accumulation → Temperature → Throttling → Slower throughput")
print("Physics: Sustained LLM workload generates heat; passive cooling insufficient")
print("Evidence: Temperature rises monotonically (r=0.977 from exploration)")
print()

# Mixed-Effects Model: Control for temperature (BOTH PHASES)
print("Statistical Test: Mixed-Effects Model (throughput ~ sequence + temperature)")
print("-" * 40)

# === PREFILL PHASE ===
print("\n" + "="*80)
print("RQ1: Thermal State Mediation - Prefill Phase")
print("Mixed-Effects Model (temperature-adjusted)")
print("="*80)

# Prepare data for prefill phase
model_data_prefill = df[['experimentId', 'prefill_tps', 'sequence_position', 'pre_inference_temp', 'query_group']].dropna()

r_temp_prefill_tps, p_temp_prefill_tps = pearsonr(
    model_data_prefill['pre_inference_temp'], model_data_prefill['prefill_tps'])
r_seq_prefill_tps, p_seq_prefill_tps = pearsonr(
    model_data_prefill['sequence_position'], model_data_prefill['prefill_tps'])

print(f"\nPrefill observations: {len(model_data_prefill)}")
print(f"Query groups: {model_data_prefill['query_group'].nunique()}")
print(f"Unadjusted: r={r_seq_prefill_tps:.3f}, p={p_seq_prefill_tps:.2e}")

# Check for multicollinearity
vif_prefill = check_multicollinearity(
    model_data_prefill,
    ['sequence_position', 'pre_inference_temp']
)

# Fit mixed-effects model
model_prefill = smf.mixedlm(
    'prefill_tps ~ sequence_position + pre_inference_temp',
    data=model_data_prefill,
    groups=model_data_prefill['query_group']
).fit()

diagnostics_prefill = print_mixed_model_diagnostics(model_prefill, "Prefill Throughput (RQ1)")
print(model_prefill.summary())

# Extract coefficients for mediation analysis
beta_seq_prefill = model_prefill.params['sequence_position']
p_seq_prefill = model_prefill.pvalues['sequence_position']
beta_temp_prefill = model_prefill.params['pre_inference_temp']
p_temp_prefill = model_prefill.pvalues['pre_inference_temp']

# Extract VIF values for each predictor
vif_seq_prefill = vif_prefill[vif_prefill['Variable'] == 'sequence_position']['VIF'].iloc[0]
vif_temp_prefill = vif_prefill[vif_prefill['Variable'] == 'pre_inference_temp']['VIF'].iloc[0]

print(f"\nDirect effect (sequence→throughput, controlling for temperature):")
print(f"  β = {beta_seq_prefill:.4f}, p = {p_seq_prefill:.4f}")
print(f"Mediator effect (temperature→throughput, controlling for sequence):")
print(f"  β = {beta_temp_prefill:.4f}, p = {p_temp_prefill:.4f}")
print()

# === DECODE PHASE ===
print("\n" + "="*80)
print("RQ1: Thermal State Mediation - Decode Phase")
print("Mixed-Effects Model (temperature-adjusted)")
print("="*80)

# Prepare data for decode phase
model_data_decode = df[['experimentId', 'decode_tps', 'sequence_position', 'pre_inference_temp', 'query_group']].dropna()

r_unadj, p_unadj = pearsonr(model_data_decode['sequence_position'],
                            model_data_decode['decode_tps'])

print(f"\nDecode observations: {len(model_data_decode)}")
print(f"Query groups: {model_data_decode['query_group'].nunique()}")
print(f"Unadjusted: r={r_unadj:.3f}, p={p_unadj:.2e}")

# Check for multicollinearity
vif_decode = check_multicollinearity(
    model_data_decode,
    ['sequence_position', 'pre_inference_temp']
)

# Fit mixed-effects model
model_decode = smf.mixedlm(
    'decode_tps ~ sequence_position + pre_inference_temp',
    data=model_data_decode,
    groups=model_data_decode['query_group']
).fit()

diagnostics_decode = print_mixed_model_diagnostics(model_decode, "Decode Throughput (RQ1)")
print(model_decode.summary())

# Extract coefficients
beta_seq_decode = model_decode.params['sequence_position']
p_seq_decode = model_decode.pvalues['sequence_position']
beta_temp_decode = model_decode.params['pre_inference_temp']
p_temp_decode = model_decode.pvalues['pre_inference_temp']

# Extract VIF values for each predictor
vif_seq_decode = vif_decode[vif_decode['Variable'] == 'sequence_position']['VIF'].iloc[0]
vif_temp_decode = vif_decode[vif_decode['Variable'] == 'pre_inference_temp']['VIF'].iloc[0]

print(f"\nDirect effect (sequence→throughput, controlling for temperature):")
print(f"  β = {beta_seq_decode:.4f}, p = {p_seq_decode:.4f}")
print(f"Mediator effect (temperature→throughput, controlling for sequence):")
print(f"  β = {beta_temp_decode:.4f}, p = {p_temp_decode:.4f}")
print()

# Save both results
rq1_results = pd.DataFrame({
    'phase': ['prefill', 'prefill', 'decode', 'decode'],
    'predictor': ['sequence_position', 'pre_inference_temp'] * 2,
    'coefficient': [
        model_prefill.params['sequence_position'],
        model_prefill.params['pre_inference_temp'],
        model_decode.params['sequence_position'],
        model_decode.params['pre_inference_temp']
    ],
    'std_error': [
        model_prefill.bse['sequence_position'],
        model_prefill.bse['pre_inference_temp'],
        model_decode.bse['sequence_position'],
        model_decode.bse['pre_inference_temp']
    ],
    'p_value': [
        model_prefill.pvalues['sequence_position'],
        model_prefill.pvalues['pre_inference_temp'],
        model_decode.pvalues['sequence_position'],
        model_decode.pvalues['pre_inference_temp']
    ],
    't_statistic': [
        model_prefill.tvalues['sequence_position'],
        model_prefill.tvalues['pre_inference_temp'],
        model_decode.tvalues['sequence_position'],
        model_decode.tvalues['pre_inference_temp']
    ],
    'random_effect_var': [
        diagnostics_prefill['random_effects_var'],
        diagnostics_prefill['random_effects_var'],
        diagnostics_decode['random_effects_var'],
        diagnostics_decode['random_effects_var']
    ],
    'icc': [
        diagnostics_prefill['icc'],
        diagnostics_prefill['icc'],
        diagnostics_decode['icc'],
        diagnostics_decode['icc']
    ],
    'vif': [
        vif_seq_prefill,
        vif_temp_prefill,
        vif_seq_decode,
        vif_temp_decode
    ]
})
rq1_results.to_csv(OUTPUT_DIR / 'rq1_mixed_effects_results.csv', index=False)
print(f"✓ Saved: rq1_mixed_effects_results.csv")
print()

# Determine mediation type for BOTH phases
mediation_result_prefill = determine_mediation_type(
    r_x_z=r_seq_temp,
    p_x_z=p_seq_temp,
    r_z_y=r_temp_prefill_tps,
    p_z_y=p_temp_prefill_tps,
    beta_x_direct=model_prefill.params['sequence_position'],
    p_x_direct=model_prefill.pvalues['sequence_position'],
    beta_z=model_prefill.params['pre_inference_temp'],
    p_z=model_prefill.pvalues['pre_inference_temp'],
    r_x_y_unadjusted=r_seq_prefill_tps
)

mediation_result_decode = determine_mediation_type(
    r_x_z=r_seq_temp,
    p_x_z=p_seq_temp,
    r_z_y=r_temp_tps,
    p_z_y=p_temp_tps,
    beta_x_direct=model_decode.params['sequence_position'],
    p_x_direct=model_decode.pvalues['sequence_position'],
    beta_z=model_decode.params['pre_inference_temp'],
    p_z=model_decode.pvalues['pre_inference_temp'],
    r_x_y_unadjusted=r_seq_tps
)

print("Phase Comparison:")
print("-" * 40)
print(f"Prefill mediation type: {mediation_result_prefill['type']}")
print(f"Decode mediation type: {mediation_result_decode['type']}")
print()

# Visualization: 4x2 grid with first row spanning full width
from matplotlib.gridspec import GridSpec
fig = plt.figure(figsize=(14, 16))
gs = GridSpec(4, 2, figure=fig)

# === ROW 0: Sequence → Temperature (shared across both phases) - FULL WIDTH ===
ax_seq_temp = fig.add_subplot(gs[0, :])  # Span both columns
seq_temp_x = []
seq_temp_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = df[df['ragConfig'] == rag_config]
    ax_seq_temp.scatter(rag_data['sequence_position'], rag_data['pre_inference_temp'],
               alpha=0.7, s=35, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5, label=rag_config.replace('_', ' ').title())
    seq_temp_x.append(rag_data['sequence_position'].values)
    seq_temp_y.append(rag_data['pre_inference_temp'].values)
z = np.polyfit(df['sequence_position'], df['pre_inference_temp'].dropna(), 1)
p = np.poly1d(z)
ax_seq_temp.plot(df['sequence_position'], p(df['sequence_position']), "k--", linewidth=2, label=f'r={r_seq_temp:.3f}')
vizconfig.format_axis_labels(ax_seq_temp, 'Sequence Position', 'Temperature (°C)',
                             'Sequence → Temperature (Both Phases)')
# Permissive threshold for general scatter with linear trend
format_legend_smart(ax_seq_temp, seq_temp_x, seq_temp_y, fontsize=8, density_threshold=15.0)

# Create axes for remaining rows
axes = np.empty((4, 2), dtype=object)
axes[0, 0] = ax_seq_temp  # Reference for consistency
axes[0, 1] = None
for row in range(1, 4):
    for col in range(2):
        axes[row, col] = fig.add_subplot(gs[row, col])

# === ROW 1: Temperature → Throughput ===
# Prefill
ax = axes[1, 0]
ax.set_title('Prefill Phase', fontsize=12, fontweight='bold', pad=10)
temp_prefill_x = []
temp_prefill_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = df[df['ragConfig'] == rag_config]
    valid_idx = rag_data['pre_inference_temp'].notna()
    ax.scatter(rag_data.loc[valid_idx, 'pre_inference_temp'], rag_data.loc[valid_idx, 'prefill_tps'],
               alpha=0.7, s=35, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5, label=rag_config.replace('_', ' ').title())
    temp_prefill_x.append(rag_data.loc[valid_idx, 'pre_inference_temp'].values)
    temp_prefill_y.append(rag_data.loc[valid_idx, 'prefill_tps'].values)
valid_idx = df['pre_inference_temp'].notna()
r_temp_prefill_tps, _ = pearsonr(df.loc[valid_idx, 'pre_inference_temp'], df.loc[valid_idx, 'prefill_tps'])
z = np.polyfit(df.loc[valid_idx, 'pre_inference_temp'], df.loc[valid_idx, 'prefill_tps'], 1)
p = np.poly1d(z)
ax.plot(df.loc[valid_idx, 'pre_inference_temp'], p(df.loc[valid_idx, 'pre_inference_temp']), "k--", linewidth=2, label=f'r={r_temp_prefill_tps:.3f}')
vizconfig.format_axis_labels(ax, 'Temperature (°C)', 'Prefill Throughput (tokens/s)', 'Temperature → Throughput')
# Permissive threshold for general scatter
format_legend_smart(ax, temp_prefill_x, temp_prefill_y, fontsize=8, density_threshold=15.0)

# Decode
ax = axes[1, 1]
ax.set_title('Decode Phase', fontsize=12, fontweight='bold', pad=10)
temp_decode_x = []
temp_decode_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = df[df['ragConfig'] == rag_config]
    valid_idx = rag_data['pre_inference_temp'].notna()
    ax.scatter(rag_data.loc[valid_idx, 'pre_inference_temp'], rag_data.loc[valid_idx, 'decode_tps'],
               alpha=0.7, s=35, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5, label=rag_config.replace('_', ' ').title())
    temp_decode_x.append(rag_data.loc[valid_idx, 'pre_inference_temp'].values)
    temp_decode_y.append(rag_data.loc[valid_idx, 'decode_tps'].values)
valid_idx = df['pre_inference_temp'].notna()
z = np.polyfit(df.loc[valid_idx, 'pre_inference_temp'], df.loc[valid_idx, 'decode_tps'], 1)
p = np.poly1d(z)
ax.plot(df.loc[valid_idx, 'pre_inference_temp'], p(df.loc[valid_idx, 'pre_inference_temp']), "k--", linewidth=2, label=f'r={r_temp_tps:.3f}')
vizconfig.format_axis_labels(ax, 'Temperature (°C)', 'Decode Throughput (tokens/s)', 'Temperature → Throughput')
# Permissive threshold for general scatter
format_legend_smart(ax, temp_decode_x, temp_decode_y, fontsize=8, density_threshold=15.0)

# === ROW 2: Sequence → Throughput (Total Effect) ===
# Prefill
ax = axes[2, 0]
ax.set_title('Prefill Phase', fontsize=12, fontweight='bold', pad=10)
seq_prefill_x = []
seq_prefill_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = df[df['ragConfig'] == rag_config]
    ax.scatter(rag_data['sequence_position'], rag_data['prefill_tps'],
               alpha=0.7, s=35, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5, label=rag_config.replace('_', ' ').title())
    seq_prefill_x.append(rag_data['sequence_position'].values)
    seq_prefill_y.append(rag_data['prefill_tps'].values)
r_seq_prefill_tps, _ = pearsonr(df['sequence_position'], df['prefill_tps'])
z = np.polyfit(df['sequence_position'], df['prefill_tps'], 1)
p = np.poly1d(z)
ax.plot(df['sequence_position'], p(df['sequence_position']), "k--", linewidth=2, label=f'r={r_seq_prefill_tps:.3f}')
vizconfig.format_axis_labels(ax, 'Sequence Position', 'Prefill Throughput (tokens/s)', 'Sequence → Throughput')
# Permissive threshold for general scatter with linear trend
format_legend_smart(ax, seq_prefill_x, seq_prefill_y, fontsize=8, density_threshold=15.0)

# Decode
ax = axes[2, 1]
ax.set_title('Decode Phase', fontsize=12, fontweight='bold', pad=10)
seq_decode_x = []
seq_decode_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = df[df['ragConfig'] == rag_config]
    ax.scatter(rag_data['sequence_position'], rag_data['decode_tps'],
               alpha=0.7, s=35, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5, label=rag_config.replace('_', ' ').title())
    seq_decode_x.append(rag_data['sequence_position'].values)
    seq_decode_y.append(rag_data['decode_tps'].values)
z = np.polyfit(df['sequence_position'], df['decode_tps'], 1)
p = np.poly1d(z)
ax.plot(df['sequence_position'], p(df['sequence_position']), "k--", linewidth=2, label=f'r={r_seq_tps:.3f}')
vizconfig.format_axis_labels(ax, 'Sequence Position', 'Decode Throughput (tokens/s)', 'Sequence → Throughput')
# Permissive threshold for general scatter with linear trend
format_legend_smart(ax, seq_decode_x, seq_decode_y, fontsize=8, density_threshold=15.0)

# === ROW 3: Mediation Path Diagrams (Phase Comparison) ===
# Left: Prefill Phase Mediation
draw_mediation_diagram(
    ax=axes[3, 0],
    mediation_result=mediation_result_prefill,
    r_x_z=r_seq_temp,
    beta_z=model_prefill.params['pre_inference_temp'],
    beta_x_direct=model_prefill.params['sequence_position'],
    model_color=vizconfig.MODEL_COLORS[MODEL_NAME],
    label_x='Sequence',
    label_z='Temperature',
    label_y='Prefill TPS'
)
axes[3, 0].set_title('Prefill Phase: Mediation Path Analysis', fontsize=12, fontweight='bold', pad=10)

# Right: Decode Phase Mediation
draw_mediation_diagram(
    ax=axes[3, 1],
    mediation_result=mediation_result_decode,
    r_x_z=r_seq_temp,
    beta_z=model_decode.params['pre_inference_temp'],
    beta_x_direct=model_decode.params['sequence_position'],
    model_color=vizconfig.MODEL_COLORS[MODEL_NAME],
    label_x='Sequence',
    label_z='Temperature',
    label_y='Decode TPS'
)
axes[3, 1].set_title('Decode Phase: Mediation Path Analysis', fontsize=12, fontweight='bold', pad=10)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / '01_rq1_temporal_mediation.png')
print(f"✓ Saved: 01_rq1_temporal_mediation.png")
plt.close()
print()

# === Twin-Axis Mediation Pathway Visualization ===
print("Creating mediation pathway visualization...")

# Create separate plots for prefill and decode
for phase, phase_label in [('prefill', 'Prefill'), ('decode', 'Decode')]:
    fig, ax1 = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    # Prepare data
    if phase == 'prefill':
        throughput_col = 'prefill_tps'
        phase_data = df[['sequence_position', 'prefill_tps', 'pre_inference_temp', 'ragConfig']].dropna()
    else:
        throughput_col = 'decode_tps'
        phase_data = df[['sequence_position', 'decode_tps', 'pre_inference_temp', 'ragConfig']].dropna()

    # === PRIMARY AXIS: Throughput (with RAG colors) ===
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        props = vizconfig.get_rag_props(MODEL_NAME, rag_config, phase)
        rag_data = phase_data[phase_data['ragConfig'] == rag_config]

        # Convert plot props to scatter props
        if props.get('fillstyle') == 'none':
            # Hollow markers (decode phase)
            ax1.scatter(rag_data['sequence_position'], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       facecolors='none', edgecolors=props['color'], linewidths=1.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')
        else:
            # Filled markers (prefill phase or no phase encoding)
            ax1.scatter(rag_data['sequence_position'], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       color=props['color'], edgecolors='black', linewidths=0.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')

    # Throughput trend line
    z_tps = np.polyfit(phase_data['sequence_position'], phase_data[throughput_col], 1)
    p_tps = np.poly1d(z_tps)
    if phase == 'prefill':
        r_tps = r_seq_prefill_tps
    else:
        r_tps = r_seq_tps

    x_trend = np.linspace(phase_data['sequence_position'].min(),
                         phase_data['sequence_position'].max(), 100)
    ax1.plot(x_trend, p_tps(x_trend),
            color='black', linestyle='--', linewidth=2, alpha=0.8,
            label=f'Throughput trend (r={r_tps:.3f})')

    ax1.set_xlabel('Sequence Position', fontsize=vizconfig.FONT_SIZE_LABEL)
    ax1.set_ylabel('Throughput (tokens/s)', fontsize=vizconfig.FONT_SIZE_LABEL, color='black')
    ax1.tick_params(axis='y', labelcolor='black')
    ax1.grid(True, alpha=0.3)

    # === SECONDARY AXIS: Temperature ===
    ax2 = ax1.twinx()

    # Temperature scatter
    temp_props = vizconfig.get_metric_props('temperature', alpha=0.4, markersize=25)
    ax2.scatter(phase_data['sequence_position'], phase_data['pre_inference_temp'],
               **temp_props, label='Temperature', zorder=1)

    # Temperature trend line
    z_temp = np.polyfit(phase_data['sequence_position'], phase_data['pre_inference_temp'], 1)
    p_temp = np.poly1d(z_temp)
    ax2.plot(x_trend, p_temp(x_trend),
            color=vizconfig.get_metric_color('temperature'),
            linestyle='-', linewidth=2.5, alpha=0.7,
            label=f'Temperature trend (r={r_seq_temp:.3f})', zorder=2)

    ax2.set_ylabel('Temperature (°C)', fontsize=vizconfig.FONT_SIZE_LABEL,
                  color=vizconfig.get_metric_color('temperature'))
    ax2.tick_params(axis='y', labelcolor=vizconfig.get_metric_color('temperature'))

    # Combined legend
    lines1, labels1 = ax1.get_legend_handles_labels()
    lines2, labels2 = ax2.get_legend_handles_labels()

    # Place legend outside to avoid obscuring data
    ax1.legend(lines1 + lines2, labels1 + labels2,
              loc='center left', bbox_to_anchor=(1.18, 0.5),
              fontsize=vizconfig.FONT_SIZE_LEGEND,
              frameon=True, framealpha=0.9, edgecolor='gray')

    # Title
    fig.suptitle(f'RQ1: Mediation Pathway - {phase_label} Phase',
                fontsize=vizconfig.FONT_SIZE_TITLE, fontweight='bold',
                ha='center', y=0.98)

    plt.tight_layout(rect=[0, 0, 0.85, 0.96])
    vizconfig.save_figure(fig, OUTPUT_DIR / f'01_rq1_mediation_pathway_{phase}.png')
    print(f"✓ Saved: 01_rq1_mediation_pathway_{phase}.png")
    plt.close()

print()

# ============================================================================
# RQ2: CPU FREQUENCY → THROUGHPUT (AFTER CONTROLLING FOR TEMPERATURE)
# ============================================================================

print("="*80)
print("RQ2: CPU Frequency → Throughput (Temperature-Adjusted)")
print("="*80)
print()
print("Hypothesis:")
print("H₀: CPU frequency does not predict throughput after controlling for temperature (both phases)")
print("H₁: CPU frequency predicts throughput independent of temperature (both phases)")
print("Note: Testing prefill and decode separately for phase-specific CPU-throughput coupling")
print()
print("Measurement note: CPU frequency is system-wide (DVFS), but utilization metrics are process-level only (Android constraints).")
print()

# Prefill phase
print("\n" + "="*80)
print("RQ2: CPU Frequency → Throughput - Prefill Phase")
print("Mixed-Effects Model (temperature-adjusted)")
print("="*80)

model_data_prefill = df[['experimentId', 'prefill_tps', 'prefill_cpu_freq_avg', 'pre_inference_temp', 'query_group']].dropna()

print(f"\nPrefill observations: {len(model_data_prefill)}")
print(f"Query groups: {model_data_prefill['query_group'].nunique()}")

# Unadjusted correlation
r_prefill_unadj, p_prefill_unadj = pearsonr(model_data_prefill['prefill_cpu_freq_avg'],
                                             model_data_prefill['prefill_tps'])
print(f"Unadjusted: r={r_prefill_unadj:.3f}, p={p_prefill_unadj:.2e}")

# Check multicollinearity
vif_prefill_cpu = check_multicollinearity(
    model_data_prefill,
    ['prefill_cpu_freq_avg', 'pre_inference_temp']
)

# Fit mixed-effects model
model_prefill = smf.mixedlm(
    'prefill_tps ~ prefill_cpu_freq_avg + pre_inference_temp',
    data=model_data_prefill,
    groups=model_data_prefill['query_group']
).fit()

diagnostics_prefill_rq2 = print_mixed_model_diagnostics(model_prefill, "CPU→Throughput Prefill (RQ2)")
print(model_prefill.summary())

beta_cpu_prefill = model_prefill.params['prefill_cpu_freq_avg']
p_cpu_prefill = model_prefill.pvalues['prefill_cpu_freq_avg']

# Extract VIF values
vif_cpu_freq_prefill = vif_prefill_cpu[vif_prefill_cpu['Variable'] == 'prefill_cpu_freq_avg']['VIF'].iloc[0]
vif_temp_prefill_rq2 = vif_prefill_cpu[vif_prefill_cpu['Variable'] == 'pre_inference_temp']['VIF'].iloc[0]

print(f"\nCPU frequency effect (controlling for temperature):")
print(f"  β = {beta_cpu_prefill:.4f}, p = {p_cpu_prefill:.4f}")
print()

# Decode phase
print("\n" + "="*80)
print("RQ2: CPU Frequency → Throughput - Decode Phase")
print("Mixed-Effects Model (temperature-adjusted)")
print("="*80)

model_data_decode = df[['experimentId', 'decode_tps', 'decode_cpu_freq_avg', 'pre_inference_temp', 'query_group']].dropna()

print(f"\nDecode observations: {len(model_data_decode)}")
print(f"Query groups: {model_data_decode['query_group'].nunique()}")

# Unadjusted correlation
r_decode_unadj, p_decode_unadj = pearsonr(model_data_decode['decode_cpu_freq_avg'],
                                           model_data_decode['decode_tps'])
print(f"Unadjusted: r={r_decode_unadj:.3f}, p={p_decode_unadj:.2e}")

# Check multicollinearity
vif_decode_cpu = check_multicollinearity(
    model_data_decode,
    ['decode_cpu_freq_avg', 'pre_inference_temp']
)

# Fit mixed-effects model
model_decode = smf.mixedlm(
    'decode_tps ~ decode_cpu_freq_avg + pre_inference_temp',
    data=model_data_decode,
    groups=model_data_decode['query_group']
).fit()

diagnostics_decode_rq2 = print_mixed_model_diagnostics(model_decode, "CPU→Throughput Decode (RQ2)")
print(model_decode.summary())

beta_cpu_decode = model_decode.params['decode_cpu_freq_avg']
p_cpu_decode = model_decode.pvalues['decode_cpu_freq_avg']

# Extract VIF values
vif_cpu_freq_decode = vif_decode_cpu[vif_decode_cpu['Variable'] == 'decode_cpu_freq_avg']['VIF'].iloc[0]
vif_temp_decode_rq2 = vif_decode_cpu[vif_decode_cpu['Variable'] == 'pre_inference_temp']['VIF'].iloc[0]

print(f"\nCPU frequency effect (controlling for temperature):")
print(f"  β = {beta_cpu_decode:.4f}, p = {p_cpu_decode:.4f}")
print()

# Save results
rq2_results = pd.DataFrame({
    'phase': ['prefill', 'prefill', 'decode', 'decode'],
    'predictor': ['cpu_freq', 'temperature', 'cpu_freq', 'temperature'],
    'coefficient': [
        model_prefill.params['prefill_cpu_freq_avg'],
        model_prefill.params['pre_inference_temp'],
        model_decode.params['decode_cpu_freq_avg'],
        model_decode.params['pre_inference_temp']
    ],
    'p_value': [
        model_prefill.pvalues['prefill_cpu_freq_avg'],
        model_prefill.pvalues['pre_inference_temp'],
        model_decode.pvalues['decode_cpu_freq_avg'],
        model_decode.pvalues['pre_inference_temp']
    ],
    'unadjusted_r': [r_prefill_unadj, np.nan, r_decode_unadj, np.nan],
    'random_effect_var': [
        diagnostics_prefill_rq2['random_effects_var'],
        diagnostics_prefill_rq2['random_effects_var'],
        diagnostics_decode_rq2['random_effects_var'],
        diagnostics_decode_rq2['random_effects_var']
    ],
    'icc': [
        diagnostics_prefill_rq2['icc'],
        diagnostics_prefill_rq2['icc'],
        diagnostics_decode_rq2['icc'],
        diagnostics_decode_rq2['icc']
    ],
    'vif': [
        vif_cpu_freq_prefill,
        vif_temp_prefill_rq2,
        vif_cpu_freq_decode,
        vif_temp_decode_rq2
    ]
})
rq2_results.to_csv(OUTPUT_DIR / 'rq2_cpu_throughput.csv', index=False)
print(f"✓ Saved: rq2_cpu_throughput.csv")
print()

# === CPU-Throughput with Temperature Overlay Visualization ===
print("Creating CPU-throughput visualization...")

# Create separate plots for prefill and decode
for phase, phase_label in [('prefill', 'Prefill'), ('decode', 'Decode')]:
    fig, ax1 = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    # Prepare data
    if phase == 'prefill':
        throughput_col = 'prefill_tps'
        cpu_col = 'prefill_cpu_freq_avg'
        phase_data = df[['prefill_tps', 'prefill_cpu_freq_avg', 'pre_inference_temp', 'ragConfig']].dropna()
    else:
        throughput_col = 'decode_tps'
        cpu_col = 'decode_cpu_freq_avg'
        phase_data = df[['decode_tps', 'decode_cpu_freq_avg', 'pre_inference_temp', 'ragConfig']].dropna()

    # === PRIMARY AXIS: CPU Frequency → Throughput (with RAG colors) ===
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        props = vizconfig.get_rag_props(MODEL_NAME, rag_config, phase)
        rag_data = phase_data[phase_data['ragConfig'] == rag_config]

        # Convert plot props to scatter props
        if props.get('fillstyle') == 'none':
            # Hollow markers (decode phase)
            ax1.scatter(rag_data[cpu_col], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       facecolors='none', edgecolors=props['color'], linewidths=1.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')
        else:
            # Filled markers (prefill phase or no phase encoding)
            ax1.scatter(rag_data[cpu_col], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       color=props['color'], edgecolors='black', linewidths=0.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')

    # Throughput trend line
    z_tps = np.polyfit(phase_data[cpu_col], phase_data[throughput_col], 1)
    p_tps = np.poly1d(z_tps)
    r_tps, _ = pearsonr(phase_data[cpu_col], phase_data[throughput_col])

    x_trend = np.linspace(phase_data[cpu_col].min(),
                         phase_data[cpu_col].max(), 100)
    ax1.plot(x_trend, p_tps(x_trend),
            color='black', linestyle='--', linewidth=2, alpha=0.8,
            label=f'Throughput trend (r={r_tps:.3f})')

    ax1.set_xlabel('CPU Frequency (kHz)', fontsize=vizconfig.FONT_SIZE_LABEL)
    ax1.set_ylabel('Throughput (tokens/s)', fontsize=vizconfig.FONT_SIZE_LABEL, color='black')
    ax1.tick_params(axis='y', labelcolor='black')
    ax1.grid(True, alpha=0.3)

    # === SECONDARY AXIS: Temperature (shows confounding) ===
    ax2 = ax1.twinx()

    # Temperature scatter (colored by value to show gradient)
    temp_props = vizconfig.get_metric_props('temperature', alpha=0.4, markersize=25)
    scatter = ax2.scatter(phase_data[cpu_col], phase_data['pre_inference_temp'],
                         **temp_props, label='Temperature', zorder=1)

    # Temperature trend line
    z_temp = np.polyfit(phase_data[cpu_col], phase_data['pre_inference_temp'], 1)
    p_temp = np.poly1d(z_temp)
    r_temp, _ = pearsonr(phase_data[cpu_col], phase_data['pre_inference_temp'])
    ax2.plot(x_trend, p_temp(x_trend),
            color=vizconfig.get_metric_color('temperature'),
            linestyle='-', linewidth=2.5, alpha=0.7,
            label=f'Temperature trend (r={r_temp:.3f})', zorder=2)

    ax2.set_ylabel('Temperature (°C)', fontsize=vizconfig.FONT_SIZE_LABEL,
                  color=vizconfig.get_metric_color('temperature'))
    ax2.tick_params(axis='y', labelcolor=vizconfig.get_metric_color('temperature'))

    # Combined legend
    lines1, labels1 = ax1.get_legend_handles_labels()
    lines2, labels2 = ax2.get_legend_handles_labels()

    # Place legend outside to avoid obscuring data
    ax1.legend(lines1 + lines2, labels1 + labels2,
              loc='center left', bbox_to_anchor=(1.18, 0.5),
              fontsize=vizconfig.FONT_SIZE_LEGEND,
              frameon=True, framealpha=0.9, edgecolor='gray')

    # Title
    fig.suptitle(f'RQ2: CPU-Throughput Coupling - {phase_label} Phase',
                fontsize=vizconfig.FONT_SIZE_TITLE, fontweight='bold',
                ha='center', y=0.98)

    plt.tight_layout(rect=[0, 0, 0.85, 0.96])
    vizconfig.save_figure(fig, OUTPUT_DIR / f'02_rq2_cpu_throughput_{phase}.png')
    print(f"✓ Saved: 02_rq2_cpu_throughput_{phase}.png")
    plt.close()

print()

# ============================================================================
# RQ3: POWER-THROUGHPUT COUPLING ASYMMETRY
# ============================================================================

print("="*80)
print("RQ3: Power-Throughput Coupling Asymmetry")
print("="*80)
print()
print("Hypothesis:")
print("H₀: Power-throughput correlation is similar across phases")
print("H₁: Prefill shows weaker coupling than decode (asymmetric)")
print()

# Prefill phase
print("Prefill Phase")
print("-" * 40)

prefill_power_data = df[['prefill_tps', 'prefill_power_avg']].dropna()
print(f"n = {len(prefill_power_data)} inferences")

r_prefill_power, p_prefill_power = pearsonr(prefill_power_data['prefill_power_avg'],
                                             prefill_power_data['prefill_tps'])
print(f"Power-Throughput correlation: r={r_prefill_power:.3f}, p={p_prefill_power:.4f}")

# Effect size (Cohen's d if significant, or just report correlation)
print(f"Effect size: r²={r_prefill_power**2:.3f} ({r_prefill_power**2*100:.1f}% variance explained)")
print()

# Decode phase
print("Decode Phase")
print("-" * 40)

decode_power_data = df[['decode_tps', 'decode_power_avg']].dropna()
print(f"n = {len(decode_power_data)} inferences")

r_decode_power, p_decode_power = pearsonr(decode_power_data['decode_power_avg'],
                                           decode_power_data['decode_tps'])
print(f"Power-Throughput correlation: r={r_decode_power:.3f}, p={p_decode_power:.2e}")
print(f"Effect size: r²={r_decode_power**2:.3f} ({r_decode_power**2*100:.1f}% variance explained)")
print()

# Compare phases
print("Phase Comparison")
print("-" * 40)
print(f"Prefill: r={r_prefill_power:.3f} ({'weak' if abs(r_prefill_power) < 0.3 else 'moderate'})")
print(f"Decode:  r={r_decode_power:.3f} ({'very strong' if abs(r_decode_power) > 0.9 else 'strong'})")
print(f"Asymmetry magnitude: Δr = {abs(r_decode_power - r_prefill_power):.3f}")
print()

# Mixed-effects interaction test for asymmetry
print("Statistical Test of Asymmetry (Mixed-Effects Interaction)")
print("-" * 40)

# Prepare long-format data with phase indicator
prefill_long = df[['experimentId', 'ragConfig', 'prefill_tps', 'prefill_power_avg']].dropna().copy()
prefill_long.columns = ['experimentId', 'ragConfig', 'throughput', 'power']
prefill_long['phase'] = 'prefill'

decode_long = df[['experimentId', 'ragConfig', 'decode_tps', 'decode_power_avg']].dropna().copy()
decode_long.columns = ['experimentId', 'ragConfig', 'throughput', 'power']
decode_long['phase'] = 'decode'

asymmetry_data = pd.concat([prefill_long, decode_long], ignore_index=True)

# Create query proxy for random effects (ragConfig as group since we don't have actual query IDs here)
asymmetry_data['queryGroup'] = asymmetry_data['ragConfig']

# Mixed-effects model with interaction: throughput ~ power * C(phase)
formula_interaction = 'throughput ~ power * C(phase, Treatment("prefill"))'
try:
    interaction_model = smf.mixedlm(formula_interaction, data=asymmetry_data,
                                   groups=asymmetry_data['queryGroup']).fit()

    # Extract key coefficients
    power_main = interaction_model.params['power']
    interaction_coef = interaction_model.params['power:C(phase, Treatment("prefill"))[T.decode]']
    interaction_pval = interaction_model.pvalues['power:C(phase, Treatment("prefill"))[T.decode]']

    print(f"Main effect (power in prefill): {power_main:.4f}")
    print(f"Interaction (decode - prefill): {interaction_coef:.4f}")
    print(f"Interaction p-value: {interaction_pval:.4f}")
    print()

    if interaction_pval < 0.05:
        print(f"✓ Significant asymmetry detected (p<0.05)")
        print(f"  Power-throughput relationship differs between phases")
        print(f"  Decode shows stronger coupling than prefill")
    else:
        print(f"✗ No significant asymmetry (p={interaction_pval:.3f})")
        print(f"  Correlation difference may be due to random variation")

except Exception as e:
    print(f"⚠️  Interaction model failed: {e}")
    print(f"   Falling back to descriptive comparison only")

print()
print("Note: Mixed-effects model accounts for RAG config clustering")
print()

# Save results
rq3_results = pd.DataFrame({
    'phase': ['prefill', 'decode'],
    'correlation_r': [r_prefill_power, r_decode_power],
    'p_value': [p_prefill_power, p_decode_power],
    'r_squared': [r_prefill_power**2, r_decode_power**2],
    'n': [len(prefill_power_data), len(decode_power_data)]
})
rq3_results.to_csv(OUTPUT_DIR / 'rq3_power_asymmetry.csv', index=False)
print(f"✓ Saved: rq3_power_asymmetry.csv")

# Save interaction test results if successful
try:
    rq3_interaction_results = pd.DataFrame({
        'test': ['interaction'],
        'power_main_effect': [power_main],
        'interaction_coef': [interaction_coef],
        'interaction_pval': [interaction_pval],
        'n_total': [len(asymmetry_data)]
    })
    rq3_interaction_results.to_csv(OUTPUT_DIR / 'rq3_interaction_test.csv', index=False)
    print(f"✓ Saved: rq3_interaction_test.csv")
except:
    pass

print()

# Visualization
fig, axes = plt.subplots(2, 1, figsize=vizconfig.FIGSIZE_DOUBLE)

# Prefill (RAG breakdown with filled markers) - Axes swapped: throughput on x, power on y
ax1 = axes[0]
rq34_prefill_x = []
rq34_prefill_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = df[df['ragConfig'] == rag_config]
    ax1.scatter(rag_data['prefill_tps'], rag_data['prefill_power_avg'],
               alpha=0.7, s=45, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5, label=rag_config.replace('_', ' ').title())
    rq34_prefill_x.append(rag_data['prefill_tps'].values)
    rq34_prefill_y.append(rag_data['prefill_power_avg'].values)

# Overall regression line
z = np.polyfit(prefill_power_data['prefill_tps'], prefill_power_data['prefill_power_avg'], 1)
p = np.poly1d(z)
ax1.plot(prefill_power_data['prefill_tps'],
        p(prefill_power_data['prefill_tps']), "k--", linewidth=2,
        label=f'r={r_prefill_power:.3f}')
vizconfig.format_axis_labels(ax1, 'Throughput (tokens/s)', 'Power (W)',
                             'Prefill: Throughput-Power')
# Manual legend placement outside plot area
ax1.legend(fontsize=7, framealpha=0.9, edgecolor='black', fancybox=False,
          bbox_to_anchor=(1, 0.5), loc='center left')

# Decode (RAG breakdown with hollow markers) - Axes swapped: throughput on x, power on y
ax2 = axes[1]
rq34_decode_x = []
rq34_decode_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = df[df['ragConfig'] == rag_config]
    ax2.scatter(rag_data['decode_tps'], rag_data['decode_power_avg'],
               alpha=0.7, s=45, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5, label=rag_config.replace('_', ' ').title())
    rq34_decode_x.append(rag_data['decode_tps'].values)
    rq34_decode_y.append(rag_data['decode_power_avg'].values)

# Overall regression line
z = np.polyfit(decode_power_data['decode_tps'], decode_power_data['decode_power_avg'], 1)
p = np.poly1d(z)
ax2.plot(decode_power_data['decode_tps'],
        p(decode_power_data['decode_tps']), "k--", linewidth=2,
        label=f'r={r_decode_power:.3f}')
vizconfig.format_axis_labels(ax2, 'Throughput (tokens/s)', 'Power (W)',
                             'Decode: Throughput-Power')
# Manual legend placement outside plot area
ax2.legend(fontsize=7, framealpha=0.9, edgecolor='black', fancybox=False,
          bbox_to_anchor=(1, 0.5), loc='center left')

vizconfig.save_figure(fig, OUTPUT_DIR / '03_rq3_power_asymmetry.png')
print(f"✓ Saved: 03_rq3_power_asymmetry.png")
plt.close()
print()

# ============================================================================
# RQ4: CONTEXT LENGTH SCALING LINEARITY
# ============================================================================

print("="*80)
print("RQ4: Context Length Scaling Linearity")
print("="*80)
print()
print("Hypothesis:")
print("H₀: Duration does not scale linearly with context length (both phases)")
print("H₁: Linear scaling exists within each RAG config (both phases)")
print("Note: Testing prefill and decode separately for phase-specific patterns")
print()
print("⚠️  METHODOLOGICAL NOTE:")
print("Data structure: 5 unique queries × 10 repetitions = 50 observations per RAG config")
print("Using mixed-effects model to account for repeated measures (query-level clustering)")
print()

rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

# First, fit models for all RAG configs
from sklearn.linear_model import LinearRegression
import statsmodels.formula.api as smf

scaling_results = []
models_dict = {}

for rag_config in rag_configs:
    subset = df[df['ragConfig'] == rag_config].copy()

    print(f"{rag_config.upper()}")
    print("-" * 40)
    print(f"n = {len(subset)} inferences ({len(subset['actualContextLength'].unique())} unique queries × {len(subset) // len(subset['actualContextLength'].unique())} repetitions)")

    # Mixed-effects model: random intercept per query
    try:
        formula = 'prefill_duration ~ actualContextLength'
        mixed_model = smf.mixedlm(formula, data=subset, groups=subset['queryId']).fit()

        # Extract fixed effect (slope)
        slope = mixed_model.params['actualContextLength']
        slope_se = mixed_model.bse['actualContextLength']
        slope_pval = mixed_model.pvalues['actualContextLength']
        intercept = mixed_model.params['Intercept']

        # Random effects variance
        random_effect_var = mixed_model.cov_re.iloc[0, 0]

        print(f"Mixed-Effects Model:")
        print(f"  Fixed effect (slope): {slope:.3f} ± {slope_se:.3f} ms/token (p={slope_pval:.4f})")
        print(f"  Intercept: {intercept:.1f} ms")
        print(f"  Random effect variance (query): {random_effect_var:.2f}")
        print(f"  Log-likelihood: {mixed_model.llf:.1f}")

        # Also fit simple linear model for comparison (to show overfitting)
        X = subset['actualContextLength'].values.reshape(-1, 1)
        y = subset['prefill_duration'].values
        simple_model = LinearRegression()
        simple_model.fit(X, y)
        naive_r2 = simple_model.score(X, y)

        print(f"  Naive R² (ignoring clustering): {naive_r2:.4f} ← OVERFITTED")

        # Test quadratic model vs linear
        subset['context_squared'] = subset['actualContextLength'] ** 2
        formula_quad = 'prefill_duration ~ actualContextLength + context_squared'
        mixed_model_quad = smf.mixedlm(formula_quad, data=subset, groups=subset['queryId']).fit()

        # Compare using AIC
        aic_linear = mixed_model.aic
        aic_quad = mixed_model_quad.aic
        delta_aic = aic_quad - aic_linear

        print(f"\nLinearity Test (Mixed-Effects):")
        print(f"  Linear AIC: {aic_linear:.1f}")
        print(f"  Quadratic AIC: {aic_quad:.1f}")
        print(f"  ΔAIC: {delta_aic:.1f}", end="")

        if delta_aic < -2:
            print(f" → Quadratic preferred (superlinear scaling)")
            quad_coef = mixed_model_quad.params['context_squared']
            print(f"     Quadratic term: {quad_coef:.6f} (acceleration)")
            preferred_model = 'quadratic'
        elif delta_aic > 2:
            print(f" → Linear preferred (complexity not justified)")
            preferred_model = 'linear'
        else:
            print(f" → Models equivalent (use simpler linear)")
            preferred_model = 'linear'
        print()

        # Interpretation
        if slope_pval < 0.05:
            if len(subset['actualContextLength'].unique()) < 10:
                print(f"✓ Significant linear effect (p<0.05)")
                print(f"  ⚠️  However, only {len(subset['actualContextLength'].unique())} unique context lengths tested")
                print(f"     Slope estimate has limited precision")
        else:
            print(f"✗ No significant linear effect (p={slope_pval:.3f})")

        print()

        scaling_results.append({
            'ragConfig': rag_config,
            'n': len(subset),
            'n_unique_queries': len(subset['actualContextLength'].unique()),
            'slope_ms_per_token': slope,
            'slope_se': slope_se,
            'slope_pval': slope_pval,
            'intercept': intercept,
            'random_effect_var': random_effect_var,
            'naive_r2': naive_r2,
            'mean_context': subset['actualContextLength'].mean(),
            'mean_duration': subset['prefill_duration'].mean(),
            'delta_aic': delta_aic,
            'preferred_model': preferred_model
        })

        models_dict[rag_config] = {
            'mixed_model': mixed_model,
            'mixed_model_quad': mixed_model_quad,
            'preferred_model': preferred_model,
            'simple_model': simple_model,
            'subset': subset,
            'X': X,
            'y': y
        }

    except Exception as e:
        print(f"⚠️  Mixed-effects model failed: {e}")
        print(f"   Falling back to descriptive statistics")
        print()

# Create stacked 2-row grid layout
fig = plt.figure(figsize=(14, 10))
gs = fig.add_gridspec(2, 2, height_ratios=[1, 1], width_ratios=[1, 1.2])

# Top row (full width): Linear scaling within RAG configs
ax_top = fig.add_subplot(gs[0, :])
rq4_x = []
rq4_y = []

for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config)
    subset = models_dict[rag_config]['subset']
    mixed_model = models_dict[rag_config]['mixed_model']

    # Scatter plot with RAG-specific styling
    # Use lighter alpha to show clustering of 10 reps per query
    ax_top.scatter(subset['actualContextLength'], subset['prefill_duration'],
               alpha=0.5, s=50, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5,
               label=rag_config.replace('_', ' ').title())
    rq4_x.append(subset['actualContextLength'].values)
    rq4_y.append(subset['prefill_duration'].values)

    # Regression line from mixed-effects model (fixed effect only)
    x_line = np.linspace(subset['actualContextLength'].min(),
                        subset['actualContextLength'].max(), 100)

    # Use quadratic model if preferred (ΔAIC < -2)
    preferred_model = models_dict[rag_config]['preferred_model']
    if preferred_model == 'quadratic':
        mixed_model_quad = models_dict[rag_config]['mixed_model_quad']
        intercept = mixed_model_quad.params['Intercept']
        linear_coef = mixed_model_quad.params['actualContextLength']
        quad_coef = mixed_model_quad.params['context_squared']
        y_line = intercept + linear_coef * x_line + quad_coef * (x_line ** 2)
    else:
        slope = mixed_model.params['actualContextLength']
        intercept = mixed_model.params['Intercept']
        y_line = intercept + slope * x_line

    ax_top.plot(x_line, y_line, color=props['color'], linestyle=props['linestyle'],
            linewidth=props['linewidth'], alpha=0.9)

vizconfig.format_axis_labels(ax_top, 'Context Length (tokens)', 'Prefill Duration (ms)',
                             'Linear Scaling Within RAG Configs (Prefill)')
# Add methodological note in bottom-right
ax_top.text(0.98, 0.02,
           'Mixed-effects model accounts for query clustering\n' +
           '(5 unique queries × 10 repetitions per RAG config)',
           transform=ax_top.transAxes, fontsize=9, ha='right', va='bottom',
           bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.5, edgecolor='orange', linewidth=1.5))
format_legend_smart(ax_top, rq4_x, rq4_y, density_threshold=5.0, legend_size_inches=(1.5, 1.0))
ax_top.grid(True, alpha=0.3)

# Bottom left: Slope comparison (with error bars from mixed model)
ax_bl = fig.add_subplot(gs[1, 0])
slopes = [r['slope_ms_per_token'] for r in scaling_results]
slope_errors = [r['slope_se'] for r in scaling_results]
x_pos = np.arange(len(rag_configs))

for i, rag_config in enumerate(rag_configs):
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config)
    bar = ax_bl.bar(x_pos[i], slopes[i], color=props['color'],
                  edgecolor='black', linewidth=1.5, alpha=0.9,
                  yerr=slope_errors[i], capsize=5)
    # Add value labels on bars
    ax_bl.text(x_pos[i], slopes[i] + slope_errors[i] + 0.5,
            f'{slopes[i]:.2f}±{slope_errors[i]:.2f}',
            ha='center', va='bottom', fontsize=9, fontweight='bold')

ax_bl.set_xticks(x_pos)
ax_bl.set_xticklabels(['No RAG', 'Light', 'Medium', 'Heavy'], rotation=0)
vizconfig.format_axis_labels(ax_bl, 'RAG Configuration', 'Slope (ms/token)',
                             'Context Sensitivity (Mixed-Effects Model)')
ax_bl.grid(True, alpha=0.3, axis='y')

# Bottom right: Overall Scaling (mixed-effects on all data)
ax_br = fig.add_subplot(gs[1, 1])

# Plot all data points (unified)
rq4_br_x = []
rq4_br_y = []
for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config)
    subset = models_dict[rag_config]['subset']
    ax_br.scatter(subset['actualContextLength'], subset['prefill_duration'],
               alpha=0.6, s=40, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5)
    rq4_br_x.append(subset['actualContextLength'].values)
    rq4_br_y.append(subset['prefill_duration'].values)

# Fit linear and quadratic models (OLS) on ALL data for overall comparison
# Note: Using OLS here (not mixed-effects) because we're comparing scaling patterns
# across all RAG configs. Mixed-effects is already used for per-RAG analysis above.
try:
    X_all = df['actualContextLength'].values.reshape(-1, 1)
    y_all = df['prefill_duration'].values

    # Linear model
    from sklearn.linear_model import LinearRegression
    from sklearn.preprocessing import PolynomialFeatures
    from sklearn.metrics import mean_squared_error

    model_linear = LinearRegression()
    model_linear.fit(X_all, y_all)
    y_pred_linear = model_linear.predict(X_all)
    mse_linear = mean_squared_error(y_all, y_pred_linear)

    # Quadratic model
    poly = PolynomialFeatures(degree=2, include_bias=False)
    X_poly = poly.fit_transform(X_all)
    model_quad = LinearRegression()
    model_quad.fit(X_poly, y_all)
    y_pred_quad = model_quad.predict(X_poly)
    mse_quad = mean_squared_error(y_all, y_pred_quad)

    # Compute AIC: AIC = n * ln(MSE) + 2k
    n = len(y_all)
    k_linear = 2  # slope + intercept
    k_quad = 3    # linear + quadratic + intercept

    aic_linear = n * np.log(mse_linear) + 2 * k_linear
    aic_quad = n * np.log(mse_quad) + 2 * k_quad
    aic_diff = aic_linear - aic_quad

    # Determine preferred model
    if aic_diff > 2:  # Quadratic is substantially better
        preferred = "quadratic"
        print(f"\nModel Comparison (Prefill - Overall):")
        print(f"  Linear AIC: {aic_linear:.1f}, MSE: {mse_linear:.1f}")
        print(f"  Quadratic AIC: {aic_quad:.1f}, MSE: {mse_quad:.1f}")
        print(f"  ΔAIC: {aic_diff:.1f} → Quadratic preferred (better fit worth extra parameter)")
    else:  # Linear is adequate
        preferred = "linear"
        print(f"\nModel Comparison (Prefill - Overall):")
        print(f"  Linear AIC: {aic_linear:.1f}, MSE: {mse_linear:.1f}")
        print(f"  Quadratic AIC: {aic_quad:.1f}, MSE: {mse_quad:.1f}")
        print(f"  ΔAIC: {aic_diff:.1f} → Linear sufficient (quadratic not worth complexity)")

    # Prepare x values for plotting
    x_line = np.linspace(df['actualContextLength'].min(), df['actualContextLength'].max(), 200).reshape(-1, 1)

    # Plot linear fit
    y_linear = model_linear.predict(x_line)
    slope_linear = model_linear.coef_[0]

    linestyle_linear = '-' if preferred == "linear" else '--'
    linewidth_linear = 3.0 if preferred == "linear" else 2.0
    alpha_linear = 0.9 if preferred == "linear" else 0.5

    linear_label = f'Linear: {slope_linear:.2f} ms/token'
    if preferred == "linear":
        linear_label += ' [Preferred]'
    ax_br.plot(x_line, y_linear, 'b', linestyle=linestyle_linear, linewidth=linewidth_linear,
              label=linear_label, alpha=alpha_linear)

    # Plot quadratic fit
    x_poly_plot = poly.transform(x_line)
    y_quad = model_quad.predict(x_poly_plot)

    linestyle_quad = '-' if preferred == "quadratic" else '--'
    linewidth_quad = 3.0 if preferred == "quadratic" else 2.0
    alpha_quad = 0.9 if preferred == "quadratic" else 0.5

    # Calculate effective slope at midpoint for quadratic
    mid_context = df['actualContextLength'].median()
    coef_linear_quad = model_quad.coef_[0]  # linear term
    coef_quad_term = model_quad.coef_[1]     # quadratic term
    effective_slope_mid = coef_linear_quad + 2 * coef_quad_term * mid_context

    quad_label = f'Quadratic (slope @ {mid_context:.0f}tok: {effective_slope_mid:.2f})'
    if preferred == "quadratic":
        quad_label += ' [Preferred]'
    ax_br.plot(x_line, y_quad, 'r', linestyle=linestyle_quad, linewidth=linewidth_quad,
              label=quad_label, alpha=alpha_quad)

    print(f"  Linear slope: {slope_linear:.2f} ms/token (constant)")
    if preferred == "quadratic":
        print(f"  Quadratic effective slope at {mid_context:.0f} tokens: {effective_slope_mid:.2f} ms/token")
        print(f"  → Scaling ACCELERATES with longer contexts (quadratic term: {coef_quad_term:.6f})")

except Exception as e:
    print(f"⚠️  Overall scaling comparison failed: {e}")
    import traceback
    traceback.print_exc()

vizconfig.format_axis_labels(ax_br, 'Context Length (tokens)', 'Prefill Duration (ms)',
                             'Overall Scaling (All RAG Configs)')
format_legend_smart(ax_br, rq4_br_x, rq4_br_y, density_threshold=5.0, legend_size_inches=(1.5, 1.0))
ax_br.grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / '04a_rq4_context_prefill.png')
print(f"✓ Saved: 04a_rq4_context_prefill.png")
plt.close()

# Save results
scaling_df = pd.DataFrame(scaling_results)
scaling_df.to_csv(OUTPUT_DIR / 'rq4_context_scaling_prefill.csv', index=False)
print(f"✓ Saved: rq4_context_scaling_prefill.csv")
print()

# Compare slopes
print("Slope Comparison (Context Sensitivity)")
print("-" * 40)
for i in range(len(rag_configs)-1):
    ratio = scaling_df.iloc[i+1]['slope_ms_per_token'] / scaling_df.iloc[i]['slope_ms_per_token']
    print(f"{rag_configs[i]} → {rag_configs[i+1]}: {ratio:.2f}× scaling penalty")
print(f"Overall (no_rag → heavy_rag): {scaling_df.iloc[3]['slope_ms_per_token'] / scaling_df.iloc[0]['slope_ms_per_token']:.2f}×")
print()

print("⚠️  INTERPRETATION GUIDANCE:")
print("=" * 60)
print("✓ Use the mixed-effects slope (ms/token) for comparisons")
print("✗ Do NOT report the naive R² values (they are overfitted)")
print(f"✓ Sample size: {scaling_results[0]['n_unique_queries']} unique queries per RAG config")
print("✓ Each query repeated 10 times to estimate measurement error")
print("✓ Mixed-effects model properly accounts for this clustering")
print()

# =============================================================================
# RQ4 DECODE: Context Length Scaling in Decode Phase
# =============================================================================

print("="*80)
print("RQ4 (Decode): Context Length Impact on Decode Duration")
print("="*80)
print()
print("⚠️  METHODOLOGICAL NOTE:")
print("Using same mixed-effects approach as prefill analysis")
print()

scaling_results_decode = []
models_dict_decode = {}

for rag_config in rag_configs:
    subset = df[df['ragConfig'] == rag_config].copy()

    print(f"{rag_config.upper()}")
    print("-" * 40)
    print(f"n = {len(subset)} inferences ({len(subset['actualContextLength'].unique())} unique queries × {len(subset) // len(subset['actualContextLength'].unique())} repetitions)")

    # Mixed-effects model for decode
    try:
        formula = 'decode_duration ~ actualContextLength'
        mixed_model = smf.mixedlm(formula, data=subset, groups=subset['queryId']).fit()

        slope = mixed_model.params['actualContextLength']
        slope_se = mixed_model.bse['actualContextLength']
        slope_pval = mixed_model.pvalues['actualContextLength']
        intercept = mixed_model.params['Intercept']
        random_effect_var = mixed_model.cov_re.iloc[0, 0]

        print(f"Mixed-Effects Model:")
        print(f"  Fixed effect (slope): {slope:.4f} ± {slope_se:.4f} ms/token (p={slope_pval:.4f})")
        print(f"  Intercept: {intercept:.1f} ms")
        print(f"  Random effect variance (query): {random_effect_var:.4f}")

        # Simple model for comparison
        X = subset['actualContextLength'].values.reshape(-1, 1)
        y = subset['decode_duration'].values
        simple_model = LinearRegression()
        simple_model.fit(X, y)
        naive_r2 = simple_model.score(X, y)

        print(f"  Naive R² (ignoring clustering): {naive_r2:.4f} ← OVERFITTED")
        print()

        # Test quadratic model vs linear
        subset['context_squared'] = subset['actualContextLength'] ** 2
        formula_quad = 'decode_duration ~ actualContextLength + context_squared'
        mixed_model_quad = smf.mixedlm(formula_quad, data=subset, groups=subset['queryId']).fit()

        # Compare using AIC
        aic_linear = mixed_model.aic
        aic_quad = mixed_model_quad.aic
        delta_aic = aic_quad - aic_linear

        print(f"\nLinearity Test (Mixed-Effects):")
        print(f"  Linear AIC: {aic_linear:.1f}")
        print(f"  Quadratic AIC: {aic_quad:.1f}")
        print(f"  ΔAIC: {delta_aic:.1f}", end="")

        if delta_aic < -2:
            print(f" → Quadratic preferred (superlinear scaling)")
            quad_coef = mixed_model_quad.params['context_squared']
            print(f"     Quadratic term: {quad_coef:.6f} (acceleration)")
            preferred_model = 'quadratic'
        elif delta_aic > 2:
            print(f" → Linear preferred (complexity not justified)")
            preferred_model = 'linear'
        else:
            print(f" → Models equivalent (use simpler linear)")
            preferred_model = 'linear'

        print()

        # Interpretation
        if slope_pval < 0.05:
            if len(subset['actualContextLength'].unique()) < 10:
                print(f"✓ Significant linear effect (p<0.05)")
                print(f"  ⚠️  However, only {len(subset['actualContextLength'].unique())} unique context lengths tested")
                print(f"     Slope estimate has limited precision")
        else:
            print(f"✗ No significant linear effect (p={slope_pval:.3f})")

        print()

        scaling_results_decode.append({
            'ragConfig': rag_config,
            'n': len(subset),
            'n_unique_queries': len(subset['actualContextLength'].unique()),
            'slope_ms_per_token': slope,
            'slope_se': slope_se,
            'slope_pval': slope_pval,
            'intercept': intercept,
            'random_effect_var': random_effect_var,
            'naive_r2': naive_r2,
            'mean_context': subset['actualContextLength'].mean(),
            'mean_duration': subset['decode_duration'].mean(),
            'delta_aic': delta_aic,
            'preferred_model': preferred_model
        })

        models_dict_decode[rag_config] = {
            'mixed_model': mixed_model,
            'mixed_model_quad': mixed_model_quad,
            'preferred_model': preferred_model,
            'simple_model': simple_model,
            'subset': subset,
            'X': X,
            'y': y
        }

    except Exception as e:
        print(f"⚠️  Mixed-effects model failed: {e}")
        print()

# Create stacked 2-row grid layout for decode
fig = plt.figure(figsize=(14, 10))
gs = fig.add_gridspec(2, 2, height_ratios=[1, 1], width_ratios=[1, 1.2])

# Top row (full width): Linear scaling within RAG configs
ax_top = fig.add_subplot(gs[0, :])
rq4_decode_x = []
rq4_decode_y = []
for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    subset = models_dict_decode[rag_config]['subset']
    mixed_model = models_dict_decode[rag_config]['mixed_model']

    # Scatter plot with RAG-specific styling (hollow markers for decode)
    ax_top.scatter(subset['actualContextLength'], subset['decode_duration'],
               alpha=0.5, s=50, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5,
               label=rag_config.replace('_', ' ').title())
    rq4_decode_x.append(subset['actualContextLength'].values)
    rq4_decode_y.append(subset['decode_duration'].values)

    # Regression line from mixed-effects model (fixed effect only)
    x_line = np.linspace(subset['actualContextLength'].min(),
                        subset['actualContextLength'].max(), 100)

    # Use quadratic model if preferred (ΔAIC < -2)
    preferred_model = models_dict_decode[rag_config]['preferred_model']
    if preferred_model == 'quadratic':
        mixed_model_quad = models_dict_decode[rag_config]['mixed_model_quad']
        intercept = mixed_model_quad.params['Intercept']
        linear_coef = mixed_model_quad.params['actualContextLength']
        quad_coef = mixed_model_quad.params['context_squared']
        y_line = intercept + linear_coef * x_line + quad_coef * (x_line ** 2)
    else:
        slope = mixed_model.params['actualContextLength']
        intercept = mixed_model.params['Intercept']
        y_line = intercept + slope * x_line

    ax_top.plot(x_line, y_line, color=props['color'], linestyle=props['linestyle'],
            linewidth=props['linewidth'], alpha=0.9)

vizconfig.format_axis_labels(ax_top, 'Context Length (tokens)', 'Decode Duration (ms)',
                             'Linear Scaling Within RAG Configs (Decode)')
# Add methodological note in bottom-right
ax_top.text(0.98, 0.02,
           'Mixed-effects model accounts for query clustering\n' +
           '(5 unique queries × 10 repetitions per RAG config)',
           transform=ax_top.transAxes, fontsize=8, ha='right', va='bottom',
           bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.5, edgecolor='orange', linewidth=1.5))
format_legend_smart(ax_top, rq4_decode_x, rq4_decode_y, density_threshold=5.0, legend_size_inches=(1.5, 1.0))
ax_top.grid(True, alpha=0.3)

# Bottom left: Slope comparison (with error bars from mixed model)
ax_bl = fig.add_subplot(gs[1, 0])
slopes_decode = [r['slope_ms_per_token'] for r in scaling_results_decode]
slope_errors_decode = [r['slope_se'] for r in scaling_results_decode]
x_pos = np.arange(len(rag_configs))

for i, rag_config in enumerate(rag_configs):
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    bar = ax_bl.bar(x_pos[i], slopes_decode[i], color=props['color'],
                  edgecolor='black', linewidth=1.5, alpha=0.7,
                  yerr=slope_errors_decode[i], capsize=5)
    # Add value labels on bars
    ax_bl.text(x_pos[i], slopes_decode[i] + slope_errors_decode[i] + 0.002,
            f'{slopes_decode[i]:.3f}±{slope_errors_decode[i]:.3f}',
            ha='center', va='bottom', fontsize=9, fontweight='bold')

ax_bl.set_xticks(x_pos)
ax_bl.set_xticklabels(['No RAG', 'Light', 'Medium', 'Heavy'], rotation=0)
vizconfig.format_axis_labels(ax_bl, 'RAG Configuration', 'Slope (ms/token)',
                             'Context Sensitivity (Mixed-Effects Model)')
ax_bl.grid(True, alpha=0.3, axis='y')

# Bottom right: Overall Scaling (mixed-effects on all data)
ax_br = fig.add_subplot(gs[1, 1])

# Plot all data points (unified)
rq4_decode_br_x = []
rq4_decode_br_y = []
for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    subset = models_dict_decode[rag_config]['subset']
    ax_br.scatter(subset['actualContextLength'], subset['decode_duration'],
               alpha=0.6, s=40, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5)
    rq4_decode_br_x.append(subset['actualContextLength'].values)
    rq4_decode_br_y.append(subset['decode_duration'].values)

# Fit linear and quadratic models (OLS) on ALL decode data
try:
    X_all_d = df['actualContextLength'].values.reshape(-1, 1)
    y_all_d = df['decode_duration'].values

    # Linear model
    model_linear_d = LinearRegression()
    model_linear_d.fit(X_all_d, y_all_d)
    y_pred_linear_d = model_linear_d.predict(X_all_d)
    mse_linear_d = mean_squared_error(y_all_d, y_pred_linear_d)

    # Quadratic model
    poly_d = PolynomialFeatures(degree=2, include_bias=False)
    X_poly_d = poly_d.fit_transform(X_all_d)
    model_quad_d = LinearRegression()
    model_quad_d.fit(X_poly_d, y_all_d)
    y_pred_quad_d = model_quad_d.predict(X_poly_d)
    mse_quad_d = mean_squared_error(y_all_d, y_pred_quad_d)

    # Compute AIC
    n_d = len(y_all_d)
    k_linear_d = 2
    k_quad_d = 3

    aic_linear_d = n_d * np.log(mse_linear_d) + 2 * k_linear_d
    aic_quad_d = n_d * np.log(mse_quad_d) + 2 * k_quad_d
    aic_diff_d = aic_linear_d - aic_quad_d

    # Determine preferred model
    if aic_diff_d > 2:
        preferred_decode = "quadratic"
        print(f"\nModel Comparison (Decode - Overall):")
        print(f"  Linear AIC: {aic_linear_d:.1f}, MSE: {mse_linear_d:.1f}")
        print(f"  Quadratic AIC: {aic_quad_d:.1f}, MSE: {mse_quad_d:.1f}")
        print(f"  ΔAIC: {aic_diff_d:.1f} → Quadratic preferred")
    else:
        preferred_decode = "linear"
        print(f"\nModel Comparison (Decode - Overall):")
        print(f"  Linear AIC: {aic_linear_d:.1f}, MSE: {mse_linear_d:.1f}")
        print(f"  Quadratic AIC: {aic_quad_d:.1f}, MSE: {mse_quad_d:.1f}")
        print(f"  ΔAIC: {aic_diff_d:.1f} → Linear sufficient")

    # Prepare x values for plotting
    x_line_decode = np.linspace(df['actualContextLength'].min(), df['actualContextLength'].max(), 200).reshape(-1, 1)

    # Plot linear fit
    y_linear_decode = model_linear_d.predict(x_line_decode)
    slope_linear_d = model_linear_d.coef_[0]

    linestyle_linear_d = '-' if preferred_decode == "linear" else '--'
    linewidth_linear_d = 3.0 if preferred_decode == "linear" else 2.0
    alpha_linear_d = 0.9 if preferred_decode == "linear" else 0.5

    linear_label_d = f'Linear: {slope_linear_d:.4f} ms/token'
    if preferred_decode == "linear":
        linear_label_d += ' [Preferred]'
    ax_br.plot(x_line_decode, y_linear_decode, 'b', linestyle=linestyle_linear_d,
              linewidth=linewidth_linear_d, label=linear_label_d, alpha=alpha_linear_d)

    # Plot quadratic fit
    x_poly_plot_d = poly_d.transform(x_line_decode)
    y_quad_decode = model_quad_d.predict(x_poly_plot_d)

    linestyle_quad_d = '-' if preferred_decode == "quadratic" else '--'
    linewidth_quad_d = 3.0 if preferred_decode == "quadratic" else 2.0
    alpha_quad_d = 0.9 if preferred_decode == "quadratic" else 0.5

    mid_context_d = df['actualContextLength'].median()
    coef_linear_quad_d = model_quad_d.coef_[0]
    coef_quad_term_d = model_quad_d.coef_[1]
    effective_slope_mid_d = coef_linear_quad_d + 2 * coef_quad_term_d * mid_context_d

    quad_label_d = f'Quadratic (slope @ {mid_context_d:.0f}tok: {effective_slope_mid_d:.4f})'
    if preferred_decode == "quadratic":
        quad_label_d += ' [Preferred]'
    ax_br.plot(x_line_decode, y_quad_decode, 'r', linestyle=linestyle_quad_d,
              linewidth=linewidth_quad_d, label=quad_label_d, alpha=alpha_quad_d)

    print(f"  Linear slope: {slope_linear_d:.4f} ms/token")
    if preferred_decode == "quadratic":
        print(f"  Quadratic effective slope at {mid_context_d:.0f} tokens: {effective_slope_mid_d:.4f} ms/token")

except Exception as e:
    print(f"⚠️  Overall scaling comparison (decode) failed: {e}")
    import traceback
    traceback.print_exc()

vizconfig.format_axis_labels(ax_br, 'Context Length (tokens)', 'Decode Duration (ms)',
                             'Overall Scaling (All RAG Configs)')
format_legend_smart(ax_br, rq4_decode_br_x, rq4_decode_br_y, density_threshold=5.0, legend_size_inches=(1.5, 1.0))
ax_br.grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / '04b_rq4_context_decode.png')
print(f"✓ Saved: 04b_rq4_context_decode.png")
plt.close()

# Save decode results
scaling_df_decode = pd.DataFrame(scaling_results_decode)
scaling_df_decode.to_csv(OUTPUT_DIR / 'rq4_context_scaling_decode.csv', index=False)
print(f"✓ Saved: rq4_context_scaling_decode.csv")
print()



# ============================================================================
# RQ6: TOKEN-TO-TOKEN STABILITY IN DECODE
# ============================================================================

print("="*80)
print("RQ6: Token-to-Token Stability in Decode Phase")
print("="*80)
print()
print("Hypothesis:")
print("H₀: Performance degrades within decode phase (token sequence)")
print("H₁: Performance is stable (CV < 10%, no temporal drift)")
print()

# Analyze decode readings stability
stability_results = []

for idx, row in df.iterrows():
    inference_id = row['experimentId']
    rag_config = row['ragConfig']
    decode_readings = data['inferences'][idx]['phases']['decode']['readings']

    if not decode_readings or len(decode_readings) < 5:
        continue

    # Extract temperature progression
    temps = [r['battery']['temperature'] for r in decode_readings if r.get('battery')]

    # Extract power progression
    currents = [r['battery']['currentDraw'] for r in decode_readings if r.get('battery')]
    voltages = [r['battery']['voltage'] for r in decode_readings if r.get('battery')]
    powers = [metrics_utils.calculate_power_consumption(c, v)
             for c, v in zip(currents, voltages)]
    powers = [p for p in powers if p is not None]

    # Coefficient of variation
    temp_cv = (np.std(temps) / np.mean(temps)) * 100 if temps else np.nan
    power_cv = (np.std(powers) / np.mean(powers)) * 100 if powers else np.nan

    # Temporal correlation (token position → metric)
    if len(temps) > 3:
        token_positions = list(range(len(temps)))
        r_temp_drift, p_temp_drift = pearsonr(token_positions, temps)
    else:
        r_temp_drift, p_temp_drift = np.nan, np.nan

    stability_results.append({
        'experimentId': inference_id,
        'ragConfig': rag_config,
        'temp_cv': temp_cv,
        'power_cv': power_cv,
        'temp_drift_r': r_temp_drift,
        'temp_drift_p': p_temp_drift,
        'n_tokens': len(temps)
    })

stability_df = pd.DataFrame(stability_results)
stability_df.to_csv(OUTPUT_DIR / 'rq6_decode_stability.csv', index=False)
print(f"✓ Saved: rq6_decode_stability.csv")

# Summary statistics
print("Stability Summary (Coefficient of Variation)")
print("-" * 40)
print(f"Temperature CV: {stability_df['temp_cv'].mean():.2f}% (±{stability_df['temp_cv'].std():.2f})")
print(f"Power CV: {stability_df['power_cv'].mean():.2f}% (±{stability_df['power_cv'].std():.2f})")
print()

print("Temporal Drift (Token Position → Temperature)")
print("-" * 40)
print(f"Mean correlation: r={stability_df['temp_drift_r'].mean():.3f}")
print(f"Median p-value: p={stability_df['temp_drift_p'].median():.4f}")
print(f"% significant (p<0.05): {(stability_df['temp_drift_p'] < 0.05).mean() * 100:.1f}%")
print()

# Interpretation
if stability_df['temp_cv'].mean() < 10 and abs(stability_df['temp_drift_r'].mean()) < 0.3:
    print("✓ CONCLUSION: Decode phase is STABLE")
    print("  - Low variability (CV < 10%)")
    print("  - No systematic drift (|r| < 0.3)")
else:
    print("? CONCLUSION: Some instability detected")
    print(f"  - CV = {stability_df['temp_cv'].mean():.1f}%")
    print(f"  - Drift r = {stability_df['temp_drift_r'].mean():.3f}")

print()

# === VISUALIZATION: Aggregate Stability Analysis ===
fig, axes = plt.subplots(2, 2, figsize=(14, 10))

# Collect ALL readings across all 200 inferences, grouped by RAG config
rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
trajectory_data = {rag: {'temps': [], 'powers': [], 'positions': []} for rag in rag_configs}

for idx, row in df.iterrows():
    rag_config = row['ragConfig']
    inference_data = data['inferences'][idx]
    decode_readings = inference_data['phases']['decode']['readings']

    if not decode_readings or len(decode_readings) < 5:
        continue

    temps = [r['battery']['temperature'] for r in decode_readings if r.get('battery')]
    currents = [r['battery']['currentDraw'] for r in decode_readings if r.get('battery')]
    voltages = [r['battery']['voltage'] for r in decode_readings if r.get('battery')]
    powers = [metrics_utils.calculate_power_consumption(c, v)
             for c, v in zip(currents, voltages)]
    powers = [p for p in powers if p is not None]

    # Store with token positions
    for pos, (temp, power) in enumerate(zip(temps, powers)):
        trajectory_data[rag_config]['temps'].append((pos, temp))
        trajectory_data[rag_config]['powers'].append((pos, power))

# === TOP-LEFT: Aggregate Temperature Trajectory (mean ± std) ===
ax = axes[0, 0]
temp_traj_x = []
temp_traj_y = []
for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')

    # Group by position and calculate mean/std
    temps_by_pos = {}
    for pos, temp in trajectory_data[rag_config]['temps']:
        if pos not in temps_by_pos:
            temps_by_pos[pos] = []
        temps_by_pos[pos].append(temp)

    positions = sorted(temps_by_pos.keys())
    means = [np.mean(temps_by_pos[p]) for p in positions]
    stds = [np.std(temps_by_pos[p]) for p in positions]

    # Plot mean line
    ax.plot(positions, means, color=props['color'], linewidth=2,
            label=rag_config.replace('_', ' ').title())
    # Plot ±1 std band
    ax.fill_between(positions,
                     np.array(means) - np.array(stds),
                     np.array(means) + np.array(stds),
                     color=props['color'], alpha=0.2)

    # Collect data for smart legend
    temp_traj_x.append(np.array(positions))
    temp_traj_y.append(np.array(means))

vizconfig.format_axis_labels(ax, 'Token Position', 'Temperature (°C)',
                             f'Temperature Stability (n={len(df)} inferences)')
# External placement for line plots - trajectories fill plot area unpredictably
ax.legend(loc='center left', bbox_to_anchor=(1.02, 0.5), fontsize=8,
          framealpha=0.9, edgecolor='black', fancybox=False)
ax.grid(True, alpha=0.3)

# === TOP-RIGHT: Aggregate Power Trajectory (mean ± std) ===
ax = axes[0, 1]
power_traj_x = []
power_traj_y = []
for rag_config in rag_configs:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')

    # Group by position and calculate mean/std
    powers_by_pos = {}
    for pos, power in trajectory_data[rag_config]['powers']:
        if pos not in powers_by_pos:
            powers_by_pos[pos] = []
        powers_by_pos[pos].append(power)

    positions = sorted(powers_by_pos.keys())
    means = [np.mean(powers_by_pos[p]) for p in positions]
    stds = [np.std(powers_by_pos[p]) for p in positions]

    # Plot mean line
    ax.plot(positions, means, color=props['color'], linewidth=2,
            label=rag_config.replace('_', ' ').title())
    # Plot ±1 std band
    ax.fill_between(positions,
                     np.array(means) - np.array(stds),
                     np.array(means) + np.array(stds),
                     color=props['color'], alpha=0.2)

    # Collect data for smart legend
    power_traj_x.append(np.array(positions))
    power_traj_y.append(np.array(means))

vizconfig.format_axis_labels(ax, 'Token Position', 'Power (W)',
                             f'Power Stability (n={len(df)} inferences)')
# External placement for line plots - trajectories fill plot area unpredictably
ax.legend(loc='center left', bbox_to_anchor=(1.02, 0.5), fontsize=8,
          framealpha=0.9, edgecolor='black', fancybox=False)
ax.grid(True, alpha=0.3)

# === BOTTOM-LEFT: CV Distribution Comparison (Temp vs Power by RAG) ===
ax = axes[1, 0]

# Prepare data for grouped violin/box plots
cv_comparison_data = []
for rag_config in rag_configs:
    rag_data = stability_df[stability_df['ragConfig'] == rag_config]

    # Temperature CV
    for cv in rag_data['temp_cv'].dropna():
        cv_comparison_data.append({
            'RAG': rag_config.replace('_', ' ').title(),
            'Metric': 'Temperature',
            'CV': cv
        })

    # Power CV
    for cv in rag_data['power_cv'].dropna():
        cv_comparison_data.append({
            'RAG': rag_config.replace('_', ' ').title(),
            'Metric': 'Power',
            'CV': cv
        })

cv_df = pd.DataFrame(cv_comparison_data)

# Create grouped box plots
positions = np.arange(len(rag_configs))
width = 0.35

temp_cv_data = [stability_df[stability_df['ragConfig'] == rc]['temp_cv'].dropna().values
                for rc in rag_configs]
power_cv_data = [stability_df[stability_df['ragConfig'] == rc]['power_cv'].dropna().values
                 for rc in rag_configs]

# Temperature CV boxes (solid fill)
bp1 = ax.boxplot(temp_cv_data, positions=positions - width/2, widths=width*0.8,
                 patch_artist=True, showfliers=True)
# Power CV boxes (hatched fill)
bp2 = ax.boxplot(power_cv_data, positions=positions + width/2, widths=width*0.8,
                 patch_artist=True, showfliers=True)

# Color by RAG config, hatch power boxes
for i, (patch_temp, patch_power, rag) in enumerate(zip(bp1['boxes'], bp2['boxes'], rag_configs)):
    props = vizconfig.get_rag_props(MODEL_NAME, rag, 'decode')
    # Temperature: solid fill
    patch_temp.set_facecolor(props['color'])
    patch_temp.set_alpha(0.7)
    patch_temp.set_edgecolor('black')
    patch_temp.set_linewidth(1)
    # Power: hatched fill
    patch_power.set_facecolor(props['color'])
    patch_power.set_alpha(0.5)
    patch_power.set_hatch('///')
    patch_power.set_edgecolor('black')
    patch_power.set_linewidth(1)

ax.set_xticks(positions)
ax.set_xticklabels([rc.replace('_', ' ').title() for rc in rag_configs], rotation=15, ha='right')
ax.axhline(y=10, color='red', linestyle='--', linewidth=1.5, alpha=0.7)
vizconfig.format_axis_labels(ax, 'RAG Configuration', 'Coefficient of Variation (%)',
                             'Variability Comparison')

# Create proper legend showing one example RAG config + metric distinction
from matplotlib.patches import Patch
legend_elements = []
# Show one RAG example with both metrics
example_rag = 'no_rag'
props = vizconfig.get_rag_props(MODEL_NAME, example_rag, 'decode')
legend_elements.append(
    Patch(facecolor=props['color'], alpha=0.7, edgecolor='black', label='Temperature CV')
)
legend_elements.append(
    Patch(facecolor=props['color'], alpha=0.5, hatch='///', edgecolor='black', label='Power CV')
)
legend_elements.append(
    plt.Line2D([0], [0], color='red', linestyle='--', linewidth=1.5, label='10% threshold')
)

# Collect x,y data for smart legend (all CV values at their boxplot positions)
cv_plot_x = []
cv_plot_y = []
for i, rag_config in enumerate(rag_configs):
    # Temperature boxes - positioned at positions[i] - width/2
    cv_plot_x.extend([positions[i] - width/2] * len(temp_cv_data[i]))
    cv_plot_y.extend(temp_cv_data[i])
    # Power boxes - positioned at positions[i] + width/2
    cv_plot_x.extend([positions[i] + width/2] * len(power_cv_data[i]))
    cv_plot_y.extend(power_cv_data[i])

# Use format_legend_smart with the actual data distribution (box plot - lower risk)
format_legend_smart(ax, cv_plot_x, cv_plot_y, handles=legend_elements, fontsize=8, density_threshold=15.0)
ax.grid(True, alpha=0.3, axis='y')

# === BOTTOM-RIGHT: Drift Prevalence by RAG ===
ax = axes[1, 1]

# Calculate drift statistics by RAG
drift_stats = []
for rag_config in rag_configs:
    rag_data = stability_df[stability_df['ragConfig'] == rag_config]
    total = len(rag_data)

    # Count drift types based on correlation direction and significance
    no_drift = len(rag_data[rag_data['temp_drift_p'] >= 0.05])
    pos_drift = len(rag_data[(rag_data['temp_drift_p'] < 0.05) & (rag_data['temp_drift_r'] > 0)])
    neg_drift = len(rag_data[(rag_data['temp_drift_p'] < 0.05) & (rag_data['temp_drift_r'] < 0)])

    drift_stats.append({
        'RAG': rag_config.replace('_', ' ').title(),
        'No Drift': no_drift / total * 100,
        'Warming': pos_drift / total * 100,
        'Cooling': neg_drift / total * 100
    })

drift_df = pd.DataFrame(drift_stats)

# Stacked bar chart - color stable bars by RAG config
x_pos = np.arange(len(rag_configs))
width = 0.6

# Plot each RAG config's stable bar with its specific color
for i, rag_config in enumerate(rag_configs):
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    ax.bar(i, drift_df.iloc[i]['No Drift'], width,
           color=props['color'], alpha=0.75, edgecolor='black', linewidth=0.5,
           label='Stable (no drift)' if i == 0 else '')

# Warming and cooling drift (same color for all RAG configs)
ax.bar(x_pos, drift_df['Warming'], width, bottom=drift_df['No Drift'],
       label='Warming drift', color='#e74c3c', alpha=0.7, edgecolor='black', linewidth=0.5)
ax.bar(x_pos, drift_df['Cooling'], width,
       bottom=drift_df['No Drift'] + drift_df['Warming'],
       label='Cooling drift', color='#3498db', alpha=0.7, edgecolor='black', linewidth=0.5)

ax.set_xticks(x_pos)
ax.set_xticklabels([rc.replace('_', ' ').title() for rc in rag_configs], rotation=15, ha='right')
vizconfig.format_axis_labels(ax, 'RAG Configuration', 'Percentage of Inferences (%)',
                             'Drift Prevalence (p<0.05)')
ax.legend(fontsize=8, framealpha=0.9, edgecolor='black', fancybox=False, loc='upper right')
ax.set_ylim(0, 105)
ax.grid(True, alpha=0.3, axis='y')

# Add percentage labels on bars
for i, (no_d, warm, cool) in enumerate(zip(drift_df['No Drift'], drift_df['Warming'], drift_df['Cooling'])):
    if no_d > 5:  # Only show if segment is large enough
        ax.text(i, no_d/2, f'{no_d:.0f}%', ha='center', va='center', fontsize=9, fontweight='bold')

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / '06_rq6_decode_stability.png')
print(f"✓ Saved: 06_rq6_decode_stability.png")
plt.close()
print()

# ============================================================================
# RQ5: RAG CONFIGURATION EFFECTS (DESCRIPTIVE ANALYSIS)
# ============================================================================
#
# METHODOLOGICAL LIMITATION:
# - Sequential experimental design: RAG configs tested in fixed order
#   (no_rag → light_rag → medium_rag → heavy_rag)
# - This creates perfect confounding: RAG config ≡ sequence position ≡ temperature
# - Correlation between sequence and temperature: r=0.977 (from RQ1)
# - Zero temperature overlap between RAG configurations
#
# CONSEQUENCE:
# - Cannot isolate RAG effects from thermal degradation
# - ANCOVA would violate independence assumptions (temperature is outcome of treatment)
# - Report descriptive statistics only, NO causal claims
#
# RECOMMENDATION FOR FUTURE WORK:
# - Randomize RAG config order across experimental session
# - Use temperature-controlled environment (active cooling)
# - Employ Latin square design across multiple devices/sessions
# ============================================================================

print("="*80)
print("RQ5: RAG Configuration Effects (Descriptive Analysis)")
print("="*80)
print()
print("⚠️  IMPORTANT METHODOLOGICAL LIMITATION:")
print("=" * 60)
print("Sequential experimental design creates perfect confounding:")
print("  RAG config → Sequence position → Temperature → Throughput")
print()
print("Design structure:")
for i, rag in enumerate(['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']):
    subset = df[df['ragConfig'] == rag]
    temp_min = subset['pre_inference_temp'].min()
    temp_max = subset['pre_inference_temp'].max()
    seq_min = subset['sequence_position'].min()
    seq_max = subset['sequence_position'].max()
    print(f"  {rag:12s}: inferences {seq_min:3.0f}-{seq_max:3.0f}, "
          f"temp {temp_min:.1f}-{temp_max:.1f}°C")
print()
print("Consequence: Cannot determine if performance differences are due to:")
print("  (a) RAG computational overhead (causal)")
print("  (b) Thermal degradation over time (confound)")
print("  (c) Some combination of both")
print()
print("Therefore: Reporting descriptive statistics only (no ANCOVA, no causal claims)")
print()

# ==== DESCRIPTIVE STATISTICS ====

print("PREFILL PHASE: Unadjusted Performance by RAG Config")
print("=" * 60)

rag_summary_prefill = df.groupby('ragConfig').agg({
    'prefill_tps': ['mean', 'std', 'count', 'min', 'max'],
    'pre_inference_temp': ['mean', 'std', 'min', 'max'],
    'prefill_duration': ['mean', 'std']
}).round(2)

print(rag_summary_prefill)
print()

# Calculate percentage change
no_rag_tps = df[df['ragConfig'] == 'no_rag']['prefill_tps'].mean()
heavy_rag_tps = df[df['ragConfig'] == 'heavy_rag']['prefill_tps'].mean()
pct_change = ((heavy_rag_tps - no_rag_tps) / no_rag_tps) * 100

print(f"Throughput change (no_rag → heavy_rag): {pct_change:+.1f}%")
print(f"  Observed: {no_rag_tps:.1f} → {heavy_rag_tps:.1f} tokens/s")
print(f"  Plausible causes: RAG overhead + thermal degradation (confounded)")
print()

print("DECODE PHASE: Unadjusted Performance by RAG Config")
print("=" * 60)

rag_summary_decode = df.groupby('ragConfig').agg({
    'decode_tps': ['mean', 'std', 'count', 'min', 'max'],
    'pre_inference_temp': ['mean', 'std', 'min', 'max'],
    'decode_duration': ['mean', 'std']
}).round(2)

print(rag_summary_decode)
print()

# Calculate percentage change for decode
no_rag_tps_dec = df[df['ragConfig'] == 'no_rag']['decode_tps'].mean()
heavy_rag_tps_dec = df[df['ragConfig'] == 'heavy_rag']['decode_tps'].mean()
pct_change_dec = ((heavy_rag_tps_dec - no_rag_tps_dec) / no_rag_tps_dec) * 100

print(f"Throughput change (no_rag → heavy_rag): {pct_change_dec:+.1f}%")
print(f"  Observed: {no_rag_tps_dec:.1f} → {heavy_rag_tps_dec:.1f} tokens/s")
print(f"  Plausible causes: RAG overhead + thermal degradation (confounded)")
print()

# ==== VISUALIZATION: Simplified Bar Chart ====

fig, axes = plt.subplots(2, 1, figsize=(10, 10))

# Prepare data for plotting
rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
rag_labels = ['No RAG', 'Light RAG', 'Medium RAG', 'Heavy RAG']

# Prefill panel
ax1 = axes[0]
x_pos = np.arange(len(rag_configs))

prefill_means = []
prefill_stds = []
prefill_temps = []

for rag in rag_configs:
    rag_data = df[df['ragConfig'] == rag]
    prefill_means.append(rag_data['prefill_tps'].mean())
    prefill_stds.append(rag_data['prefill_tps'].std())
    prefill_temps.append(f"{rag_data['pre_inference_temp'].mean():.1f}°C")

for i, rag in enumerate(rag_configs):
    props = vizconfig.get_rag_props(MODEL_NAME, rag, 'prefill')
    bar = ax1.bar(x_pos[i], prefill_means[i],
                 color=props['color'], edgecolor='black', linewidth=1.5, alpha=0.8,
                 yerr=prefill_stds[i], capsize=5)

    # Add value labels with temperature
    ax1.text(x_pos[i], prefill_means[i] + prefill_stds[i] + 1,
            f"{prefill_means[i]:.1f}±{prefill_stds[i]:.1f}\n({prefill_temps[i]})",
            ha='center', va='bottom', fontsize=9, fontweight='bold')

ax1.set_xticks(x_pos)
ax1.set_xticklabels(rag_labels, rotation=0)
vizconfig.format_axis_labels(ax1, 'RAG Configuration', 'Throughput (tokens/s)',
                             'Prefill: Unadjusted Performance (with temperature)')
ax1.grid(True, alpha=0.3, axis='y')

# Warning removed - console output already warns extensively

# Decode panel
ax2 = axes[1]

decode_means = []
decode_stds = []
decode_temps = []

for rag in rag_configs:
    rag_data = df[df['ragConfig'] == rag]
    decode_means.append(rag_data['decode_tps'].mean())
    decode_stds.append(rag_data['decode_tps'].std())
    decode_temps.append(f"{rag_data['pre_inference_temp'].mean():.1f}°C")

for i, rag in enumerate(rag_configs):
    props = vizconfig.get_rag_props(MODEL_NAME, rag, 'decode')
    bar = ax2.bar(x_pos[i], decode_means[i],
                 color=props['color'], edgecolor='black', linewidth=1.5, alpha=0.7,
                 yerr=decode_stds[i], capsize=5)

    # Add value labels with temperature
    ax2.text(x_pos[i], decode_means[i] + decode_stds[i] + 0.3,
            f"{decode_means[i]:.1f}±{decode_stds[i]:.1f}\n({decode_temps[i]})",
            ha='center', va='bottom', fontsize=9, fontweight='bold')

ax2.set_xticks(x_pos)
ax2.set_xticklabels(rag_labels, rotation=0)
vizconfig.format_axis_labels(ax2, 'RAG Configuration', 'Throughput (tokens/s)',
                             'Decode: Unadjusted Performance (with temperature)')
ax2.grid(True, alpha=0.3, axis='y')

# Warning removed - console output already warns extensively

plt.tight_layout()
vizconfig.save_figure(fig, OUTPUT_DIR / '05_rq5_rag_descriptive.png')
plt.close()
print(f"✓ Saved: 05_rq5_rag_descriptive.png")
print()

# ==== SAVE DESCRIPTIVE RESULTS ====

descriptive_results_prefill = pd.DataFrame({
    'ragConfig': rag_configs,
    'mean_tps': prefill_means,
    'std_tps': prefill_stds,
    'mean_temp': [df[df['ragConfig'] == rag]['pre_inference_temp'].mean() for rag in rag_configs],
    'std_temp': [df[df['ragConfig'] == rag]['pre_inference_temp'].std() for rag in rag_configs],
    'n': [len(df[df['ragConfig'] == rag]) for rag in rag_configs],
    'phase': 'prefill'
})

descriptive_results_decode = pd.DataFrame({
    'ragConfig': rag_configs,
    'mean_tps': decode_means,
    'std_tps': decode_stds,
    'mean_temp': [df[df['ragConfig'] == rag]['pre_inference_temp'].mean() for rag in rag_configs],
    'std_temp': [df[df['ragConfig'] == rag]['pre_inference_temp'].std() for rag in rag_configs],
    'n': [len(df[df['ragConfig'] == rag]) for rag in rag_configs],
    'phase': 'decode'
})

descriptive_results = pd.concat([descriptive_results_prefill, descriptive_results_decode])
descriptive_results.to_csv(OUTPUT_DIR / 'rq5_rag_descriptive.csv', index=False)
print(f"✓ Saved: rq5_rag_descriptive.csv")
print()

# ==== FINAL SUMMARY ====

print("SUMMARY AND RECOMMENDATIONS")
print("=" * 60)
print()
print("Observed Performance Gradient:")
print(f"  Prefill: {pct_change:+.1f}% change (no_rag → heavy_rag)")
print(f"  Decode:  {pct_change_dec:+.1f}% change (no_rag → heavy_rag)")
print()
print("Interpretation:")
print("  ✓ Performance decreases with heavier RAG configurations")
print("  ✓ Consistent with RAG computational overhead")
print("  ✗ Cannot separate RAG effect from thermal degradation")
print("  ✗ No causal inference possible from this design")
print()
print("Recommendations for Future Experiments:")
print("  1. Randomize RAG config order within experimental session")
print("     Example: [heavy, no, light, medium, heavy, no, ...] randomized sequence")
print()
print("  2. Use temperature-controlled environment")
print("     Example: Active cooling to maintain constant temperature")
print()
print("  3. Latin square design across multiple devices")
print("     Example: Device A: [no→light→med→heavy], Device B: [light→med→heavy→no], etc.")
print()
print("  4. Block-randomized design with temperature matching")
print("     Example: Wait for device to cool between blocks, randomize within blocks")
print()
print("With proper experimental design, mixed-effects models would be appropriate for:")
print("  - Testing RAG effect after controlling for temperature")
print("  - Estimating temperature-adjusted means")
print("  - Isolating RAG computational overhead from thermal effects")
print()

# ============================================================================
# RQ7: MEMORY-TEMPERATURE COUPLING BY PHASE
# ============================================================================

print("="*80)
print("RQ7: Memory-Temperature Coupling by Phase")
print("="*80)
print()
print("Hypothesis:")
print("H₀: Temperature-memory correlation is equal across phases")
print("H₁: Decode shows significantly stronger correlation than prefill")
print()

print(f"\n{'='*80}")
print(f"RQ7: Memory Usage → Temperature Relationship")
print(f"Mixed-Effects Model (aggregated readings)")
print(f"{'='*80}")

# Aggregate readings to inference level (mean per inference per phase)
print(f"\nOriginal readings: {len(readings_df):,}")
readings_agg = readings_df.groupby(['experimentId', 'phase']).agg({
    'battery_temperature': 'mean',
    'memory_process': 'mean'
}).reset_index()

print(f"Aggregated to inference level: {len(readings_agg):,} observations")
print(f"  Prefill: {len(readings_agg[readings_agg['phase']=='prefill'])}")
print(f"  Decode: {len(readings_agg[readings_agg['phase']=='decode'])}")

# Merge with query grouping variable and ragConfig
readings_agg = readings_agg.merge(
    df[['experimentId', 'query_group', 'ragConfig']],
    on='experimentId',
    how='left'
)

print(f"Query groups: {readings_agg['query_group'].nunique()}")

# Fit mixed-effects model with phase interaction
print(f"\nFitting mixed-effects model with phase interaction...")
model_rq7 = smf.mixedlm(
    'memory_process ~ battery_temperature * C(phase)',
    data=readings_agg,
    groups=readings_agg['query_group']
).fit()

diagnostics_rq7 = print_mixed_model_diagnostics(model_rq7, "Memory→Temperature (RQ7)")
print(model_rq7.summary())

# Extract phase-specific effects
beta_temp_main = model_rq7.params['battery_temperature']
p_temp_main = model_rq7.pvalues['battery_temperature']

print(f"\nMain effect (temperature→memory):")
print(f"  β = {beta_temp_main:.4f}, p = {p_temp_main:.4f}")

if 'battery_temperature:C(phase)[T.prefill]' in model_rq7.params:
    beta_interaction = model_rq7.params['battery_temperature:C(phase)[T.prefill]']
    p_interaction = model_rq7.pvalues['battery_temperature:C(phase)[T.prefill]']
    print(f"\nPhase interaction (prefill vs decode):")
    print(f"  β = {beta_interaction:.4f}, p = {p_interaction:.4f}")
    if p_interaction < 0.05:
        print(f"  ✓ Significantly different coupling across phases")
    else:
        print(f"  ✗ No significant phase difference")
print()

# Compute descriptive correlations per phase for visualization
prefill_data = readings_agg[readings_agg['phase'] == 'prefill']
decode_data = readings_agg[readings_agg['phase'] == 'decode']

r_prefill, p_prefill = pearsonr(
    prefill_data['battery_temperature'],
    prefill_data['memory_process']
)
r_decode, p_decode = pearsonr(
    decode_data['battery_temperature'],
    decode_data['memory_process']
)

print(f"Descriptive correlations (aggregated data):")
print(f"  Prefill: r={r_prefill:.3f} (n={len(prefill_data)})")
print(f"  Decode:  r={r_decode:.3f} (n={len(decode_data)})")
print()

# Visualization
fig, axes = plt.subplots(2, 1, figsize=vizconfig.FIGSIZE_DOUBLE)

# Prefill (RAG breakdown with filled markers) - Axes swapped: memory on x, temperature on y
ax = axes[0]
rq8_prefill_x = []
rq8_prefill_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = prefill_data[prefill_data['ragConfig'] == rag_config]
    ax.scatter(rag_data['memory_process'], rag_data['battery_temperature'],
               alpha=0.7, s=45, color=props['color'], marker=props['marker'],
               edgecolors='black', linewidths=0.5,
               label=rag_config.replace('_', ' ').title())
    rq8_prefill_x.append(rag_data['memory_process'].values)
    rq8_prefill_y.append(rag_data['battery_temperature'].values)

# Overall regression line
z = np.polyfit(prefill_data['memory_process'].dropna(),
               prefill_data['battery_temperature'].dropna(), 1)
p = np.poly1d(z)
x_line = np.linspace(prefill_data['memory_process'].min(),
                     prefill_data['memory_process'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'r={r_prefill:.3f}')
vizconfig.format_axis_labels(ax, 'Memory (MB)', 'Temperature (°C)', 'Prefill Phase')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')

# Decode (RAG breakdown with hollow markers) - Axes swapped: memory on x, temperature on y
ax = axes[1]
rq8_decode_x = []
rq8_decode_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = decode_data[decode_data['ragConfig'] == rag_config]
    ax.scatter(rag_data['memory_process'], rag_data['battery_temperature'],
               alpha=0.7, s=45, facecolors='none', marker=props['marker'],
               edgecolors=props['color'], linewidths=1.5,
               label=rag_config.replace('_', ' ').title())
    rq8_decode_x.append(rag_data['memory_process'].values)
    rq8_decode_y.append(rag_data['battery_temperature'].values)

# Overall regression line
z = np.polyfit(decode_data['memory_process'].dropna(),
               decode_data['battery_temperature'].dropna(), 1)
p = np.poly1d(z)
x_line = np.linspace(decode_data['memory_process'].min(),
                     decode_data['memory_process'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'r={r_decode:.3f}')
vizconfig.format_axis_labels(ax, 'Memory (MB)', 'Temperature (°C)', 'Decode Phase')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')

vizconfig.save_figure(fig, OUTPUT_DIR / '07_rq7_memory_temperature.png')
plt.close()
print(f"✓ Saved: 07_rq7_memory_temperature.png")

summary_rq7 = pd.DataFrame([
    {
        'phase': 'prefill',
        'correlation': r_prefill,
        'p_value': p_prefill,
        'n': len(prefill_data),
        'random_effect_var': diagnostics_rq7['random_effects_var'],
        'icc': diagnostics_rq7['icc']
    },
    {
        'phase': 'decode',
        'correlation': r_decode,
        'p_value': p_decode,
        'n': len(decode_data),
        'random_effect_var': diagnostics_rq7['random_effects_var'],
        'icc': diagnostics_rq7['icc']
    }
])
summary_rq7.to_csv(OUTPUT_DIR / 'rq7_memory_temperature_correlation.csv', index=False)
print(f"✓ Saved: rq7_memory_temperature_correlation.csv")
print()

# === SUPPLEMENTARY: Twin-Axis Memory-Throughput with Temperature Interaction ===
print("Creating supplementary twin-axis memory-throughput visualization...")

# Create separate plots for prefill and decode
for phase, phase_label in [('prefill', 'Prefill'), ('decode', 'Decode')]:
    fig, ax1 = plt.subplots(figsize=vizconfig.FIGSIZE_DOUBLE)

    # Prepare data
    if phase == 'prefill':
        throughput_col = 'prefill_tps'
        memory_col = 'prefill_memory_avg'
        temp_col = 'prefill_temp_avg'
        phase_data = df[['prefill_tps', 'prefill_memory_avg', 'prefill_temp_avg', 'ragConfig']].dropna()
    else:
        throughput_col = 'decode_tps'
        memory_col = 'decode_memory_avg'
        temp_col = 'decode_temp_avg'
        phase_data = df[['decode_tps', 'decode_memory_avg', 'decode_temp_avg', 'ragConfig']].dropna()

    # === PRIMARY AXIS: Memory → Throughput (with RAG colors) ===
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        props = vizconfig.get_rag_props(MODEL_NAME, rag_config, phase)
        rag_data = phase_data[phase_data['ragConfig'] == rag_config]

        # Convert plot props to scatter props
        if props.get('fillstyle') == 'none':
            # Hollow markers (decode phase)
            ax1.scatter(rag_data[memory_col], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       facecolors='none', edgecolors=props['color'], linewidths=1.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')
        else:
            # Filled markers (prefill phase or no phase encoding)
            ax1.scatter(rag_data[memory_col], rag_data[throughput_col],
                       marker=props['marker'], s=45, alpha=props['alpha'],
                       color=props['color'], edgecolors='black', linewidths=0.5,
                       label=f'{rag_config.replace("_", " ").title()} (throughput)')

    # Throughput trend line
    z_tps = np.polyfit(phase_data[memory_col], phase_data[throughput_col], 1)
    p_tps = np.poly1d(z_tps)
    r_tps, _ = spearmanr(phase_data[memory_col], phase_data[throughput_col])

    x_trend = np.linspace(phase_data[memory_col].min(),
                         phase_data[memory_col].max(), 100)
    ax1.plot(x_trend, p_tps(x_trend),
            color='black', linestyle='--', linewidth=2, alpha=0.8,
            label=f'Throughput trend (ρ={r_tps:.3f})')

    ax1.set_xlabel('Memory Usage (MB)', fontsize=vizconfig.FONT_SIZE_LABEL)
    ax1.set_ylabel('Throughput (tokens/s)', fontsize=vizconfig.FONT_SIZE_LABEL, color='black')
    ax1.tick_params(axis='y', labelcolor='black')
    ax1.grid(True, alpha=0.3)

    # === SECONDARY AXIS: Temperature (shows interaction) ===
    ax2 = ax1.twinx()

    # Temperature scatter
    temp_props = vizconfig.get_metric_props('temperature', alpha=0.4, markersize=25)
    ax2.scatter(phase_data[memory_col], phase_data[temp_col],
               **temp_props, label='Temperature', zorder=1)

    # Temperature trend line
    z_temp = np.polyfit(phase_data[memory_col], phase_data[temp_col], 1)
    p_temp = np.poly1d(z_temp)
    r_temp, _ = spearmanr(phase_data[memory_col], phase_data[temp_col])
    ax2.plot(x_trend, p_temp(x_trend),
            color=vizconfig.get_metric_color('temperature'),
            linestyle='-', linewidth=2.5, alpha=0.7,
            label=f'Temperature trend (ρ={r_temp:.3f})', zorder=2)

    ax2.set_ylabel('Temperature (°C)', fontsize=vizconfig.FONT_SIZE_LABEL,
                  color=vizconfig.get_metric_color('temperature'))
    ax2.tick_params(axis='y', labelcolor=vizconfig.get_metric_color('temperature'))

    # Combined legend
    lines1, labels1 = ax1.get_legend_handles_labels()
    lines2, labels2 = ax2.get_legend_handles_labels()

    # Place legend outside to avoid obscuring data
    ax1.legend(lines1 + lines2, labels1 + labels2,
              loc='center left', bbox_to_anchor=(1.18, 0.5),
              fontsize=vizconfig.FONT_SIZE_LEGEND,
              frameon=True, framealpha=0.9, edgecolor='gray')

    # Title
    fig.suptitle(f'RQ7: Memory-Throughput Interaction - {phase_label} Phase',
                fontsize=vizconfig.FONT_SIZE_TITLE, fontweight='bold',
                ha='center', y=0.98)

    plt.tight_layout(rect=[0, 0, 0.85, 0.96])
    vizconfig.save_figure(fig, OUTPUT_DIR / f'07_rq7_memory_throughput_with_temp_{phase}.png')
    print(f"✓ Saved: 07_rq7_memory_throughput_with_temp_{phase}.png")
    plt.close()

print()

# ============================================================================
# RQ8: CPU UTILIZATION ↔ FREQUENCY COUPLING
# ============================================================================

print("="*80)
print("RQ8: CPU Utilization ↔ Frequency Coupling")
print("="*80)
print()

print("H₀: CPU utilization and frequency show no correlation (both phases)")
print("H₁: CPU utilization and frequency show negative correlation (thermal throttling) in both phases)")
print("Note: Testing prefill and decode separately for phase-specific coupling patterns")
print()
print("Measurement note: CPU utilization is process-level only (app-specific, not device-wide) due to Android permission constraints.")
print()

# ==== PREFILL PHASE ====
print("\n" + "="*80)
print("RQ8: CPU Utilization ↔ Frequency Coupling - Prefill Phase")
print("="*80)

rq8_data_prefill = df[['prefill_cpu_util_avg', 'prefill_cpu_freq_avg', 'prefill_temp_avg', 'ragConfig']].dropna()

# Overall correlation (Spearman for robustness)
r_overall_pf, p_overall_pf = spearmanr(rq8_data_prefill['prefill_cpu_util_avg'],
                                        rq8_data_prefill['prefill_cpu_freq_avg'])

print(f"\nOverall Correlation (Spearman ρ):")
print(f"  ρ = {r_overall_pf:.3f}, p = {p_overall_pf:.2e}")
print(f"  Interpretation: {'Negative' if r_overall_pf < 0 else 'Positive'} coupling")
print()

# Temperature tercile analysis
terciles_pf = rq8_data_prefill['prefill_temp_avg'].quantile([0.333, 0.667])
rq8_data_prefill['temp_regime'] = pd.cut(rq8_data_prefill['prefill_temp_avg'],
                                          bins=[0, terciles_pf.iloc[0], terciles_pf.iloc[1], 100],
                                          labels=['Cool', 'Warm', 'Hot'])

print("Correlation by Temperature Regime (Prefill):")
regime_stats_pf = []
for regime in ['Cool', 'Warm', 'Hot']:
    regime_data = rq8_data_prefill[rq8_data_prefill['temp_regime'] == regime]
    if len(regime_data) > 5:
        r, p = spearmanr(regime_data['prefill_cpu_util_avg'],
                        regime_data['prefill_cpu_freq_avg'])
        regime_stats_pf.append({
            'phase': 'prefill',
            'regime': regime,
            'correlation': r,
            'p_value': p,
            'n': len(regime_data)
        })
        sig_str = "***" if p < 0.001 else ("**" if p < 0.01 else ("*" if p < 0.05 else "n.s."))
        print(f"  {regime}: ρ = {r:.3f}, p = {p:.3f} ({sig_str}), n = {len(regime_data)}")

print()

# ==== DECODE PHASE ====
print("\n" + "="*80)
print("RQ8: CPU Utilization ↔ Frequency Coupling - Decode Phase")
print("="*80)

rq8_data_decode = df[['decode_cpu_util_avg', 'decode_cpu_freq_avg', 'decode_temp_avg', 'ragConfig']].dropna()

# Overall correlation (Spearman for robustness)
r_overall_dc, p_overall_dc = spearmanr(rq8_data_decode['decode_cpu_util_avg'],
                                        rq8_data_decode['decode_cpu_freq_avg'])

print(f"\nOverall Correlation (Spearman ρ):")
print(f"  ρ = {r_overall_dc:.3f}, p = {p_overall_dc:.2e}")
print(f"  Interpretation: {'Negative' if r_overall_dc < 0 else 'Positive'} coupling")
print()

# Temperature tercile analysis
terciles_dc = rq8_data_decode['decode_temp_avg'].quantile([0.333, 0.667])
rq8_data_decode['temp_regime'] = pd.cut(rq8_data_decode['decode_temp_avg'],
                                         bins=[0, terciles_dc.iloc[0], terciles_dc.iloc[1], 100],
                                         labels=['Cool', 'Warm', 'Hot'])

print("Correlation by Temperature Regime (Decode):")
regime_stats_dc = []
for regime in ['Cool', 'Warm', 'Hot']:
    regime_data = rq8_data_decode[rq8_data_decode['temp_regime'] == regime]
    if len(regime_data) > 5:
        r, p = spearmanr(regime_data['decode_cpu_util_avg'],
                        regime_data['decode_cpu_freq_avg'])
        regime_stats_dc.append({
            'phase': 'decode',
            'regime': regime,
            'correlation': r,
            'p_value': p,
            'n': len(regime_data)
        })
        sig_str = "***" if p < 0.001 else ("**" if p < 0.01 else ("*" if p < 0.05 else "n.s."))
        print(f"  {regime}: ρ = {r:.3f}, p = {p:.3f} ({sig_str}), n = {len(regime_data)}")

print()

print("=" * 50)
print("NOTE ON STATISTICAL INFERENCE:")
print("=" * 50)
print("Correlation coefficients shown above.")
print("P-values not reported for hypothesis testing due to pseudoreplication.")
print("(Multiple readings per query treated as independent)")
print()
print("For formal hypothesis testing, use approach similar to RQ7:")
print("1. Aggregate readings to inference level")
print("2. Fit mixed-effects model with query grouping")
print("=" * 50)
print()

# ==== PREFILL VISUALIZATION ====
from scipy import stats as scipy_stats
regime_colors = {'Cool': '#3498db', 'Warm': '#f39c12', 'Hot': '#e74c3c'}

fig_pf = plt.figure(figsize=(16, 8))
gs_pf = fig_pf.add_gridspec(2, 3, height_ratios=[1, 1], width_ratios=[1, 1, 1])

# Top Panel (full width): Overall Coupling with Temperature Gradient
ax_top = fig_pf.add_subplot(gs_pf[0, :])

# Scatter plot with RAG shapes and thermal regime colors
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    for regime in ['Cool', 'Warm', 'Hot']:
        subset = rq8_data_prefill[(rq8_data_prefill['ragConfig'] == rag_config) & (rq8_data_prefill['temp_regime'] == regime)]
        if len(subset) > 0:
            ax_top.scatter(subset['prefill_cpu_util_avg'], subset['prefill_cpu_freq_avg'],
                          alpha=0.7, s=50, color=regime_colors[regime], marker=props['marker'],
                          edgecolors='black', linewidths=0.5)

# Add legend for thermal regimes AND RAG shapes
from matplotlib.lines import Line2D

legend_elements = [
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Cool'],
           markersize=8, label='Cool', markeredgecolor='black'),
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Warm'],
           markersize=8, label='Warm', markeredgecolor='black'),
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Hot'],
           markersize=8, label='Hot', markeredgecolor='black')
]

# Add RAG shapes
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    legend_elements.append(
        Line2D([0], [0], marker=props['marker'], color='w', markerfacecolor='gray',
               markersize=8, label=rag_config.replace('_', ' ').title(), markeredgecolor='black')
    )

# Overall regression line
slope_pf, intercept_pf, r_value_pf, p_value_pf, std_err_pf = scipy_stats.linregress(
    rq8_data_prefill['prefill_cpu_util_avg'], rq8_data_prefill['prefill_cpu_freq_avg'])

x_line_pf = np.linspace(rq8_data_prefill['prefill_cpu_util_avg'].min(),
                        rq8_data_prefill['prefill_cpu_util_avg'].max(), 100)
y_line_pf = slope_pf * x_line_pf + intercept_pf

sig_str_pf = "***" if p_overall_pf < 0.001 else ("**" if p_overall_pf < 0.01 else ("*" if p_overall_pf < 0.05 else ""))
ax_top.plot(x_line_pf, y_line_pf, 'k--', linewidth=2.5, label=f'ρ={r_overall_pf:.3f}{sig_str_pf}')

legend_elements.append(Line2D([0], [0], color='black', linestyle='--', linewidth=2.5,
                             label=f'ρ={r_overall_pf:.3f}{sig_str_pf}'))

vizconfig.format_axis_labels(ax_top, 'CPU Utilization (%)', 'CPU Frequency (kHz)',
                             'Prefill: CPU-Frequency Coupling')
ax_top.legend(handles=legend_elements, loc='best', fontsize=10, frameon=True,
             framealpha=0.9, edgecolor='gray')
ax_top.grid(True, alpha=0.3)

# Bottom Panels: Three 1x3 Subpanels (Cool, Warm, Hot)
for i, regime in enumerate(['Cool', 'Warm', 'Hot']):
    ax = fig_pf.add_subplot(gs_pf[1, i])
    regime_data = rq8_data_prefill[rq8_data_prefill['temp_regime'] == regime]

    if len(regime_data) > 5:
        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
            rag_subset = regime_data[regime_data['ragConfig'] == rag_config]
            if len(rag_subset) > 0:
                ax.scatter(rag_subset['prefill_cpu_util_avg'], rag_subset['prefill_cpu_freq_avg'],
                          alpha=0.7, s=45, color=props['color'], marker=props['marker'],
                          edgecolors='black', linewidths=0.5)

        slope_r, intercept_r, r_r, p_r, _ = scipy_stats.linregress(
            regime_data['prefill_cpu_util_avg'], regime_data['prefill_cpu_freq_avg'])

        x_regime = np.linspace(regime_data['prefill_cpu_util_avg'].min(),
                              regime_data['prefill_cpu_util_avg'].max(), 100)
        y_regime = slope_r * x_regime + intercept_r

        sig_str = "***" if p_r < 0.001 else ("**" if p_r < 0.01 else ("*" if p_r < 0.05 else ""))
        ax.plot(x_regime, y_regime, 'k--', linewidth=2, label=f'ρ={r_r:.3f}{sig_str}')

        vizconfig.format_axis_labels(ax, 'CPU Util. (%)', 'CPU Freq. (kHz)',
                                     f'{regime}: ρ={r_r:.2f}')
        ax.legend(loc='best', fontsize=8)
        ax.grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig_pf, OUTPUT_DIR / '08a_rq8_cpu_util_freq_coupling_prefill.png')
plt.close()
print(f"✓ Saved: 08a_rq8_cpu_util_freq_coupling_prefill.png")

# ==== DECODE VISUALIZATION ====
fig_dc = plt.figure(figsize=(16, 8))
gs_dc = fig_dc.add_gridspec(2, 3, height_ratios=[1, 1], width_ratios=[1, 1, 1])

# Top Panel (full width): Overall Coupling with Temperature Gradient
ax_top = fig_dc.add_subplot(gs_dc[0, :])

# Scatter plot with RAG shapes and thermal regime colors
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    for regime in ['Cool', 'Warm', 'Hot']:
        subset = rq8_data_decode[(rq8_data_decode['ragConfig'] == rag_config) & (rq8_data_decode['temp_regime'] == regime)]
        if len(subset) > 0:
            ax_top.scatter(subset['decode_cpu_util_avg'], subset['decode_cpu_freq_avg'],
                          alpha=0.7, s=50, color=regime_colors[regime], marker=props['marker'],
                          edgecolors='black', linewidths=0.5)

# Add legend
legend_elements = [
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Cool'],
           markersize=8, label='Cool', markeredgecolor='black'),
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Warm'],
           markersize=8, label='Warm', markeredgecolor='black'),
    Line2D([0], [0], marker='o', color='w', markerfacecolor=regime_colors['Hot'],
           markersize=8, label='Hot', markeredgecolor='black')
]

for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    legend_elements.append(
        Line2D([0], [0], marker=props['marker'], color='w', markerfacecolor='gray',
               markersize=8, label=rag_config.replace('_', ' ').title(), markeredgecolor='black')
    )

# Overall regression line
slope_dc, intercept_dc, r_value_dc, p_value_dc, std_err_dc = scipy_stats.linregress(
    rq8_data_decode['decode_cpu_util_avg'], rq8_data_decode['decode_cpu_freq_avg'])

x_line_dc = np.linspace(rq8_data_decode['decode_cpu_util_avg'].min(),
                        rq8_data_decode['decode_cpu_util_avg'].max(), 100)
y_line_dc = slope_dc * x_line_dc + intercept_dc

sig_str_dc = "***" if p_overall_dc < 0.001 else ("**" if p_overall_dc < 0.01 else ("*" if p_overall_dc < 0.05 else ""))
ax_top.plot(x_line_dc, y_line_dc, 'k--', linewidth=2.5, label=f'ρ={r_overall_dc:.3f}{sig_str_dc}')

legend_elements.append(Line2D([0], [0], color='black', linestyle='--', linewidth=2.5,
                             label=f'ρ={r_overall_dc:.3f}{sig_str_dc}'))

vizconfig.format_axis_labels(ax_top, 'CPU Utilization (%)', 'CPU Frequency (kHz)',
                             'Decode: CPU-Frequency Coupling')
ax_top.legend(handles=legend_elements, loc='best', fontsize=10, frameon=True,
             framealpha=0.9, edgecolor='gray')
ax_top.grid(True, alpha=0.3)

# Bottom Panels: Three 1x3 Subpanels (Cool, Warm, Hot)
for i, regime in enumerate(['Cool', 'Warm', 'Hot']):
    ax = fig_dc.add_subplot(gs_dc[1, i])
    regime_data = rq8_data_decode[rq8_data_decode['temp_regime'] == regime]

    if len(regime_data) > 5:
        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
            rag_subset = regime_data[regime_data['ragConfig'] == rag_config]
            if len(rag_subset) > 0:
                ax.scatter(rag_subset['decode_cpu_util_avg'], rag_subset['decode_cpu_freq_avg'],
                          alpha=0.7, s=45, color=props['color'], marker=props['marker'],
                          edgecolors='black', linewidths=0.5)

        slope_r, intercept_r, r_r, p_r, _ = scipy_stats.linregress(
            regime_data['decode_cpu_util_avg'], regime_data['decode_cpu_freq_avg'])

        x_regime = np.linspace(regime_data['decode_cpu_util_avg'].min(),
                              regime_data['decode_cpu_util_avg'].max(), 100)
        y_regime = slope_r * x_regime + intercept_r

        sig_str = "***" if p_r < 0.001 else ("**" if p_r < 0.01 else ("*" if p_r < 0.05 else ""))
        ax.plot(x_regime, y_regime, 'k--', linewidth=2, label=f'ρ={r_r:.3f}{sig_str}')

        vizconfig.format_axis_labels(ax, 'CPU Util. (%)', 'CPU Freq. (kHz)',
                                     f'{regime}: ρ={r_r:.2f}')
        ax.legend(loc='best', fontsize=8)
        ax.grid(True, alpha=0.3)

plt.tight_layout()
vizconfig.save_figure(fig_dc, OUTPUT_DIR / '08b_rq8_cpu_util_freq_coupling_decode.png')
plt.close()
print(f"✓ Saved: 08b_rq8_cpu_util_freq_coupling_decode.png")

# Save statistics for both phases
summary_rq8 = pd.DataFrame([
    {'phase': 'prefill', 'analysis': 'overall', 'correlation': r_overall_pf, 'p_value': p_overall_pf, 'n': len(rq8_data_prefill)},
    {'phase': 'decode', 'analysis': 'overall', 'correlation': r_overall_dc, 'p_value': p_overall_dc, 'n': len(rq8_data_decode)}
] + regime_stats_pf + regime_stats_dc)
summary_rq8.to_csv(OUTPUT_DIR / 'rq8_cpu_util_freq_coupling.csv', index=False)
print(f"✓ Saved: rq8_cpu_util_freq_coupling.csv")
print()

# ============================================================================
# RQ9: MEMORY BOTTLENECK ANALYSIS
# ============================================================================

print("="*80)
print("RQ9: Memory Bottleneck Analysis")
print("="*80)
print()

print("H₀: CPU frequency and memory usage correlate equally with throughput (both phases)")
print("H₁: Memory usage correlates more strongly (memory bottleneck dominates) in both phases)")
print("Note: Testing prefill and decode separately to detect phase-specific memory bottlenecks")
print()
print("Measurement note: CPU frequency is system-wide (DVFS-based), but utilization metrics are process-level only (Android constraints).")
print()

# ==== PREFILL PHASE ====
print("\n" + "="*80)
print("RQ9: Memory Bottleneck - Prefill Phase")
print("Mixed-Effects Model")
print("="*80)

model_data_prefill = df[['experimentId', 'prefill_tps', 'prefill_cpu_freq_avg', 'prefill_memory_avg', 'query_group']].dropna()

print(f"\nPrefill observations: {len(model_data_prefill)}")
print(f"Query groups: {model_data_prefill['query_group'].nunique()}")

# Univariate correlations (descriptive)
r_freq_pf, p_freq_pf = spearmanr(model_data_prefill['prefill_cpu_freq_avg'], model_data_prefill['prefill_tps'])
r_mem_pf, p_mem_pf = spearmanr(model_data_prefill['prefill_memory_avg'], model_data_prefill['prefill_tps'])

print(f"\nDescriptive Correlations with Prefill Throughput:")
print(f"  CPU Frequency: ρ = {r_freq_pf:.3f}")
print(f"  Memory Usage:  ρ = {r_mem_pf:.3f}")

# Check multicollinearity
vif_mem_prefill = check_multicollinearity(
    model_data_prefill,
    ['prefill_cpu_freq_avg', 'prefill_memory_avg']
)

# Fit mixed-effects model
model_pf = smf.mixedlm(
    'prefill_tps ~ prefill_cpu_freq_avg + prefill_memory_avg',
    data=model_data_prefill,
    groups=model_data_prefill['query_group']
).fit()

diagnostics_prefill_rq9 = print_mixed_model_diagnostics(model_pf, "Memory Bottleneck Prefill (RQ9)")
print(model_pf.summary())

beta_cpu_pf = model_pf.params['prefill_cpu_freq_avg']
p_cpu_pf = model_pf.pvalues['prefill_cpu_freq_avg']
beta_mem_pf = model_pf.params['prefill_memory_avg']
p_mem_pf = model_pf.pvalues['prefill_memory_avg']

# Extract VIF values
vif_cpu_freq_pf = vif_mem_prefill[vif_mem_prefill['Variable'] == 'prefill_cpu_freq_avg']['VIF'].iloc[0]
vif_memory_pf = vif_mem_prefill[vif_mem_prefill['Variable'] == 'prefill_memory_avg']['VIF'].iloc[0]

print(f"\nCPU frequency effect:")
print(f"  β = {beta_cpu_pf:.6f}, p = {p_cpu_pf:.4f}")
print(f"Memory usage effect:")
print(f"  β = {beta_mem_pf:.4f}, p = {p_mem_pf:.4f}")

if p_mem_pf < 0.05:
    direction = "negative" if beta_mem_pf < 0 else "positive"
    print(f"\n✓ Significant {direction} memory bottleneck effect detected (prefill)")
else:
    print(f"\n✗ No significant memory bottleneck effect (prefill)")
print()

# ==== DECODE PHASE ====
print("\n" + "="*80)
print("RQ9: Memory Bottleneck - Decode Phase")
print("Mixed-Effects Model")
print("="*80)

model_data_decode = df[['experimentId', 'decode_tps', 'decode_cpu_freq_avg', 'decode_memory_avg', 'query_group']].dropna()

print(f"\nDecode observations: {len(model_data_decode)}")
print(f"Query groups: {model_data_decode['query_group'].nunique()}")

# Univariate correlations (descriptive)
r_freq_dc, p_freq_dc = spearmanr(model_data_decode['decode_cpu_freq_avg'], model_data_decode['decode_tps'])
r_mem_dc, p_mem_dc = spearmanr(model_data_decode['decode_memory_avg'], model_data_decode['decode_tps'])

print(f"\nDescriptive Correlations with Decode Throughput:")
print(f"  CPU Frequency: ρ = {r_freq_dc:.3f}")
print(f"  Memory Usage:  ρ = {r_mem_dc:.3f}")

# Check multicollinearity
vif_mem_decode = check_multicollinearity(
    model_data_decode,
    ['decode_cpu_freq_avg', 'decode_memory_avg']
)

# Fit mixed-effects model
model_dc = smf.mixedlm(
    'decode_tps ~ decode_cpu_freq_avg + decode_memory_avg',
    data=model_data_decode,
    groups=model_data_decode['query_group']
).fit()

diagnostics_decode_rq9 = print_mixed_model_diagnostics(model_dc, "Memory Bottleneck Decode (RQ9)")
print(model_dc.summary())

beta_cpu_dc = model_dc.params['decode_cpu_freq_avg']
p_cpu_dc = model_dc.pvalues['decode_cpu_freq_avg']
beta_mem_dc = model_dc.params['decode_memory_avg']
p_mem_dc = model_dc.pvalues['decode_memory_avg']

# Extract VIF values
vif_cpu_freq_dc = vif_mem_decode[vif_mem_decode['Variable'] == 'decode_cpu_freq_avg']['VIF'].iloc[0]
vif_memory_dc = vif_mem_decode[vif_mem_decode['Variable'] == 'decode_memory_avg']['VIF'].iloc[0]

print(f"\nCPU frequency effect:")
print(f"  β = {beta_cpu_dc:.6f}, p = {p_cpu_dc:.4f}")
print(f"Memory usage effect:")
print(f"  β = {beta_mem_dc:.4f}, p = {p_mem_dc:.4f}")

if p_mem_dc < 0.05:
    direction = "negative" if beta_mem_dc < 0 else "positive"
    print(f"\n✓ Significant {direction} memory bottleneck effect detected (decode)")
else:
    print(f"\n✗ No significant memory bottleneck effect (decode)")
print()

# ==== VISUALIZATION: Separate 2x1 Plots for Prefill and Decode ====

# Add ragConfig if not present
if 'ragConfig' not in model_data_prefill.columns:
    model_data_prefill = model_data_prefill.merge(df[['experimentId', 'ragConfig']],
                                                  on='experimentId', how='left')
if 'ragConfig' not in model_data_decode.columns:
    model_data_decode = model_data_decode.merge(df[['experimentId', 'ragConfig']],
                                                on='experimentId', how='left')

# ==== PREFILL PLOT (2x1 stacked) - Axes swapped: throughput on x ====
fig, axes = plt.subplots(2, 1, figsize=vizconfig.FIGSIZE_DOUBLE)

# Top: Prefill CPU Frequency
ax = axes[0]
rq10_pf_cpu_x = []
rq10_pf_cpu_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = model_data_prefill[model_data_prefill['ragConfig'] == rag_config]
    ax.scatter(rag_data['prefill_tps'], rag_data['prefill_cpu_freq_avg'],
              alpha=0.7, s=45, color=props['color'], marker=props['marker'],
              edgecolors='black', linewidths=0.5,
              label=rag_config.replace('_', ' ').title())
    rq10_pf_cpu_x.append(rag_data['prefill_tps'].values)
    rq10_pf_cpu_y.append(rag_data['prefill_cpu_freq_avg'].values)

# Overall regression line
z = np.polyfit(model_data_prefill['prefill_tps'], model_data_prefill['prefill_cpu_freq_avg'], 1)
p = np.poly1d(z)
x_line = np.linspace(model_data_prefill['prefill_tps'].min(),
                    model_data_prefill['prefill_tps'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'ρ={r_freq_pf:.3f}')
vizconfig.format_axis_labels(ax, 'Throughput (tokens/s)', 'CPU Frequency (kHz)',
                             'Prefill: Throughput-CPU')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')
ax.grid(True, alpha=0.3)

# Bottom: Prefill Memory
ax = axes[1]
rq10_pf_mem_x = []
rq10_pf_mem_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'prefill')
    rag_data = model_data_prefill[model_data_prefill['ragConfig'] == rag_config]
    ax.scatter(rag_data['prefill_tps'], rag_data['prefill_memory_avg'],
              alpha=0.7, s=45, color=props['color'], marker=props['marker'],
              edgecolors='black', linewidths=0.5,
              label=rag_config.replace('_', ' ').title())
    rq10_pf_mem_x.append(rag_data['prefill_tps'].values)
    rq10_pf_mem_y.append(rag_data['prefill_memory_avg'].values)

# Overall regression line
z = np.polyfit(model_data_prefill['prefill_tps'], model_data_prefill['prefill_memory_avg'], 1)
p = np.poly1d(z)
x_line = np.linspace(model_data_prefill['prefill_tps'].min(),
                    model_data_prefill['prefill_tps'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'ρ={r_mem_pf:.3f}')
vizconfig.format_axis_labels(ax, 'Throughput (tokens/s)', 'Memory Usage (MB)',
                             'Prefill: Throughput-Memory')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')
ax.grid(True, alpha=0.3)

vizconfig.save_figure(fig, OUTPUT_DIR / '09a_rq9_memory_bottleneck_prefill.png')
plt.close()
print(f"✓ Saved: 09a_rq9_memory_bottleneck_prefill.png")

# ==== DECODE PLOT (2x1 stacked) - Axes swapped: throughput on x ====
fig, axes = plt.subplots(2, 1, figsize=vizconfig.FIGSIZE_DOUBLE)

# Top: Decode CPU Frequency
ax = axes[0]
rq10_dc_cpu_x = []
rq10_dc_cpu_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = model_data_decode[model_data_decode['ragConfig'] == rag_config]
    ax.scatter(rag_data['decode_tps'], rag_data['decode_cpu_freq_avg'],
              alpha=0.7, s=45, facecolors='none', marker=props['marker'],
              edgecolors=props['color'], linewidths=1.5,
              label=rag_config.replace('_', ' ').title())
    rq10_dc_cpu_x.append(rag_data['decode_tps'].values)
    rq10_dc_cpu_y.append(rag_data['decode_cpu_freq_avg'].values)

# Overall regression line
z = np.polyfit(model_data_decode['decode_tps'], model_data_decode['decode_cpu_freq_avg'], 1)
p = np.poly1d(z)
x_line = np.linspace(model_data_decode['decode_tps'].min(),
                    model_data_decode['decode_tps'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'ρ={r_freq_dc:.3f}')
vizconfig.format_axis_labels(ax, 'Throughput (tokens/s)', 'CPU Frequency (kHz)',
                             'Decode: Throughput-CPU')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')
ax.grid(True, alpha=0.3)

# Bottom: Decode Memory
ax = axes[1]
rq10_dc_mem_x = []
rq10_dc_mem_y = []
for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    props = vizconfig.get_rag_props(MODEL_NAME, rag_config, 'decode')
    rag_data = model_data_decode[model_data_decode['ragConfig'] == rag_config]
    ax.scatter(rag_data['decode_tps'], rag_data['decode_memory_avg'],
              alpha=0.7, s=45, facecolors='none', marker=props['marker'],
              edgecolors=props['color'], linewidths=1.5,
              label=rag_config.replace('_', ' ').title())
    rq10_dc_mem_x.append(rag_data['decode_tps'].values)
    rq10_dc_mem_y.append(rag_data['decode_memory_avg'].values)

# Overall regression line
z = np.polyfit(model_data_decode['decode_tps'], model_data_decode['decode_memory_avg'], 1)
p = np.poly1d(z)
x_line = np.linspace(model_data_decode['decode_tps'].min(),
                    model_data_decode['decode_tps'].max(), 100)
ax.plot(x_line, p(x_line), "k--", linewidth=2, label=f'ρ={r_mem_dc:.3f}')
vizconfig.format_axis_labels(ax, 'Throughput (tokens/s)', 'Memory Usage (MB)',
                             'Decode: Throughput-Memory')
# Manual legend placement outside plot area
ax.legend(fontsize=9, framealpha=0.9, edgecolor='black', fancybox=False,
         bbox_to_anchor=(1, 0.5), loc='center left')
ax.grid(True, alpha=0.3)

vizconfig.save_figure(fig, OUTPUT_DIR / '09b_rq9_memory_bottleneck_decode.png')
plt.close()
print(f"✓ Saved: 09b_rq9_memory_bottleneck_decode.png")

# Save regression results for both phases
summary_rq9 = pd.DataFrame([
    {
        'phase': 'prefill',
        'predictor': 'CPU_Frequency',
        'correlation': r_freq_pf,
        'p_value': p_freq_pf,
        'coefficient': model_pf.params['prefill_cpu_freq_avg'],
        't_value': model_pf.tvalues['prefill_cpu_freq_avg'],
        'random_effect_var': diagnostics_prefill_rq9['random_effects_var'],
        'icc': diagnostics_prefill_rq9['icc'],
        'vif': vif_cpu_freq_pf
    },
    {
        'phase': 'prefill',
        'predictor': 'Memory_Usage',
        'correlation': r_mem_pf,
        'p_value': p_mem_pf,
        'coefficient': model_pf.params['prefill_memory_avg'],
        't_value': model_pf.tvalues['prefill_memory_avg'],
        'random_effect_var': diagnostics_prefill_rq9['random_effects_var'],
        'icc': diagnostics_prefill_rq9['icc'],
        'vif': vif_memory_pf
    },
    {
        'phase': 'decode',
        'predictor': 'CPU_Frequency',
        'correlation': r_freq_dc,
        'p_value': p_freq_dc,
        'coefficient': model_dc.params['decode_cpu_freq_avg'],
        't_value': model_dc.tvalues['decode_cpu_freq_avg'],
        'random_effect_var': diagnostics_decode_rq9['random_effects_var'],
        'icc': diagnostics_decode_rq9['icc'],
        'vif': vif_cpu_freq_dc
    },
    {
        'phase': 'decode',
        'predictor': 'Memory_Usage',
        'correlation': r_mem_dc,
        'p_value': p_mem_dc,
        'coefficient': model_dc.params['decode_memory_avg'],
        't_value': model_dc.tvalues['decode_memory_avg'],
        'random_effect_var': diagnostics_decode_rq9['random_effects_var'],
        'icc': diagnostics_decode_rq9['icc'],
        'vif': vif_memory_dc
    }
])
summary_rq9.to_csv(OUTPUT_DIR / 'rq9_memory_bottleneck.csv', index=False)
print(f"✓ Saved: rq9_memory_bottleneck.csv")
print()

print("="*80)
print("Analysis Complete!")
print("="*80)
print(f"✓ All results saved to: {OUTPUT_DIR}")
print()
print("Generated files:")
print("  - rq1_mixed_effects_results.csv")
print("  - rq2_cpu_throughput.csv")
print("  - rq3_interaction_test.csv")
print("  - rq3_power_asymmetry.csv")
print("  - rq4_context_scaling_prefill.csv + rq4_context_scaling_decode.csv")
print("  - rq5_rag_descriptive.csv")
print("  - rq6_decode_stability.csv")
print("  - rq7_memory_temperature_correlation.csv")
print("  - rq8_cpu_util_freq_coupling.csv")
print("  - rq9_memory_bottleneck.csv")
print()
print("Generated visualizations:")
print("  Primary:")
print("    - 01_rq1_temporal_mediation.png (4-panel mediation analysis)")
print("    - 01_rq1_mediation_pathway_prefill.png + 01_rq1_mediation_pathway_decode.png (pathway visualizations)")
print("    - 02_rq2_cpu_throughput_prefill.png + 02_rq2_cpu_throughput_decode.png (with temperature overlay)")
print("    - 03_rq3_power_asymmetry.png")
print("    - 04a_rq4_context_prefill.png + 04b_rq4_context_decode.png")
print("    - 05_rq5_rag_descriptive.png")
print("    - 06_rq6_decode_stability.png")
print("    - 07_rq7_memory_temperature.png")
print("    - 08a_rq8_cpu_util_freq_coupling_prefill.png + 08b_rq8_cpu_util_freq_coupling_decode.png")
print("    - 09a_rq9_memory_bottleneck_prefill.png + 09b_rq9_memory_bottleneck_decode.png")
print("  Supplementary (interaction overlay):")
print("    - 07_rq7_memory_throughput_with_temp_prefill.png + 07_rq7_memory_throughput_with_temp_decode.png")
print()
print("Next step: Write ANALYSIS_REPORT.md with complete statistical reporting (9 RQs total)")
print()
