"""
Aggregation functions for quality evaluation results.

These functions aggregate metrics by various dimensions for summary statistics.
"""

import pandas as pd
import numpy as np


def aggregate_by_rag_config(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by RAG configuration.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean and std for each metric by RAG config
    """
    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        print("  No numeric metrics found for aggregation")
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std'] for col in metric_cols}
    summary = df.groupby('ragConfig').agg(agg_dict)

    return summary


def aggregate_by_model(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by model.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean and std for each metric by model
    """
    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_', 'numerical_', 'consumer_safety'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std'] for col in metric_cols}
    summary = df.groupby('model').agg(agg_dict)

    return summary


def aggregate_by_pisa_level(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by PISA difficulty level.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean, std, and count for each metric by PISA level
    """
    if 'pisaLevel' not in df.columns or df['pisaLevel'].isna().all():
        return pd.DataFrame()

    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std', 'count'] for col in metric_cols}
    summary = df.groupby('pisaLevel').agg(agg_dict)

    return summary


def aggregate_by_content_area(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by PISA content area.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean, std, and count for each metric by content area
    """
    if 'contentArea' not in df.columns or df['contentArea'].isna().all():
        return pd.DataFrame()

    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std', 'count'] for col in metric_cols}
    summary = df.groupby('contentArea').agg(agg_dict)

    return summary


def aggregate_by_category(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by question category (baseline, application, analysis, etc.).

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean, std, and count for each metric by category
    """
    if 'category' not in df.columns or df['category'].isna().all():
        return pd.DataFrame()

    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_', 'numerical_', 'consumer_safety'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std', 'count'] for col in metric_cols}
    summary = df.groupby('category').agg(agg_dict)

    return summary


def aggregate_by_uk_specificity(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate metrics by UK-specific vs general questions.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with mean, std, and count for each metric by UK specificity
    """
    if 'ukSpecific' not in df.columns:
        return pd.DataFrame()

    metric_cols = [col for col in df.columns if any(x in col for x in [
        'llm_judge_', 'ragas_'
    ]) and df[col].dtype in [np.float64, np.int64, np.float32, np.int32]]

    if not metric_cols:
        return pd.DataFrame()

    agg_dict = {col: ['mean', 'std', 'count'] for col in metric_cols}
    summary = df.groupby('ukSpecific').agg(agg_dict)

    return summary


def aggregate_rag_effect_by_question(df: pd.DataFrame) -> pd.DataFrame:
    """Calculate RAG effect (improvement vs no_rag) for each question × model.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with RAG effect delta for each question × model combination
    """
    results = []

    models = df['model'].unique()
    questions = df['queryId'].unique()

    for model in models:
        model_data = df[df['model'] == model]

        for qid in questions:
            q_data = model_data[model_data['queryId'] == qid]

            # Get no_rag baseline
            no_rag = q_data[q_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()

            # Get best RAG score
            rag_data = q_data[q_data['ragConfig'] != 'no_rag']
            if len(rag_data) == 0:
                continue

            best_rag = rag_data.groupby('ragConfig')['llm_judge_overall'].mean().max()
            best_rag_config = rag_data.groupby('ragConfig')['llm_judge_overall'].mean().idxmax()

            # RAG effect = best_rag - no_rag
            rag_effect = best_rag - no_rag if not np.isnan(no_rag) else np.nan

            # Get question metadata
            q_meta = q_data.iloc[0] if len(q_data) > 0 else None
            category = q_meta['category'] if q_meta is not None and 'category' in q_data.columns else None
            uk_specific = q_meta['ukSpecific'] if q_meta is not None and 'ukSpecific' in q_data.columns else None

            results.append({
                'model': model,
                'queryId': qid,
                'category': category,
                'ukSpecific': uk_specific,
                'no_rag_score': no_rag,
                'best_rag_score': best_rag,
                'best_rag_config': best_rag_config,
                'rag_effect': rag_effect
            })

    return pd.DataFrame(results)


def aggregate_variance_analysis(df: pd.DataFrame) -> pd.DataFrame:
    """Analyze response variance/consistency by model × RAG config.

    High variance indicates unreliable configurations.

    Args:
        df: DataFrame with evaluation results

    Returns:
        DataFrame with variance metrics for each model × RAG config
    """
    results = []

    for model in df['model'].unique():
        model_data = df[df['model'] == model]

        for rag_config in df['ragConfig'].unique():
            config_data = model_data[model_data['ragConfig'] == rag_config]

            if len(config_data) < 2:
                continue

            overall_scores = config_data['llm_judge_overall'].dropna()

            # Within-question variance (across repetitions)
            within_q_vars = []
            for qid in config_data['queryId'].unique():
                q_scores = config_data[config_data['queryId'] == qid]['llm_judge_overall'].dropna()
                if len(q_scores) >= 2:
                    within_q_vars.append(q_scores.var())

            mean_within_var = np.mean(within_q_vars) if within_q_vars else np.nan

            # Overall statistics
            results.append({
                'model': model,
                'ragConfig': rag_config,
                'n_responses': len(overall_scores),
                'mean_score': overall_scores.mean(),
                'std_score': overall_scores.std(),
                'cv_score': overall_scores.std() / overall_scores.mean() if overall_scores.mean() != 0 else np.nan,
                'min_score': overall_scores.min(),
                'max_score': overall_scores.max(),
                'range_score': overall_scores.max() - overall_scores.min(),
                'mean_within_question_var': mean_within_var,
                'n_questions': config_data['queryId'].nunique()
            })

    return pd.DataFrame(results)
