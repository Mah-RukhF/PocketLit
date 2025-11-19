#!/usr/bin/env python3
"""
Tier 1 Exploratory Analysis: Qwen2.5-0.5B-Instruct Performance Dataset
=======================================================================

This script performs hypothesis-generating exploratory analysis on the Qwen2.5-0.5B-Instruct
performance experiment dataset following the data exploration skill methodology.

Focus Areas:
1. System Coupling Analysis (workload vs response)
2. Phase Transition Dynamics (prefill → decode transitions)
3. Multi-Metric Correlation Analysis
4. Temporal Dynamics Within Operations
5. Granularity Effects (within-group variance)
6. Sequential & Temporal Patterns
7. Outlier & Anomaly Investigation

Dataset: performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json
Schema Version: 6.0.0 (merged file with all RAG configs)
"""

import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from scipy import stats
from scipy.stats import pearsonr, spearmanr
import warnings

warnings.filterwarnings('ignore')

# Configuration
DATASET_PATH = Path("/Users/bbaa/Documents/GitHub/GoLLM/experiment_data/performance/merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json")
OUTPUT_DIR = Path("/Users/bbaa/Documents/GitHub/GoLLM/exploration/performance/qwen/outputs")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Set plotting style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (12, 8)
plt.rcParams['font.size'] = 10


def load_dataset():
    """Load and prepare the dataset for analysis."""
    print("📊 Loading dataset...")
    with open(DATASET_PATH, 'r') as f:
        data = json.load(f)

    print(f"✓ Loaded {len(data['inferences'])} inferences")
    print(f"  Session: {data['metadata']['sessionId']}")
    print(f"  Schema: {data['metadata']['schemaVersion']}")
    print(f"  RAG Configs: {data['metadata']['ragConfigurationsIncluded']}")

    return data


def extract_inference_metrics(inferences):
    """
    Extract key metrics from inference records into flat structure.

    Returns DataFrame with one row per inference containing:
    - Experiment identifiers (experimentId, model, ragConfig)
    - Context information (actualContextLength)
    - Performance metrics (totalDuration, tokenCount, throughput)
    - Phase-specific metrics (prefill/decode duration, throughput)
    - System metrics (aggregated from readings)
    """
    print("\n📊 Extracting inference-level metrics...")

    records = []
    for inf in inferences:
        # Basic identifiers
        record = {
            'experimentId': inf['experimentId'],
            'model': inf['model'],
            'ragConfig': inf['ragConfig'],
            'actualContextLength': inf['actualContextLength'],
            'startTime': inf['startTime'],
            'endTime': inf['endTime'],
            'totalDuration': inf['totalDuration'],
            'tokenCount': inf.get('tokenCount', 0),
        }

        # Prefill phase metrics
        prefill = inf['phases']['prefill']
        record['prefill_duration'] = prefill['duration']
        record['prefill_tokens'] = prefill['tokenCount']
        record['prefill_tps'] = prefill['tokensPerSecond']
        record['prefill_reading_count'] = len(prefill.get('readings', []))

        # Decode phase metrics
        decode = inf['phases']['decode']
        record['decode_duration'] = decode['duration']
        record['decode_tokens'] = decode['tokenCount']
        record['decode_tps'] = decode['tokensPerSecond']
        record['decode_reading_count'] = len(decode.get('readings', []))

        # Aggregate system metrics from prefill readings
        if prefill.get('readings'):
            prefill_readings = prefill['readings']
            cpu_vals = [r['cpu'] for r in prefill_readings if 'cpu' in r and r['cpu'] is not None]
            record['prefill_avg_cpu'] = np.mean(cpu_vals) if cpu_vals else None

            mem_process = [r['memory']['process'] for r in prefill_readings if 'memory' in r and r['memory'] and r['memory'].get('process') is not None]
            record['prefill_avg_memory_process'] = np.mean(mem_process) if mem_process else None

            mem_system = [r['memory']['system'] for r in prefill_readings if 'memory' in r and r['memory'] and r['memory'].get('system') is not None]
            record['prefill_avg_memory_system'] = np.mean(mem_system) if mem_system else None

            # Battery metrics during prefill
            battery_data = [r['battery'] for r in prefill_readings if 'battery' in r and r['battery']]
            if battery_data:
                record['prefill_avg_battery_current'] = np.mean([b['currentDraw'] for b in battery_data])
                record['prefill_avg_battery_voltage'] = np.mean([b['voltage'] for b in battery_data])
                record['prefill_avg_battery_temp'] = np.mean([b['temperature'] for b in battery_data])
                # Calculate average power (W) = (current_uA * voltage_uV) / 1e12
                record['prefill_avg_power'] = np.mean([
                    (b['currentDraw'] * b['voltage']) / 1e12
                    for b in battery_data
                ])

            # DVFS metrics during prefill
            dvfs_data = [r['dvfs'] for r in prefill_readings if 'dvfs' in r and r['dvfs']]
            if dvfs_data:
                # Average frequency across all cores for each reading
                avg_freqs = [np.mean(d['frequenciesKhz']) for d in dvfs_data if d.get('frequenciesKhz')]
                if avg_freqs:
                    record['prefill_avg_freq_khz'] = np.mean(avg_freqs)
                    record['prefill_max_freq_khz'] = np.max(avg_freqs)
                    record['prefill_freq_variance'] = np.var(avg_freqs)

        # Aggregate system metrics from decode readings
        if decode.get('readings'):
            decode_readings = decode['readings']
            cpu_vals = [r['cpu'] for r in decode_readings if 'cpu' in r and r['cpu'] is not None]
            record['decode_avg_cpu'] = np.mean(cpu_vals) if cpu_vals else None

            mem_process = [r['memory']['process'] for r in decode_readings if 'memory' in r and r['memory'] and r['memory'].get('process') is not None]
            record['decode_avg_memory_process'] = np.mean(mem_process) if mem_process else None

            mem_system = [r['memory']['system'] for r in decode_readings if 'memory' in r and r['memory'] and r['memory'].get('system') is not None]
            record['decode_avg_memory_system'] = np.mean(mem_system) if mem_system else None

            # Battery metrics during decode
            battery_data = [r['battery'] for r in decode_readings if 'battery' in r and r['battery']]
            if battery_data:
                record['decode_avg_battery_current'] = np.mean([b['currentDraw'] for b in battery_data])
                record['decode_avg_battery_voltage'] = np.mean([b['voltage'] for b in battery_data])
                record['decode_avg_battery_temp'] = np.mean([b['temperature'] for b in battery_data])
                record['decode_avg_power'] = np.mean([
                    (b['currentDraw'] * b['voltage']) / 1e12
                    for b in battery_data
                ])

            # DVFS metrics during decode
            dvfs_data = [r['dvfs'] for r in decode_readings if 'dvfs' in r and r['dvfs']]
            if dvfs_data:
                avg_freqs = [np.mean(d['frequenciesKhz']) for d in dvfs_data if d.get('frequenciesKhz')]
                if avg_freqs:
                    record['decode_avg_freq_khz'] = np.mean(avg_freqs)
                    record['decode_max_freq_khz'] = np.max(avg_freqs)
                    record['decode_freq_variance'] = np.var(avg_freqs)

        records.append(record)

    df = pd.DataFrame(records)
    print(f"✓ Extracted {len(df)} inference records with {len(df.columns)} metrics")
    return df


def extract_reading_level_metrics(inferences):
    """
    Extract per-reading metrics for fine-grained temporal analysis.

    Returns DataFrame with one row per reading (prefill or decode).
    """
    print("\n📊 Extracting reading-level metrics for temporal analysis...")

    records = []
    for inf in inferences:
        exp_id = inf['experimentId']
        rag_config = inf['ragConfig']
        context_len = inf['actualContextLength']

        # Process prefill readings
        if inf['phases']['prefill'].get('readings'):
            for idx, reading in enumerate(inf['phases']['prefill']['readings']):
                record = {
                    'experimentId': exp_id,
                    'ragConfig': rag_config,
                    'contextLength': context_len,
                    'phase': 'prefill',
                    'reading_index': idx,
                    'timestamp': reading.get('timestamp'),
                    'cpu': reading.get('cpu'),
                    'memory_process': reading.get('memory', {}).get('process'),
                    'memory_system': reading.get('memory', {}).get('system'),
                }

                # Battery metrics
                if reading.get('battery'):
                    battery = reading['battery']
                    record['battery_current'] = battery.get('currentDraw')
                    record['battery_voltage'] = battery.get('voltage')
                    record['battery_temp'] = battery.get('temperature')
                    record['battery_level'] = battery.get('level')
                    # Calculate power
                    if battery.get('currentDraw') and battery.get('voltage'):
                        record['power_watts'] = (battery['currentDraw'] * battery['voltage']) / 1e12

                # DVFS metrics
                if reading.get('dvfs') and reading['dvfs'].get('frequenciesKhz'):
                    freqs = reading['dvfs']['frequenciesKhz']
                    record['avg_freq_khz'] = np.mean(freqs)
                    record['max_freq_khz'] = np.max(freqs)
                    record['min_freq_khz'] = np.min(freqs)
                    record['freq_std'] = np.std(freqs)

                records.append(record)

        # Process decode readings
        if inf['phases']['decode'].get('readings'):
            for idx, reading in enumerate(inf['phases']['decode']['readings']):
                record = {
                    'experimentId': exp_id,
                    'ragConfig': rag_config,
                    'contextLength': context_len,
                    'phase': 'decode',
                    'reading_index': idx,
                    'timestamp': reading.get('timestamp'),
                    'cpu': reading.get('cpu'),
                    'memory_process': reading.get('memory', {}).get('process'),
                    'memory_system': reading.get('memory', {}).get('system'),
                }

                # Battery metrics
                if reading.get('battery'):
                    battery = reading['battery']
                    record['battery_current'] = battery.get('currentDraw')
                    record['battery_voltage'] = battery.get('voltage')
                    record['battery_temp'] = battery.get('temperature')
                    record['battery_level'] = battery.get('level')
                    if battery.get('currentDraw') and battery.get('voltage'):
                        record['power_watts'] = (battery['currentDraw'] * battery['voltage']) / 1e12

                # DVFS metrics
                if reading.get('dvfs') and reading['dvfs'].get('frequenciesKhz'):
                    freqs = reading['dvfs']['frequenciesKhz']
                    record['avg_freq_khz'] = np.mean(freqs)
                    record['max_freq_khz'] = np.max(freqs)
                    record['min_freq_khz'] = np.min(freqs)
                    record['freq_std'] = np.std(freqs)

                records.append(record)

    df = pd.DataFrame(records)
    print(f"✓ Extracted {len(df)} readings ({len(df[df['phase']=='prefill'])} prefill, {len(df[df['phase']=='decode'])} decode)")
    return df


# ============================================================================
# INVESTIGATION AREA 1: System Coupling Analysis
# ============================================================================

def analyze_system_coupling(df_inf, df_readings):
    """
    Investigate coupling between workload intensity and system response.

    Key questions:
    - Does high CPU utilization correspond to high CPU frequency?
    - Does workload intensity (tokens/sec) correlate with system response (power, frequency)?
    - Are there signs of throttling or inefficiency?
    """
    print("\n" + "="*80)
    print("INVESTIGATION 1: System Coupling Analysis")
    print("="*80)

    # 1.1: CPU Utilization vs CPU Frequency by Phase
    print("\n[1.1] Analyzing CPU utilization vs frequency coupling...")

    fig, axes = plt.subplots(1, 2, figsize=(14, 6))

    # Prefill phase
    prefill_data = df_readings[df_readings['phase'] == 'prefill'].dropna(subset=['cpu', 'avg_freq_khz'])
    if len(prefill_data) > 0:
        axes[0].scatter(prefill_data['cpu'], prefill_data['avg_freq_khz'],
                       alpha=0.3, c=prefill_data['contextLength'], cmap='viridis')
        axes[0].set_xlabel('CPU Utilization (%)')
        axes[0].set_ylabel('Average CPU Frequency (kHz)')
        axes[0].set_title('Prefill Phase: CPU Utilization vs Frequency')
        cbar0 = plt.colorbar(axes[0].collections[0], ax=axes[0])
        cbar0.set_label('Context Length (tokens)')

        # Calculate correlation
        corr_prefill, p_prefill = pearsonr(prefill_data['cpu'], prefill_data['avg_freq_khz'])
        axes[0].text(0.05, 0.95, f'r = {corr_prefill:.3f}\np = {p_prefill:.2e}',
                    transform=axes[0].transAxes, verticalalignment='top',
                    bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

    # Decode phase
    decode_data = df_readings[df_readings['phase'] == 'decode'].dropna(subset=['cpu', 'avg_freq_khz'])
    if len(decode_data) > 0:
        axes[1].scatter(decode_data['cpu'], decode_data['avg_freq_khz'],
                       alpha=0.3, c=decode_data['contextLength'], cmap='viridis')
        axes[1].set_xlabel('CPU Utilization (%)')
        axes[1].set_ylabel('Average CPU Frequency (kHz)')
        axes[1].set_title('Decode Phase: CPU Utilization vs Frequency')
        cbar1 = plt.colorbar(axes[1].collections[0], ax=axes[1])
        cbar1.set_label('Context Length (tokens)')

        # Calculate correlation
        corr_decode, p_decode = pearsonr(decode_data['cpu'], decode_data['avg_freq_khz'])
        axes[1].text(0.05, 0.95, f'r = {corr_decode:.3f}\np = {p_decode:.2e}',
                    transform=axes[1].transAxes, verticalalignment='top',
                    bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'coupling_cpu_util_vs_freq.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: coupling_cpu_util_vs_freq.png")

    # Export statistics
    coupling_stats = {
        'prefill_correlation': corr_prefill if len(prefill_data) > 0 else None,
        'prefill_p_value': p_prefill if len(prefill_data) > 0 else None,
        'prefill_sample_size': len(prefill_data),
        'decode_correlation': corr_decode if len(decode_data) > 0 else None,
        'decode_p_value': p_decode if len(decode_data) > 0 else None,
        'decode_sample_size': len(decode_data),
    }
    pd.DataFrame([coupling_stats]).to_csv(OUTPUT_DIR / 'coupling_cpu_stats.csv', index=False)

    # 1.2: Throughput vs Power Consumption
    print("\n[1.2] Analyzing throughput vs power coupling...")

    fig, axes = plt.subplots(1, 2, figsize=(14, 6))

    # Prefill throughput vs power
    prefill_inf = df_inf.dropna(subset=['prefill_tps', 'prefill_avg_power'])
    if len(prefill_inf) > 0:
        scatter = axes[0].scatter(prefill_inf['prefill_tps'], prefill_inf['prefill_avg_power'],
                                 c=prefill_inf['actualContextLength'], cmap='viridis', alpha=0.6)
        axes[0].set_xlabel('Prefill Throughput (tokens/sec)')
        axes[0].set_ylabel('Average Power (W)')
        axes[0].set_title('Prefill: Throughput vs Power')
        plt.colorbar(scatter, ax=axes[0], label='Context Length (tokens)')

        corr, p = pearsonr(prefill_inf['prefill_tps'], prefill_inf['prefill_avg_power'])
        axes[0].text(0.05, 0.95, f'r = {corr:.3f}\np = {p:.2e}',
                    transform=axes[0].transAxes, verticalalignment='top',
                    bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

    # Decode throughput vs power
    decode_inf = df_inf.dropna(subset=['decode_tps', 'decode_avg_power'])
    if len(decode_inf) > 0:
        scatter = axes[1].scatter(decode_inf['decode_tps'], decode_inf['decode_avg_power'],
                                 c=decode_inf['actualContextLength'], cmap='viridis', alpha=0.6)
        axes[1].set_xlabel('Decode Throughput (tokens/sec)')
        axes[1].set_ylabel('Average Power (W)')
        axes[1].set_title('Decode: Throughput vs Power')
        plt.colorbar(scatter, ax=axes[1], label='Context Length (tokens)')

        corr, p = pearsonr(decode_inf['decode_tps'], decode_inf['decode_avg_power'])
        axes[1].text(0.05, 0.95, f'r = {corr:.3f}\np = {p:.2e}',
                    transform=axes[1].transAxes, verticalalignment='top',
                    bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'coupling_throughput_vs_power.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: coupling_throughput_vs_power.png")


# ============================================================================
# INVESTIGATION AREA 2: Phase Transition Dynamics
# ============================================================================

def analyze_phase_transitions(inferences):
    """
    Investigate system behavior at prefill → decode boundaries.

    Key questions:
    - How quickly does the system adapt to workload changes?
    - Are there power/frequency spikes or dips at transitions?
    - Do metrics lag or respond immediately?
    """
    print("\n" + "="*80)
    print("INVESTIGATION 2: Phase Transition Dynamics")
    print("="*80)

    # Extract transition windows (last 2 prefill readings + first 2 decode readings)
    print("\n[2.1] Extracting phase transition windows...")

    transition_records = []
    for inf in inferences:
        exp_id = inf['experimentId']
        rag_config = inf['ragConfig']

        prefill_readings = inf['phases']['prefill'].get('readings', [])
        decode_readings = inf['phases']['decode'].get('readings', [])

        if len(prefill_readings) >= 2 and len(decode_readings) >= 2:
            # Last 2 prefill readings
            for idx, reading in enumerate(prefill_readings[-2:]):
                transition_records.append({
                    'experimentId': exp_id,
                    'ragConfig': rag_config,
                    'position': f'prefill_{idx-2}',
                    'relative_time': idx - 2,
                    'power': (reading.get('battery', {}).get('currentDraw', 0) *
                             reading.get('battery', {}).get('voltage', 0)) / 1e12 if reading.get('battery') else None,
                    'cpu': reading.get('cpu'),
                    'avg_freq': np.mean(reading.get('dvfs', {}).get('frequenciesKhz', [])) if reading.get('dvfs') else None,
                    'memory_process': reading.get('memory', {}).get('process'),
                })

            # First 2 decode readings
            for idx, reading in enumerate(decode_readings[:2]):
                transition_records.append({
                    'experimentId': exp_id,
                    'ragConfig': rag_config,
                    'position': f'decode_{idx}',
                    'relative_time': idx,
                    'power': (reading.get('battery', {}).get('currentDraw', 0) *
                             reading.get('battery', {}).get('voltage', 0)) / 1e12 if reading.get('battery') else None,
                    'cpu': reading.get('cpu'),
                    'avg_freq': np.mean(reading.get('dvfs', {}).get('frequenciesKhz', [])) if reading.get('dvfs') else None,
                    'memory_process': reading.get('memory', {}).get('process'),
                })

    df_transitions = pd.DataFrame(transition_records)
    print(f"✓ Extracted {len(df_transitions)} transition readings from {len(df_transitions['experimentId'].unique())} inferences")

    # Plot transition dynamics
    print("\n[2.2] Visualizing transition dynamics...")

    metrics = ['power', 'cpu', 'avg_freq', 'memory_process']
    metric_labels = ['Power (W)', 'CPU Utilization (%)', 'Avg CPU Freq (kHz)', 'Process Memory (MB)']

    fig, axes = plt.subplots(2, 2, figsize=(14, 10))
    axes = axes.flatten()

    for idx, (metric, label) in enumerate(zip(metrics, metric_labels)):
        data = df_transitions.dropna(subset=[metric])
        if len(data) > 0:
            # Group by position and calculate statistics
            grouped = data.groupby('position')[metric].agg(['mean', 'std', 'count'])
            positions = ['prefill_-2', 'prefill_-1', 'decode_0', 'decode_1']
            x_vals = [-2, -1, 0, 1]

            means = [grouped.loc[pos, 'mean'] if pos in grouped.index else None for pos in positions]
            stds = [grouped.loc[pos, 'std'] if pos in grouped.index else None for pos in positions]

            axes[idx].plot(x_vals, means, marker='o', linewidth=2, markersize=8)
            axes[idx].fill_between(x_vals,
                                   [m - s if m and s else m for m, s in zip(means, stds)],
                                   [m + s if m and s else m for m, s in zip(means, stds)],
                                   alpha=0.3)
            axes[idx].axvline(x=-0.5, color='red', linestyle='--', alpha=0.5, label='Phase Boundary')
            axes[idx].set_xlabel('Relative Position to Transition')
            axes[idx].set_ylabel(label)
            axes[idx].set_title(f'{label} Across Phase Transition')
            axes[idx].legend()
            axes[idx].grid(True, alpha=0.3)

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'phase_transition_dynamics.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: phase_transition_dynamics.png")

    # Export transition statistics
    df_transitions.to_csv(OUTPUT_DIR / 'phase_transition_data.csv', index=False)
    print(f"✓ Saved: phase_transition_data.csv")


# ============================================================================
# INVESTIGATION AREA 3: Multi-Metric Correlation Analysis
# ============================================================================

def analyze_correlations(df_inf):
    """
    Compute correlation matrices to identify expected and unexpected relationships.

    Separate analysis for prefill and decode phases.
    """
    print("\n" + "="*80)
    print("INVESTIGATION 3: Multi-Metric Correlation Analysis")
    print("="*80)

    # Select metrics for correlation analysis
    prefill_metrics = [
        'actualContextLength', 'prefill_duration', 'prefill_tps',
        'prefill_avg_cpu', 'prefill_avg_memory_process', 'prefill_avg_power',
        'prefill_avg_freq_khz', 'prefill_avg_battery_temp'
    ]

    decode_metrics = [
        'actualContextLength', 'decode_duration', 'decode_tps',
        'decode_avg_cpu', 'decode_avg_memory_process', 'decode_avg_power',
        'decode_avg_freq_khz', 'decode_avg_battery_temp'
    ]

    # Prefill correlation matrix
    print("\n[3.1] Computing prefill phase correlations...")
    prefill_data = df_inf[prefill_metrics].dropna()

    if len(prefill_data) > 0:
        corr_prefill = prefill_data.corr(method='pearson')

        plt.figure(figsize=(12, 10))
        sns.heatmap(corr_prefill, annot=True, fmt='.2f', cmap='coolwarm', center=0,
                   square=True, linewidths=1, cbar_kws={"shrink": 0.8})
        plt.title('Prefill Phase: Pearson Correlation Matrix', fontsize=14, pad=20)
        plt.tight_layout()
        plt.savefig(OUTPUT_DIR / 'correlation_matrix_prefill.png', dpi=300, bbox_inches='tight')
        plt.close()
        print(f"✓ Saved: correlation_matrix_prefill.png")

        # Export correlation matrix
        corr_prefill.to_csv(OUTPUT_DIR / 'correlation_matrix_prefill.csv')

    # Decode correlation matrix
    print("\n[3.2] Computing decode phase correlations...")
    decode_data = df_inf[decode_metrics].dropna()

    if len(decode_data) > 0:
        corr_decode = decode_data.corr(method='pearson')

        plt.figure(figsize=(12, 10))
        sns.heatmap(corr_decode, annot=True, fmt='.2f', cmap='coolwarm', center=0,
                   square=True, linewidths=1, cbar_kws={"shrink": 0.8})
        plt.title('Decode Phase: Pearson Correlation Matrix', fontsize=14, pad=20)
        plt.tight_layout()
        plt.savefig(OUTPUT_DIR / 'correlation_matrix_decode.png', dpi=300, bbox_inches='tight')
        plt.close()
        print(f"✓ Saved: correlation_matrix_decode.png")

        # Export correlation matrix
        corr_decode.to_csv(OUTPUT_DIR / 'correlation_matrix_decode.csv')

    # Identify strongest correlations
    print("\n[3.3] Identifying strongest correlations...")

    def get_top_correlations(corr_matrix, n=10):
        """Extract top N correlations excluding diagonal."""
        corr_pairs = []
        for i in range(len(corr_matrix.columns)):
            for j in range(i+1, len(corr_matrix.columns)):
                corr_pairs.append({
                    'metric1': corr_matrix.columns[i],
                    'metric2': corr_matrix.columns[j],
                    'correlation': corr_matrix.iloc[i, j]
                })
        return pd.DataFrame(corr_pairs).sort_values('correlation', key=abs, ascending=False).head(n)

    if len(prefill_data) > 0:
        top_prefill = get_top_correlations(corr_prefill)
        top_prefill.to_csv(OUTPUT_DIR / 'top_correlations_prefill.csv', index=False)
        print(f"✓ Saved: top_correlations_prefill.csv")

    if len(decode_data) > 0:
        top_decode = get_top_correlations(corr_decode)
        top_decode.to_csv(OUTPUT_DIR / 'top_correlations_decode.csv', index=False)
        print(f"✓ Saved: top_correlations_decode.csv")


# ============================================================================
# INVESTIGATION AREA 4: Temporal Dynamics Within Operations
# ============================================================================

def analyze_temporal_dynamics(df_inf):
    """
    Investigate performance consistency and degradation patterns over time.

    Key questions:
    - Do early inferences differ from late ones (warm-up effects)?
    - Is there performance degradation over time (thermal buildup)?
    - How consistent is performance within each RAG configuration?
    """
    print("\n" + "="*80)
    print("INVESTIGATION 4: Temporal Dynamics Within Operations")
    print("="*80)

    # Add sequential position for each RAG config
    df_inf['sequence_position'] = df_inf.groupby('ragConfig').cumcount()

    # 4.1: Performance over time by RAG config
    print("\n[4.1] Analyzing performance progression over experiment...")

    fig, axes = plt.subplots(2, 2, figsize=(14, 10))

    metrics = ['prefill_duration', 'decode_duration', 'prefill_tps', 'decode_tps']
    titles = ['Prefill Duration Over Time', 'Decode Duration Over Time',
             'Prefill Throughput Over Time', 'Decode Throughput Over Time']
    ylabels = ['Duration (ms)', 'Duration (ms)', 'Tokens/sec', 'Tokens/sec']

    for idx, (metric, title, ylabel) in enumerate(zip(metrics, titles, ylabels)):
        ax = axes[idx // 2, idx % 2]

        for rag_config in df_inf['ragConfig'].unique():
            subset = df_inf[df_inf['ragConfig'] == rag_config].sort_values('sequence_position')
            ax.scatter(subset['sequence_position'], subset[metric],
                      label=rag_config, alpha=0.6, s=20)

            # Add trend line
            z = np.polyfit(subset['sequence_position'], subset[metric], 1)
            p = np.poly1d(z)
            ax.plot(subset['sequence_position'], p(subset['sequence_position']),
                   linestyle='--', alpha=0.5)

        ax.set_xlabel('Sequence Position (within RAG config)')
        ax.set_ylabel(ylabel)
        ax.set_title(title)
        ax.legend()
        ax.grid(True, alpha=0.3)

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'temporal_performance_progression.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: temporal_performance_progression.png")

    # 4.2: Temperature progression over experiment
    print("\n[4.2] Analyzing thermal progression...")

    fig, axes = plt.subplots(1, 2, figsize=(14, 6))

    # Prefill phase temperature
    for rag_config in df_inf['ragConfig'].unique():
        subset = df_inf[df_inf['ragConfig'] == rag_config].sort_values('sequence_position')
        axes[0].scatter(subset['sequence_position'], subset['prefill_avg_battery_temp'],
                       label=rag_config, alpha=0.6, s=20)

    axes[0].set_xlabel('Sequence Position')
    axes[0].set_ylabel('Battery Temperature (°C)')
    axes[0].set_title('Prefill Phase: Temperature Progression')
    axes[0].legend()
    axes[0].grid(True, alpha=0.3)

    # Decode phase temperature
    for rag_config in df_inf['ragConfig'].unique():
        subset = df_inf[df_inf['ragConfig'] == rag_config].sort_values('sequence_position')
        axes[1].scatter(subset['sequence_position'], subset['decode_avg_battery_temp'],
                       label=rag_config, alpha=0.6, s=20)

    axes[1].set_xlabel('Sequence Position')
    axes[1].set_ylabel('Battery Temperature (°C)')
    axes[1].set_title('Decode Phase: Temperature Progression')
    axes[1].legend()
    axes[1].grid(True, alpha=0.3)

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'temporal_thermal_progression.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: temporal_thermal_progression.png")


# ============================================================================
# INVESTIGATION AREA 5: Granularity Effects (Context Length Variance)
# ============================================================================

def analyze_granularity_effects(df_inf):
    """
    Analyze within-group variance for each RAG configuration.

    Key insight: Dataset has exactly 5 unique context lengths per RAG config
    (one per test query, with 10 repetitions each).
    """
    print("\n" + "="*80)
    print("INVESTIGATION 5: Granularity Effects (Within-Context Variance)")
    print("="*80)

    # 5.1: Context length distribution by RAG config
    print("\n[5.1] Analyzing context length distribution...")

    context_summary = df_inf.groupby('ragConfig')['actualContextLength'].agg([
        ('unique_contexts', lambda x: len(x.unique())),
        ('min', 'min'),
        ('max', 'max'),
        ('mean', 'mean'),
        ('std', 'std')
    ])

    print(context_summary)
    context_summary.to_csv(OUTPUT_DIR / 'context_length_summary.csv')
    print(f"✓ Saved: context_length_summary.csv")

    # 5.2: Within-context variance vs between-context variance
    print("\n[5.2] Analyzing within-context vs between-context variance...")

    fig, axes = plt.subplots(2, 2, figsize=(14, 10))

    for idx, rag_config in enumerate(df_inf['ragConfig'].unique()):
        ax = axes[idx // 2, idx % 2]
        subset = df_inf[df_inf['ragConfig'] == rag_config]

        # Box plot showing variance within each unique context length
        subset.boxplot(column='decode_tps', by='actualContextLength', ax=ax)
        ax.set_xlabel('Actual Context Length (tokens)')
        ax.set_ylabel('Decode Throughput (tokens/sec)')
        ax.set_title(f'{rag_config}: Throughput by Context Length')
        plt.sca(ax)
        plt.xticks(rotation=45)

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'granularity_within_context_variance.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: granularity_within_context_variance.png")

    # 5.3: Regression analysis within each RAG config
    print("\n[5.3] Computing within-config regressions...")

    regression_results = []
    for rag_config in df_inf['ragConfig'].unique():
        subset = df_inf[df_inf['ragConfig'] == rag_config].dropna(subset=['actualContextLength', 'decode_tps'])

        if len(subset) > 2:
            slope, intercept, r_value, p_value, std_err = stats.linregress(
                subset['actualContextLength'], subset['decode_tps']
            )

            regression_results.append({
                'ragConfig': rag_config,
                'metric': 'decode_tps',
                'slope': slope,
                'intercept': intercept,
                'r_squared': r_value**2,
                'p_value': p_value,
                'sample_size': len(subset)
            })

    df_regression = pd.DataFrame(regression_results)
    df_regression.to_csv(OUTPUT_DIR / 'granularity_regression_results.csv', index=False)
    print(f"✓ Saved: granularity_regression_results.csv")
    print(df_regression)


# ============================================================================
# INVESTIGATION AREA 6: Sequential & Temporal Patterns
# ============================================================================

def analyze_sequential_patterns(df_inf):
    """
    Investigate sequential patterns: warm-up effects, drift, systematic changes.
    """
    print("\n" + "="*80)
    print("INVESTIGATION 6: Sequential & Temporal Patterns")
    print("="*80)

    # 6.1: Compare early vs middle vs late inferences
    print("\n[6.1] Comparing performance across experiment phases (early/middle/late)...")

    df_inf['experiment_phase'] = pd.cut(df_inf['sequence_position'],
                                        bins=3, labels=['Early', 'Middle', 'Late'])

    fig, axes = plt.subplots(2, 2, figsize=(14, 10))

    metrics = ['prefill_duration', 'decode_duration', 'prefill_avg_power', 'decode_avg_power']
    titles = ['Prefill Duration', 'Decode Duration', 'Prefill Power', 'Decode Power']
    ylabels = ['Duration (ms)', 'Duration (ms)', 'Power (W)', 'Power (W)']

    for idx, (metric, title, ylabel) in enumerate(zip(metrics, titles, ylabels)):
        ax = axes[idx // 2, idx % 2]

        df_inf.boxplot(column=metric, by='experiment_phase', ax=ax)
        ax.set_xlabel('Experiment Phase')
        ax.set_ylabel(ylabel)
        ax.set_title(f'{title} by Experiment Phase')
        plt.sca(ax)

    plt.tight_layout()
    plt.savefig(OUTPUT_DIR / 'sequential_early_middle_late.png', dpi=300, bbox_inches='tight')
    plt.close()
    print(f"✓ Saved: sequential_early_middle_late.png")

    # 6.2: Statistical test for systematic drift
    print("\n[6.2] Testing for systematic drift over time...")

    drift_results = []
    for metric in ['prefill_duration', 'decode_duration', 'prefill_avg_power', 'decode_avg_power']:
        for rag_config in df_inf['ragConfig'].unique():
            subset = df_inf[df_inf['ragConfig'] == rag_config].dropna(subset=['sequence_position', metric])

            if len(subset) > 2:
                slope, intercept, r_value, p_value, std_err = stats.linregress(
                    subset['sequence_position'], subset[metric]
                )

                drift_results.append({
                    'ragConfig': rag_config,
                    'metric': metric,
                    'slope': slope,
                    'r_squared': r_value**2,
                    'p_value': p_value,
                    'significant_drift': p_value < 0.05
                })

    df_drift = pd.DataFrame(drift_results)
    df_drift.to_csv(OUTPUT_DIR / 'sequential_drift_analysis.csv', index=False)
    print(f"✓ Saved: sequential_drift_analysis.csv")
    print(df_drift[df_drift['significant_drift']])


# ============================================================================
# INVESTIGATION AREA 7: Outlier & Anomaly Investigation
# ============================================================================

def analyze_outliers(df_inf):
    """
    Identify and investigate outliers in key performance metrics.
    """
    print("\n" + "="*80)
    print("INVESTIGATION 7: Outlier & Anomaly Investigation")
    print("="*80)

    # 7.1: Identify outliers (>2 std deviations)
    print("\n[7.1] Identifying outliers...")

    outlier_metrics = ['prefill_duration', 'decode_duration', 'prefill_tps', 'decode_tps',
                      'prefill_avg_power', 'decode_avg_power']

    outliers = []
    for metric in outlier_metrics:
        mean = df_inf[metric].mean()
        std = df_inf[metric].std()
        threshold = 2 * std

        outlier_mask = np.abs(df_inf[metric] - mean) > threshold
        outlier_records = df_inf[outlier_mask][['experimentId', 'ragConfig', 'actualContextLength',
                                                metric, 'sequence_position']]

        for _, row in outlier_records.iterrows():
            outliers.append({
                'experimentId': row['experimentId'],
                'ragConfig': row['ragConfig'],
                'contextLength': row['actualContextLength'],
                'metric': metric,
                'value': row[metric],
                'mean': mean,
                'std': std,
                'z_score': (row[metric] - mean) / std,
                'sequence_position': row['sequence_position']
            })

    df_outliers = pd.DataFrame(outliers)
    df_outliers.to_csv(OUTPUT_DIR / 'outlier_analysis.csv', index=False)
    print(f"✓ Identified {len(df_outliers)} outlier measurements")
    print(f"✓ Saved: outlier_analysis.csv")

    # 7.2: Visualize outlier distribution
    if len(df_outliers) > 0:
        print("\n[7.2] Visualizing outlier distribution...")

        fig, axes = plt.subplots(1, 2, figsize=(14, 6))

        # Outliers by metric
        outlier_counts = df_outliers['metric'].value_counts()
        axes[0].bar(range(len(outlier_counts)), outlier_counts.values)
        axes[0].set_xticks(range(len(outlier_counts)))
        axes[0].set_xticklabels(outlier_counts.index, rotation=45, ha='right')
        axes[0].set_ylabel('Number of Outliers')
        axes[0].set_title('Outliers by Metric')
        axes[0].grid(True, alpha=0.3, axis='y')

        # Outliers by RAG config
        outlier_by_rag = df_outliers['ragConfig'].value_counts()
        axes[1].bar(range(len(outlier_by_rag)), outlier_by_rag.values)
        axes[1].set_xticks(range(len(outlier_by_rag)))
        axes[1].set_xticklabels(outlier_by_rag.index, rotation=45, ha='right')
        axes[1].set_ylabel('Number of Outliers')
        axes[1].set_title('Outliers by RAG Configuration')
        axes[1].grid(True, alpha=0.3, axis='y')

        plt.tight_layout()
        plt.savefig(OUTPUT_DIR / 'outlier_distribution.png', dpi=300, bbox_inches='tight')
        plt.close()
        print(f"✓ Saved: outlier_distribution.png")


# ============================================================================
# SUMMARY STATISTICS
# ============================================================================

def generate_summary_statistics(df_inf):
    """Generate comprehensive summary statistics for the dataset."""
    print("\n" + "="*80)
    print("SUMMARY STATISTICS")
    print("="*80)

    # Overall dataset summary
    summary = {
        'total_inferences': len(df_inf),
        'rag_configs': df_inf['ragConfig'].nunique(),
        'unique_context_lengths': df_inf['actualContextLength'].nunique(),
        'total_duration_seconds': (df_inf['endTime'].max() - df_inf['startTime'].min()) / 1000,
    }

    # Summary by RAG config
    rag_summary = df_inf.groupby('ragConfig').agg({
        'actualContextLength': ['min', 'max', 'mean', 'std'],
        'prefill_duration': ['mean', 'std'],
        'decode_duration': ['mean', 'std'],
        'prefill_tps': ['mean', 'std'],
        'decode_tps': ['mean', 'std'],
        'prefill_avg_power': ['mean', 'std'],
        'decode_avg_power': ['mean', 'std'],
    }).round(2)

    print("\nSummary by RAG Configuration:")
    print(rag_summary)

    rag_summary.to_csv(OUTPUT_DIR / 'summary_by_rag_config.csv')
    print(f"\n✓ Saved: summary_by_rag_config.csv")

    # Export overall summary
    pd.DataFrame([summary]).to_csv(OUTPUT_DIR / 'dataset_summary.csv', index=False)
    print(f"✓ Saved: dataset_summary.csv")


# ============================================================================
# MAIN EXECUTION
# ============================================================================

def main():
    """Main execution pipeline."""
    print("="*80)
    print("TIER 1 EXPLORATORY ANALYSIS: Qwen2.5-0.5B-Instruct")
    print("="*80)
    print(f"Dataset: {DATASET_PATH}")
    print(f"Output: {OUTPUT_DIR}")
    print("="*80)

    # Load data
    data = load_dataset()

    # Extract metrics at different granularities
    df_inf = extract_inference_metrics(data['inferences'])
    df_readings = extract_reading_level_metrics(data['inferences'])

    # Run all investigations
    analyze_system_coupling(df_inf, df_readings)
    analyze_phase_transitions(data['inferences'])
    analyze_correlations(df_inf)
    analyze_temporal_dynamics(df_inf)
    analyze_granularity_effects(df_inf)
    analyze_sequential_patterns(df_inf)
    analyze_outliers(df_inf)

    # Generate summary statistics
    generate_summary_statistics(df_inf)

    print("\n" + "="*80)
    print("✅ EXPLORATION COMPLETE")
    print("="*80)
    print(f"All outputs saved to: {OUTPUT_DIR}")
    print("\nNext steps:")
    print("1. Review visualizations in outputs/")
    print("2. Read EXPLORATION_FINDINGS.md for interpretations")
    print("3. Identify research questions for rigorous testing")


if __name__ == '__main__':
    main()
