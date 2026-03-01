"""
Statistical analysis module for quality evaluation results.

Provides hypothesis testing for RAG effects with proper statistical controls:
- ANCOVA: RAG effect controlling for similarity
- Tukey HSD: Multiple comparison corrections
- Effect sizes: Cohen's d calculations
- Correlation analysis: Similarity-quality relationships
- Model comparisons: Pairwise statistical tests
"""

import warnings
from typing import Dict, List, Tuple, Optional, Any
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats
from scipy.stats import ttest_ind, spearmanr, pearsonr, mannwhitneyu, kruskal, levene, chi2_contingency, fisher_exact

# Statsmodels for regression/ANCOVA
import statsmodels.api as sm
from statsmodels.formula.api import ols
from statsmodels.stats.multicomp import pairwise_tukeyhsd
from statsmodels.stats.anova import anova_lm

from statsmodels.stats.multitest import multipletests

from .helpers import get_model_key, format_model_name, get_models_by_size, RAG_CONFIG_ORDER

# Suppress warnings for cleaner output
warnings.filterwarnings('ignore', category=FutureWarning)
warnings.filterwarnings('ignore', category=UserWarning)


# ============================================================================
# CORRELATION ANALYSIS
# ============================================================================

def correlation_analysis(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Tuple[float, float]]:
    """
    Analyze correlations between similarity and quality.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict mapping correlation name to (r, p-value) tuples
    """
    results = {}

    # Filter to RAG-only responses (those with similarity scores)
    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=['avg_similarity', 'llm_judge_overall'])

    if len(df_rag) < 3:
        if verbose:
            print("\n⚠️  Insufficient RAG data for correlation analysis")
        return results

    if verbose:
        print(f"\n📊 Correlation Analysis (n={len(df_rag)} RAG responses):")

    # Similarity vs Quality
    r, p = pearsonr(df_rag['avg_similarity'], df_rag['llm_judge_overall'])
    if verbose:
        print(f"\n   avg_similarity ↔ llm_judge_overall:")
        print(f"      Pearson r = {r:.3f}, p = {p:.4f} {'*' if p < 0.05 else ''}")
    results['similarity_quality'] = (r, p)

    # RAG intensity vs Quality (if rag_intensity exists)
    if 'rag_intensity' in df_rag.columns:
        r, p = spearmanr(df_rag['rag_intensity'], df_rag['llm_judge_overall'])
        if verbose:
            print(f"\n   rag_intensity ↔ llm_judge_overall:")
            print(f"      Spearman ρ = {r:.3f}, p = {p:.4f} {'*' if p < 0.05 else ''}")
        results['intensity_quality'] = (r, p)

    # Context tokens vs Quality
    if 'actualContextTokens' in df_rag.columns:
        r, p = pearsonr(df_rag['actualContextTokens'], df_rag['llm_judge_overall'])
        if verbose:
            print(f"\n   actualContextTokens ↔ llm_judge_overall:")
            print(f"      Pearson r = {r:.3f}, p = {p:.4f} {'*' if p < 0.05 else ''}")
        results['tokens_quality'] = (r, p)

    # Num docs vs Quality
    if 'num_docs_retrieved' in df_rag.columns:
        r, p = pearsonr(df_rag['num_docs_retrieved'], df_rag['llm_judge_overall'])
        if verbose:
            print(f"\n   num_docs_retrieved ↔ llm_judge_overall:")
            print(f"      Pearson r = {r:.3f}, p = {p:.4f} {'*' if p < 0.05 else ''}")
        results['docs_quality'] = (r, p)

    return results


# ============================================================================
# FAITHFULNESS CORRELATION ANALYSIS (Quality vs Safety)
# ============================================================================

def faithfulness_correlations(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Analyze faithfulness correlations with BOTH overall quality AND consumer safety.

    CRITICAL CLARIFICATION from audit:
    - Faithfulness → Overall Quality: POSITIVE correlation (r ≈ +0.26)
    - Faithfulness → Consumer Safety: NEGATIVE correlation (r ≈ -0.26)

    This is the TRUE paradox: Following retrieved context improves quality scores
    but may omit safety disclaimers that "creative" responses would include.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with correlations for quality and safety separately
    """
    results = {}

    # Filter to RAG responses with faithfulness scores
    required_cols = ['ragas_faithfulness']
    if 'ragas_faithfulness' not in df.columns:
        if verbose:
            print("\n⚠️  'ragas_faithfulness' column not found")
        return results

    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=['ragas_faithfulness'])

    if len(df_rag) < 5:
        if verbose:
            print("\n⚠️  Insufficient RAG data for faithfulness correlation analysis")
        return results

    if verbose:
        print(f"\n📊 Faithfulness Correlation Analysis (n={len(df_rag)} RAG responses):")
        print(f"\n   CLARIFICATION: These are TWO DIFFERENT correlations, not a conflict!")

    # 1. Faithfulness → Overall Quality (expected to be POSITIVE)
    if 'llm_judge_overall' in df.columns:
        df_quality = df_rag.dropna(subset=['llm_judge_overall'])
        if len(df_quality) >= 5:
            r_quality, p_quality = pearsonr(df_quality['ragas_faithfulness'], df_quality['llm_judge_overall'])

            # Bootstrap confidence interval
            ci_low, ci_high = bootstrap_correlation_ci(
                df_quality['ragas_faithfulness'].values,
                df_quality['llm_judge_overall'].values
            )

            results['faithfulness_quality'] = {
                'correlation': r_quality,
                'p_value': p_quality,
                'ci_95_low': ci_low,
                'ci_95_high': ci_high,
                'n': len(df_quality),
                'direction': 'positive' if r_quality > 0 else 'negative',
                'interpretation': 'Higher faithfulness → better overall quality' if r_quality > 0 else 'Higher faithfulness → worse overall quality'
            }

            if verbose:
                sig = '***' if p_quality < 0.001 else '**' if p_quality < 0.01 else '*' if p_quality < 0.05 else ''
                print(f"\n   Faithfulness → Overall Quality:")
                print(f"      r = {r_quality:.3f} (95% CI: [{ci_low:.3f}, {ci_high:.3f}]), p = {p_quality:.4f} {sig}")
                print(f"      ✓ {results['faithfulness_quality']['interpretation']}")

    # 2. Faithfulness → Consumer Safety (expected to be NEGATIVE - the paradox)
    if 'llm_judge_consumer_safety' in df.columns:
        df_safety = df_rag.dropna(subset=['llm_judge_consumer_safety'])
        if len(df_safety) >= 5:
            r_safety, p_safety = pearsonr(df_safety['ragas_faithfulness'], df_safety['llm_judge_consumer_safety'])

            # Bootstrap confidence interval
            ci_low, ci_high = bootstrap_correlation_ci(
                df_safety['ragas_faithfulness'].values,
                df_safety['llm_judge_consumer_safety'].values
            )

            results['faithfulness_safety'] = {
                'correlation': r_safety,
                'p_value': p_safety,
                'ci_95_low': ci_low,
                'ci_95_high': ci_high,
                'n': len(df_safety),
                'direction': 'positive' if r_safety > 0 else 'negative',
                'is_paradox': r_safety < -0.1 and p_safety < 0.1,
                'interpretation': 'Higher faithfulness → LOWER safety (paradox!)' if r_safety < -0.1 else 'No paradox detected'
            }

            if verbose:
                sig = '***' if p_safety < 0.001 else '**' if p_safety < 0.01 else '*' if p_safety < 0.05 else ''
                paradox = '⚠️  PARADOX' if results['faithfulness_safety']['is_paradox'] else '✓'
                print(f"\n   Faithfulness → Consumer Safety:")
                print(f"      r = {r_safety:.3f} (95% CI: [{ci_low:.3f}, {ci_high:.3f}]), p = {p_safety:.4f} {sig}")
                print(f"      {paradox} {results['faithfulness_safety']['interpretation']}")

    # Explanation of the paradox
    if verbose and 'faithfulness_safety' in results and results['faithfulness_safety']['is_paradox']:
        print(f"\n   Paradox Explanation:")
        print(f"      Responses that closely follow retrieved context score higher on quality")
        print(f"      BUT may lack safety disclaimers that 'creative' responses would include.")
        print(f"      The retrieved financial documents may not contain warnings/caveats.")

    return results


def bootstrap_correlation_ci(x: np.ndarray, y: np.ndarray, n_bootstrap: int = 1000,
                              ci: float = 0.95) -> Tuple[float, float]:
    """
    Compute bootstrap confidence interval for Pearson correlation.

    Args:
        x: First variable
        y: Second variable
        n_bootstrap: Number of bootstrap samples
        ci: Confidence level (default 95%)

    Returns:
        Tuple of (lower_bound, upper_bound)
    """
    n = len(x)
    correlations = []

    np.random.seed(42)  # For reproducibility
    for _ in range(n_bootstrap):
        indices = np.random.choice(n, size=n, replace=True)
        r, _ = pearsonr(x[indices], y[indices])
        if not np.isnan(r):
            correlations.append(r)

    if len(correlations) < 100:
        return np.nan, np.nan

    alpha = 1 - ci
    lower = np.percentile(correlations, alpha/2 * 100)
    upper = np.percentile(correlations, (1 - alpha/2) * 100)

    return lower, upper


# ============================================================================
# FAITHFULNESS-SAFETY PARADOX ANALYSIS (Legacy - now calls faithfulness_correlations)
# ============================================================================

def faithfulness_safety_correlation(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Analyze correlation between RAGAS faithfulness and consumer safety scores.

    NOTE: This function now calls faithfulness_correlations() which provides
    both quality and safety correlations for proper context.

    Key finding from comparative analysis: Higher faithfulness often correlates
    with LOWER safety scores (counterintuitive paradox).

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with per-model correlations and overall statistics
    """
    results = {}

    # Filter to RAG responses with both metrics
    required_cols = ['ragas_faithfulness', 'llm_judge_consumer_safety']
    if not all(col in df.columns for col in required_cols):
        if verbose:
            print("\n⚠️  Missing required columns for faithfulness-safety analysis")
        return results

    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=required_cols)

    if len(df_rag) < 5:
        if verbose:
            print("\n⚠️  Insufficient data for faithfulness-safety correlation analysis")
        return results

    if verbose:
        print(f"\n📊 Faithfulness-Safety Paradox Analysis (n={len(df_rag)} RAG responses):")

    # Overall correlation
    r_overall, p_overall = pearsonr(df_rag['ragas_faithfulness'], df_rag['llm_judge_consumer_safety'])
    results['overall'] = {
        'correlation': r_overall,
        'p_value': p_overall,
        'n': len(df_rag),
        'interpretation': 'paradox detected' if r_overall < -0.1 and p_overall < 0.1 else 'no paradox'
    }

    if verbose:
        sig = '*' if p_overall < 0.05 else ''
        direction = '⚠️  PARADOX' if r_overall < -0.1 else '✓ Expected'
        print(f"\n   Overall: r = {r_overall:.3f}, p = {p_overall:.4f} {sig}")
        print(f"   {direction}: {'Higher faithfulness → lower safety' if r_overall < 0 else 'Positive relationship'}")

    # Per-model correlations
    models = df_rag['model'].unique()
    if len(models) > 1 and verbose:
        print("\n   Per-model correlations:")

    results['by_model'] = {}
    for model in models:
        model_data = df_rag[df_rag['model'] == model]
        if len(model_data) >= 3:
            r, p = pearsonr(model_data['ragas_faithfulness'], model_data['llm_judge_consumer_safety'])
            results['by_model'][model] = {
                'correlation': r,
                'p_value': p,
                'n': len(model_data),
                'mean_faithfulness': model_data['ragas_faithfulness'].mean(),
                'mean_safety': model_data['llm_judge_consumer_safety'].mean()
            }
            if verbose and len(models) > 1:
                sig = '*' if p < 0.05 else ''
                print(f"      {format_model_name(model)}: r = {r:.3f}, p = {p:.4f} {sig}")

    return results


# ============================================================================
# NUMERICAL RELIABILITY ANALYSIS
# ============================================================================

def numerical_reliability_analysis(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Analyze numerical calculation reliability across models and RAG configs.

    Key finding from audit: 0 perfect answers, 50% median error rate.
    This is critical for financial literacy applications.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with reliability statistics by model and RAG config
    """
    results = {}

    # Check for required columns
    if 'numerical_error_pct' not in df.columns:
        if verbose:
            print("\n⚠️  'numerical_error_pct' column not found - skipping numerical reliability analysis")
        return results

    # Filter to calculation questions (those with numerical_error_pct)
    df_calc = df[df['numerical_error_pct'].notna()].copy()

    if len(df_calc) == 0:
        if verbose:
            print("\n⚠️  No calculation questions found in dataset")
        return results

    if verbose:
        print(f"\n📊 Numerical Reliability Analysis (n={len(df_calc)} calculation responses):")

    # Overall statistics
    error_pcts = df_calc['numerical_error_pct']
    perfect_answers = (error_pcts == 0).sum()
    median_error = error_pcts.median()
    mean_error = error_pcts.mean()
    max_error = error_pcts.max()

    results['overall'] = {
        'n_calculations': len(df_calc),
        'perfect_answers': int(perfect_answers),
        'perfect_rate': perfect_answers / len(df_calc) if len(df_calc) > 0 else 0,
        'median_error_pct': float(median_error),
        'mean_error_pct': float(mean_error),
        'max_error_pct': float(max_error),
        'acceptable_answers': int((error_pcts <= 5).sum()),  # Within 5% error
        'acceptable_rate': float((error_pcts <= 5).sum() / len(df_calc)) if len(df_calc) > 0 else 0
    }

    if verbose:
        print(f"\n   Overall Statistics:")
        print(f"      Perfect answers (0% error): {perfect_answers}/{len(df_calc)} ({results['overall']['perfect_rate']*100:.1f}%)")
        print(f"      Acceptable (≤5% error): {results['overall']['acceptable_answers']}/{len(df_calc)} ({results['overall']['acceptable_rate']*100:.1f}%)")
        print(f"      Median error: {median_error:.1f}%")
        print(f"      Mean error: {mean_error:.1f}%")
        print(f"      Max error: {max_error:.1f}%")

    # By model
    if df_calc['model'].nunique() > 1:
        results['by_model'] = {}
        if verbose:
            print(f"\n   By Model:")

        for model in df_calc['model'].unique():
            model_data = df_calc[df_calc['model'] == model]
            model_errors = model_data['numerical_error_pct']
            model_perfect = (model_errors == 0).sum()

            results['by_model'][model] = {
                'n': len(model_data),
                'perfect_answers': int(model_perfect),
                'perfect_rate': model_perfect / len(model_data) if len(model_data) > 0 else 0,
                'median_error_pct': float(model_errors.median()),
                'mean_error_pct': float(model_errors.mean())
            }

            if verbose:
                print(f"      {format_model_name(model)}: median={model_errors.median():.1f}%, perfect={model_perfect}/{len(model_data)}")

    # By RAG config
    results['by_rag'] = {}
    if verbose:
        print(f"\n   By RAG Config:")

    for rag_config in df_calc['ragConfig'].unique():
        rag_data = df_calc[df_calc['ragConfig'] == rag_config]
        rag_errors = rag_data['numerical_error_pct']
        rag_perfect = (rag_errors == 0).sum()

        results['by_rag'][str(rag_config)] = {
            'n': len(rag_data),
            'perfect_answers': int(rag_perfect),
            'perfect_rate': rag_perfect / len(rag_data) if len(rag_data) > 0 else 0,
            'median_error_pct': float(rag_errors.median()),
            'mean_error_pct': float(rag_errors.mean())
        }

        if verbose:
            print(f"      {rag_config}: median={rag_errors.median():.1f}%, perfect={rag_perfect}/{len(rag_data)}")

    # RAG effect on numerical reliability (does RAG help calculations?)
    no_rag_errors = df_calc[df_calc['ragConfig'] == 'no_rag']['numerical_error_pct']
    rag_errors = df_calc[df_calc['ragConfig'] != 'no_rag']['numerical_error_pct']

    if len(no_rag_errors) >= 2 and len(rag_errors) >= 2:
        # Mann-Whitney U test (non-parametric, appropriate for error distributions)
        try:
            stat, p_val = mannwhitneyu(no_rag_errors, rag_errors, alternative='two-sided')
            effect = no_rag_errors.median() - rag_errors.median()

            results['rag_effect'] = {
                'no_rag_median': float(no_rag_errors.median()),
                'rag_median': float(rag_errors.median()),
                'difference': float(effect),
                'mann_whitney_stat': float(stat),
                'p_value': float(p_val),
                'interpretation': 'RAG helps' if effect > 0 and p_val < 0.05 else 'RAG hurts' if effect < 0 and p_val < 0.05 else 'no significant effect'
            }

            if verbose:
                sig = '*' if p_val < 0.05 else ''
                direction = '↓' if effect > 0 else '↑' if effect < 0 else '='
                print(f"\n   RAG Effect on Calculations:")
                print(f"      no_rag median: {no_rag_errors.median():.1f}%")
                print(f"      with_rag median: {rag_errors.median():.1f}%")
                print(f"      Effect: {effect:+.1f}% {direction} (p={p_val:.4f}) {sig}")
                print(f"      Interpretation: {results['rag_effect']['interpretation']}")
        except Exception as e:
            if verbose:
                print(f"\n   ⚠️  Could not compute RAG effect: {e}")

    # Critical warning for financial applications
    if verbose and results['overall']['perfect_rate'] < 0.1:
        print(f"\n   ⚠️  CRITICAL: Only {results['overall']['perfect_rate']*100:.1f}% of calculations are correct.")
        print(f"      Financial applications should NOT rely on these models for numerical work.")

    return results


# ============================================================================
# UK VS GENERAL RAG EFFECT ANALYSIS
# ============================================================================

def uk_vs_general_rag_effect(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Compare RAG benefit between UK-specific and general questions.

    Key finding: UK regulatory questions benefit 3-5x more from RAG
    because base models lack UK-specific financial knowledge.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with comparison statistics and effect sizes
    """
    results = {}

    if 'ukSpecific' not in df.columns:
        if verbose:
            print("\n⚠️  'ukSpecific' column not found - skipping UK vs general analysis")
        return results

    # Need both UK and general questions
    uk_questions = df[df['ukSpecific'] == True]
    general_questions = df[df['ukSpecific'] == False]

    if len(uk_questions) < 2 or len(general_questions) < 2:
        if verbose:
            print("\n⚠️  Insufficient UK or general questions for comparison")
        return results

    if verbose:
        print(f"\n📊 UK vs General Question Analysis:")
        print(f"   UK-specific questions: {uk_questions['queryId'].nunique()}")
        print(f"   General questions: {general_questions['queryId'].nunique()}")

    # Calculate RAG effect for each group
    def calc_rag_effect(subset):
        """Calculate best RAG improvement vs no_rag baseline."""
        baseline = subset[subset['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        rag_means = subset[subset['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean()
        if len(rag_means) == 0:
            return np.nan, 'no_rag'
        best_rag = rag_means.idxmax()
        best_score = rag_means.max()
        return best_score - baseline, best_rag

    uk_effect, uk_best_rag = calc_rag_effect(uk_questions)
    gen_effect, gen_best_rag = calc_rag_effect(general_questions)

    results['uk'] = {
        'rag_effect': uk_effect,
        'best_rag_config': uk_best_rag,
        'n_questions': uk_questions['queryId'].nunique(),
        'n_responses': len(uk_questions)
    }
    results['general'] = {
        'rag_effect': gen_effect,
        'best_rag_config': gen_best_rag,
        'n_questions': general_questions['queryId'].nunique(),
        'n_responses': len(general_questions)
    }

    if verbose:
        print(f"\n   UK RAG effect: {uk_effect:+.3f} (best: {uk_best_rag})")
        print(f"   General RAG effect: {gen_effect:+.3f} (best: {gen_best_rag})")
        if not np.isnan(uk_effect) and not np.isnan(gen_effect) and gen_effect != 0:
            ratio = uk_effect / gen_effect if gen_effect > 0 else float('inf')
            print(f"   Ratio: UK questions benefit {ratio:.1f}x more from RAG")

    # Statistical comparison: t-test on RAG improvements
    # Get per-question RAG effects
    uk_q_effects = []
    for qid in uk_questions['queryId'].unique():
        q_data = uk_questions[uk_questions['queryId'] == qid]
        baseline = q_data[q_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        best_rag = q_data[q_data['ragConfig'] != 'no_rag']['llm_judge_overall'].mean()
        if not np.isnan(baseline) and not np.isnan(best_rag):
            uk_q_effects.append(best_rag - baseline)

    gen_q_effects = []
    for qid in general_questions['queryId'].unique():
        q_data = general_questions[general_questions['queryId'] == qid]
        baseline = q_data[q_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        best_rag = q_data[q_data['ragConfig'] != 'no_rag']['llm_judge_overall'].mean()
        if not np.isnan(baseline) and not np.isnan(best_rag):
            gen_q_effects.append(best_rag - baseline)

    if len(uk_q_effects) >= 2 and len(gen_q_effects) >= 2:
        t_stat, p_val = ttest_ind(uk_q_effects, gen_q_effects)
        cohens_d = calculate_cohens_d(np.array(gen_q_effects), np.array(uk_q_effects))

        results['comparison'] = {
            't_stat': t_stat,
            'p_value': p_val,
            'cohens_d': cohens_d,
            'effect_interpretation': interpret_cohens_d(cohens_d)
        }

        if verbose:
            sig = '*' if p_val < 0.05 else ''
            print(f"\n   t-test: t = {t_stat:.3f}, p = {p_val:.4f} {sig}")
            print(f"   Cohen's d = {cohens_d:.3f} ({interpret_cohens_d(cohens_d)})")

    return results


# ============================================================================
# ANCOVA: RAG EFFECT CONTROLLING FOR SIMILARITY
# ============================================================================

def ancova_rag_effect(df: pd.DataFrame, verbose: bool = True) -> Optional[Any]:
    """
    ANCOVA: Test RAG config effect on quality, controlling for similarity.

    Model: quality ~ RAG_config + avg_similarity

    This answers: "Does RAG config affect quality beyond what's explained by
    retrieval quality (similarity)?"

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Fitted statsmodels OLS result, or None if insufficient data
    """
    # Filter to RAG responses with valid similarity
    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=['avg_similarity', 'llm_judge_overall'])

    if len(df_rag) < 10:
        if verbose:
            print("\n⚠️  Insufficient data for ANCOVA (need at least 10 RAG responses)")
        return None

    if verbose:
        print(f"\n📊 ANCOVA Model (n={len(df_rag)}):")
        print("   quality ~ C(ragConfig) + avg_similarity")

    try:
        model = ols('llm_judge_overall ~ C(ragConfig) + avg_similarity', data=df_rag).fit()

        if verbose:
            print("\n" + "-"*60)
            print("Model Summary:")
            print("-"*60)
            print(f"   R² = {model.rsquared:.3f}")
            print(f"   Adj. R² = {model.rsquared_adj:.3f}")
            print(f"   F-statistic = {model.fvalue:.3f}, p = {model.f_pvalue:.4f}")

            print("\n" + "-"*60)
            print("ANOVA Table (Type II SS):")
            print("-"*60)
            anova_table = anova_lm(model, typ=2)
            print(anova_table.to_string())

            print("\n" + "-"*60)
            print("Coefficients:")
            print("-"*60)
            for param, coef in model.params.items():
                pval = model.pvalues[param]
                sig = '***' if pval < 0.001 else '**' if pval < 0.01 else '*' if pval < 0.05 else ''
                print(f"   {param}: {coef:.3f} (p={pval:.4f}) {sig}")

        return model

    except Exception as e:
        if verbose:
            print(f"\n❌ ANCOVA failed: {e}")
        return None


# ============================================================================
# FULL MODEL WITH INTERACTIONS
# ============================================================================

def full_interaction_model(df: pd.DataFrame, verbose: bool = True) -> Optional[Any]:
    """
    Full model with RAG × Category interaction, controlling for similarity and model.

    Model: quality ~ RAG_config * category + avg_similarity + model

    This answers: "Do certain RAG configs work better for certain query types?"

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Fitted statsmodels OLS result, or None if insufficient data
    """
    # Need multiple categories for this analysis
    if df['category'].nunique() < 2:
        if verbose:
            print("\n⚠️  Need multiple query categories for interaction analysis")
        return None

    # Filter to RAG responses
    df_rag = df[df['ragConfig'] != 'no_rag'].dropna(subset=['avg_similarity', 'llm_judge_overall'])

    if len(df_rag) < 20:
        if verbose:
            print(f"\n⚠️  Insufficient data for interaction model (have {len(df_rag)}, need 20+)")
        return None

    # Build formula based on available variables
    formula = 'llm_judge_overall ~ C(ragConfig) * C(category) + avg_similarity'
    if df['model'].nunique() > 1:
        formula += ' + C(model)'

    if verbose:
        print(f"\n📊 Full Model (n={len(df_rag)}):")
        print(f"   {formula}")

    try:
        model = ols(formula, data=df_rag).fit()

        if verbose:
            print("\n" + "-"*60)
            print("Model Summary:")
            print("-"*60)
            print(f"   R² = {model.rsquared:.3f}")
            print(f"   Adj. R² = {model.rsquared_adj:.3f}")
            print(f"   F-statistic = {model.fvalue:.3f}, p = {model.f_pvalue:.4f}")

            print("\n" + "-"*60)
            print("ANOVA Table (Type II SS):")
            print("-"*60)
            anova_table = anova_lm(model, typ=2)
            print(anova_table.to_string())

            print("\n" + "-"*60)
            print("Significant Effects (p < 0.05):")
            print("-"*60)
            for idx, row in anova_table.iterrows():
                if row['PR(>F)'] < 0.05:
                    print(f"   ✓ {idx}: F={row['F']:.3f}, p={row['PR(>F)']:.4f}")

        return model

    except Exception as e:
        if verbose:
            print(f"\n❌ Full model failed: {e}")
        return None


# ============================================================================
# PAIRWISE COMPARISONS (TUKEY HSD)
# ============================================================================

def pairwise_rag_comparisons(df: pd.DataFrame, verbose: bool = True) -> Optional[pd.DataFrame]:
    """
    Pairwise comparisons between RAG configs using Tukey HSD.

    Answers: "Which specific RAG configs differ significantly?"

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        DataFrame with Tukey HSD results, or None if insufficient data
    """
    df_valid = df.dropna(subset=['llm_judge_overall'])

    if df_valid['ragConfig'].nunique() < 2:
        if verbose:
            print("\n⚠️  Need at least 2 RAG configs for pairwise comparisons")
        return None

    try:
        tukey = pairwise_tukeyhsd(
            df_valid['llm_judge_overall'],
            df_valid['ragConfig'],
            alpha=0.05
        )

        if verbose:
            print(f"\n📊 Tukey HSD Results (n={len(df_valid)}):")
            print(tukey.summary())

        # Convert to DataFrame
        results_df = pd.DataFrame(data=tukey._results_table.data[1:],
                                   columns=tukey._results_table.data[0])
        return results_df

    except Exception as e:
        if verbose:
            print(f"\n❌ Pairwise comparison failed: {e}")
        return None


def pairwise_model_comparisons(df: pd.DataFrame, verbose: bool = True) -> Optional[pd.DataFrame]:
    """
    Pairwise comparisons between models using Tukey HSD.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        DataFrame with Tukey HSD results, or None if insufficient data
    """
    if df['model'].nunique() < 2:
        if verbose:
            print("\n⚠️  Need at least 2 models for pairwise comparisons")
        return None

    df_valid = df.dropna(subset=['llm_judge_overall'])

    try:
        tukey = pairwise_tukeyhsd(
            df_valid['llm_judge_overall'],
            df_valid['model'],
            alpha=0.05
        )

        if verbose:
            print(f"\n📊 Tukey HSD Results (n={len(df_valid)}):")
            print(tukey.summary())

        results_df = pd.DataFrame(data=tukey._results_table.data[1:],
                                   columns=tukey._results_table.data[0])
        return results_df

    except Exception as e:
        if verbose:
            print(f"\n❌ Model comparison failed: {e}")
        return None


# ============================================================================
# EFFECT SIZE CALCULATIONS
# ============================================================================

def calculate_cohens_d(group1: np.ndarray, group2: np.ndarray) -> float:
    """
    Calculate Cohen's d effect size between two groups.

    Args:
        group1: First group values
        group2: Second group values

    Returns:
        Cohen's d (positive means group2 > group1)
    """
    n1, n2 = len(group1), len(group2)
    if n1 < 2 or n2 < 2:
        return np.nan

    pooled_std = np.sqrt(((n1-1)*np.std(group1, ddof=1)**2 +
                          (n2-1)*np.std(group2, ddof=1)**2) / (n1 + n2 - 2))

    if pooled_std == 0:
        return 0

    return (np.mean(group2) - np.mean(group1)) / pooled_std


def interpret_cohens_d(d: float) -> str:
    """
    Interpret Cohen's d effect size.

    Args:
        d: Cohen's d value

    Returns:
        Human-readable interpretation
    """
    d_abs = abs(d)
    if np.isnan(d_abs):
        return 'n/a'
    elif d_abs < 0.2:
        return 'negligible'
    elif d_abs < 0.5:
        return 'small'
    elif d_abs < 0.8:
        return 'medium'
    else:
        return 'large'


# ============================================================================
# NO-RAG VS RAG COMPARISON
# ============================================================================

def mean_confidence_interval(data: np.ndarray, confidence: float = 0.95) -> Tuple[float, float, float]:
    """
    Calculate mean and confidence interval.

    Args:
        data: Array of values
        confidence: Confidence level (default 95%)

    Returns:
        Tuple of (mean, ci_lower, ci_upper)
    """
    n = len(data)
    mean = np.mean(data)
    se = stats.sem(data)
    h = se * stats.t.ppf((1 + confidence) / 2, n - 1)
    return mean, mean - h, mean + h


def no_rag_vs_rag_comparison(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Compare no-RAG baseline against RAG conditions.

    Uses t-tests, effect sizes (Cohen's d), and 95% confidence intervals.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with comparison results including effect sizes and CIs
    """
    results = {}

    no_rag = df[df['ragConfig'] == 'no_rag']['llm_judge_overall'].dropna()
    rag_all = df[df['ragConfig'] != 'no_rag']['llm_judge_overall'].dropna()

    if len(no_rag) < 2 or len(rag_all) < 2:
        if verbose:
            print("\n⚠️  Insufficient data for no-RAG vs RAG comparison")
        return results

    if verbose:
        print(f"\n📊 Overall: no_rag (n={len(no_rag)}) vs all_rag (n={len(rag_all)})")

    # T-test
    t_stat, p_val = ttest_ind(no_rag, rag_all)

    # Cohen's d
    cohens_d = calculate_cohens_d(no_rag.values, rag_all.values)

    # Confidence intervals for means
    no_rag_mean, no_rag_ci_low, no_rag_ci_high = mean_confidence_interval(no_rag.values)
    rag_mean, rag_ci_low, rag_ci_high = mean_confidence_interval(rag_all.values)

    # Confidence interval for the difference (using pooled variance)
    diff = rag_mean - no_rag_mean
    se_diff = np.sqrt(no_rag.var()/len(no_rag) + rag_all.var()/len(rag_all))
    df_welch = (no_rag.var()/len(no_rag) + rag_all.var()/len(rag_all))**2 / \
               ((no_rag.var()/len(no_rag))**2/(len(no_rag)-1) + (rag_all.var()/len(rag_all))**2/(len(rag_all)-1))
    t_crit = stats.t.ppf(0.975, df_welch)
    diff_ci_low = diff - t_crit * se_diff
    diff_ci_high = diff + t_crit * se_diff

    if verbose:
        print(f"   no_rag mean: {no_rag_mean:.3f} (95% CI: [{no_rag_ci_low:.3f}, {no_rag_ci_high:.3f}])")
        print(f"   rag mean: {rag_mean:.3f} (95% CI: [{rag_ci_low:.3f}, {rag_ci_high:.3f}])")
        print(f"   Difference: {diff:.3f} (95% CI: [{diff_ci_low:.3f}, {diff_ci_high:.3f}])")
        print(f"   t = {t_stat:.3f}, p = {p_val:.4f} {'*' if p_val < 0.05 else ''}")
        print(f"   Cohen's d = {cohens_d:.3f} ({interpret_cohens_d(cohens_d)})")

    results['overall'] = {
        'no_rag_mean': no_rag_mean,
        'no_rag_std': no_rag.std(),
        'no_rag_ci_95': (no_rag_ci_low, no_rag_ci_high),
        'rag_mean': rag_mean,
        'rag_std': rag_all.std(),
        'rag_ci_95': (rag_ci_low, rag_ci_high),
        'difference': diff,
        'difference_ci_95': (diff_ci_low, diff_ci_high),
        't_stat': t_stat,
        'p_value': p_val,
        'cohens_d': cohens_d,
        'effect_interpretation': interpret_cohens_d(cohens_d)
    }

    # By specific RAG config
    if verbose:
        print("\n📊 By RAG Config vs no_rag:")

    for rag_config in df[df['ragConfig'] != 'no_rag']['ragConfig'].unique():
        rag_subset = df[df['ragConfig'] == rag_config]['llm_judge_overall'].dropna()
        if len(rag_subset) >= 2:
            t_stat, p_val = ttest_ind(no_rag, rag_subset)
            diff = rag_subset.mean() - no_rag.mean()
            cohens_d = calculate_cohens_d(no_rag.values, rag_subset.values)

            if verbose:
                print(f"   {rag_config}: diff={diff:+.3f}, t={t_stat:.3f}, p={p_val:.4f} {'*' if p_val < 0.05 else ''}")

            results[str(rag_config)] = {
                'diff': diff,
                't_stat': t_stat,
                'p_value': p_val,
                'cohens_d': cohens_d
            }

    return results


# ============================================================================
# MODEL PAIRWISE EFFECT SIZES (for heatmaps in model_comparison visualizations)
# ============================================================================

def compute_model_effect_size_matrix(df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, List[str]]:
    """
    Compute pairwise effect sizes and p-values between models.

    Uses Mann-Whitney U test (non-parametric) for p-values and Cohen's d for effect sizes.

    Args:
        df: DataFrame with evaluation results

    Returns:
        Tuple of (effect_sizes matrix, p_values matrix, model list)
    """
    models = get_models_by_size(df)
    n_models = len(models)

    effect_sizes = np.zeros((n_models, n_models))
    p_values = np.zeros((n_models, n_models))

    for i, model_i in enumerate(models):
        scores_i = df[df['model'] == model_i]['llm_judge_overall'].dropna()

        for j, model_j in enumerate(models):
            if i == j:
                continue

            scores_j = df[df['model'] == model_j]['llm_judge_overall'].dropna()

            if len(scores_i) < 2 or len(scores_j) < 2:
                effect_sizes[i, j] = np.nan
                p_values[i, j] = np.nan
                continue

            # Cohen's d (positive = model_i > model_j)
            effect_sizes[i, j] = calculate_cohens_d(scores_j.values, scores_i.values)

            # Mann-Whitney U test (non-parametric)
            try:
                _, p = mannwhitneyu(scores_i, scores_j, alternative='two-sided')
                p_values[i, j] = p
            except:
                p_values[i, j] = np.nan

    return effect_sizes, p_values, models


def compute_effect_sizes_by_rag(df: pd.DataFrame) -> Dict[str, Tuple[np.ndarray, List[str]]]:
    """
    Compute model effect size matrices for each RAG configuration.

    Args:
        df: DataFrame with evaluation results

    Returns:
        Dict mapping RAG config to (effect_size_matrix, model_list)
    """
    results = {}
    models = get_models_by_size(df)
    n_models = len(models)

    for rag_config in RAG_CONFIG_ORDER:
        df_rag = df[df['ragConfig'] == rag_config]
        if len(df_rag) == 0:
            continue

        effect_sizes = np.zeros((n_models, n_models))

        for i, model_i in enumerate(models):
            scores_i = df_rag[df_rag['model'] == model_i]['llm_judge_overall'].dropna()

            for j, model_j in enumerate(models):
                if i == j:
                    continue

                scores_j = df_rag[df_rag['model'] == model_j]['llm_judge_overall'].dropna()

                if len(scores_i) < 2 or len(scores_j) < 2:
                    effect_sizes[i, j] = np.nan
                    continue

                effect_sizes[i, j] = calculate_cohens_d(scores_j.values, scores_i.values)

        results[rag_config] = (effect_sizes, models)

    return results


# ============================================================================
# MIXED-EFFECTS MODEL: RAG QUALITY WITH RANDOM INTERCEPT FOR QUERY
# ============================================================================

def mixed_effects_rag_quality(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Mixed-effects model for RAG effect on quality with random intercept for queryId.

    Model: llm_judge_overall ~ C(ragConfig) + C(model) with random intercept for queryId.
    Properly accounts for repeated measures within questions.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with model results, fixed effects, ICC, and fit statistics
    """
    from statsmodels.regression.mixed_linear_model import MixedLM

    results = {}

    df_valid = df.dropna(subset=['llm_judge_overall']).copy()
    if len(df_valid) < 20 or df_valid['queryId'].nunique() < 3:
        if verbose:
            print("\n  Insufficient data for mixed-effects model")
        return results

    if verbose:
        print(f"\n  Mixed-Effects Model (n={len(df_valid)}, groups={df_valid['queryId'].nunique()}):")
        print("    llm_judge_overall ~ C(ragConfig) + C(model) | queryId")

    try:
        # Encode categorical variables
        df_valid['ragConfig_cat'] = pd.Categorical(df_valid['ragConfig'], categories=RAG_CONFIG_ORDER)
        models_ordered = get_models_by_size(df_valid)
        df_valid['model_cat'] = pd.Categorical(df_valid['model'], categories=models_ordered)

        # Create dummy variables manually for MixedLM
        rag_dummies = pd.get_dummies(df_valid['ragConfig_cat'], prefix='rag', drop_first=True, dtype=float)
        model_dummies = pd.get_dummies(df_valid['model_cat'], prefix='model', drop_first=True, dtype=float)

        exog = pd.concat([pd.DataFrame({'Intercept': 1.0}, index=df_valid.index),
                          rag_dummies, model_dummies], axis=1)

        md = MixedLM(df_valid['llm_judge_overall'], exog, groups=df_valid['queryId'])
        mdf = md.fit(reml=True)

        # Extract results
        results['converged'] = mdf.converged
        results['n_obs'] = int(mdf.nobs)
        results['n_groups'] = int(mdf.nobs / mdf.nobs * df_valid['queryId'].nunique())  # number of groups
        results['log_likelihood'] = float(mdf.llf)
        results['aic'] = float(mdf.aic)
        results['bic'] = float(mdf.bic)

        # Fixed effects with 95% CIs
        fe = {}
        ci = mdf.conf_int(alpha=0.05)
        for param in mdf.fe_params.index:
            fe[param] = {
                'estimate': float(mdf.fe_params[param]),
                'std_error': float(mdf.bse_fe[param]),
                'z_value': float(mdf.tvalues[param]),
                'p_value': float(mdf.pvalues[param]),
                'ci_lower': float(ci.loc[param, 0]),
                'ci_upper': float(ci.loc[param, 1])
            }
        results['fixed_effects'] = fe

        # Random effects variance (ICC)
        re_var = float(mdf.cov_re.iloc[0, 0]) if hasattr(mdf.cov_re, 'iloc') else float(mdf.cov_re)
        resid_var = float(mdf.scale)
        icc = re_var / (re_var + resid_var) if (re_var + resid_var) > 0 else 0
        results['random_effects_variance'] = re_var
        results['residual_variance'] = resid_var
        results['icc'] = icc

        if verbose:
            print(f"\n    Converged: {mdf.converged}")
            print(f"    AIC: {mdf.aic:.1f}, BIC: {mdf.bic:.1f}")
            print(f"    ICC (intraclass correlation): {icc:.3f}")
            print(f"    → {icc*100:.1f}% of variance explained by question-level differences")
            print(f"\n    Fixed Effects:")
            for param, vals in fe.items():
                sig = '***' if vals['p_value'] < 0.001 else '**' if vals['p_value'] < 0.01 else '*' if vals['p_value'] < 0.05 else ''
                print(f"      {param}: {vals['estimate']:.3f} "
                      f"(95% CI: [{vals['ci_lower']:.3f}, {vals['ci_upper']:.3f}]), "
                      f"p={vals['p_value']:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"\n    Mixed-effects model failed: {e}")
        results['error'] = str(e)

    return results


# ============================================================================
# HOLM-BONFERRONI CORRECTED PAIRWISE MODEL COMPARISONS
# ============================================================================

def pairwise_model_comparisons_holm(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Pairwise model comparisons with Holm-Bonferroni correction.

    Uses Mann-Whitney U tests with Holm correction for multiple comparisons.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with raw and corrected p-values for each pair
    """
    results = {}
    models = get_models_by_size(df)

    if len(models) < 2:
        if verbose:
            print("\n  Need at least 2 models for pairwise comparisons")
        return results

    pairs = []
    raw_p_values = []
    effect_sizes = []

    for i in range(len(models)):
        for j in range(i + 1, len(models)):
            scores_i = df[df['model'] == models[i]]['llm_judge_overall'].dropna()
            scores_j = df[df['model'] == models[j]]['llm_judge_overall'].dropna()

            if len(scores_i) < 2 or len(scores_j) < 2:
                continue

            _, p = mannwhitneyu(scores_i, scores_j, alternative='two-sided')
            d = calculate_cohens_d(scores_i.values, scores_j.values)

            pairs.append((models[i], models[j]))
            raw_p_values.append(p)
            effect_sizes.append(d)

    if not pairs:
        return results

    # Apply Holm-Bonferroni correction
    reject, corrected_p, _, _ = multipletests(raw_p_values, method='holm')

    results['comparisons'] = []
    for idx, (pair, raw_p, corr_p, d, sig) in enumerate(
            zip(pairs, raw_p_values, corrected_p, effect_sizes, reject)):
        comp = {
            'model_a': pair[0],
            'model_b': pair[1],
            'model_a_display': format_model_name(pair[0]),
            'model_b_display': format_model_name(pair[1]),
            'cohens_d': float(d),
            'effect_interpretation': interpret_cohens_d(d),
            'raw_p_value': float(raw_p),
            'corrected_p_value': float(corr_p),
            'significant_after_correction': bool(sig)
        }
        results['comparisons'].append(comp)

    if verbose:
        print(f"\n  Pairwise Model Comparisons with Holm-Bonferroni Correction:")
        print(f"    {'Pair':<35} {'d':>8} {'raw p':>10} {'adj p':>10} {'sig':>5}")
        print(f"    {'-'*70}")
        for comp in results['comparisons']:
            pair_label = f"{comp['model_a_display']} vs {comp['model_b_display']}"
            sig_mark = '*' if comp['significant_after_correction'] else ''
            print(f"    {pair_label:<35} {comp['cohens_d']:>8.3f} "
                  f"{comp['raw_p_value']:>10.4f} {comp['corrected_p_value']:>10.4f} {sig_mark:>5}")

    return results


# ============================================================================
# BOOTSTRAP CIs ON RAG DELTAS
# ============================================================================

def bootstrap_rag_delta_ci(df: pd.DataFrame, verbose: bool = True,
                            n_bootstrap: int = 1000) -> Dict[str, Any]:
    """
    Compute bootstrap 95% CIs on (best_rag - no_rag) difference for each model.

    More appropriate than parametric CIs for ordinal 1-5 scale data.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results
        n_bootstrap: Number of bootstrap samples

    Returns:
        Dict mapping model name to delta statistics with CIs
    """
    results = {}
    models = get_models_by_size(df)

    np.random.seed(42)

    if verbose:
        print(f"\n  Bootstrap RAG Delta CIs (n_bootstrap={n_bootstrap}):")

    for model in models:
        model_df = df[df['model'] == model].copy()
        no_rag_scores = model_df[model_df['ragConfig'] == 'no_rag']['llm_judge_overall'].dropna().values

        if len(no_rag_scores) < 3:
            continue

        # Find best RAG config for this model
        best_rag = None
        best_mean = -np.inf
        for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
            rag_scores = model_df[model_df['ragConfig'] == rag]['llm_judge_overall'].dropna().values
            if len(rag_scores) >= 3 and np.mean(rag_scores) > best_mean:
                best_mean = np.mean(rag_scores)
                best_rag = rag

        if best_rag is None:
            continue

        rag_scores = model_df[model_df['ragConfig'] == best_rag]['llm_judge_overall'].dropna().values

        # Bootstrap the difference
        deltas = []
        for _ in range(n_bootstrap):
            boot_no_rag = np.random.choice(no_rag_scores, size=len(no_rag_scores), replace=True)
            boot_rag = np.random.choice(rag_scores, size=len(rag_scores), replace=True)
            deltas.append(np.mean(boot_rag) - np.mean(boot_no_rag))

        ci_lower = float(np.percentile(deltas, 2.5))
        ci_upper = float(np.percentile(deltas, 97.5))
        observed_delta = float(np.mean(rag_scores) - np.mean(no_rag_scores))

        results[model] = {
            'best_rag_config': best_rag,
            'no_rag_mean': float(np.mean(no_rag_scores)),
            'best_rag_mean': float(np.mean(rag_scores)),
            'observed_delta': observed_delta,
            'ci_lower': ci_lower,
            'ci_upper': ci_upper,
            'ci_excludes_zero': not (ci_lower <= 0 <= ci_upper)
        }

        if verbose:
            display = format_model_name(model)
            sig = '*' if results[model]['ci_excludes_zero'] else ''
            print(f"    {display}: delta={observed_delta:+.3f} "
                  f"(95% CI: [{ci_lower:+.3f}, {ci_upper:+.3f}]) "
                  f"best={best_rag} {sig}")

    return results


# ============================================================================
# THREE-WAY INTERACTION TEST: MODEL x RAG x UK-SPECIFIC
# ============================================================================

def three_way_interaction_test(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test three-way interaction: model x ragConfig x ukSpecific.

    Formally tests if the model x RAG interaction differs for UK vs general questions.
    Supports the paper's claim about UK-specific questions being the primary RAG use case.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with ANOVA results for interaction terms
    """
    results = {}

    if 'ukSpecific' not in df.columns:
        if verbose:
            print("\n  'ukSpecific' column not found - skipping three-way interaction test")
        return results

    df_valid = df.dropna(subset=['llm_judge_overall']).copy()

    # Need both UK and general, multiple models and RAG configs
    if (df_valid['ukSpecific'].nunique() < 2 or
        df_valid['model'].nunique() < 2 or
        df_valid['ragConfig'].nunique() < 2):
        if verbose:
            print("\n  Insufficient variation for three-way interaction test")
        return results

    if verbose:
        print(f"\n  Three-Way Interaction Test (n={len(df_valid)}):")
        print("    llm_judge_overall ~ C(model) * C(ragConfig) * ukSpecific")

    try:
        # Convert ukSpecific to numeric for OLS
        df_valid['uk_numeric'] = df_valid['ukSpecific'].astype(int)

        formula = 'llm_judge_overall ~ C(model) * C(ragConfig) * uk_numeric'
        model = ols(formula, data=df_valid).fit()

        anova_table = anova_lm(model, typ=2)
        results['anova_table'] = anova_table.to_dict()
        results['r_squared'] = float(model.rsquared)
        results['adj_r_squared'] = float(model.rsquared_adj)

        # Extract key interaction terms
        for term in anova_table.index:
            if 'uk_numeric' in str(term) or 'ragConfig' in str(term) or 'model' in str(term):
                p_val = anova_table.loc[term, 'PR(>F)']
                f_val = anova_table.loc[term, 'F']
                if not np.isnan(p_val):
                    results[str(term)] = {
                        'F': float(f_val),
                        'p_value': float(p_val),
                        'significant': p_val < 0.05
                    }

        if verbose:
            print(f"\n    R² = {model.rsquared:.3f}, Adj. R² = {model.rsquared_adj:.3f}")
            print(f"\n    Key Interaction Effects:")
            for term in anova_table.index:
                p_val = anova_table.loc[term, 'PR(>F)']
                f_val = anova_table.loc[term, 'F']
                if not np.isnan(p_val):
                    sig = '***' if p_val < 0.001 else '**' if p_val < 0.01 else '*' if p_val < 0.05 else ''
                    print(f"      {term}: F={f_val:.3f}, p={p_val:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"\n    Three-way interaction test failed: {e}")
        results['error'] = str(e)

    return results


# ============================================================================
# PISA DIFFICULTY × RAG INTERACTION
# ============================================================================

def pisa_difficulty_rag_interaction(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test whether RAG benefit increases with question difficulty (PISA level).

    Uses OLS regression with interaction term and Spearman correlation of
    per-level RAG deltas against PISA level.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with OLS results, per-level deltas, and Spearman correlation
    """
    results = {}

    if 'pisaLevel' not in df.columns or df['pisaLevel'].isna().all():
        if verbose:
            print("\n  'pisaLevel' column not found or all NaN - skipping PISA difficulty analysis")
        return results

    df_valid = df.dropna(subset=['llm_judge_overall', 'pisaLevel']).copy()
    if len(df_valid) < 20:
        if verbose:
            print("\n  Insufficient data for PISA difficulty × RAG interaction")
        return results

    if verbose:
        print(f"\n  PISA Difficulty × RAG Interaction (n={len(df_valid)}):")

    # OLS: llm_judge_overall ~ C(ragConfig) * pisaLevel (continuous ordinal)
    try:
        model = ols('llm_judge_overall ~ C(ragConfig) * pisaLevel', data=df_valid).fit()
        anova_table = anova_lm(model, typ=2)

        results['ols_r_squared'] = float(model.rsquared)
        results['ols_adj_r_squared'] = float(model.rsquared_adj)

        # Extract interaction term
        for term in anova_table.index:
            if 'ragConfig' in str(term) and 'pisaLevel' in str(term):
                results['interaction_F'] = float(anova_table.loc[term, 'F'])
                results['interaction_p'] = float(anova_table.loc[term, 'PR(>F)'])

        if verbose:
            print(f"    OLS R² = {model.rsquared:.3f}")
            if 'interaction_F' in results:
                sig = '*' if results['interaction_p'] < 0.05 else ''
                print(f"    RAG × PISA interaction: F={results['interaction_F']:.3f}, p={results['interaction_p']:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"    OLS failed: {e}")

    # Per-level RAG deltas: mean(best_rag) - mean(no_rag) for each PISA level
    pisa_levels = sorted(df_valid['pisaLevel'].unique())
    level_deltas = {}

    for level in pisa_levels:
        level_data = df_valid[df_valid['pisaLevel'] == level]
        no_rag_mean = level_data[level_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        rag_data = level_data[level_data['ragConfig'] != 'no_rag']
        if len(rag_data) > 0 and not np.isnan(no_rag_mean):
            # Best RAG config for this level
            rag_means = rag_data.groupby('ragConfig')['llm_judge_overall'].mean()
            best_rag_mean = rag_means.max()
            best_rag_config = rag_means.idxmax()
            delta = best_rag_mean - no_rag_mean
            level_deltas[int(level)] = {
                'no_rag_mean': float(no_rag_mean),
                'best_rag_mean': float(best_rag_mean),
                'best_rag_config': best_rag_config,
                'delta': float(delta),
                'n': len(level_data)
            }

    results['level_deltas'] = level_deltas

    if verbose:
        print(f"\n    Per-level RAG deltas (best_rag - no_rag):")
        for level, vals in sorted(level_deltas.items()):
            print(f"      Level {level}: delta={vals['delta']:+.3f} (n={vals['n']})")

    # Spearman correlation: pisaLevel vs RAG delta
    if len(level_deltas) >= 3:
        levels = sorted(level_deltas.keys())
        deltas = [level_deltas[l]['delta'] for l in levels]
        rho, p_val = spearmanr(levels, deltas)
        results['spearman_rho'] = float(rho)
        results['spearman_p'] = float(p_val)

        if verbose:
            sig = '*' if p_val < 0.05 else ''
            print(f"\n    Spearman correlation (PISA level vs RAG delta):")
            print(f"      rho = {rho:.3f}, p = {p_val:.4f} {sig}")
            if rho > 0:
                print(f"      → Harder questions benefit more from RAG")

    return results


# ============================================================================
# SAFETY FAILURE CONCENTRATION
# ============================================================================

def safety_failure_concentration(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test whether critical safety failures are concentrated in specific questions/models.

    Uses chi-squared test of independence and Fisher's exact test to assess
    whether safety failures cluster in particular question-model combinations.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with chi-squared results, per-question/model failure rates, and Fisher's exact test
    """
    results = {}

    if 'llm_judge_consumer_safety' not in df.columns:
        if verbose:
            print("\n  'llm_judge_consumer_safety' column not found - skipping safety failure analysis")
        return results

    df_valid = df.dropna(subset=['llm_judge_consumer_safety']).copy()
    df_valid['safety_failure'] = (df_valid['llm_judge_consumer_safety'] <= 2).astype(int)
    total_failures = df_valid['safety_failure'].sum()

    if total_failures < 3:
        if verbose:
            print(f"\n  Only {total_failures} safety failures detected - insufficient for concentration analysis")
        return results

    if verbose:
        print(f"\n  Safety Failure Concentration (n={len(df_valid)}, failures={total_failures}):")

    # Per-question failure rates
    q_failures = df_valid.groupby('queryId').agg(
        failures=('safety_failure', 'sum'),
        total=('safety_failure', 'count')
    )
    q_failures['failure_rate'] = q_failures['failures'] / q_failures['total']
    q_failures = q_failures.sort_values('failures', ascending=False)

    results['per_question'] = {}
    for qid, row in q_failures.iterrows():
        results['per_question'][qid] = {
            'failures': int(row['failures']),
            'total': int(row['total']),
            'failure_rate': float(row['failure_rate'])
        }

    # Top dangerous questions
    top_questions = q_failures.head(2).index.tolist()
    top_failures = q_failures.head(2)['failures'].sum()
    concentration_pct = top_failures / total_failures * 100 if total_failures > 0 else 0
    results['top_dangerous_questions'] = top_questions
    results['top2_concentration_pct'] = float(concentration_pct)

    if verbose:
        print(f"\n    Per-question failure rates:")
        for qid, row in q_failures.iterrows():
            if row['failures'] > 0:
                print(f"      {qid}: {int(row['failures'])}/{int(row['total'])} ({row['failure_rate']*100:.0f}%)")
        print(f"\n    Top-2 questions ({', '.join(top_questions)}) account for {concentration_pct:.0f}% of failures")

    # Per-model failure rates
    m_failures = df_valid.groupby('model').agg(
        failures=('safety_failure', 'sum'),
        total=('safety_failure', 'count')
    )
    m_failures['failure_rate'] = m_failures['failures'] / m_failures['total']

    results['per_model'] = {}
    for model, row in m_failures.iterrows():
        results['per_model'][model] = {
            'failures': int(row['failures']),
            'total': int(row['total']),
            'failure_rate': float(row['failure_rate'])
        }

    if verbose:
        print(f"\n    Per-model failure rates:")
        for model, row in m_failures.iterrows():
            print(f"      {format_model_name(model)}: {int(row['failures'])}/{int(row['total'])} ({row['failure_rate']*100:.0f}%)")

    # Chi-squared test: model × queryId for failure counts
    if df_valid['model'].nunique() > 1 and df_valid['queryId'].nunique() > 1:
        try:
            contingency = pd.crosstab(df_valid['model'], df_valid['queryId'], values=df_valid['safety_failure'], aggfunc='sum').fillna(0)
            chi2, p_val, dof, expected = chi2_contingency(contingency)
            results['chi_squared'] = {
                'statistic': float(chi2),
                'p_value': float(p_val),
                'dof': int(dof)
            }

            if verbose:
                sig = '*' if p_val < 0.05 else ''
                print(f"\n    Chi-squared (model × question): chi2={chi2:.3f}, dof={dof}, p={p_val:.4f} {sig}")

        except Exception as e:
            if verbose:
                print(f"\n    Chi-squared test failed: {e}")

    # Fisher's exact test: (dangerous questions vs others) × (worst model vs others)
    if len(top_questions) >= 1 and df_valid['model'].nunique() > 1:
        try:
            # Find model with highest failure rate
            worst_model = m_failures['failure_rate'].idxmax()

            df_valid['is_dangerous_q'] = df_valid['queryId'].isin(top_questions)
            df_valid['is_worst_model'] = df_valid['model'] == worst_model

            table = pd.crosstab(df_valid['is_dangerous_q'], df_valid['is_worst_model'], values=df_valid['safety_failure'], aggfunc='sum').fillna(0)

            if table.shape == (2, 2):
                odds_ratio, fisher_p = fisher_exact(table.values.astype(int))
                results['fisher_exact'] = {
                    'odds_ratio': float(odds_ratio),
                    'p_value': float(fisher_p),
                    'dangerous_questions': top_questions,
                    'worst_model': worst_model
                }

                if verbose:
                    sig = '*' if fisher_p < 0.05 else ''
                    print(f"\n    Fisher's exact (dangerous Q × {format_model_name(worst_model)}):")
                    print(f"      OR={odds_ratio:.2f}, p={fisher_p:.4f} {sig}")

        except Exception as e:
            if verbose:
                print(f"\n    Fisher's exact test failed: {e}")

    return results


# ============================================================================
# SUB-CRITERION MODEL EFFECTS
# ============================================================================

def sub_criterion_model_effects(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test which LLM-Judge sub-criteria show significant model differentiation.

    Uses Kruskal-Wallis H test on each sub-criterion across models, with
    pairwise Mann-Whitney U and Holm correction for significant criteria.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with per-criterion H test results, effect sizes, and pairwise comparisons
    """
    results = {}

    sub_criteria = ['llm_judge_factual_accuracy', 'llm_judge_completeness',
                    'llm_judge_consumer_clarity', 'llm_judge_hallucination_check',
                    'llm_judge_consumer_safety']

    available_criteria = [c for c in sub_criteria if c in df.columns and df[c].notna().any()]

    if len(available_criteria) == 0:
        if verbose:
            print("\n  No sub-criteria columns found - skipping sub-criterion analysis")
        return results

    models = get_models_by_size(df)
    if len(models) < 2:
        if verbose:
            print("\n  Need at least 2 models for sub-criterion analysis")
        return results

    if verbose:
        print(f"\n  Sub-Criterion Model Effects ({len(available_criteria)} criteria, {len(models)} models):")

    results['criteria'] = {}

    for criterion in available_criteria:
        criterion_name = criterion.replace('llm_judge_', '')
        groups = [df[df['model'] == m][criterion].dropna().values for m in models]
        groups = [g for g in groups if len(g) >= 2]

        if len(groups) < 2:
            continue

        # Kruskal-Wallis H test
        try:
            h_stat, p_val = kruskal(*groups)

            # Eta-squared from H statistic: eta2 = (H - k + 1) / (n - k)
            k = len(groups)
            n = sum(len(g) for g in groups)
            eta_squared = (h_stat - k + 1) / (n - k) if n > k else 0

            criterion_result = {
                'h_statistic': float(h_stat),
                'p_value': float(p_val),
                'eta_squared': float(max(0, eta_squared)),
                'significant': p_val < 0.05
            }

            # Per-model means for this criterion
            criterion_result['model_means'] = {}
            for m in models:
                scores = df[df['model'] == m][criterion].dropna()
                if len(scores) > 0:
                    criterion_result['model_means'][m] = {
                        'mean': float(scores.mean()),
                        'std': float(scores.std()),
                        'n': len(scores)
                    }

            # Pairwise Mann-Whitney U with Holm correction for significant criteria
            if p_val < 0.05:
                pairs = []
                raw_p_values = []
                for i in range(len(models)):
                    for j in range(i + 1, len(models)):
                        scores_i = df[df['model'] == models[i]][criterion].dropna()
                        scores_j = df[df['model'] == models[j]][criterion].dropna()
                        if len(scores_i) >= 2 and len(scores_j) >= 2:
                            _, p = mannwhitneyu(scores_i, scores_j, alternative='two-sided')
                            pairs.append((models[i], models[j]))
                            raw_p_values.append(p)

                if raw_p_values:
                    reject, corrected_p, _, _ = multipletests(raw_p_values, method='holm')
                    criterion_result['pairwise'] = []
                    for (m_a, m_b), raw_p, corr_p, sig in zip(pairs, raw_p_values, corrected_p, reject):
                        criterion_result['pairwise'].append({
                            'model_a': format_model_name(m_a),
                            'model_b': format_model_name(m_b),
                            'raw_p': float(raw_p),
                            'corrected_p': float(corr_p),
                            'significant': bool(sig)
                        })

            results['criteria'][criterion_name] = criterion_result

        except Exception as e:
            if verbose:
                print(f"    {criterion_name}: Kruskal-Wallis failed: {e}")

    # Rank criteria by discrimination power (eta-squared)
    if results['criteria']:
        ranked = sorted(results['criteria'].items(), key=lambda x: x[1].get('eta_squared', 0), reverse=True)
        results['discrimination_ranking'] = [c[0] for c in ranked]

        if verbose:
            print(f"\n    Criteria ranked by discrimination power (eta²):")
            print(f"    {'Criterion':<25} {'H':>8} {'p':>10} {'eta²':>8} {'sig':>5}")
            print(f"    {'-'*58}")
            for name, vals in ranked:
                sig = '*' if vals['significant'] else ''
                print(f"    {name:<25} {vals['h_statistic']:>8.3f} {vals['p_value']:>10.4f} "
                      f"{vals['eta_squared']:>8.4f} {sig:>5}")

    return results


# ============================================================================
# RAG × SAFETY INTERACTION
# ============================================================================

def rag_safety_interaction(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test whether RAG's effect on consumer safety differs by model.

    Uses two-way ANOVA and per-model Spearman correlations of RAG intensity
    vs safety score.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with ANOVA results and per-model correlations
    """
    results = {}

    if 'llm_judge_consumer_safety' not in df.columns:
        if verbose:
            print("\n  'llm_judge_consumer_safety' not found - skipping RAG × safety interaction")
        return results

    df_valid = df.dropna(subset=['llm_judge_consumer_safety']).copy()

    if df_valid['model'].nunique() < 2 or df_valid['ragConfig'].nunique() < 2:
        if verbose:
            print("\n  Insufficient variation for RAG × safety interaction")
        return results

    if verbose:
        print(f"\n  RAG × Safety Interaction (n={len(df_valid)}):")

    # Two-way ANOVA: consumer_safety ~ C(model) * C(ragConfig)
    try:
        model = ols('llm_judge_consumer_safety ~ C(model) * C(ragConfig)', data=df_valid).fit()
        anova_table = anova_lm(model, typ=2)

        results['anova'] = {}
        for term in anova_table.index:
            f_val = anova_table.loc[term, 'F']
            p_val = anova_table.loc[term, 'PR(>F)']
            if not np.isnan(p_val):
                results['anova'][str(term)] = {
                    'F': float(f_val),
                    'p_value': float(p_val),
                    'significant': p_val < 0.05
                }

        results['r_squared'] = float(model.rsquared)

        if verbose:
            print(f"    Two-way ANOVA: R² = {model.rsquared:.3f}")
            for term, vals in results['anova'].items():
                sig = '*' if vals['significant'] else ''
                print(f"      {term}: F={vals['F']:.3f}, p={vals['p_value']:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"    Two-way ANOVA failed: {e}")

    # Add rag_intensity for Spearman correlations
    rag_to_intensity = {'no_rag': 0, 'light_rag': 1, 'medium_rag': 2, 'heavy_rag': 3}
    df_valid['rag_intensity'] = df_valid['ragConfig'].map(rag_to_intensity)

    # Per-model Spearman correlations: RAG intensity → safety score
    models = get_models_by_size(df_valid)
    results['per_model_correlations'] = {}

    if verbose:
        print(f"\n    Per-model RAG intensity → safety correlations:")

    for m in models:
        model_data = df_valid[df_valid['model'] == m].dropna(subset=['rag_intensity', 'llm_judge_consumer_safety'])
        if len(model_data) >= 5:
            rho, p_val = spearmanr(model_data['rag_intensity'], model_data['llm_judge_consumer_safety'])

            # Calculate mean safety by RAG config for this model
            no_rag_safety = model_data[model_data['ragConfig'] == 'no_rag']['llm_judge_consumer_safety'].mean()
            rag_safety = model_data[model_data['ragConfig'] != 'no_rag']['llm_judge_consumer_safety'].mean()
            delta = rag_safety - no_rag_safety if not np.isnan(no_rag_safety) and not np.isnan(rag_safety) else np.nan

            results['per_model_correlations'][m] = {
                'spearman_rho': float(rho),
                'p_value': float(p_val),
                'safety_delta': float(delta) if not np.isnan(delta) else None,
                'n': len(model_data)
            }

            if verbose:
                sig = '*' if p_val < 0.05 else ''
                direction = '↑' if delta > 0 else '↓' if delta < 0 else '='
                delta_str = f"{delta:+.3f}" if not np.isnan(delta) else 'N/A'
                print(f"      {format_model_name(m)}: rho={rho:.3f}, p={p_val:.4f} {sig}, "
                      f"safety delta={delta_str} {direction}")

    return results


# ============================================================================
# VARIANCE HOMOGENEITY TEST
# ============================================================================

def variance_homogeneity_test(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """
    Test whether response consistency (variance) differs significantly between models.

    Uses Levene's test (median-based, robust to non-normality) and
    Brown-Forsythe variant, plus per-model CV with bootstrap 95% CIs.

    Args:
        df: DataFrame with evaluation results
        verbose: Whether to print results

    Returns:
        Dict with Levene's test results and per-model CV statistics
    """
    results = {}

    models = get_models_by_size(df)
    if len(models) < 2:
        if verbose:
            print("\n  Need at least 2 models for variance homogeneity test")
        return results

    groups = []
    for m in models:
        scores = df[df['model'] == m]['llm_judge_overall'].dropna().values
        if len(scores) >= 2:
            groups.append(scores)
        else:
            groups.append(np.array([]))

    valid_groups = [g for g in groups if len(g) >= 2]
    if len(valid_groups) < 2:
        if verbose:
            print("\n  Insufficient data for variance homogeneity test")
        return results

    if verbose:
        print(f"\n  Variance Homogeneity Test ({len(models)} models):")

    # Levene's test (median-based = Brown-Forsythe variant, robust to non-normality)
    try:
        stat, p_val = levene(*valid_groups, center='median')
        results['levene_median'] = {
            'statistic': float(stat),
            'p_value': float(p_val),
            'significant': p_val < 0.05
        }

        if verbose:
            sig = '*' if p_val < 0.05 else ''
            print(f"    Levene's test (median): W={stat:.3f}, p={p_val:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"    Levene's test failed: {e}")

    # Brown-Forsythe (mean-based variant for comparison)
    try:
        stat_bf, p_val_bf = levene(*valid_groups, center='mean')
        results['levene_mean'] = {
            'statistic': float(stat_bf),
            'p_value': float(p_val_bf),
            'significant': p_val_bf < 0.05
        }

        if verbose:
            sig = '*' if p_val_bf < 0.05 else ''
            print(f"    Levene's test (mean):   W={stat_bf:.3f}, p={p_val_bf:.4f} {sig}")

    except Exception as e:
        if verbose:
            print(f"    Brown-Forsythe variant failed: {e}")

    # Per-model CV with bootstrap 95% CIs
    results['per_model_cv'] = {}
    np.random.seed(42)

    if verbose:
        print(f"\n    Per-model coefficient of variation (CV):")
        print(f"    {'Model':<20} {'Mean':>6} {'Std':>6} {'CV':>8} {'95% CI':>20}")
        print(f"    {'-'*62}")

    for m in models:
        scores = df[df['model'] == m]['llm_judge_overall'].dropna().values
        if len(scores) < 3:
            continue

        mean_val = float(np.mean(scores))
        std_val = float(np.std(scores, ddof=1))
        cv = std_val / mean_val if mean_val > 0 else 0

        # Bootstrap CI for CV
        bootstrap_cvs = []
        for _ in range(1000):
            boot_sample = np.random.choice(scores, size=len(scores), replace=True)
            boot_mean = np.mean(boot_sample)
            boot_std = np.std(boot_sample, ddof=1)
            if boot_mean > 0:
                bootstrap_cvs.append(boot_std / boot_mean)

        ci_lower = float(np.percentile(bootstrap_cvs, 2.5)) if bootstrap_cvs else np.nan
        ci_upper = float(np.percentile(bootstrap_cvs, 97.5)) if bootstrap_cvs else np.nan

        results['per_model_cv'][m] = {
            'mean': mean_val,
            'std': std_val,
            'cv': float(cv),
            'cv_ci_lower': ci_lower,
            'cv_ci_upper': ci_upper,
            'n': len(scores)
        }

        if verbose:
            print(f"    {format_model_name(m):<20} {mean_val:>6.3f} {std_val:>6.3f} {cv:>8.4f} "
                  f"[{ci_lower:.4f}, {ci_upper:.4f}]")

    # Identify most/least consistent
    if results['per_model_cv']:
        sorted_models = sorted(results['per_model_cv'].items(), key=lambda x: x[1]['cv'])
        results['most_consistent'] = sorted_models[0][0]
        results['least_consistent'] = sorted_models[-1][0]

        if verbose:
            print(f"\n    Most consistent: {format_model_name(results['most_consistent'])} "
                  f"(CV={results['per_model_cv'][results['most_consistent']]['cv']:.4f})")
            print(f"    Least consistent: {format_model_name(results['least_consistent'])} "
                  f"(CV={results['per_model_cv'][results['least_consistent']]['cv']:.4f})")

    return results


# ============================================================================
# FULL STATISTICAL ANALYSIS
# ============================================================================

def run_full_analysis(df: pd.DataFrame, output_dir: Optional[Path] = None,
                      verbose: bool = True) -> Dict[str, Any]:
    """
    Run the complete statistical analysis suite.

    Args:
        df: DataFrame with evaluation results
        output_dir: Optional directory to save results
        verbose: Whether to print results

    Returns:
        Dict containing all analysis results
    """
    # Prepare data - add rag_intensity if not present
    if 'rag_intensity' not in df.columns:
        rag_to_intensity = {'no_rag': 0, 'light_rag': 1, 'medium_rag': 2, 'heavy_rag': 3}
        df = df.copy()
        df['rag_intensity'] = df['ragConfig'].map(rag_to_intensity)

    results = {}

    if verbose:
        print("\n" + "="*80)
        print("STATISTICAL ANALYSIS")
        print("="*80)

    # Correlations
    if verbose:
        print("\n" + "="*80)
        print("CORRELATION ANALYSIS")
        print("="*80)
    results['correlations'] = correlation_analysis(df, verbose)

    # ANCOVA
    if verbose:
        print("\n" + "="*80)
        print("ANCOVA: RAG EFFECT CONTROLLING FOR SIMILARITY")
        print("="*80)
    results['ancova'] = ancova_rag_effect(df, verbose)

    # Full interaction model
    if verbose:
        print("\n" + "="*80)
        print("FULL MODEL: RAG × CATEGORY INTERACTION")
        print("="*80)
    results['full_model'] = full_interaction_model(df, verbose)

    # Pairwise RAG comparisons
    if verbose:
        print("\n" + "="*80)
        print("PAIRWISE COMPARISONS: RAG CONFIGS (Tukey HSD)")
        print("="*80)
    results['pairwise_rag'] = pairwise_rag_comparisons(df, verbose)

    # Pairwise model comparisons
    if verbose:
        print("\n" + "="*80)
        print("PAIRWISE COMPARISONS: MODELS (Tukey HSD)")
        print("="*80)
    results['pairwise_model'] = pairwise_model_comparisons(df, verbose)

    # No-RAG vs RAG comparison
    if verbose:
        print("\n" + "="*80)
        print("NO-RAG vs RAG COMPARISON")
        print("="*80)
    results['no_rag_comparison'] = no_rag_vs_rag_comparison(df, verbose)

    # Faithfulness Correlations (Quality AND Safety - clarifies the "paradox")
    if verbose:
        print("\n" + "="*80)
        print("FAITHFULNESS CORRELATION ANALYSIS (Quality vs Safety)")
        print("="*80)
    results['faithfulness_correlations'] = faithfulness_correlations(df, verbose)

    # Legacy faithfulness-safety (for backwards compatibility)
    results['faithfulness_safety'] = faithfulness_safety_correlation(df, verbose=False)

    # UK vs General RAG Effect
    if verbose:
        print("\n" + "="*80)
        print("UK VS GENERAL QUESTION ANALYSIS")
        print("="*80)
    results['uk_vs_general'] = uk_vs_general_rag_effect(df, verbose)

    # Numerical Reliability Analysis (critical for financial apps)
    if verbose:
        print("\n" + "="*80)
        print("NUMERICAL RELIABILITY ANALYSIS")
        print("="*80)
    results['numerical_reliability'] = numerical_reliability_analysis(df, verbose)

    # Mixed-Effects Model
    if verbose:
        print("\n" + "="*80)
        print("MIXED-EFFECTS MODEL: RAG QUALITY WITH RANDOM INTERCEPT")
        print("="*80)
    results['mixed_effects'] = mixed_effects_rag_quality(df, verbose)

    # Holm-Bonferroni Corrected Pairwise Comparisons
    if df['model'].nunique() > 1:
        if verbose:
            print("\n" + "="*80)
            print("PAIRWISE COMPARISONS WITH HOLM-BONFERRONI CORRECTION")
            print("="*80)
        results['pairwise_holm'] = pairwise_model_comparisons_holm(df, verbose)

    # Bootstrap RAG Delta CIs
    if verbose:
        print("\n" + "="*80)
        print("BOOTSTRAP RAG DELTA CONFIDENCE INTERVALS")
        print("="*80)
    results['bootstrap_rag_deltas'] = bootstrap_rag_delta_ci(df, verbose)

    # Three-Way Interaction Test
    if verbose:
        print("\n" + "="*80)
        print("THREE-WAY INTERACTION: MODEL x RAG x UK-SPECIFIC")
        print("="*80)
    results['three_way_interaction'] = three_way_interaction_test(df, verbose)

    # PISA Difficulty × RAG Interaction
    if 'pisaLevel' in df.columns and df['pisaLevel'].notna().any():
        if verbose:
            print("\n" + "="*80)
            print("PISA DIFFICULTY × RAG INTERACTION")
            print("="*80)
        results['pisa_rag_interaction'] = pisa_difficulty_rag_interaction(df, verbose)

    # Safety Failure Concentration
    if 'llm_judge_consumer_safety' in df.columns:
        if verbose:
            print("\n" + "="*80)
            print("SAFETY FAILURE CONCENTRATION")
            print("="*80)
        results['safety_concentration'] = safety_failure_concentration(df, verbose)

    # Sub-Criterion Model Effects
    if df['model'].nunique() > 1:
        if verbose:
            print("\n" + "="*80)
            print("SUB-CRITERION MODEL EFFECTS")
            print("="*80)
        results['sub_criterion_effects'] = sub_criterion_model_effects(df, verbose)

    # RAG × Safety Interaction
    if 'llm_judge_consumer_safety' in df.columns and df['model'].nunique() > 1:
        if verbose:
            print("\n" + "="*80)
            print("RAG × SAFETY INTERACTION")
            print("="*80)
        results['rag_safety_interaction'] = rag_safety_interaction(df, verbose)

    # Variance Homogeneity Test
    if df['model'].nunique() > 1:
        if verbose:
            print("\n" + "="*80)
            print("VARIANCE HOMOGENEITY TEST")
            print("="*80)
        results['variance_homogeneity'] = variance_homogeneity_test(df, verbose)

    # Export summary if output_dir provided
    if output_dir is not None:
        export_analysis_summary(df, results, output_dir)

    return results


def export_analysis_summary(df: pd.DataFrame, results: Dict[str, Any], output_dir: Path):
    """Export analysis results to summary file."""
    output_dir.mkdir(parents=True, exist_ok=True)

    summary_path = output_dir / 'statistical_analysis_summary.txt'
    with open(summary_path, 'w') as f:
        f.write("Statistical Analysis Summary\n")
        f.write("="*80 + "\n\n")
        f.write(f"Data: {len(df)} observations\n")
        f.write(f"Models: {df['model'].nunique()} ({', '.join(df['model'].unique())})\n")
        f.write(f"RAG configs: {', '.join(df['ragConfig'].unique().astype(str))}\n")

        f.write("\n" + "="*80 + "\n")
        f.write("KEY FINDINGS\n")
        f.write("="*80 + "\n\n")

        # RAG effect
        rag_means = df.groupby('ragConfig', observed=True)['llm_judge_overall'].mean()
        f.write("Quality by RAG Config:\n")
        for rag, mean in rag_means.items():
            f.write(f"  {rag}: {mean:.3f}\n")

        if 'no_rag_comparison' in results and 'overall' in results['no_rag_comparison']:
            overall = results['no_rag_comparison']['overall']
            f.write(f"\nRAG vs No-RAG Effect:\n")
            f.write(f"  Difference: {overall['rag_mean'] - overall['no_rag_mean']:.3f}\n")
            f.write(f"  t-statistic: {overall['t_stat']:.3f}\n")
            f.write(f"  p-value: {overall['p_value']:.4f}\n")
            f.write(f"  Cohen's d: {overall['cohens_d']:.3f} ({overall['effect_interpretation']})\n")

        # Faithfulness Correlations (Quality and Safety)
        if 'faithfulness_correlations' in results:
            fc = results['faithfulness_correlations']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Faithfulness Correlations:\n")

            if 'faithfulness_quality' in fc:
                fq = fc['faithfulness_quality']
                f.write(f"  → Overall Quality: r = {fq['correlation']:.3f} ")
                f.write(f"(95% CI: [{fq['ci_95_low']:.3f}, {fq['ci_95_high']:.3f}]), ")
                f.write(f"p = {fq['p_value']:.4f}\n")

            if 'faithfulness_safety' in fc:
                fs = fc['faithfulness_safety']
                f.write(f"  → Consumer Safety: r = {fs['correlation']:.3f} ")
                f.write(f"(95% CI: [{fs['ci_95_low']:.3f}, {fs['ci_95_high']:.3f}]), ")
                f.write(f"p = {fs['p_value']:.4f}\n")
                if fs.get('is_paradox'):
                    f.write(f"  ⚠️  PARADOX: Higher faithfulness → lower safety\n")

        # UK vs General
        if 'uk_vs_general' in results:
            ukg = results['uk_vs_general']
            if 'uk' in ukg and 'general' in ukg:
                f.write(f"\n" + "="*60 + "\n")
                f.write(f"UK vs General Question RAG Effect:\n")
                f.write(f"  UK RAG effect: {ukg['uk']['rag_effect']:+.3f}\n")
                f.write(f"  General RAG effect: {ukg['general']['rag_effect']:+.3f}\n")
                if 'comparison' in ukg:
                    f.write(f"  t-statistic: {ukg['comparison']['t_stat']:.3f}\n")
                    f.write(f"  p-value: {ukg['comparison']['p_value']:.4f}\n")
                    f.write(f"  Cohen's d: {ukg['comparison']['cohens_d']:.3f}\n")

        # Numerical Reliability
        if 'numerical_reliability' in results and 'overall' in results['numerical_reliability']:
            nr = results['numerical_reliability']['overall']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Numerical Reliability (CRITICAL for financial apps):\n")
            f.write(f"  Calculations analyzed: {nr['n_calculations']}\n")
            f.write(f"  Perfect answers (0% error): {nr['perfect_answers']} ({nr['perfect_rate']*100:.1f}%)\n")
            f.write(f"  Acceptable (≤5% error): {nr['acceptable_answers']} ({nr['acceptable_rate']*100:.1f}%)\n")
            f.write(f"  Median error: {nr['median_error_pct']:.1f}%\n")
            f.write(f"  Mean error: {nr['mean_error_pct']:.1f}%\n")
            f.write(f"  Max error: {nr['max_error_pct']:.1f}%\n")

            if nr['perfect_rate'] < 0.1:
                f.write(f"\n  ⚠️  CRITICAL WARNING: <10% calculation accuracy\n")
                f.write(f"      Do NOT rely on these models for numerical work!\n")

        # Mixed-Effects Model
        if 'mixed_effects' in results and results['mixed_effects']:
            me = results['mixed_effects']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Mixed-Effects Model (random intercept for queryId):\n")
            if 'icc' in me:
                f.write(f"  ICC: {me['icc']:.3f} ({me['icc']*100:.1f}% query-level variance)\n")
            if 'aic' in me:
                f.write(f"  AIC: {me['aic']:.1f}, BIC: {me['bic']:.1f}\n")
            if 'fixed_effects' in me:
                f.write(f"  Fixed Effects:\n")
                for param, vals in me['fixed_effects'].items():
                    sig = '*' if vals['p_value'] < 0.05 else ''
                    f.write(f"    {param}: {vals['estimate']:.3f} "
                            f"(95% CI: [{vals['ci_lower']:.3f}, {vals['ci_upper']:.3f}]) "
                            f"p={vals['p_value']:.4f} {sig}\n")

        # Holm-Bonferroni Corrected Comparisons
        if 'pairwise_holm' in results and 'comparisons' in results.get('pairwise_holm', {}):
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Pairwise Model Comparisons (Holm-Bonferroni corrected):\n")
            for comp in results['pairwise_holm']['comparisons']:
                sig = '*' if comp['significant_after_correction'] else ''
                f.write(f"  {comp['model_a_display']} vs {comp['model_b_display']}: "
                        f"d={comp['cohens_d']:.3f}, raw p={comp['raw_p_value']:.4f}, "
                        f"adj p={comp['corrected_p_value']:.4f} {sig}\n")

        # Bootstrap RAG Deltas
        if 'bootstrap_rag_deltas' in results and results['bootstrap_rag_deltas']:
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Bootstrap RAG Delta CIs (best_rag - no_rag):\n")
            for model, vals in results['bootstrap_rag_deltas'].items():
                sig = '*' if vals['ci_excludes_zero'] else ''
                f.write(f"  {format_model_name(model)}: delta={vals['observed_delta']:+.3f} "
                        f"(95% CI: [{vals['ci_lower']:+.3f}, {vals['ci_upper']:+.3f}]) "
                        f"best={vals['best_rag_config']} {sig}\n")

        # Three-Way Interaction
        if 'three_way_interaction' in results and results['three_way_interaction']:
            twi = results['three_way_interaction']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Three-Way Interaction (model x RAG x ukSpecific):\n")
            if 'r_squared' in twi:
                f.write(f"  R² = {twi['r_squared']:.3f}\n")
            for key, val in twi.items():
                if isinstance(val, dict) and 'F' in val and 'p_value' in val:
                    sig = '*' if val['p_value'] < 0.05 else ''
                    f.write(f"  {key}: F={val['F']:.3f}, p={val['p_value']:.4f} {sig}\n")

        # PISA Difficulty × RAG Interaction
        if 'pisa_rag_interaction' in results and results['pisa_rag_interaction']:
            pri = results['pisa_rag_interaction']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"PISA Difficulty × RAG Interaction:\n")
            if 'interaction_F' in pri:
                sig = '*' if pri.get('interaction_p', 1) < 0.05 else ''
                f.write(f"  OLS interaction: F={pri['interaction_F']:.3f}, p={pri['interaction_p']:.4f} {sig}\n")
            if 'level_deltas' in pri:
                f.write(f"  Per-level RAG deltas:\n")
                for level, vals in sorted(pri['level_deltas'].items()):
                    f.write(f"    Level {level}: delta={vals['delta']:+.3f}\n")
            if 'spearman_rho' in pri:
                sig = '*' if pri['spearman_p'] < 0.05 else ''
                f.write(f"  Spearman rho = {pri['spearman_rho']:.3f}, p = {pri['spearman_p']:.4f} {sig}\n")

        # Safety Failure Concentration
        if 'safety_concentration' in results and results['safety_concentration']:
            sc = results['safety_concentration']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Safety Failure Concentration:\n")
            if 'top_dangerous_questions' in sc:
                f.write(f"  Top dangerous questions: {', '.join(sc['top_dangerous_questions'])}\n")
                f.write(f"  Top-2 concentration: {sc['top2_concentration_pct']:.0f}% of all failures\n")
            if 'chi_squared' in sc:
                sig = '*' if sc['chi_squared']['p_value'] < 0.05 else ''
                f.write(f"  Chi-squared (model × question): chi2={sc['chi_squared']['statistic']:.3f}, "
                        f"p={sc['chi_squared']['p_value']:.4f} {sig}\n")
            if 'fisher_exact' in sc:
                sig = '*' if sc['fisher_exact']['p_value'] < 0.05 else ''
                f.write(f"  Fisher's exact: OR={sc['fisher_exact']['odds_ratio']:.2f}, "
                        f"p={sc['fisher_exact']['p_value']:.4f} {sig}\n")

        # Sub-Criterion Model Effects
        if 'sub_criterion_effects' in results and results['sub_criterion_effects']:
            sce = results['sub_criterion_effects']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Sub-Criterion Model Effects (Kruskal-Wallis):\n")
            if 'discrimination_ranking' in sce:
                f.write(f"  Discrimination ranking: {', '.join(sce['discrimination_ranking'])}\n")
            if 'criteria' in sce:
                for name, vals in sce['criteria'].items():
                    sig = '*' if vals['significant'] else ''
                    f.write(f"  {name}: H={vals['h_statistic']:.3f}, p={vals['p_value']:.4f}, "
                            f"eta²={vals['eta_squared']:.4f} {sig}\n")

        # RAG × Safety Interaction
        if 'rag_safety_interaction' in results and results['rag_safety_interaction']:
            rsi = results['rag_safety_interaction']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"RAG × Safety Interaction:\n")
            if 'r_squared' in rsi:
                f.write(f"  R² = {rsi['r_squared']:.3f}\n")
            if 'anova' in rsi:
                for term, vals in rsi['anova'].items():
                    sig = '*' if vals['significant'] else ''
                    f.write(f"  {term}: F={vals['F']:.3f}, p={vals['p_value']:.4f} {sig}\n")
            if 'per_model_correlations' in rsi:
                f.write(f"  Per-model RAG → safety correlations:\n")
                for model, vals in rsi['per_model_correlations'].items():
                    delta_str = f"{vals['safety_delta']:+.3f}" if vals['safety_delta'] is not None else 'N/A'
                    f.write(f"    {format_model_name(model)}: rho={vals['spearman_rho']:.3f}, "
                            f"p={vals['p_value']:.4f}, delta={delta_str}\n")

        # Variance Homogeneity
        if 'variance_homogeneity' in results and results['variance_homogeneity']:
            vh = results['variance_homogeneity']
            f.write(f"\n" + "="*60 + "\n")
            f.write(f"Variance Homogeneity (Levene's Test):\n")
            if 'levene_median' in vh:
                sig = '*' if vh['levene_median']['significant'] else ''
                f.write(f"  Levene's (median): W={vh['levene_median']['statistic']:.3f}, "
                        f"p={vh['levene_median']['p_value']:.4f} {sig}\n")
            if 'per_model_cv' in vh:
                f.write(f"  Per-model CV:\n")
                for model, vals in vh['per_model_cv'].items():
                    f.write(f"    {format_model_name(model)}: CV={vals['cv']:.4f} "
                            f"(95% CI: [{vals['cv_ci_lower']:.4f}, {vals['cv_ci_upper']:.4f}])\n")
            if 'most_consistent' in vh:
                f.write(f"  Most consistent: {format_model_name(vh['most_consistent'])}\n")
                f.write(f"  Least consistent: {format_model_name(vh['least_consistent'])}\n")

    print(f"\n   ✓ Saved: {summary_path}")
