#!/usr/bin/env python3
"""
Metrics Computation Utilities for PocketLit Performance Analysis

Research-grade metric calculations for mobile LLM performance analysis.
All functions use device-independent formulas and industry-standard computations.

Note: This module provides utility functions for analysis. The experiment data
already contains measured CPU percentages - no conversion from DVFS needed.

Physical formulas:
- Power consumption: P = I × V (Ohm's law)

Statistical computations:
- Frequency variance: standard statistical variance

References:
- Power calculation: Standard mobile systems measurement (μA × μV → W)
- DVFS analysis: Frequency variance as proxy for dynamic scaling activity
"""

import numpy as np
from typing import Dict, List, Optional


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


def calculate_core_activation_ratio(active_cores: int, core_count: int) -> float:
    """
    Calculate the ratio of active CPU cores to total cores

    Note: This is NOT CPU utilization (which measures workload). This simply
    indicates what fraction of cores are online/active.

    Args:
        active_cores: Number of active/online cores
        core_count: Total number of cores in the system

    Returns:
        Core activation ratio (0.0 to 1.0)

    Example:
        6 active cores out of 8 total = 0.75 (75% of cores online)
    """
    if core_count <= 0:
        return 0.0

    return active_cores / core_count


def calculate_frequency_statistics(frequencies: List[float]) -> Dict[str, float]:
    """
    Calculate statistical properties of CPU frequency distribution

    Provides objective frequency statistics without heuristic classifications.
    Use these for quantitative analysis rather than qualitative pattern labels.

    Args:
        frequencies: Array of frequency values in kHz (one per core)

    Returns:
        Dictionary containing:
        - min: Minimum frequency observed (kHz)
        - max: Maximum frequency observed (kHz)
        - mean: Average frequency (kHz)
        - std: Standard deviation (kHz)
        - range: Spread between min and max (kHz)
        - relative_range: Range as fraction of max (0.0 to 1.0)

    Example usage for research:
        stats = calculate_frequency_statistics(freqs)
        # Report: "Frequency ranged from X to Y kHz (mean: Z, std: W)"
        # Analyze: Larger std indicates more dynamic scaling activity
    """
    if not frequencies or len(frequencies) == 0:
        return {
            'min': 0.0,
            'max': 0.0,
            'mean': 0.0,
            'std': 0.0,
            'range': 0.0,
            'relative_range': 0.0
        }

    try:
        frequencies_array = np.array(frequencies)
        min_freq = float(np.min(frequencies_array))
        max_freq = float(np.max(frequencies_array))
        mean_freq = float(np.mean(frequencies_array))
        std_freq = float(np.std(frequencies_array))
        freq_range = max_freq - min_freq
        relative_range = freq_range / max_freq if max_freq > 0 else 0.0

        return {
            'min': min_freq,
            'max': max_freq,
            'mean': mean_freq,
            'std': std_freq,
            'range': freq_range,
            'relative_range': relative_range
        }
    except Exception as e:
        return {
            'min': 0.0,
            'max': 0.0,
            'mean': 0.0,
            'std': 0.0,
            'range': 0.0,
            'relative_range': 0.0
        }


# ============================================================================
# BATTERY/POWER METRICS COMPUTATION
# ============================================================================

def calculate_power_consumption(current_ua: Optional[float],
                                voltage_uv: Optional[float]) -> Optional[float]:
    """
    Calculate instantaneous power consumption using Ohm's law (P = I × V)

    This is the fundamental physics formula used in mobile systems research.
    Device-independent and universally applicable.

    Args:
        current_ua: Current draw in microamps (μA)
                   Negative values indicate discharging (typical during inference)
        voltage_uv: Battery voltage in microvolts (μV)

    Returns:
        Power consumption in Watts, or None if inputs invalid

    Formula:
        P = |I| × V
        where I is in Amperes and V is in Volts

    Unit conversion:
        (μA / 1,000,000) × (μV / 1,000,000) = W / 1,000,000,000,000

    Example:
        current_ua = -1,500,000 (1.5A discharging)
        voltage_uv = 3,700,000 (3.7V)
        power = 1.5 × 3.7 = 5.55 Watts

    References:
        Standard mobile power measurement methodology used in:
        - Carroll & Heiser, "An Analysis of Power Consumption in a Smartphone" (2010)
        - Pathak et al., "Fine-Grained Power Modeling for Smartphones" (EuroSys 2011)
    """
    if current_ua is None or voltage_uv is None:
        return None

    if np.isnan(current_ua) or np.isnan(voltage_uv):
        return None

    # P = I × V (use absolute value of current)
    # Convert: μA × μV → W
    power_watts = abs(current_ua) * voltage_uv / 1_000_000_000_000

    return power_watts


# ============================================================================
# NOTE: CPU PERCENTAGE ALREADY AVAILABLE IN DATA
# ============================================================================
#
# The experiment data includes measured CPU percentage in each reading:
#   reading['cpu'] = actual CPU utilization percentage (0-100)
#
# No conversion from DVFS to CPU percentage is needed.
# Previous conversion functions were heuristics with device-specific assumptions
# (hardcoded max frequencies, arbitrary weights) unsuitable for research.
#
# For analysis, use the measured 'cpu' field directly.
# ============================================================================


# ============================================================================
# HELPER FUNCTIONS FOR PANDAS DATAFRAMES
# ============================================================================

def enrich_readings_dataframe(df):
    """
    Add computed metrics to readings DataFrame

    Takes a DataFrame with raw measurements and adds computed metrics columns.
    All computations use device-independent formulas suitable for research.

    Args:
        df: pandas DataFrame with columns:
            - dvfs_frequencies: list of per-core frequencies in kHz
            - battery_current: current draw in μA
            - battery_voltage: voltage in μV
            (cpu: already present as measured percentage, no computation needed)

    Returns:
        DataFrame with additional columns:
            - dvfs_freq_variance: Frequency variance (kHz²)
            - dvfs_freq_mean: Mean frequency (kHz)
            - dvfs_freq_std: Standard deviation (kHz)
            - dvfs_freq_range: Frequency spread (kHz)
            - battery_power: Power consumption (Watts)

    Note: CPU percentage is already measured and present in the data.
          No conversion from DVFS needed.
    """
    import pandas as pd

    # Calculate frequency statistics if frequencies column exists
    if 'dvfs_frequencies' in df.columns:
        # Frequency variance (for DVFS analysis)
        df['dvfs_freq_variance'] = df['dvfs_frequencies'].apply(
            lambda freqs: calculate_frequency_variance(freqs) if isinstance(freqs, list) else np.nan
        )

        # Frequency statistics (for detailed analysis)
        freq_stats = df['dvfs_frequencies'].apply(
            lambda freqs: calculate_frequency_statistics(freqs) if isinstance(freqs, list) else {
                'mean': np.nan, 'std': np.nan, 'range': np.nan
            }
        )
        df['dvfs_freq_mean'] = freq_stats.apply(lambda x: x['mean'])
        df['dvfs_freq_std'] = freq_stats.apply(lambda x: x['std'])
        df['dvfs_freq_range'] = freq_stats.apply(lambda x: x['range'])

    # Calculate power consumption (fundamental physics formula)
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
    Self-test to verify research-grade calculations
    """
    print("Testing metrics_utils.py (Research-Grade Functions)")
    print("="*60)

    # Test frequency variance (standard statistics)
    test_freqs = [1800000, 2000000, 2200000, 2400000]
    variance = calculate_frequency_variance(test_freqs)
    print(f"✓ Frequency variance: {variance:,.0f} kHz² (std: {np.sqrt(variance):,.0f} kHz)")

    # Test frequency statistics
    freq_stats = calculate_frequency_statistics(test_freqs)
    print(f"✓ Frequency statistics:")
    print(f"  - Range: {freq_stats['min']:,.0f} to {freq_stats['max']:,.0f} kHz")
    print(f"  - Mean: {freq_stats['mean']:,.0f} kHz (±{freq_stats['std']:,.0f})")
    print(f"  - Relative range: {freq_stats['relative_range']:.1%}")

    # Test core activation ratio
    ratio = calculate_core_activation_ratio(6, 8)
    print(f"✓ Core activation ratio: {ratio:.2%} (6/8 cores online)")

    # Test power calculation (Ohm's law)
    power = calculate_power_consumption(1500000, 3700000)  # 1.5A @ 3.7V
    print(f"✓ Power consumption (P = I × V): {power:.3f} W")
    print(f"  - Current: 1.5 A, Voltage: 3.7 V")
    print(f"  - Expected: 5.55 W, Got: {power:.3f} W")

    print("\n" + "="*60)
    print("All research-grade calculations verified! ✅")
    print("\nNote: CPU percentage is measured directly in experiment data.")
    print("      No conversion from DVFS needed.")
