"""
Data loading utilities for quality evaluation results.
"""

import pandas as pd
from pathlib import Path


def load_results(input_path: str) -> pd.DataFrame:
    """Load evaluation results from CSV file.

    Args:
        input_path: Path to quality_evaluation_results.csv

    Returns:
        DataFrame with evaluation results

    Raises:
        FileNotFoundError: If file doesn't exist
        ValueError: If file is not CSV format
    """
    path = Path(input_path)

    if not path.exists():
        raise FileNotFoundError(f"Results file not found: {input_path}")

    if path.suffix != '.csv':
        raise ValueError(f"Expected CSV file, got: {path.suffix}")

    df = pd.read_csv(path)
    print(f"  Loaded {len(df)} evaluated responses")
    print(f"  Models: {df['model'].nunique()} ({', '.join(df['model'].unique())})")
    print(f"  RAG configs: {df['ragConfig'].nunique()} ({', '.join(df['ragConfig'].unique())})")

    return df
