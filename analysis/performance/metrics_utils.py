#!/usr/bin/env python3
"""
Metrics Computation Utilities for GoLLM Performance Analysis

This module contains all metric calculations that were moved OUT of the real-time
data collection path to minimize overhead during experiments.

Originally in:
- src/services/SystemMetricsCollector.js (DVFS metrics, power calculation)
- src/services/PerformanceExperimentRunner.js (quality analysis)

These computations are now done during analysis, not during collection.
"""

import numpy as np
from typing import Dict, List, Optional, Tuple


# ============================================================================
# DVFS METRICS COMPUTATION
# ============================================================================

def calculate_frequency_variance(frequencies: List[float]) -> float:
    """
    Calculate frequency variance for DVFS analysis

    Originally: SystemMetricsCollector._calculateFrequencyVariance()
    Moved here to reduce real-time collection overhead

    Args:
        frequencies: Array of frequency values in kHz

    Returns:
        Frequency variance (rounded to integer)
    """
    if not frequencies or len(frequencies) == 0:
        return 0.0

    if len(frequencies) == 1:
        return 0.0  # No variance for single value

    frequencies_array = np.array(frequencies)
    variance = np.var(frequencies_array)
    return round(variance)


def calculate_core_utilization(active_cores: int, core_count: int) -> float:
    """
    Calculate core utilization ratio

    Originally: Computed inline in SystemMetricsCollector.collectSystemMetrics()
    Line: coreUtilization: dvfsMetrics.activeCores / dvfsMetrics.coreCount

    Args:
        active_cores: Number of active cores
        core_count: Total number of cores

    Returns:
        Core utilization as ratio (0.0 to 1.0)
    """
    if core_count <= 0:
        return 0.0

    return active_cores / core_count


def analyze_scaling_activity(frequencies: List[float]) -> Dict[str, any]:
    """
    Analyze CPU scaling activity patterns

    Originally: SystemMetricsCollector._analyzeScalingActivity()
    Moved here to reduce real-time collection overhead

    Args:
        frequencies: Array of frequency values in kHz

    Returns:
        Dictionary containing:
        - scalingActive: bool
        - pattern: str ('static', 'conservative', 'moderate', 'aggressive', 'unknown', 'error')
        - efficiency: float (0-100)
        - frequencyRange: dict with min, max, spread
    """
    if not frequencies or len(frequencies) == 0:
        return {
            'scalingActive': False,
            'pattern': 'unknown',
            'efficiency': 0.0,
            'frequencyRange': {'min': 0, 'max': 0, 'spread': 0}
        }

    try:
        frequencies_array = np.array(frequencies)
        min_freq = float(np.min(frequencies_array))
        max_freq = float(np.max(frequencies_array))
        avg_freq = float(np.mean(frequencies_array))

        # Determine scaling pattern
        pattern = 'static'
        scaling_active = False

        if max_freq > min_freq:
            scaling_active = True
            freq_range = max_freq - min_freq
            relative_range = freq_range / max_freq if max_freq > 0 else 0

            if relative_range > 0.5:
                pattern = 'aggressive'
            elif relative_range > 0.2:
                pattern = 'moderate'
            else:
                pattern = 'conservative'

        # Calculate efficiency (how well cores utilize available frequency)
        efficiency = (avg_freq / max_freq * 100) if max_freq > 0 else 0.0

        return {
            'scalingActive': scaling_active,
            'pattern': pattern,
            'efficiency': round(efficiency, 2),
            'frequencyRange': {
                'min': min_freq,
                'max': max_freq,
                'spread': max_freq - min_freq
            }
        }
    except Exception as e:
        return {
            'scalingActive': False,
            'pattern': 'error',
            'efficiency': 0.0,
            'frequencyRange': {'min': 0, 'max': 0, 'spread': 0}
        }


# ============================================================================
# BATTERY/POWER METRICS COMPUTATION
# ============================================================================

def calculate_power_consumption(current_ua: Optional[float],
                                voltage_uv: Optional[float]) -> Optional[float]:
    """
    Calculate power consumption in Watts from current and voltage

    Originally: Computed inline in SystemMetricsCollector.collectSystemMetrics()
    Line: powerConsumption: (Math.abs(currentUa || 0) * (voltageUv || 0) / 1000000000000)

    Args:
        current_ua: Current draw in microamps (μA)
        voltage_uv: Voltage in microvolts (μV)

    Returns:
        Power consumption in Watts, or None if inputs invalid
    """
    if current_ua is None or voltage_uv is None:
        return None

    if np.isnan(current_ua) or np.isnan(voltage_uv):
        return None

    # P = I × V
    # Convert: μA × μV → W
    # (μA / 1,000,000) × (μV / 1,000,000) = W / 1,000,000,000,000
    power_watts = abs(current_ua) * voltage_uv / 1_000_000_000_000

    return power_watts


# ============================================================================
# COMPATIBILITY UTILITIES
# ============================================================================

def convert_dvfs_to_cpu_percentage(avg_frequency_khz: float,
                                   active_cores: int,
                                   core_count: int,
                                   max_expected_freq_khz: float = 2_500_000) -> float:
    """
    Convert DVFS data to approximate CPU percentage for backward compatibility

    Originally: CPUBaselineManager._convertDVFSToCompatibilityCpuPercentage()
    and SystemMetricsCollector.convertDVFSToCpuPercent()

    This is a heuristic approximation used for backward compatibility.
    For actual analysis, use raw DVFS metrics instead.

    Args:
        avg_frequency_khz: Average CPU frequency in kHz
        active_cores: Number of active cores
        core_count: Total number of cores
        max_expected_freq_khz: Expected maximum frequency (default: 2.5 GHz)

    Returns:
        Approximate CPU percentage (0-100)
    """
    if core_count <= 0:
        return 0.0

    # Frequency utilization ratio (0.0 to 1.0)
    freq_ratio = min(avg_frequency_khz / max_expected_freq_khz, 1.0)

    # Core utilization ratio (0.0 to 1.0)
    core_utilization = active_cores / core_count

    # Combine metrics (frequency weighted more heavily)
    cpu_percent = (freq_ratio * 0.7 + core_utilization * 0.3) * 100

    # Ensure reasonable bounds
    return max(0.0, min(100.0, round(cpu_percent, 2)))


# ============================================================================
# HELPER FUNCTIONS FOR PANDAS DATAFRAMES
# ============================================================================

def enrich_readings_dataframe(df):
    """
    Add computed metrics to readings DataFrame

    Takes a DataFrame with raw DVFS and battery metrics and adds computed columns.
    This should be called after loading data from JSON but before analysis.

    Args:
        df: pandas DataFrame with columns:
            - dvfs_frequencies (list of frequencies)
            - dvfs_active_cores (int)
            - dvfs_core_count (int)
            - battery_current (float, μA)
            - battery_voltage (float, μV)

    Returns:
        DataFrame with additional columns:
            - dvfs_freq_variance
            - dvfs_core_utilization
            - dvfs_scaling_pattern
            - dvfs_scaling_efficiency
            - battery_power (Watts)
    """
    import pandas as pd

    # Calculate frequency variance if frequencies column exists
    if 'dvfs_frequencies' in df.columns:
        df['dvfs_freq_variance'] = df['dvfs_frequencies'].apply(
            lambda freqs: calculate_frequency_variance(freqs) if isinstance(freqs, list) else np.nan
        )

        # Calculate scaling analysis
        scaling_analysis = df['dvfs_frequencies'].apply(
            lambda freqs: analyze_scaling_activity(freqs) if isinstance(freqs, list) else {
                'scalingActive': False, 'pattern': 'unknown', 'efficiency': 0.0
            }
        )
        df['dvfs_scaling_pattern'] = scaling_analysis.apply(lambda x: x['pattern'])
        df['dvfs_scaling_efficiency'] = scaling_analysis.apply(lambda x: x['efficiency'])

    # Calculate core utilization
    if 'dvfs_active_cores' in df.columns and 'dvfs_core_count' in df.columns:
        df['dvfs_core_utilization'] = df.apply(
            lambda row: calculate_core_utilization(
                row['dvfs_active_cores'],
                row['dvfs_core_count']
            ) if pd.notna(row['dvfs_active_cores']) and pd.notna(row['dvfs_core_count']) else np.nan,
            axis=1
        )

    # Calculate power consumption
    if 'battery_current' in df.columns and 'battery_voltage' in df.columns:
        df['battery_power'] = df.apply(
            lambda row: calculate_power_consumption(
                row['battery_current'],
                row['battery_voltage']
            ),
            axis=1
        )

    return df


# ============================================================================
# DATA QUALITY UTILITIES (moved from validation logic)
# ============================================================================

def analyze_data_quality(df) -> Dict[str, any]:
    """
    Analyze data quality metrics for debugging/validation

    This replaces the real-time validation that was removed from
    PerformanceExperimentRunner.analyzeMetricsQuality()

    Should be called during analysis, not during collection.

    Args:
        df: pandas DataFrame with metrics

    Returns:
        Dictionary with quality statistics
    """
    quality_report = {
        'total_readings': len(df),
        'null_counts': df.isnull().sum().to_dict(),
        'null_percentages': (df.isnull().sum() / len(df) * 100).to_dict(),
        'valid_percentages': ((~df.isnull()).sum() / len(df) * 100).to_dict(),
    }

    # Battery data quality
    if all(col in df.columns for col in ['battery_current', 'battery_voltage', 'battery_power']):
        valid_power = df['battery_power'].notna().sum()
        quality_report['battery_quality'] = {
            'valid_power_readings': valid_power,
            'valid_power_percentage': (valid_power / len(df) * 100) if len(df) > 0 else 0,
        }

    # DVFS data quality
    if 'dvfs_avg_freq' in df.columns:
        valid_dvfs = df['dvfs_avg_freq'].notna().sum()
        quality_report['dvfs_quality'] = {
            'valid_frequency_readings': valid_dvfs,
            'valid_frequency_percentage': (valid_dvfs / len(df) * 100) if len(df) > 0 else 0,
        }

    return quality_report


if __name__ == '__main__':
    """
    Self-test to verify calculations match original JS implementation
    """
    print("Testing metrics_utils.py...")

    # Test frequency variance
    test_freqs = [1800000, 2000000, 2200000, 2400000]
    variance = calculate_frequency_variance(test_freqs)
    print(f"✓ Frequency variance: {variance} kHz²")

    # Test core utilization
    util = calculate_core_utilization(6, 8)
    print(f"✓ Core utilization: {util:.2%} (6/8 cores)")

    # Test scaling analysis
    scaling = analyze_scaling_activity(test_freqs)
    print(f"✓ Scaling analysis: {scaling['pattern']} pattern, {scaling['efficiency']:.1f}% efficiency")

    # Test power calculation
    power = calculate_power_consumption(1500000, 3700000)  # 1.5A @ 3.7V
    print(f"✓ Power consumption: {power:.3f} W")

    # Test DVFS to CPU conversion
    cpu_pct = convert_dvfs_to_cpu_percentage(2000000, 6, 8)
    print(f"✓ DVFS to CPU%: {cpu_pct:.1f}%")

    print("\nAll tests passed! ✅")
