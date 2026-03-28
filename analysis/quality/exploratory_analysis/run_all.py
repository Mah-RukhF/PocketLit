#!/usr/bin/env python3
"""
PocketLit RAG Analysis - Main Runner
================================
Run all analysis scripts to reproduce tables and visualizations.

Usage:
    python run_all.py [path_to_data.csv]
    
If no path provided, looks for data in data/quality_evaluation_results.csv
"""

import sys
from pathlib import Path

# Add scripts directory to path
SCRIPT_DIR = Path(__file__).parent / "scripts"
sys.path.insert(0, str(SCRIPT_DIR))

from config import load_data, DATA_PATH, TABLES_OUTPUT, VIZ_OUTPUT
from generate_tables import generate_all_tables
from generate_visualizations import generate_all_visualizations


def main():
    """Run all analysis."""
    
    # Get data path
    if len(sys.argv) > 1:
        data_path = Path(sys.argv[1])
    else:
        data_path = DATA_PATH
    
    print("=" * 70)
    print("PocketLit RAG Analysis - Reproducing All Results")
    print("=" * 70)
    
    # Check if data exists
    if not data_path.exists():
        print(f"\nERROR: Data file not found at {data_path}")
        print("\nPlease either:")
        print("  1. Place your data file at: data/quality_evaluation_results.csv")
        print("  2. Run with path argument: python run_all.py /path/to/your/data.csv")
        sys.exit(1)
    
    print(f"\nData path: {data_path}")
    print(f"Tables output: {TABLES_OUTPUT}")
    print(f"Visualizations output: {VIZ_OUTPUT}")
    
    # Load data
    print("\n" + "-" * 70)
    print("Loading data...")
    print("-" * 70)
    df = load_data(data_path)
    print(f"Loaded {len(df)} rows, {len(df.columns)} columns")
    
    # Generate tables
    print("\n" + "-" * 70)
    print("Generating Tables...")
    print("-" * 70)
    tables = generate_all_tables(df, TABLES_OUTPUT)
    
    # Generate visualizations
    print("\n" + "-" * 70)
    print("Generating Visualizations...")
    print("-" * 70)
    generate_all_visualizations(df, VIZ_OUTPUT)
    
    # Summary
    print("\n" + "=" * 70)
    print("COMPLETE!")
    print("=" * 70)
    print(f"\nGenerated:")
    print(f"  - {len(tables)} CSV tables in {TABLES_OUTPUT}")
    print(f"  - 11 visualizations in {VIZ_OUTPUT}")
    print("\nKey outputs:")
    print(f"  - Executive Dashboard: {VIZ_OUTPUT}/viz_executive_dashboard.png")
    print(f"  - Executive Summary Table: {TABLES_OUTPUT}/5_1_executive_summary.csv")


if __name__ == "__main__":
    main()
