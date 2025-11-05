#!/usr/bin/env python3
"""
GoLLM Academic Experiment Analysis & Visualization
Analyzes mobile LLM+RAG performance data with comprehensive visualizations
"""

import json
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from typing import Dict, List, Tuple
import warnings

# Import metrics computation utilities (moved from real-time collection)
from metrics_utils import (
    calculate_power_consumption,
    calculate_frequency_variance,
    calculate_core_utilization,
    analyze_scaling_activity,
)

warnings.filterwarnings('ignore')

# Set style for publication-quality plots
sns.set_style("whitegrid")
plt.rcParams['figure.dpi'] = 150
plt.rcParams['savefig.dpi'] = 300
plt.rcParams['font.size'] = 10
plt.rcParams['figure.figsize'] = (12, 6)


class ExperimentAnalyzer:
    """Analyzes GoLLM academic experiment datasets"""

    def __init__(self, json_files: List[str]):
        """
        Initialize analyzer with experiment JSON files

        Args:
            json_files: List of paths to experiment JSON files
        """
        self.json_files = json_files
        self.data = []
        self.df_inferences = None
        self.df_readings = None

        self._load_data()
        self._process_data()

    def _load_data(self):
        """Load all JSON experiment files"""
        print("Loading experiment data...")
        for file_path in self.json_files:
            print(f"  - {Path(file_path).name}")
            with open(file_path, 'r') as f:
                self.data.append(json.load(f))

    def _process_data(self):
        """Process JSON data into pandas DataFrames"""
        print("\nProcessing data into structured format...")

        # Flatten inference-level data
        inference_records = []
        readings_records = []

        for session_data in self.data:
            session_id = session_data['sessionInfo']['sessionId']

            for inference in session_data['inferences']:
                # Inference-level metrics
                inf_record = {
                    'sessionId': session_id,
                    'inferenceId': inference['inferenceId'],
                    'modelName': inference['modelName'],
                    'contextLength': inference['contextLength'],
                    'contextLabel': inference.get('contextConfig', {}).get('label', 'unknown'),
                    'ragChunks': inference.get('contextConfig', {}).get('ragChunks', 0),
                    'actualTokens': inference.get('contextConfig', {}).get('tokens', 0),
                    'totalDuration': inference['totalDuration'],
                    'tokenCount': inference['tokenCount'],
                    'startTime': inference['startTime'],
                    'endTime': inference['endTime'],

                    # Prefill phase
                    'prefill_duration': inference['phases']['prefill']['duration'],
                    'prefill_tokens': inference['phases']['prefill']['tokenCount'],
                    'prefill_tps': inference['phases']['prefill']['tokensPerSecond'],

                    # Decode phase
                    'decode_duration': inference['phases']['decode']['duration'],
                    'decode_tokens': inference['phases']['decode']['tokenCount'],
                    'decode_tps': inference['phases']['decode']['tokensPerSecond'],
                }
                inference_records.append(inf_record)

                # Process prefill readings (high-frequency 50ms samples)
                for idx, reading in enumerate(inference['phases']['prefill']['readings']):
                    readings_records.append(self._extract_reading(
                        reading, inference['inferenceId'], 'prefill', idx,
                        inference['modelName'], inference['contextLength']
                    ))

                # Process decode readings (per-token samples)
                for idx, reading in enumerate(inference['phases']['decode']['readings']):
                    readings_records.append(self._extract_reading(
                        reading, inference['inferenceId'], 'decode', idx,
                        inference['modelName'], inference['contextLength']
                    ))

        self.df_inferences = pd.DataFrame(inference_records)
        self.df_readings = pd.DataFrame(readings_records)

        # Compute derived metrics (moved from real-time collection to analysis)
        print("\nComputing derived metrics...")
        self._compute_derived_metrics()

        print(f"✓ Loaded {len(self.df_inferences)} inferences")
        print(f"✓ Loaded {len(self.df_readings)} system readings")
        print(f"✓ Models: {self.df_inferences['modelName'].unique().tolist()}")
        print(f"✓ RAG configs: {sorted(self.df_inferences['contextLength'].unique())}")

    def _extract_reading(self, reading: Dict, inference_id: str, phase: str,
                        idx: int, model: str, context_len: int) -> Dict:
        """
        Extract RAW system metrics from a reading

        Note: Computed metrics (power, frequency variance, core utilization, scaling activity)
        are calculated AFTER loading via metrics_utils to minimize collection overhead.
        """
        return {
            'inferenceId': inference_id,
            'phase': phase,
            'readingIdx': idx,
            'modelName': model,
            'contextLength': context_len,
            'timestamp': reading.get('timestamp', 0),

            # Memory
            'memory_system': reading.get('memory', {}).get('system', np.nan),
            'memory_process': reading.get('memory', {}).get('process', np.nan),

            # Battery (RAW values - power computed later)
            'battery_level': reading.get('battery', {}).get('level', np.nan),
            'battery_current': reading.get('battery', {}).get('currentDraw', np.nan),
            'battery_voltage': reading.get('battery', {}).get('voltage', np.nan),
            'battery_temp': reading.get('battery', {}).get('temperature', np.nan),

            # Thermal
            'thermal_status': reading.get('thermal', {}).get('deviceStatus', 'UNKNOWN'),
            'throttling': reading.get('thermal', {}).get('throttlingActive', False),

            # DVFS (RAW values - variance/utilization/scaling computed later)
            'dvfs_avg_freq': reading.get('dvfs', {}).get('avgFrequencyKhz', np.nan),
            'dvfs_active_cores': reading.get('dvfs', {}).get('activeCores', np.nan),
            'dvfs_core_count': reading.get('dvfs', {}).get('coreCount', np.nan),
            'dvfs_frequencies': reading.get('dvfs', {}).get('frequenciesKhz', []),
        }

    def _compute_derived_metrics(self):
        """
        Compute derived metrics from raw data

        This method calculates metrics that were previously computed during real-time
        collection but are now computed during analysis to reduce collection overhead.

        Metrics computed:
        - battery_power: From current (μA) and voltage (μV)
        - dvfs_freq_variance: Variance of frequency array
        - dvfs_core_utilization: Active cores / total cores
        - dvfs_scaling_pattern: Scaling behavior pattern
        - dvfs_scaling_efficiency: Frequency utilization efficiency
        """
        if self.df_readings is None or len(self.df_readings) == 0:
            print("  ⚠️ No readings to compute metrics for")
            return

        # Compute battery power from current and voltage
        print("  - Computing battery power consumption...")
        self.df_readings['battery_power'] = self.df_readings.apply(
            lambda row: calculate_power_consumption(
                row['battery_current'],
                row['battery_voltage']
            ),
            axis=1
        )

        # Compute DVFS frequency variance
        print("  - Computing DVFS frequency variance...")
        self.df_readings['dvfs_freq_variance'] = self.df_readings['dvfs_frequencies'].apply(
            lambda freqs: calculate_frequency_variance(freqs) if isinstance(freqs, list) and len(freqs) > 0 else np.nan
        )

        # Compute core utilization
        print("  - Computing core utilization...")
        self.df_readings['dvfs_core_utilization'] = self.df_readings.apply(
            lambda row: calculate_core_utilization(
                row['dvfs_active_cores'],
                row['dvfs_core_count']
            ) if pd.notna(row['dvfs_active_cores']) and pd.notna(row['dvfs_core_count']) else np.nan,
            axis=1
        )

        # Compute scaling activity analysis
        print("  - Analyzing DVFS scaling patterns...")
        scaling_analysis = self.df_readings['dvfs_frequencies'].apply(
            lambda freqs: analyze_scaling_activity(freqs) if isinstance(freqs, list) and len(freqs) > 0 else {
                'scalingActive': False, 'pattern': 'unknown', 'efficiency': 0.0
            }
        )
        self.df_readings['dvfs_scaling_pattern'] = scaling_analysis.apply(lambda x: x['pattern'])
        self.df_readings['dvfs_scaling_efficiency'] = scaling_analysis.apply(lambda x: x['efficiency'])

        print(f"  ✓ Computed {len(self.df_readings)} readings with derived metrics")

    # ========== VISUALIZATION METHODS ==========

    def plot_time_series_dynamics(self, save_path: str = None):
        """
        Plot 1: Time-series line plots for power/frequency dynamics
        Shows power consumption and CPU frequency over inference timeline
        """
        print("\n[1/6] Generating time-series dynamics plot...")

        fig, axes = plt.subplots(3, 1, figsize=(14, 10), sharex=True)

        # Select one inference per RAG configuration for clarity
        sample_inferences = self.df_inferences.groupby('contextLength').first()['inferenceId'].values

        for inference_id in sample_inferences:
            readings = self.df_readings[self.df_readings['inferenceId'] == inference_id].copy()
            readings = readings.sort_values('readingIdx')

            # Get metadata
            context_len = readings['contextLength'].iloc[0]
            model = readings['modelName'].iloc[0]

            # Normalize time to start at 0
            readings['time_ms'] = (readings['timestamp'] - readings['timestamp'].min())

            label = f"{context_len}tok ({model.split('-')[0]})"

            # Plot 1: Power consumption
            ax1 = axes[0]
            prefill = readings[readings['phase'] == 'prefill']
            decode = readings[readings['phase'] == 'decode']

            ax1.plot(prefill['time_ms'], prefill['battery_power'] * 1000,
                    linewidth=2, alpha=0.8, label=f"{label} (prefill)")
            ax1.plot(decode['time_ms'], decode['battery_power'] * 1000,
                    linewidth=2, linestyle='--', alpha=0.8, label=f"{label} (decode)")

            # Plot 2: CPU frequency
            ax2 = axes[1]
            ax2.plot(prefill['time_ms'], prefill['dvfs_avg_freq'] / 1000,
                    linewidth=2, alpha=0.8)
            ax2.plot(decode['time_ms'], decode['dvfs_avg_freq'] / 1000,
                    linewidth=2, linestyle='--', alpha=0.8)

            # Plot 3: Memory usage
            ax3 = axes[2]
            ax3.plot(prefill['time_ms'], prefill['memory_process'],
                    linewidth=2, alpha=0.8)
            ax3.plot(decode['time_ms'], decode['memory_process'],
                    linewidth=2, linestyle='--', alpha=0.8)

        # Configure axes
        axes[0].set_ylabel('Power (mW)', fontweight='bold')
        axes[0].legend(loc='upper left', fontsize=8, ncol=2)
        axes[0].set_title('Mobile LLM Inference: System Dynamics Across RAG Configurations',
                         fontsize=12, fontweight='bold', pad=10)

        axes[1].set_ylabel('CPU Freq (MHz)', fontweight='bold')
        axes[1].axhline(y=2.4, color='red', linestyle=':', alpha=0.3, label='Max freq')

        axes[2].set_ylabel('Memory (MB)', fontweight='bold')
        axes[2].set_xlabel('Time (ms)', fontweight='bold')

        # Add phase boundary annotations
        for ax in axes:
            ax.grid(True, alpha=0.3)
            ax.axvline(x=300, color='gray', linestyle=':', alpha=0.5, linewidth=1)
            ax.text(150, ax.get_ylim()[1] * 0.95, 'Prefill',
                   ha='center', fontsize=9, color='gray')
            ax.text(1500, ax.get_ylim()[1] * 0.95, 'Decode',
                   ha='center', fontsize=9, color='gray')

        plt.tight_layout()
        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

    def plot_throttling_heatmap(self, save_path: str = None):
        """
        Plot 2: Heatmap for throttling visualization
        Shows CPU frequency across experiments and token generation
        """
        print("\n[2/6] Generating throttling heatmap...")

        # Focus on decode phase (where throttling matters most)
        decode_data = self.df_readings[self.df_readings['phase'] == 'decode'].copy()

        # Create pivot table: rows=inference, cols=token progression
        pivot = decode_data.pivot_table(
            values='dvfs_avg_freq',
            index='inferenceId',
            columns='readingIdx',
            aggfunc='mean'
        )

        # Convert kHz to MHz for readability
        pivot = pivot / 1000

        fig, ax = plt.subplots(figsize=(14, 6))

        sns.heatmap(pivot, cmap='RdYlGn', ax=ax,
                   cbar_kws={'label': 'CPU Frequency (MHz)'},
                   vmin=0.5, vmax=2.5, linewidths=0.5, linecolor='white')

        ax.set_title('CPU Frequency Scaling During Token Generation (Decode Phase)',
                    fontsize=12, fontweight='bold', pad=10)
        ax.set_xlabel('Token ID (Generation Progress)', fontweight='bold')
        ax.set_ylabel('Experiment ID', fontweight='bold')

        # Simplify y-axis labels
        yticks = ax.get_yticks()
        if len(yticks) > 10:
            ax.set_yticks(yticks[::2])

        plt.tight_layout()
        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

        # Print throttling statistics
        throttle_counts = decode_data.groupby('contextLength')['throttling'].sum()
        print("\n  Throttling incidents by RAG configuration:")
        for context_len, count in throttle_counts.items():
            print(f"    {context_len} tokens: {int(count)} events")

    def plot_rag_impact_boxplots(self, save_path: str = None):
        """
        Plot 3: Box plots for RAG impact comparison
        Compares performance distributions across RAG configurations
        """
        print("\n[3/6] Generating RAG impact box plots...")

        fig, axes = plt.subplots(2, 2, figsize=(14, 10))

        # Prepare data with proper labels
        df = self.df_inferences.copy()
        df['contextLabel'] = pd.Categorical(
            df['contextLength'].map({
                100: 'No RAG\n(100 tok)',
                700: 'Light RAG\n(700 tok)',
                1200: 'Medium RAG\n(1200 tok)',
                1900: 'Heavy RAG\n(1900 tok)'
            }),
            categories=['No RAG\n(100 tok)', 'Light RAG\n(700 tok)',
                       'Medium RAG\n(1200 tok)', 'Heavy RAG\n(1900 tok)'],
            ordered=True
        )

        # Plot 1: Decode throughput
        sns.boxplot(data=df, x='contextLabel', y='decode_tps',
                   hue='modelName', ax=axes[0, 0], palette='Set2')
        axes[0, 0].set_title('Decode Throughput (Tokens/Second)', fontweight='bold')
        axes[0, 0].set_xlabel('')
        axes[0, 0].set_ylabel('Tokens/Second', fontweight='bold')
        axes[0, 0].legend(title='Model', fontsize=8)

        # Plot 2: Prefill duration
        sns.boxplot(data=df, x='contextLabel', y='prefill_duration',
                   hue='modelName', ax=axes[0, 1], palette='Set2')
        axes[0, 1].set_title('Prefill Duration (Context Processing)', fontweight='bold')
        axes[0, 1].set_xlabel('')
        axes[0, 1].set_ylabel('Duration (ms)', fontweight='bold')
        axes[0, 1].legend(title='Model', fontsize=8)

        # Plot 3: Total duration
        sns.boxplot(data=df, x='contextLabel', y='totalDuration',
                   hue='modelName', ax=axes[1, 0], palette='Set2')
        axes[1, 0].set_title('Total Inference Duration', fontweight='bold')
        axes[1, 0].set_xlabel('RAG Configuration', fontweight='bold')
        axes[1, 0].set_ylabel('Duration (ms)', fontweight='bold')
        axes[1, 0].legend(title='Model', fontsize=8)

        # Plot 4: Memory overhead (from decode phase)
        memory_by_rag = self.df_readings[
            self.df_readings['phase'] == 'decode'
        ].groupby(['inferenceId', 'contextLength', 'modelName'])['memory_process'].mean().reset_index()
        memory_by_rag['contextLabel'] = pd.Categorical(
            memory_by_rag['contextLength'].map({
                100: 'No RAG\n(100 tok)',
                700: 'Light RAG\n(700 tok)',
                1200: 'Medium RAG\n(1200 tok)',
                1900: 'Heavy RAG\n(1900 tok)'
            }),
            categories=['No RAG\n(100 tok)', 'Light RAG\n(700 tok)',
                       'Medium RAG\n(1200 tok)', 'Heavy RAG\n(1900 tok)'],
            ordered=True
        )

        sns.boxplot(data=memory_by_rag, x='contextLabel', y='memory_process',
                   hue='modelName', ax=axes[1, 1], palette='Set2')
        axes[1, 1].set_title('Memory Overhead (Process RAM)', fontweight='bold')
        axes[1, 1].set_xlabel('RAG Configuration', fontweight='bold')
        axes[1, 1].set_ylabel('Memory (MB)', fontweight='bold')
        axes[1, 1].legend(title='Model', fontsize=8)

        plt.suptitle('RAG Impact on Mobile LLM Performance',
                    fontsize=14, fontweight='bold', y=0.995)
        plt.tight_layout()

        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

    def plot_phase_breakdown(self, save_path: str = None):
        """
        Plot 4: Stacked bar charts for prefill vs decode duration
        Shows how inference time is split between phases
        """
        print("\n[4/6] Generating phase breakdown stacked bar chart...")

        df = self.df_inferences.copy()

        # Group by model and RAG config
        grouped = df.groupby(['modelName', 'contextLength']).agg({
            'prefill_duration': 'mean',
            'decode_duration': 'mean'
        }).reset_index()

        # Create labels
        grouped['label'] = grouped['contextLength'].astype(str) + ' tok'

        fig, ax = plt.subplots(figsize=(12, 6))

        # Get unique models and RAG configs
        models = grouped['modelName'].unique()
        x_positions = np.arange(len(grouped))
        width = 0.6

        # Plot stacked bars
        p1 = ax.bar(x_positions, grouped['prefill_duration'], width,
                   label='Prefill (Context Processing)', color='#3498db', alpha=0.8)
        p2 = ax.bar(x_positions, grouped['decode_duration'], width,
                   bottom=grouped['prefill_duration'],
                   label='Decode (Token Generation)', color='#e74c3c', alpha=0.8)

        # Configure plot
        ax.set_ylabel('Duration (ms)', fontweight='bold')
        ax.set_xlabel('Model × RAG Configuration', fontweight='bold')
        ax.set_title('Inference Time Breakdown: Prefill vs Decode Phases',
                    fontsize=12, fontweight='bold', pad=10)
        ax.set_xticks(x_positions)
        ax.set_xticklabels([f"{row['modelName'].split('-')[0]}\n{row['label']}"
                           for _, row in grouped.iterrows()],
                          rotation=45, ha='right', fontsize=8)
        ax.legend(loc='upper left')
        ax.grid(axis='y', alpha=0.3)

        # Add percentage labels on bars
        for idx, row in grouped.iterrows():
            total = row['prefill_duration'] + row['decode_duration']
            prefill_pct = (row['prefill_duration'] / total) * 100
            decode_pct = (row['decode_duration'] / total) * 100

            # Prefill label
            ax.text(x_positions[idx], row['prefill_duration'] / 2,
                   f"{prefill_pct:.0f}%", ha='center', va='center',
                   fontsize=8, fontweight='bold', color='white')

            # Decode label
            ax.text(x_positions[idx], row['prefill_duration'] + row['decode_duration'] / 2,
                   f"{decode_pct:.0f}%", ha='center', va='center',
                   fontsize=8, fontweight='bold', color='white')

        plt.tight_layout()
        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

        # Print statistics
        print("\n  Prefill dominance by RAG configuration:")
        for context_len in sorted(grouped['contextLength'].unique()):
            subset = grouped[grouped['contextLength'] == context_len]
            avg_prefill_pct = (subset['prefill_duration'] /
                             (subset['prefill_duration'] + subset['decode_duration'])) * 100
            print(f"    {context_len} tokens: {avg_prefill_pct.mean():.1f}% prefill")

    def plot_power_frequency_correlation(self, save_path: str = None):
        """
        Plot 5: Dual-axis plots for power vs frequency correlation
        Shows relationship between CPU frequency and power consumption
        """
        print("\n[5/6] Generating power-frequency correlation plot...")

        # Select representative inferences (one per RAG config)
        sample_inferences = self.df_inferences.groupby('contextLength').first()['inferenceId'].values

        fig, axes = plt.subplots(len(sample_inferences), 1,
                                figsize=(12, 3 * len(sample_inferences)),
                                sharex=True)

        if len(sample_inferences) == 1:
            axes = [axes]

        for idx, inference_id in enumerate(sample_inferences):
            readings = self.df_readings[
                (self.df_readings['inferenceId'] == inference_id) &
                (self.df_readings['phase'] == 'decode')
            ].copy().sort_values('readingIdx')

            context_len = readings['contextLength'].iloc[0]
            model = readings['modelName'].iloc[0]

            ax1 = axes[idx]
            ax2 = ax1.twinx()

            # Plot power on left axis
            line1 = ax1.plot(readings['readingIdx'], readings['battery_power'] * 1000,
                           'b-', linewidth=2, label='Power Consumption', alpha=0.7)

            # Plot frequency on right axis
            line2 = ax2.plot(readings['readingIdx'], readings['dvfs_avg_freq'] / 1000,
                           'r-', linewidth=2, label='CPU Frequency', alpha=0.7)

            # Configure axes
            ax1.set_ylabel('Power (mW)', color='b', fontweight='bold')
            ax1.tick_params(axis='y', labelcolor='b')
            ax2.set_ylabel('CPU Frequency (MHz)', color='r', fontweight='bold')
            ax2.tick_params(axis='y', labelcolor='r')

            ax1.set_title(f"{model.split('-')[0]} @ {context_len} tokens",
                         fontweight='bold', fontsize=10)
            ax1.grid(True, alpha=0.3)

            # Combine legends
            lines = line1 + line2
            labels = [l.get_label() for l in lines]
            ax1.legend(lines, labels, loc='upper left', fontsize=8)

        axes[-1].set_xlabel('Token ID (Generation Progress)', fontweight='bold')

        fig.suptitle('Power Consumption vs CPU Frequency During Decode Phase',
                    fontsize=12, fontweight='bold', y=0.995)
        plt.tight_layout()

        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

    def plot_comprehensive_summary(self, save_path: str = None):
        """
        Plot 6: Comprehensive summary dashboard
        Single-page overview of key metrics
        """
        print("\n[6/6] Generating comprehensive summary dashboard...")

        fig = plt.figure(figsize=(16, 10))
        gs = fig.add_gridspec(3, 3, hspace=0.3, wspace=0.3)

        df = self.df_inferences.copy()

        # 1. Throughput comparison
        ax1 = fig.add_subplot(gs[0, 0])
        df_grouped = df.groupby(['modelName', 'contextLength'])['decode_tps'].mean().reset_index()
        for model in df['modelName'].unique():
            model_data = df_grouped[df_grouped['modelName'] == model]
            ax1.plot(model_data['contextLength'], model_data['decode_tps'],
                    marker='o', linewidth=2, label=model.split('-')[0])
        ax1.set_xlabel('Context Length (tokens)', fontweight='bold')
        ax1.set_ylabel('Tokens/Second', fontweight='bold')
        ax1.set_title('Decode Throughput vs RAG Context', fontweight='bold')
        ax1.legend(fontsize=8)
        ax1.grid(True, alpha=0.3)

        # 2. Prefill scaling
        ax2 = fig.add_subplot(gs[0, 1])
        df_grouped = df.groupby(['modelName', 'contextLength'])['prefill_duration'].mean().reset_index()
        for model in df['modelName'].unique():
            model_data = df_grouped[df_grouped['modelName'] == model]
            ax2.plot(model_data['contextLength'], model_data['prefill_duration'],
                    marker='s', linewidth=2, label=model.split('-')[0])
        ax2.set_xlabel('Context Length (tokens)', fontweight='bold')
        ax2.set_ylabel('Duration (ms)', fontweight='bold')
        ax2.set_title('Prefill Duration Scaling', fontweight='bold')
        ax2.legend(fontsize=8)
        ax2.grid(True, alpha=0.3)

        # 3. Memory usage
        ax3 = fig.add_subplot(gs[0, 2])
        memory_stats = self.df_readings[
            self.df_readings['phase'] == 'decode'
        ].groupby(['modelName', 'contextLength'])['memory_process'].mean().reset_index()

        x_pos = np.arange(len(memory_stats))
        colors = ['#3498db' if 'Qwen' in m else '#e74c3c' for m in memory_stats['modelName']]
        ax3.bar(x_pos, memory_stats['memory_process'], color=colors, alpha=0.7)
        ax3.set_xticks(x_pos)
        ax3.set_xticklabels([f"{m.split('-')[0]}\n{c}tok"
                            for m, c in zip(memory_stats['modelName'],
                                          memory_stats['contextLength'])],
                           fontsize=7, rotation=45, ha='right')
        ax3.set_ylabel('Memory (MB)', fontweight='bold')
        ax3.set_title('Memory Overhead', fontweight='bold')
        ax3.grid(axis='y', alpha=0.3)

        # 4. Power consumption distribution
        ax4 = fig.add_subplot(gs[1, :2])
        power_data = self.df_readings[self.df_readings['phase'] == 'decode'].copy()
        power_data['contextLabel'] = power_data['contextLength'].map({
            100: '100tok', 700: '700tok', 1200: '1200tok', 1900: '1900tok'
        })
        sns.violinplot(data=power_data, x='contextLabel', y='battery_power',
                      hue='modelName', ax=ax4, palette='Set2', split=True)
        ax4.set_xlabel('RAG Configuration', fontweight='bold')
        ax4.set_ylabel('Power (W)', fontweight='bold')
        ax4.set_title('Power Consumption Distribution', fontweight='bold')
        ax4.legend(title='Model', fontsize=8)

        # 5. Thermal incidents
        ax5 = fig.add_subplot(gs[1, 2])
        thermal_counts = self.df_readings.groupby('contextLength')['throttling'].sum()
        ax5.bar(range(len(thermal_counts)), thermal_counts.values, color='coral', alpha=0.7)
        ax5.set_xticks(range(len(thermal_counts)))
        ax5.set_xticklabels([f"{int(c)}tok" for c in thermal_counts.index], fontsize=8)
        ax5.set_ylabel('Throttling Events', fontweight='bold')
        ax5.set_title('Thermal Throttling', fontweight='bold')
        ax5.grid(axis='y', alpha=0.3)

        # 6. Battery temperature
        ax6 = fig.add_subplot(gs[2, :])
        sample_inference = df.iloc[0]['inferenceId']
        temp_data = self.df_readings[self.df_readings['inferenceId'] == sample_inference].copy()
        temp_data['time_ms'] = (temp_data['timestamp'] - temp_data['timestamp'].min())

        ax6_twin = ax6.twinx()
        line1 = ax6.plot(temp_data['time_ms'], temp_data['battery_temp'],
                        'orange', linewidth=2, label='Battery Temperature')
        line2 = ax6_twin.plot(temp_data['time_ms'], temp_data['dvfs_avg_freq'] / 1000,
                             'purple', linewidth=2, label='CPU Frequency', alpha=0.6)

        ax6.set_xlabel('Time (ms)', fontweight='bold')
        ax6.set_ylabel('Temperature (°C)', color='orange', fontweight='bold')
        ax6_twin.set_ylabel('CPU Frequency (MHz)', color='purple', fontweight='bold')
        ax6.set_title('Battery Temperature & CPU Frequency Evolution (Sample Inference)',
                     fontweight='bold')
        ax6.grid(True, alpha=0.3)

        lines = line1 + line2
        labels = [l.get_label() for l in lines]
        ax6.legend(lines, labels, loc='upper left', fontsize=8)

        fig.suptitle('GoLLM Mobile LLM+RAG Performance Dashboard',
                    fontsize=14, fontweight='bold', y=0.995)

        if save_path:
            plt.savefig(save_path, bbox_inches='tight')
            print(f"  ✓ Saved to {save_path}")
        plt.show()

    def generate_all_plots(self, output_dir: str = 'analysis_output'):
        """Generate all visualization plots and save to directory"""
        output_path = Path(output_dir)
        output_path.mkdir(exist_ok=True)

        print(f"\n{'='*60}")
        print(f"Generating all visualizations...")
        print(f"Output directory: {output_path.absolute()}")
        print(f"{'='*60}")

        self.plot_time_series_dynamics(output_path / '1_time_series_dynamics.png')
        self.plot_throttling_heatmap(output_path / '2_throttling_heatmap.png')
        self.plot_rag_impact_boxplots(output_path / '3_rag_impact_boxplots.png')
        self.plot_phase_breakdown(output_path / '4_phase_breakdown.png')
        self.plot_power_frequency_correlation(output_path / '5_power_frequency_correlation.png')
        self.plot_comprehensive_summary(output_path / '6_comprehensive_summary.png')

        print(f"\n{'='*60}")
        print(f"✓ All visualizations completed!")
        print(f"{'='*60}\n")

    def print_summary_statistics(self):
        """Print comprehensive summary statistics"""
        print(f"\n{'='*60}")
        print("SUMMARY STATISTICS")
        print(f"{'='*60}\n")

        df = self.df_inferences

        print("1. OVERALL PERFORMANCE")
        print("-" * 40)
        print(f"Total experiments: {len(df)}")
        print(f"Models tested: {df['modelName'].nunique()}")
        print(f"RAG configurations: {df['contextLength'].nunique()}")
        print(f"Total inference time: {df['totalDuration'].sum() / 1000:.1f} seconds")
        print(f"Avg inference duration: {df['totalDuration'].mean():.1f} ms")

        print("\n2. THROUGHPUT BY MODEL")
        print("-" * 40)
        for model in df['modelName'].unique():
            model_data = df[df['modelName'] == model]
            print(f"\n{model}:")
            print(f"  Prefill: {model_data['prefill_tps'].mean():.2f} tok/s")
            print(f"  Decode:  {model_data['decode_tps'].mean():.2f} tok/s")

        print("\n3. RAG IMPACT ON PREFILL TIME")
        print("-" * 40)
        for context_len in sorted(df['contextLength'].unique()):
            subset = df[df['contextLength'] == context_len]
            print(f"{context_len} tokens: {subset['prefill_duration'].mean():.1f} ms (±{subset['prefill_duration'].std():.1f})")

        print("\n4. MEMORY OVERHEAD")
        print("-" * 40)
        memory_stats = self.df_readings[
            self.df_readings['phase'] == 'decode'
        ].groupby('contextLength')['memory_process'].mean()

        for context_len, mem in memory_stats.items():
            print(f"{context_len} tokens: {mem:.1f} MB")

        print("\n5. THERMAL EVENTS")
        print("-" * 40)
        throttle_counts = self.df_readings.groupby('contextLength')['throttling'].sum()
        total_readings = self.df_readings.groupby('contextLength').size()

        for context_len in sorted(throttle_counts.index):
            count = throttle_counts[context_len]
            total = total_readings[context_len]
            pct = (count / total) * 100 if total > 0 else 0
            print(f"{context_len} tokens: {int(count)} events ({pct:.1f}% of readings)")

        print(f"\n{'='*60}\n")


def main():
    """Main execution function"""

    # Define experiment files
    experiment_files = [
        'academic_session_academic_experiment_1757320184539_2025-09-08T08-33-15-575Z.json',
        'academic_session_academic_experiment_1757320640069_2025-09-08T08-45-11-890Z.json'
    ]

    # Initialize analyzer
    analyzer = ExperimentAnalyzer(experiment_files)

    # Print summary statistics
    analyzer.print_summary_statistics()

    # Generate all visualizations
    analyzer.generate_all_plots(output_dir='analysis_output')

    print("\n✨ Analysis complete! Check the 'analysis_output' directory for plots.\n")


if __name__ == '__main__':
    main()
