"""
Helper functions for mixed-effects models and statistical diagnostics.
"""
import pandas as pd
import statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor


def create_query_grouping_variable(df):
    """
    Create grouping variable for mixed-effects models to account for pseudoreplication.

    For redesigned experiments: uses sessionId + queryId
    For current experiments: uses ragConfig + contextLength as proxy
    """
    if 'sessionId' in df.columns and 'queryId' in df.columns:
        # Redesigned experiment data with explicit query tracking
        df['query_group'] = (df['sessionId'].astype(str) + '_' +
                            df['queryId'].astype(str))
    else:
        # Current experiment data: use ragConfig + contextLength as proxy
        # This groups together the ~10 repetitions of each unique query
        df['query_group'] = (df['ragConfig'] + '_' +
                            df['actualContextLength'].astype(str))
    return df


def check_multicollinearity(df, predictors, threshold=10):
    """
    Check for multicollinearity using Variance Inflation Factor (VIF).

    Parameters:
    -----------
    df : DataFrame
        Data containing predictor variables
    predictors : list
        List of predictor variable names
    threshold : float, default=10
        VIF threshold for concern (>10 indicates problematic multicollinearity)

    Returns:
    --------
    DataFrame with VIF values for each predictor
    """
    X = df[predictors].dropna()
    X = sm.add_constant(X)

    vif_data = pd.DataFrame()
    vif_data["Variable"] = X.columns
    vif_data["VIF"] = [variance_inflation_factor(X.values, i)
                       for i in range(X.shape[1])]

    print("\n" + "="*50)
    print("Multicollinearity Check (VIF)")
    print("="*50)
    print(vif_data.to_string(index=False))

    high_vif = vif_data[vif_data['VIF'] > threshold]
    if len(high_vif) > 0:
        print(f"\n⚠️  WARNING: {len(high_vif)} variables exceed VIF threshold of {threshold}")
        print("Consider removing or combining correlated predictors.")
    else:
        print(f"\n✓ All VIF values below threshold ({threshold})")

    return vif_data


def print_mixed_model_diagnostics(model, model_name="Mixed-Effects Model"):
    """
    Print diagnostic information for mixed-effects model.

    Parameters:
    -----------
    model : MixedLMResults
        Fitted mixed-effects model
    model_name : str
        Descriptive name for the model

    Returns:
    --------
    dict : Dictionary containing ICC and random_effects_var for CSV export
    """
    print(f"\n{'='*50}")
    print(f"{model_name} - Diagnostics")
    print(f"{'='*50}")
    print(f"  Converged: {model.converged}")

    # Get number of groups from the model object
    n_groups = model.model.n_groups
    n_obs = model.nobs

    print(f"  Number of groups: {n_groups}")
    print(f"  Total observations: {n_obs}")
    print(f"  Observations per group (mean): {n_obs / n_groups:.1f}")

    # Calculate ICC (Intraclass Correlation Coefficient)
    # ICC = variance between groups / (variance between + variance within)
    random_effects_var = float(model.cov_re.iloc[0, 0])
    residual_var = model.scale
    icc = random_effects_var / (random_effects_var + residual_var)

    print(f"  ICC (intraclass correlation): {icc:.3f}")
    if icc > 0.3:
        print(f"    → High clustering (ICC > 0.3): Mixed-effects model essential")
    elif icc > 0.1:
        print(f"    → Moderate clustering (ICC > 0.1): Mixed-effects model recommended")
    else:
        print(f"    → Low clustering (ICC < 0.1): Mixed-effects less critical")

    print(f"  Random effects variance: {random_effects_var:.4f}")
    print(f"  Residual variance: {residual_var:.4f}")
    print(f"{'='*50}\n")

    return {
        'icc': icc,
        'random_effects_var': random_effects_var,
        'residual_var': residual_var
    }
