#!/usr/bin/env python3
"""
Tier 1 Exploration: Llama-3.2-1B-Instruct Performance Dataset
==============================================================

Hypothesis-generating investigation following the data exploration skill.
This is DISCOVERY work, not confirmation - looking for unexpected patterns.

Dataset: performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json
Model: Llama-3.2-1B-Instruct (Q8_0 quantization)
Total inferences: 200 (4 RAG configs × 5 queries × 10 repetitions)
"""

import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats
from scipy.stats import pearsonr, spearmanr

# Add analysis directory to path for metrics_utils and vizconfig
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

# Output directory
OUTPUT_DIR = Path('outputs')
OUTPUT_DIR.mkdir(exist_ok=True)

# Dataset path
DATASET_PATH = Path('../../../experiment_data/performance/merged/performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json')


def load_and_prepare_data():
    """Load dataset and compute derived metrics"""
    print("=" * 80)
    print("LOADING AND PREPARING DATA")
    print("=" * 80)

    # Load dataset
    with open(DATASET_PATH, 'r') as f:
        data = json.load(f)

    print(f"\nDataset: {DATASET_PATH.name}")
    print(f"Schema version: {data['metadata']['schemaVersion']}")
    print(f"Total inferences: {data['metadata']['totalInferences']}")
    print(f"Session duration: {data['metadata']['duration']/1000/60:.1f} minutes")

    # Create inference-level DataFrame
    inferences = []
    for inf in data['inferences']:
        inf_data = {
            'experimentId': inf['experimentId'],
            'model': inf['model'],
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

            # Store readings for later processing
            'prefill_readings': inf['phases']['prefill']['readings'],
            'decode_readings': inf['phases']['decode']['readings'],
        }
        inferences.append(inf_data)

    df_inferences = pd.DataFrame(inferences)

    # Add sequence position
    df_inferences['sequence_position'] = range(len(df_inferences))

    print(f"\nInference-level DataFrame: {len(df_inferences)} rows")
    print(f"RAG configs: {df_inferences['ragConfig'].unique()}")

    # Create reading-level DataFrame (flatten all readings)
    print("\nFlattening readings to reading-level DataFrame...")
    readings = []
    for _, inf in df_inferences.iterrows():
        # Process prefill readings
        for reading in inf['prefill_readings']:
            if reading:  # Skip null readings
                reading_data = {
                    'experimentId': inf['experimentId'],
                    'ragConfig': inf['ragConfig'],
                    'actualContextLength': inf['actualContextLength'],
                    'phase': 'prefill',
                    'sequence_position': inf['sequence_position'],
                    'timestamp': reading.get('timestamp'),
                    'cpu': reading.get('cpu'),
                    'memory_system': reading.get('memory', {}).get('system'),
                    'memory_process': reading.get('memory', {}).get('process'),
                    'battery_level': reading.get('battery', {}).get('level'),
                    'battery_current': reading.get('battery', {}).get('currentDraw'),
                    'battery_voltage': reading.get('battery', {}).get('voltage'),
                    'battery_temperature': reading.get('battery', {}).get('temperature'),
                    'battery_status': reading.get('battery', {}).get('status'),
                    'thermal_status': reading.get('thermal', {}).get('deviceStatus'),
                    'thermal_throttling': reading.get('thermal', {}).get('throttlingActive'),
                    'dvfs_frequencies': reading.get('dvfs', {}).get('frequenciesKhz'),
                }
                readings.append(reading_data)

        # Process decode readings
        for reading in inf['decode_readings']:
            if reading:  # Skip null readings
                reading_data = {
                    'experimentId': inf['experimentId'],
                    'ragConfig': inf['ragConfig'],
                    'actualContextLength': inf['actualContextLength'],
                    'phase': 'decode',
                    'sequence_position': inf['sequence_position'],
                    'timestamp': reading.get('timestamp'),
                    'cpu': reading.get('cpu'),
                    'memory_system': reading.get('memory', {}).get('system'),
                    'memory_process': reading.get('memory', {}).get('process'),
                    'battery_level': reading.get('battery', {}).get('level'),
                    'battery_current': reading.get('battery', {}).get('currentDraw'),
                    'battery_voltage': reading.get('battery', {}).get('voltage'),
                    'battery_temperature': reading.get('battery', {}).get('temperature'),
                    'battery_status': reading.get('battery', {}).get('status'),
                    'thermal_status': reading.get('thermal', {}).get('deviceStatus'),
                    'thermal_throttling': reading.get('thermal', {}).get('throttlingActive'),
                    'dvfs_frequencies': reading.get('dvfs', {}).get('frequenciesKhz'),
                }
                readings.append(reading_data)

    df_readings = pd.DataFrame(readings)

    # Compute derived metrics using metrics_utils
    print("Computing derived metrics (power, frequency statistics)...")
    df_readings = enrich_readings_dataframe(df_readings)

    print(f"Reading-level DataFrame: {len(df_readings)} rows")
    print(f"  - Prefill readings: {(df_readings['phase'] == 'prefill').sum()}")
    print(f"  - Decode readings: {(df_readings['phase'] == 'decode').sum()}")

    # Aggregate readings to inference level for convenience
    print("\nAggregating reading-level metrics to inference level...")
    for phase in ['prefill', 'decode']:
        phase_data = df_readings[df_readings['phase'] == phase].groupby('experimentId').agg({
            'cpu': 'mean',
            'battery_power': 'mean',
            'battery_temperature': 'mean',
            'dvfs_freq_mean': 'mean',
            'dvfs_freq_variance': 'mean',
        }).rename(columns={
            'cpu': f'{phase}_avg_cpu',
            'battery_power': f'{phase}_avg_power',
            'battery_temperature': f'{phase}_avg_temp',
            'dvfs_freq_mean': f'{phase}_avg_freq',
            'dvfs_freq_variance': f'{phase}_freq_variance',
        })
        df_inferences = df_inferences.merge(phase_data, on='experimentId', how='left')

    print("\nData preparation complete!")
    print(f"Inference-level shape: {df_inferences.shape}")
    print(f"Reading-level shape: {df_readings.shape}")

    return data, df_inferences, df_readings


def investigate_1_system_coupling_analysis(df_inferences, df_readings):
    """
    Investigation Area 1: System Coupling Analysis

    Look for mismatches between workload (CPU utilization) and system response (frequency, power).
    Expected: High demand → high response (proportional scaling)
    Look for: Lag, overshoot, saturation effects, throttling
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 1: SYSTEM COUPLING ANALYSIS")
    print("=" * 80)

    rag_colors = vizconfig.get_rag_colors()
    phase_colors = vizconfig.get_phase_colors()

    # Analysis 1.1: CPU Utilization vs Frequency (by phase)
    print("\n1.1: CPU Utilization vs CPU Frequency")

    # Filter valid data
    df_valid = df_readings[
        (df_readings['cpu'].notna()) &
        (df_readings['dvfs_freq_mean'].notna())
    ].copy()

    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

    for idx, phase in enumerate(['prefill', 'decode']):
        ax = axes[idx]
        phase_data = df_valid[df_valid['phase'] == phase]

        # Scatter plot colored by RAG config
        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            rag_data = phase_data[phase_data['ragConfig'] == rag_config]
            if len(rag_data) > 0:
                ax.scatter(
                    rag_data['cpu'],
                    rag_data['dvfs_freq_mean'] / 1000,  # Convert to MHz
                    alpha=0.4,
                    s=20,
                    color=rag_colors[rag_config],
                    label=rag_config.replace('_', ' ').title()
                )

        # Add trend line
        if len(phase_data) > 10:
            z = np.polyfit(phase_data['cpu'], phase_data['dvfs_freq_mean'] / 1000, 1)
            p = np.poly1d(z)
            x_line = np.linspace(phase_data['cpu'].min(), phase_data['cpu'].max(), 100)
            ax.plot(x_line, p(x_line), 'k--', alpha=0.5, linewidth=1)

            # Calculate correlation
            r, p_val = pearsonr(phase_data['cpu'], phase_data['dvfs_freq_mean'])
            ax.text(0.05, 0.95, f'r = {r:.3f}, p < 0.001' if p_val < 0.001 else f'r = {r:.3f}, p = {p_val:.3f}',
                   transform=ax.transAxes, va='top', fontsize=7,
                   bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

        vizconfig.format_axis_labels(ax,
                                     xlabel='CPU Utilization (%)',
                                     ylabel='CPU Frequency (MHz)',
                                     title=f'{phase.title()} Phase')
        if idx == 1:
            vizconfig.format_legend(ax, loc='lower right', fontsize=7)
        ax.grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'coupling_cpu_vs_frequency.png')
    plt.close()

    # Statistical summary
    coupling_stats = []
    for phase in ['prefill', 'decode']:
        phase_data = df_valid[df_valid['phase'] == phase]
        if len(phase_data) > 10:
            r, p_val = pearsonr(phase_data['cpu'], phase_data['dvfs_freq_mean'])
            coupling_stats.append({
                'phase': phase,
                'correlation': r,
                'p_value': p_val,
                'n_samples': len(phase_data),
                'cpu_mean': phase_data['cpu'].mean(),
                'cpu_std': phase_data['cpu'].std(),
                'freq_mean_mhz': phase_data['dvfs_freq_mean'].mean() / 1000,
                'freq_std_mhz': phase_data['dvfs_freq_mean'].std() / 1000,
            })

    df_coupling = pd.DataFrame(coupling_stats)
    df_coupling.to_csv(OUTPUT_DIR / 'coupling_cpu_freq_stats.csv', index=False)
    print(f"✓ Saved: coupling_cpu_freq_stats.csv")

    # Analysis 1.2: CPU Utilization vs Power Consumption
    print("\n1.2: CPU Utilization vs Power Consumption")

    df_valid_power = df_readings[
        (df_readings['cpu'].notna()) &
        (df_readings['battery_power'].notna())
    ].copy()

    fig, axes = plt.subplots(1, 2, figsize=vizconfig.FIGSIZE_DOUBLE)

    for idx, phase in enumerate(['prefill', 'decode']):
        ax = axes[idx]
        phase_data = df_valid_power[df_valid_power['phase'] == phase]

        # Scatter plot colored by RAG config
        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            rag_data = phase_data[phase_data['ragConfig'] == rag_config]
            if len(rag_data) > 0:
                ax.scatter(
                    rag_data['cpu'],
                    rag_data['battery_power'],
                    alpha=0.4,
                    s=20,
                    color=rag_colors[rag_config],
                    label=rag_config.replace('_', ' ').title()
                )

        # Add trend line
        if len(phase_data) > 10:
            z = np.polyfit(phase_data['cpu'], phase_data['battery_power'], 1)
            p = np.poly1d(z)
            x_line = np.linspace(phase_data['cpu'].min(), phase_data['cpu'].max(), 100)
            ax.plot(x_line, p(x_line), 'k--', alpha=0.5, linewidth=1)

            # Calculate correlation
            r, p_val = pearsonr(phase_data['cpu'], phase_data['battery_power'])
            ax.text(0.05, 0.95, f'r = {r:.3f}, p < 0.001' if p_val < 0.001 else f'r = {r:.3f}, p = {p_val:.3f}',
                   transform=ax.transAxes, va='top', fontsize=7,
                   bbox=dict(boxstyle='round', facecolor='white', alpha=0.8))

        vizconfig.format_axis_labels(ax,
                                     xlabel='CPU Utilization (%)',
                                     ylabel='Power Consumption (W)',
                                     title=f'{phase.title()} Phase')
        if idx == 1:
            vizconfig.format_legend(ax, loc='lower right', fontsize=7)
        ax.grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'coupling_cpu_vs_power.png')
    plt.close()

    print("✓ Investigation Area 1 complete")


def investigate_2_phase_transition_dynamics(df_inferences, df_readings):
    """
    Investigation Area 2: Phase Transition Dynamics

    Analyze how the system adapts at phase boundaries (prefill → decode).
    Look for: Lag, overshoot, undershoot, metrics that respond immediately vs delayed.
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 2: PHASE TRANSITION DYNAMICS")
    print("=" * 80)

    # For each inference, extract the last prefill reading and first decode reading
    print("\n2.1: Extracting phase boundary readings...")

    transitions = []
    for _, inf in df_inferences.iterrows():
        prefill_readings = inf['prefill_readings']
        decode_readings = inf['decode_readings']

        if len(prefill_readings) > 0 and len(decode_readings) > 0:
            last_prefill = prefill_readings[-1]
            first_decode = decode_readings[0]

            if last_prefill and first_decode:
                # Calculate changes
                transitions.append({
                    'experimentId': inf['experimentId'],
                    'ragConfig': inf['ragConfig'],
                    'actualContextLength': inf['actualContextLength'],
                    'sequence_position': inf['sequence_position'],

                    # Prefill (end)
                    'prefill_cpu': last_prefill.get('cpu'),
                    'prefill_power': calculate_power_consumption(
                        last_prefill.get('battery', {}).get('currentDraw'),
                        last_prefill.get('battery', {}).get('voltage')
                    ),
                    'prefill_temp': last_prefill.get('battery', {}).get('temperature'),
                    'prefill_freq': calculate_frequency_statistics(
                        last_prefill.get('dvfs', {}).get('frequenciesKhz', [])
                    )['mean'] if last_prefill.get('dvfs', {}).get('frequenciesKhz') else None,

                    # Decode (start)
                    'decode_cpu': first_decode.get('cpu'),
                    'decode_power': calculate_power_consumption(
                        first_decode.get('battery', {}).get('currentDraw'),
                        first_decode.get('battery', {}).get('voltage')
                    ),
                    'decode_temp': first_decode.get('battery', {}).get('temperature'),
                    'decode_freq': calculate_frequency_statistics(
                        first_decode.get('dvfs', {}).get('frequenciesKhz', [])
                    )['mean'] if first_decode.get('dvfs', {}).get('frequenciesKhz') else None,
                })

    df_transitions = pd.DataFrame(transitions)

    # Calculate deltas
    df_transitions['delta_cpu'] = df_transitions['decode_cpu'] - df_transitions['prefill_cpu']
    df_transitions['delta_power'] = df_transitions['decode_power'] - df_transitions['prefill_power']
    df_transitions['delta_temp'] = df_transitions['decode_temp'] - df_transitions['prefill_temp']
    df_transitions['delta_freq'] = df_transitions['decode_freq'] - df_transitions['prefill_freq']

    print(f"✓ Extracted {len(df_transitions)} phase transitions")

    # Visualization: Metric changes at phase boundary
    print("\n2.2: Visualizing phase transition dynamics...")

    rag_colors = vizconfig.get_rag_colors()

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)
    axes = axes.flatten()

    metrics = [
        ('delta_cpu', 'CPU Utilization Change (%)'),
        ('delta_power', 'Power Change (W)'),
        ('delta_temp', 'Temperature Change (°C)'),
        ('delta_freq', 'Frequency Change (kHz)'),
    ]

    for idx, (metric, label) in enumerate(metrics):
        ax = axes[idx]

        # Box plot by RAG config
        data_by_rag = [
            df_transitions[df_transitions['ragConfig'] == rag][metric].dropna()
            for rag in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        ]

        bp = ax.boxplot(data_by_rag,
                       labels=['No RAG', 'Light', 'Medium', 'Heavy'],
                       patch_artist=True,
                       widths=0.6)

        # Color boxes
        for patch, rag in zip(bp['boxes'], ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']):
            patch.set_facecolor(rag_colors[rag])
            patch.set_alpha(0.7)

        # Add zero line
        ax.axhline(0, color='red', linestyle='--', alpha=0.5, linewidth=1)

        vizconfig.format_axis_labels(ax, xlabel='RAG Configuration', ylabel=label)
        ax.grid(True, alpha=0.3, axis='y')

        # Rotate x labels if needed
        ax.set_xticklabels(ax.get_xticklabels(), rotation=0, ha='center', fontsize=7)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'phase_transition_dynamics.png')
    plt.close()

    # Statistical summary
    transition_stats = df_transitions.groupby('ragConfig')[
        ['delta_cpu', 'delta_power', 'delta_temp', 'delta_freq']
    ].agg(['mean', 'std', 'median', 'count'])
    transition_stats.to_csv(OUTPUT_DIR / 'phase_transition_stats.csv')
    print(f"✓ Saved: phase_transition_stats.csv")

    print("✓ Investigation Area 2 complete")


def investigate_3_multi_metric_correlation(df_inferences, df_readings):
    """
    Investigation Area 3: Multi-Metric Correlation Analysis

    Correlation matrix across all metrics to identify expected and unexpected relationships.
    Separate by phase to account for different operational characteristics.
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 3: MULTI-METRIC CORRELATION ANALYSIS")
    print("=" * 80)

    # Select key metrics for correlation analysis
    metrics_of_interest = [
        'cpu', 'battery_power', 'battery_temperature',
        'dvfs_freq_mean', 'dvfs_freq_variance',
        'memory_system', 'memory_process'
    ]

    # Correlation by phase
    for phase in ['prefill', 'decode']:
        print(f"\n3.{1 if phase == 'prefill' else 2}: {phase.title()} Phase Correlations")

        phase_data = df_readings[df_readings['phase'] == phase][metrics_of_interest].dropna()

        if len(phase_data) < 10:
            print(f"⚠ Insufficient data for {phase} phase ({len(phase_data)} samples)")
            continue

        # Compute correlation matrix
        corr_matrix = phase_data.corr(method='pearson')

        # Save to CSV
        corr_matrix.to_csv(OUTPUT_DIR / f'correlation_matrix_{phase}.csv')
        print(f"✓ Saved: correlation_matrix_{phase}.csv")

        # Visualize - split into two heatmaps to avoid overcrowding
        # Heatmap 1: Performance metrics
        perf_metrics = ['cpu', 'dvfs_freq_mean', 'dvfs_freq_variance', 'battery_power']
        if all(m in corr_matrix.columns for m in perf_metrics):
            fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

            corr_perf = corr_matrix.loc[perf_metrics, perf_metrics]

            sns.heatmap(corr_perf, annot=True, fmt='.2f', cmap='coolwarm', center=0,
                       vmin=-1, vmax=1, square=True, linewidths=0.5,
                       cbar_kws={'label': 'Pearson r'}, ax=ax)

            ax.set_title(f'{phase.title()} Phase: Performance Metrics Correlation',
                        fontsize=vizconfig.FONT_SIZE_TITLE, pad=10)

            # Improve label readability
            ax.set_xticklabels(['CPU', 'Freq Mean', 'Freq Var', 'Power'],
                              rotation=45, ha='right', fontsize=7)
            ax.set_yticklabels(['CPU', 'Freq Mean', 'Freq Var', 'Power'],
                              rotation=0, fontsize=7)

            plt.tight_layout()
            vizconfig.save_figure(fig, OUTPUT_DIR / f'correlation_performance_{phase}.png')
            plt.close()

        # Heatmap 2: Resource metrics
        resource_metrics = ['battery_temperature', 'memory_system', 'memory_process', 'battery_power']
        if all(m in corr_matrix.columns for m in resource_metrics):
            fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

            corr_resource = corr_matrix.loc[resource_metrics, resource_metrics]

            sns.heatmap(corr_resource, annot=True, fmt='.2f', cmap='coolwarm', center=0,
                       vmin=-1, vmax=1, square=True, linewidths=0.5,
                       cbar_kws={'label': 'Pearson r'}, ax=ax)

            ax.set_title(f'{phase.title()} Phase: Resource Metrics Correlation',
                        fontsize=vizconfig.FONT_SIZE_TITLE, pad=10)

            # Improve label readability
            ax.set_xticklabels(['Temp', 'Mem Sys', 'Mem Proc', 'Power'],
                              rotation=45, ha='right', fontsize=7)
            ax.set_yticklabels(['Temp', 'Mem Sys', 'Mem Proc', 'Power'],
                              rotation=0, fontsize=7)

            plt.tight_layout()
            vizconfig.save_figure(fig, OUTPUT_DIR / f'correlation_resource_{phase}.png')
            plt.close()

        # Identify strong correlations (|r| > 0.5)
        strong_corr = []
        for i in range(len(corr_matrix.columns)):
            for j in range(i+1, len(corr_matrix.columns)):
                r = corr_matrix.iloc[i, j]
                if abs(r) > 0.5:
                    strong_corr.append({
                        'metric1': corr_matrix.columns[i],
                        'metric2': corr_matrix.columns[j],
                        'correlation': r,
                        'abs_correlation': abs(r),
                    })

        if strong_corr:
            df_strong = pd.DataFrame(strong_corr).sort_values('abs_correlation', ascending=False)
            df_strong.to_csv(OUTPUT_DIR / f'strong_correlations_{phase}.csv', index=False)
            print(f"✓ Found {len(strong_corr)} strong correlations (|r| > 0.5)")

    print("✓ Investigation Area 3 complete")


def investigate_4_temporal_dynamics(df_inferences, df_readings):
    """
    Investigation Area 4: Temporal Dynamics Within Operations

    Analyze performance consistency across operation sequence.
    Look for: Cold start effects, degradation patterns, temporal drift.
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 4: TEMPORAL DYNAMICS WITHIN OPERATIONS")
    print("=" * 80)

    rag_colors = vizconfig.get_rag_colors()

    # Analysis 4.1: Performance over sequence position
    print("\n4.1: Performance metrics over sequence position")

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)
    axes = axes.flatten()

    metrics = [
        ('decode_tps', 'Decode Throughput (tokens/s)'),
        ('prefill_tps', 'Prefill Throughput (tokens/s)'),
        ('totalDuration', 'Total Duration (ms)'),
        ('prefill_avg_temp', 'Prefill Avg Temperature (°C)'),
    ]

    for idx, (metric, label) in enumerate(metrics):
        ax = axes[idx]

        # Plot by RAG config
        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
            if len(rag_data) > 0:
                ax.scatter(
                    rag_data['sequence_position'],
                    rag_data[metric],
                    alpha=0.5,
                    s=15,
                    color=rag_colors[rag_config],
                    label=rag_config.replace('_', ' ').title()
                )

                # Add trend line
                if len(rag_data) > 5:
                    z = np.polyfit(rag_data['sequence_position'], rag_data[metric].dropna(), 1)
                    p = np.poly1d(z)
                    x_line = np.linspace(rag_data['sequence_position'].min(),
                                        rag_data['sequence_position'].max(), 100)
                    ax.plot(x_line, p(x_line), color=rag_colors[rag_config],
                           linestyle='--', alpha=0.7, linewidth=1)

        vizconfig.format_axis_labels(ax, xlabel='Sequence Position', ylabel=label)
        ax.grid(True, alpha=0.3)

        if idx == 0:
            vizconfig.format_legend(ax, loc='best', fontsize=6)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'temporal_dynamics_sequence.png')
    plt.close()

    # Statistical test for temporal correlation
    print("\n4.2: Testing for temporal correlation...")

    temporal_stats = []
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]

        for metric in ['decode_tps', 'totalDuration', 'prefill_avg_temp']:
            valid_data = rag_data[['sequence_position', metric]].dropna()
            if len(valid_data) > 10:
                r, p_val = pearsonr(valid_data['sequence_position'], valid_data[metric])
                temporal_stats.append({
                    'ragConfig': rag_config,
                    'metric': metric,
                    'correlation': r,
                    'p_value': p_val,
                    'significant': p_val < 0.05,
                    'n_samples': len(valid_data),
                })

    df_temporal = pd.DataFrame(temporal_stats)
    df_temporal.to_csv(OUTPUT_DIR / 'temporal_correlation_stats.csv', index=False)
    print(f"✓ Saved: temporal_correlation_stats.csv")

    # Report significant temporal patterns
    sig_patterns = df_temporal[df_temporal['significant']]
    if len(sig_patterns) > 0:
        print(f"\n⚠ Found {len(sig_patterns)} significant temporal correlations (p < 0.05):")
        for _, row in sig_patterns.iterrows():
            print(f"  - {row['ragConfig']} / {row['metric']}: r = {row['correlation']:.3f}, p = {row['p_value']:.4f}")
    else:
        print("\n✓ No significant temporal correlations detected (good - minimal drift)")

    print("✓ Investigation Area 4 complete")


def investigate_5_granularity_effects(df_inferences, df_readings):
    """
    Investigation Area 5: Granularity Effects

    Within-group variance analysis: Does actual context length affect performance
    within the same RAG configuration?
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 5: GRANULARITY EFFECTS")
    print("=" * 80)

    print("\n5.1: Context length variance within RAG configs")

    # For each RAG config, analyze context length distribution
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
        unique_contexts = rag_data['actualContextLength'].unique()

        print(f"\n{rag_config}:")
        print(f"  - Unique context lengths: {len(unique_contexts)}")
        print(f"  - Range: {rag_data['actualContextLength'].min()} - {rag_data['actualContextLength'].max()} tokens")
        print(f"  - Distribution: {sorted(unique_contexts)}")

    # Analysis: Performance vs context length within each RAG config
    print("\n5.2: Regression analysis - Performance vs Context Length (within RAG configs)")

    granularity_stats = []
    for rag_config in ['light_rag', 'medium_rag', 'heavy_rag']:  # Skip no_rag (too narrow range)
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]

        # Regression for decode throughput
        if len(rag_data) > 10:
            valid_data = rag_data[['actualContextLength', 'decode_tps']].dropna()
            if len(valid_data) > 5:
                r, p_val = pearsonr(valid_data['actualContextLength'], valid_data['decode_tps'])

                # Linear regression
                z = np.polyfit(valid_data['actualContextLength'], valid_data['decode_tps'], 1)
                p = np.poly1d(z)

                granularity_stats.append({
                    'ragConfig': rag_config,
                    'metric': 'decode_tps',
                    'correlation': r,
                    'p_value': p_val,
                    'r_squared': r**2,
                    'slope': z[0],
                    'intercept': z[1],
                    'n_samples': len(valid_data),
                    'context_range': f"{valid_data['actualContextLength'].min()}-{valid_data['actualContextLength'].max()}",
                })

    df_granularity = pd.DataFrame(granularity_stats)
    df_granularity.to_csv(OUTPUT_DIR / 'granularity_effects.csv', index=False)
    print(f"✓ Saved: granularity_effects.csv")

    # Visualization
    rag_colors = vizconfig.get_rag_colors()

    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    for rag_config in ['light_rag', 'medium_rag', 'heavy_rag']:
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
        valid_data = rag_data[['actualContextLength', 'decode_tps']].dropna()

        if len(valid_data) > 0:
            ax.scatter(
                valid_data['actualContextLength'],
                valid_data['decode_tps'],
                alpha=0.6,
                s=30,
                color=rag_colors[rag_config],
                label=rag_config.replace('_', ' ').title()
            )

            # Add regression line
            if len(valid_data) > 5:
                z = np.polyfit(valid_data['actualContextLength'], valid_data['decode_tps'], 1)
                p = np.poly1d(z)
                x_line = np.linspace(valid_data['actualContextLength'].min(),
                                    valid_data['actualContextLength'].max(), 100)
                ax.plot(x_line, p(x_line), color=rag_colors[rag_config],
                       linestyle='--', alpha=0.7, linewidth=1.5)

    vizconfig.format_axis_labels(ax,
                                xlabel='Actual Context Length (tokens)',
                                ylabel='Decode Throughput (tokens/s)',
                                title='Within-Config Context Length Effects')
    vizconfig.format_legend(ax, loc='best')
    ax.grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'granularity_context_vs_throughput.png')
    plt.close()

    print("✓ Investigation Area 5 complete")


def investigate_6_sequential_patterns(df_inferences, df_readings):
    """
    Investigation Area 6: Sequential & Temporal Patterns

    System warm-up effects and long-term drift.
    Compare early vs late operations in sequence.
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 6: SEQUENTIAL & TEMPORAL PATTERNS")
    print("=" * 80)

    # Divide sequence into early, middle, late
    n_total = len(df_inferences)
    df_inferences['sequence_group'] = pd.cut(
        df_inferences['sequence_position'],
        bins=[0, n_total//3, 2*n_total//3, n_total],
        labels=['Early', 'Middle', 'Late'],
        include_lowest=True
    )

    print(f"\n6.1: Comparing Early vs Middle vs Late operations")
    print(f"  - Early: positions 0-{n_total//3}")
    print(f"  - Middle: positions {n_total//3}-{2*n_total//3}")
    print(f"  - Late: positions {2*n_total//3}-{n_total}")

    # Statistical comparison
    sequential_stats = []
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]

        for metric in ['decode_tps', 'totalDuration', 'prefill_avg_temp', 'prefill_avg_power']:
            for group in ['Early', 'Middle', 'Late']:
                group_data = rag_data[rag_data['sequence_group'] == group][metric].dropna()
                if len(group_data) > 0:
                    sequential_stats.append({
                        'ragConfig': rag_config,
                        'metric': metric,
                        'sequence_group': group,
                        'mean': group_data.mean(),
                        'std': group_data.std(),
                        'median': group_data.median(),
                        'n': len(group_data),
                    })

    df_sequential = pd.DataFrame(sequential_stats)
    df_sequential.to_csv(OUTPUT_DIR / 'sequential_patterns_stats.csv', index=False)
    print(f"✓ Saved: sequential_patterns_stats.csv")

    # Visualization: Box plots comparing early vs late
    rag_colors = vizconfig.get_rag_colors()

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_DOUBLE)
    axes = axes.flatten()

    metrics = [
        ('decode_tps', 'Decode Throughput (tokens/s)'),
        ('totalDuration', 'Total Duration (ms)'),
        ('prefill_avg_temp', 'Prefill Temperature (°C)'),
        ('prefill_avg_power', 'Prefill Power (W)'),
    ]

    for idx, (metric, label) in enumerate(metrics):
        ax = axes[idx]

        # Prepare data for box plot
        data_by_group = []
        labels = []
        colors = []

        for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
            rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
            for group in ['Early', 'Late']:
                group_data = rag_data[rag_data['sequence_group'] == group][metric].dropna()
                if len(group_data) > 0:
                    data_by_group.append(group_data)
                    labels.append(f"{rag_config.split('_')[0][:2].upper()}-{group[0]}")
                    colors.append(rag_colors[rag_config])

        bp = ax.boxplot(data_by_group, labels=labels, patch_artist=True, widths=0.6)

        # Color boxes
        for patch, color in zip(bp['boxes'], colors):
            patch.set_facecolor(color)
            patch.set_alpha(0.6)

        vizconfig.format_axis_labels(ax, xlabel='RAG Config - Sequence Group', ylabel=label)
        ax.grid(True, alpha=0.3, axis='y')
        ax.set_xticklabels(ax.get_xticklabels(), rotation=45, ha='right', fontsize=6)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'sequential_patterns_early_vs_late.png')
    plt.close()

    print("✓ Investigation Area 6 complete")


def investigate_7_outlier_analysis(df_inferences, df_readings):
    """
    Investigation Area 7: Outlier & Anomaly Investigation

    Identify unusual operations and investigate their system state.
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 7: OUTLIER & ANOMALY INVESTIGATION")
    print("=" * 80)

    # Identify outliers using z-score (|z| > 2)
    print("\n7.1: Identifying outliers (|z-score| > 2)")

    outlier_metrics = ['decode_tps', 'totalDuration', 'prefill_avg_power', 'prefill_avg_temp']

    outliers = []
    for metric in outlier_metrics:
        # Calculate z-scores
        data = df_inferences[metric].dropna()
        z_scores = np.abs(stats.zscore(data))

        # Identify outliers
        outlier_mask = z_scores > 2
        outlier_ids = df_inferences[df_inferences[metric].notna()].iloc[outlier_mask.nonzero()[0]]

        print(f"\n{metric}: {len(outlier_ids)} outliers detected")

        for _, outlier in outlier_ids.iterrows():
            outliers.append({
                'experimentId': outlier['experimentId'],
                'metric': metric,
                'value': outlier[metric],
                'z_score': z_scores[outlier_ids.index.get_loc(outlier.name)],
                'ragConfig': outlier['ragConfig'],
                'actualContextLength': outlier['actualContextLength'],
                'sequence_position': outlier['sequence_position'],
                'prefill_avg_temp': outlier.get('prefill_avg_temp'),
                'prefill_avg_power': outlier.get('prefill_avg_power'),
                'thermal_throttling': any([
                    r.get('thermal', {}).get('throttlingActive', False)
                    for r in outlier['decode_readings'] if r
                ]),
            })

    if outliers:
        df_outliers = pd.DataFrame(outliers)
        df_outliers.to_csv(OUTPUT_DIR / 'outliers_detected.csv', index=False)
        print(f"\n✓ Saved: outliers_detected.csv ({len(df_outliers)} total outlier instances)")

        # Analyze outlier characteristics
        print("\n7.2: Outlier characteristics:")
        print(f"  - RAG config distribution: {df_outliers['ragConfig'].value_counts().to_dict()}")
        print(f"  - Thermal throttling: {df_outliers['thermal_throttling'].sum()} out of {len(df_outliers)}")
        print(f"  - Average temperature: {df_outliers['prefill_avg_temp'].mean():.1f}°C")
    else:
        print("\n✓ No significant outliers detected")

    # Visualization: Outliers in context
    rag_colors = vizconfig.get_rag_colors()

    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    # Plot all points
    for rag_config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
        rag_data = df_inferences[df_inferences['ragConfig'] == rag_config]
        ax.scatter(
            rag_data['actualContextLength'],
            rag_data['decode_tps'],
            alpha=0.4,
            s=20,
            color=rag_colors[rag_config],
            label=rag_config.replace('_', ' ').title()
        )

    # Highlight outliers
    if outliers:
        outlier_decode = df_outliers[df_outliers['metric'] == 'decode_tps']
        if len(outlier_decode) > 0:
            outlier_info = df_inferences[df_inferences['experimentId'].isin(outlier_decode['experimentId'])]
            ax.scatter(
                outlier_info['actualContextLength'],
                outlier_info['decode_tps'],
                s=100,
                facecolors='none',
                edgecolors='red',
                linewidths=2,
                label='Outliers'
            )

    vizconfig.format_axis_labels(ax,
                                xlabel='Context Length (tokens)',
                                ylabel='Decode Throughput (tokens/s)',
                                title='Outlier Detection in Decode Throughput')
    vizconfig.format_legend(ax, loc='best')
    ax.grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'outliers_visualization.png')
    plt.close()

    print("✓ Investigation Area 7 complete")


def investigate_8_experimental_confounds(df_inferences, df_readings):
    """
    Investigation Area 8: Experimental Confound Detection

    Check for systematic patterns that could affect group comparisons:
    - Temporal drift in performance
    - Environmental changes (temperature, battery)
    - Systematic bias in experiment order
    """
    print("\n" + "=" * 80)
    print("INVESTIGATION AREA 8: EXPERIMENTAL CONFOUND DETECTION")
    print("=" * 80)

    # Analysis 8.1: Temporal patterns in key metrics
    print("\n8.1: Testing for temporal drift...")

    temporal_confound_stats = []

    metrics_to_test = [
        'decode_tps', 'totalDuration', 'prefill_avg_temp',
        'prefill_avg_power', 'decode_avg_temp'
    ]

    for metric in metrics_to_test:
        valid_data = df_inferences[['sequence_position', metric]].dropna()
        if len(valid_data) > 10:
            r, p_val = pearsonr(valid_data['sequence_position'], valid_data[metric])

            # Assess magnitude
            if abs(r) >= 0.7:
                magnitude = 'Strong'
            elif abs(r) >= 0.3:
                magnitude = 'Moderate'
            else:
                magnitude = 'Weak'

            temporal_confound_stats.append({
                'metric': metric,
                'correlation': r,
                'p_value': p_val,
                'significant': p_val < 0.05,
                'magnitude': magnitude,
                'n_samples': len(valid_data),
            })

            print(f"\n{metric}:")
            print(f"  - Correlation with sequence: r = {r:.3f} (p = {p_val:.4f})")
            print(f"  - Magnitude: {magnitude}")

    df_confound = pd.DataFrame(temporal_confound_stats)
    df_confound.to_csv(OUTPUT_DIR / 'experimental_confounds.csv', index=False)
    print(f"\n✓ Saved: experimental_confounds.csv")

    # Analysis 8.2: Environmental drift
    print("\n8.2: Environmental pattern analysis...")

    # Temperature progression
    fig, axes = plt.subplots(2, 1, figsize=(vizconfig.FIGSIZE_DOUBLE[0], 5))

    # Temperature over time
    ax = axes[0]
    for phase in ['prefill', 'decode']:
        phase_metric = f'{phase}_avg_temp'
        if phase_metric in df_inferences.columns:
            ax.scatter(
                df_inferences['sequence_position'],
                df_inferences[phase_metric],
                alpha=0.5,
                s=15,
                label=f'{phase.title()} Phase',
                color=vizconfig.get_phase_colors()[phase]
            )

            # Add trend line
            valid_data = df_inferences[['sequence_position', phase_metric]].dropna()
            if len(valid_data) > 5:
                z = np.polyfit(valid_data['sequence_position'], valid_data[phase_metric], 1)
                p = np.poly1d(z)
                x_line = np.linspace(valid_data['sequence_position'].min(),
                                    valid_data['sequence_position'].max(), 100)
                ax.plot(x_line, p(x_line),
                       color=vizconfig.get_phase_colors()[phase],
                       linestyle='--', alpha=0.7, linewidth=1.5)

    vizconfig.format_axis_labels(ax,
                                xlabel='Sequence Position',
                                ylabel='Temperature (°C)',
                                title='Temperature Drift Over Experiment')
    vizconfig.format_legend(ax, loc='best')
    ax.grid(True, alpha=0.3)

    # Power over time
    ax = axes[1]
    for phase in ['prefill', 'decode']:
        phase_metric = f'{phase}_avg_power'
        if phase_metric in df_inferences.columns:
            ax.scatter(
                df_inferences['sequence_position'],
                df_inferences[phase_metric],
                alpha=0.5,
                s=15,
                label=f'{phase.title()} Phase',
                color=vizconfig.get_phase_colors()[phase]
            )

            # Add trend line
            valid_data = df_inferences[['sequence_position', phase_metric]].dropna()
            if len(valid_data) > 5:
                z = np.polyfit(valid_data['sequence_position'], valid_data[phase_metric], 1)
                p = np.poly1d(z)
                x_line = np.linspace(valid_data['sequence_position'].min(),
                                    valid_data['sequence_position'].max(), 100)
                ax.plot(x_line, p(x_line),
                       color=vizconfig.get_phase_colors()[phase],
                       linestyle='--', alpha=0.7, linewidth=1.5)

    vizconfig.format_axis_labels(ax,
                                xlabel='Sequence Position',
                                ylabel='Power (W)',
                                title='Power Consumption Drift Over Experiment')
    vizconfig.format_legend(ax, loc='best')
    ax.grid(True, alpha=0.3)

    plt.tight_layout()
    vizconfig.save_figure(fig, OUTPUT_DIR / 'environmental_drift.png')
    plt.close()

    # Analysis 8.3: Confounding assessment
    print("\n8.3: Confounding assessment...")

    # Check if RAG configs were tested sequentially or randomized
    # (This would require checking the actual order in the dataset)
    rag_order = df_inferences.groupby('sequence_position')['ragConfig'].first()

    # Check for blocks of same RAG config
    rag_changes = (rag_order != rag_order.shift()).sum()
    print(f"\n  - RAG configuration changes: {rag_changes}")
    print(f"  - Expected if randomized: ~{len(rag_order)//2}")
    print(f"  - Expected if sequential: 4 (one per RAG config)")

    if rag_changes <= 10:
        print("\n⚠ WARNING: RAG configs appear to be tested sequentially!")
        print("  This creates potential confounding with temporal drift.")
        print("  Recommendation: Use statistical control (ANCOVA) or stratified analysis.")
    else:
        print("\n✓ RAG configs appear randomized - minimal confounding risk")

    # Summary of confounds
    significant_confounds = df_confound[
        (df_confound['significant']) &
        (df_confound['magnitude'].isin(['Moderate', 'Strong']))
    ]

    if len(significant_confounds) > 0:
        print("\n⚠ CONFOUND SUMMARY:")
        print(f"  Found {len(significant_confounds)} metrics with significant temporal patterns:")
        for _, row in significant_confounds.iterrows():
            print(f"    - {row['metric']}: {row['magnitude']} correlation (r={row['correlation']:.3f})")
    else:
        print("\n✓ No significant confounds detected")

    print("✓ Investigation Area 8 complete")


def generate_summary_statistics(df_inferences, df_readings):
    """Generate summary statistics for the dataset"""
    print("\n" + "=" * 80)
    print("GENERATING SUMMARY STATISTICS")
    print("=" * 80)

    # Overall summary by RAG config
    summary_stats = df_inferences.groupby('ragConfig').agg({
        'actualContextLength': ['mean', 'std', 'min', 'max'],
        'totalDuration': ['mean', 'std', 'median'],
        'prefill_duration': ['mean', 'std'],
        'decode_duration': ['mean', 'std'],
        'prefill_tps': ['mean', 'std'],
        'decode_tps': ['mean', 'std'],
        'prefill_avg_power': ['mean', 'std'],
        'decode_avg_power': ['mean', 'std'],
        'prefill_avg_temp': ['mean', 'std'],
        'decode_avg_temp': ['mean', 'std'],
    })

    summary_stats.to_csv(OUTPUT_DIR / 'summary_statistics_by_rag.csv')
    print("✓ Saved: summary_statistics_by_rag.csv")

    # Reading-level summary
    reading_summary = df_readings.groupby(['ragConfig', 'phase']).agg({
        'cpu': ['mean', 'std', 'min', 'max'],
        'battery_power': ['mean', 'std'],
        'battery_temperature': ['mean', 'std'],
        'dvfs_freq_mean': ['mean', 'std'],
        'memory_process': ['mean', 'std'],
    })

    reading_summary.to_csv(OUTPUT_DIR / 'summary_statistics_readings.csv')
    print("✓ Saved: summary_statistics_readings.csv")

    print("\nDataset Overview:")
    print(f"  Total inferences: {len(df_inferences)}")
    print(f"  Total readings: {len(df_readings)}")
    print(f"  RAG configurations: {df_inferences['ragConfig'].nunique()}")
    print(f"  Context length range: {df_inferences['actualContextLength'].min()}-{df_inferences['actualContextLength'].max()} tokens")
    print(f"  Decode throughput range: {df_inferences['decode_tps'].min():.1f}-{df_inferences['decode_tps'].max():.1f} tokens/s")


def main():
    """Main exploration script"""
    print("=" * 80)
    print("TIER 1 EXPLORATION: LLAMA-3.2-1B-INSTRUCT")
    print("=" * 80)
    print("\nDataset: performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json")
    print("Approach: Hypothesis-generating investigation (discovery, not confirmation)")
    print("\n" + "=" * 80)

    # Load and prepare data
    data, df_inferences, df_readings = load_and_prepare_data()

    # Run all investigations
    investigate_1_system_coupling_analysis(df_inferences, df_readings)
    investigate_2_phase_transition_dynamics(df_inferences, df_readings)
    investigate_3_multi_metric_correlation(df_inferences, df_readings)
    investigate_4_temporal_dynamics(df_inferences, df_readings)
    investigate_5_granularity_effects(df_inferences, df_readings)
    investigate_6_sequential_patterns(df_inferences, df_readings)
    investigate_7_outlier_analysis(df_inferences, df_readings)
    investigate_8_experimental_confounds(df_inferences, df_readings)

    # Summary statistics
    generate_summary_statistics(df_inferences, df_readings)

    print("\n" + "=" * 80)
    print("EXPLORATION COMPLETE")
    print("=" * 80)
    print(f"\nOutputs saved to: {OUTPUT_DIR.absolute()}")
    print("\nNext steps:")
    print("  1. Review all generated visualizations")
    print("  2. Check visualization quality (labels, colors, readability)")
    print("  3. Write EXPLORATION_FINDINGS.md with embedded figures")
    print("  4. Identify research questions for Tier 2 analysis")


if __name__ == '__main__':
    main()
