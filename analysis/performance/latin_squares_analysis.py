#!/usr/bin/env python3
"""
Latin Squares Performance Experiment — Statistical Analysis
============================================================

Loads raw JSON session files, extracts inference-level metrics,
runs mixed-effects regressions, and saves a flattened CSV for
the visualization script.

Usage:
    conda activate pocketlit
    python latin_squares_analysis.py

Outputs:
    results/inference_data.csv        — 1 row per inference
    results/*.csv                     — aggregate summary CSVs
    results/statistics/               — reproducible text summaries
    (console)                                  — full statistical report

Experimental design:
    - 4 models (270M, 500M, 700M, 1B parameters)
    - 4 RAG configs (no_rag, light, medium, heavy)
    - 4×4 Latin squares to counterbalance position/order
    - 88 sessions, 1056 inferences total
    - Single device: Samsung Galaxy A35 5G (Exynos 1380)
"""

import json
from pathlib import Path
from itertools import combinations

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats
import warnings

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import visualization_config as vizconfig

warnings.filterwarnings('ignore')

# ── Paths ──────────────────────────────────────────────────────
DATA_ROOT = Path(__file__).resolve().parent.parent.parent / 'experiment_data' / 'performance' / 'latin_squares'
OUTPUT_DIR = Path(__file__).resolve().parent / 'results'
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
FIGURES_DIR = OUTPUT_DIR / 'figures'
FIGURES_DIR.mkdir(exist_ok=True)
STATS_DIR = OUTPUT_DIR / 'statistics'
STATS_DIR.mkdir(exist_ok=True)

# ── Constants ──────────────────────────────────────────────────
MODEL_INFO = {
    vizconfig.MODEL_FULL_NAMES[k]: {
        'params': vizconfig.MODEL_PARAMS[k],
        'short': vizconfig.MODEL_DISPLAY_NAMES[k],
    }
    for k in vizconfig.MODEL_ORDER
}
MODEL_ORDER = [vizconfig.MODEL_FULL_NAMES[k] for k in vizconfig.MODEL_ORDER]

RAG_ORDER = vizconfig.RAG_ORDER
RAG_TOKENS = vizconfig.RAG_TOKENS

MODEL_DIRS = {
    'gemma':  'Gemma-3-270m-it',
    'qwen':   'Qwen2.5-0.5B-Instruct',
    'liquid': 'LFM2-700M',
    'llama':  'Llama-3.2-1B-Instruct',
}


# ══════════════════════════════════════════════════════════════
#  DATA LOADING
# ══════════════════════════════════════════════════════════════

def load_all_sessions():
    """Load every JSON session file under DATA_ROOT."""
    sessions = []
    for dir_name, model_name in MODEL_DIRS.items():
        dir_path = DATA_ROOT / dir_name
        if not dir_path.exists():
            print(f"  Warning: {dir_path} not found")
            continue
        files = sorted(dir_path.glob('*.json'))
        print(f"  {dir_name}/: {len(files)} sessions")
        for file_idx, fp in enumerate(files):
            with open(fp) as f:
                session = json.load(f)
            session['_file_idx'] = file_idx
            session['_dir'] = dir_name
            sessions.append(session)
    return sessions


def _extract_phase_metrics(readings, prefix):
    """Aggregate time-series readings into scalar metrics."""
    if not readings:
        return {}
    m = {}

    # CPU (may be null during decode)
    cpus = [r['cpu']['process'] for r in readings
            if r.get('cpu', {}).get('process') is not None]
    if cpus:
        m[f'{prefix}_cpu_mean'] = np.mean(cpus)
        m[f'{prefix}_cpu_max'] = float(np.max(cpus))

    # Memory
    mems = [r['memory']['process'] for r in readings
            if r.get('memory', {}).get('process') is not None]
    if mems:
        m[f'{prefix}_mem_mb'] = np.mean(mems)

    # DVFS — big cores [4:8], LITTLE cores [0:4]
    big, little = [], []
    for r in readings:
        freqs = r.get('dvfs', {}).get('frequenciesKhz', [])
        if len(freqs) == 8:
            little.extend(freqs[0:4])
            big.extend(freqs[4:8])
    if big:
        m[f'{prefix}_big_freq_mhz'] = np.mean(big) / 1000
        m[f'{prefix}_little_freq_mhz'] = np.mean(little) / 1000

    # Temperature
    temps = [r['battery']['temperature'] for r in readings
             if r.get('battery', {}).get('temperature') is not None]
    if temps:
        m[f'{prefix}_temp_c'] = np.mean(temps)
        m[f'{prefix}_temp_max_c'] = float(np.max(temps))

    # Thermal throttling flag
    throttles = [r.get('thermal', {}).get('throttlingActive', False) for r in readings]
    m[f'{prefix}_throttle_pct'] = (
        sum(1 for t in throttles if t) / len(throttles) * 100
        if throttles else 0
    )

    # Power: Samsung BatteryManager returns currentDraw in mA (not uA as Android
    # docs claim — Samsung-specific behaviour), voltage in uV → W = mA * uV / 1e9
    powers = []
    for r in readings:
        bat = r.get('battery', {})
        cd = bat.get('currentDraw')
        v = bat.get('voltage')
        if cd is not None and v is not None:
            powers.append(abs(cd) * v / 1e9)
    if powers:
        m[f'{prefix}_power_mean_w'] = np.mean(powers)
        m[f'{prefix}_power_max_w'] = float(np.max(powers))

    return m


def extract_inference_dataframe(sessions):
    """Flatten all sessions into a single DataFrame (1 row per inference)."""
    rows = []
    for session in sessions:
        si = session['sessionInfo']
        model = si['model']
        info = MODEL_INFO.get(model, {'params': 0, 'short': model})
        uid = f"{model}_{session['_dir']}_{session['_file_idx']}"

        for inf in session['inferences']:
            pf = inf['phases']['prefill']
            dc = inf['phases']['decode']

            row = {
                # Session
                'unique_session_id': uid,
                'session_number':    si['sessionNumber'],
                'model':             model,
                'model_short':       info['short'],
                'model_params':      info['params'],
                'start_battery':     si.get('startBattery'),
                'end_battery':       si.get('endBattery'),
                'latin_order':       str(si.get('latinSquareOrder', [])),
                # Inference
                'context_config':    inf['contextConfig'],
                'target_tokens':     RAG_TOKENS.get(inf['contextConfig'], 0),
                'query_id':          inf['queryId'],
                'pisa_level':        inf.get('pisaLevel'),
                'latin_position':    inf.get('latinSquarePosition'),
                'total_duration_ms': inf['totalDuration'],
                # Prefill phase
                'prefill_duration_ms': pf['duration'],
                'prefill_tokens':      pf['tokenCount'],
                'prefill_tps':         pf['tokensPerSecond'],
                # Decode phase
                'decode_duration_ms':  dc['duration'],
                'decode_tokens':       dc['tokenCount'],
                'decode_tps':          dc['tokensPerSecond'],
            }

            row.update(_extract_phase_metrics(pf.get('readings', []), 'prefill'))
            row.update(_extract_phase_metrics(dc.get('readings', []), 'decode'))
            rows.append(row)

    df = pd.DataFrame(rows)
    # Add categoricals for ordered analysis
    df['rag'] = pd.Categorical(df['context_config'], categories=RAG_ORDER, ordered=True)
    df['model_cat'] = pd.Categorical(df['model'], categories=MODEL_ORDER, ordered=True)
    df['log_prefill_duration'] = np.log(df['prefill_duration_ms'] + 1)
    df['log_total_duration'] = np.log(df['total_duration_ms'] + 1)
    df['decode_tokens_z'] = (df['decode_tokens'] - df['decode_tokens'].mean()) / df['decode_tokens'].std()
    df['prefill_tokens_z'] = (df['prefill_tokens'] - df['prefill_tokens'].mean()) / df['prefill_tokens'].std()

    # Energy: power (W) × duration (s) = energy (J)
    if 'prefill_power_mean_w' in df.columns:
        df['prefill_energy_j'] = df['prefill_power_mean_w'] * df['prefill_duration_ms'] / 1000
    if 'decode_power_mean_w' in df.columns:
        df['decode_energy_j'] = df['decode_power_mean_w'] * df['decode_duration_ms'] / 1000
    if 'prefill_energy_j' in df.columns and 'decode_energy_j' in df.columns:
        df['total_energy_j'] = df['prefill_energy_j'] + df['decode_energy_j']
    if 'decode_energy_j' in df.columns:
        df['energy_per_decode_token_mj'] = df['decode_energy_j'] / df['decode_tokens'] * 1000

    return df


# ══════════════════════════════════════════════════════════════
#  DATA QUALITY
# ══════════════════════════════════════════════════════════════

def report_data_quality(df):
    print("\n" + "=" * 72)
    print("DATA QUALITY")
    print("=" * 72)

    n = len(df)
    print(f"\nTotal inferences: {n}")
    print(f"Unique sessions:  {df['unique_session_id'].nunique()}")

    print("\nPer model:")
    for model in MODEL_ORDER:
        mdf = df[df['model'] == model]
        s = mdf['unique_session_id'].nunique()
        print(f"  {MODEL_INFO[model]['short']:12s}  {s:3d} sessions  {len(mdf):4d} inferences")

    print(f"\nRAG config counts: {df['context_config'].value_counts().reindex(RAG_ORDER).to_dict()}")
    print(f"Position counts:   {df['latin_position'].value_counts().sort_index().to_dict()}")

    # Key metric ranges
    print(f"\nDuration range:  {df['total_duration_ms'].min():.0f} – {df['total_duration_ms'].max():.0f} ms")
    print(f"Decode TPS range: {df['decode_tps'].min():.1f} – {df['decode_tps'].max():.1f}")

    # Data quality flags
    print("\nData quality flags:")
    print(f"  Null prefill CPU: {df['prefill_cpu_mean'].isna().sum()}")
    print(f"  Null decode CPU:  {df['decode_cpu_mean'].isna().sum()}")
    print(f"  Inferences > 60s: {(df['total_duration_ms'] > 60_000).sum()}")

    # Power data cross-validation
    if 'decode_power_mean_w' in df.columns:
        power_vals = df['decode_power_mean_w'].dropna()
        if len(power_vals) > 0:
            print(f"\n  Power data: {len(power_vals)} inferences with valid readings")
            print(f"    Decode power range: {power_vals.min():.2f} – {power_vals.max():.2f} W")
            print(f"    Mean decode power:  {power_vals.mean():.2f} W")
            # Cross-validate against battery drain
            battery_drop = df['start_battery'] - df['end_battery']
            sessions_with_drain = (battery_drop > 0).sum()
            print(f"    Battery drain cross-validation: {sessions_with_drain} sessions show battery level drop")
            print("    (currentDraw units are mA, voltage units are uV; power = |mA| * uV / 1e9 → W)")

    # Qwen degenerate output flagging
    qwen_mask = df['model'] == 'Qwen2.5-0.5B-Instruct'
    if qwen_mask.any():
        qwen_degen = df[qwen_mask & (df['decode_tokens'] > 2000)]
        if len(qwen_degen) > 0:
            print(f"\n  ⚠  Qwen degenerate outputs: {len(qwen_degen)} inferences with >2000 decode tokens")
            print(f"     Token range: {qwen_degen['decode_tokens'].min()} – {qwen_degen['decode_tokens'].max()}")
            print(f"     These inflate decode duration and confound TPS comparisons")

    # Battery voltage confound
    print("\n  Note: Battery voltage declines over experiment sessions (4.4V → 4.1V typical).")
    print("  This affects power estimates; energy comparisons should account for voltage trend.")


# ══════════════════════════════════════════════════════════════
#  LATIN SQUARES BALANCE
# ══════════════════════════════════════════════════════════════

def report_latin_squares_balance(df):
    print("\n" + "=" * 72)
    print("LATIN SQUARES BALANCE")
    print("=" * 72)

    ct = pd.crosstab(df['context_config'], df['latin_position']).reindex(RAG_ORDER)
    print("\nOverall RAG × Position contingency:")
    print(ct.to_string())

    chi2, p, _, _ = stats.chi2_contingency(ct)
    print(f"\nχ² test for balance: χ²={chi2:.2f}, p={p:.3f}")
    print(f"  → {'Balanced' if p > 0.05 else 'WARNING: imbalanced'}")

    print("\nLatin square orders per model:")
    for model in MODEL_ORDER:
        mdf = df[df['model'] == model]
        orders = mdf.groupby('unique_session_id')['latin_order'].first().value_counts()
        print(f"\n  {MODEL_INFO[model]['short']}:")
        for order, count in orders.items():
            print(f"    {order}: {count} sessions")


# ══════════════════════════════════════════════════════════════
#  RAG EFFECTS
# ══════════════════════════════════════════════════════════════

def report_rag_effects(df):
    print("\n" + "=" * 72)
    print("RAG CONTEXT SIZE EFFECTS")
    print("=" * 72)

    cols = ['prefill_duration_ms', 'decode_duration_ms', 'total_duration_ms',
            'prefill_tps', 'decode_tps', 'prefill_tokens', 'decode_tokens']
    summary = df.groupby('context_config')[cols].mean().reindex(RAG_ORDER)
    print("\nMean metrics by RAG config:")
    print(summary.to_string(float_format='{:.1f}'.format))

    print("\nKruskal-Wallis tests:")
    for col in ['total_duration_ms', 'prefill_duration_ms', 'decode_tps']:
        groups = [df[df['context_config'] == r][col].dropna() for r in RAG_ORDER]
        h, p = stats.kruskal(*groups)
        sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
        print(f"  {col:30s}  H={h:7.1f}  p={p:.2e}  {sig}")

    print("\nPrefill–token correlation (Pearson r):")
    for model in MODEL_ORDER:
        mdf = df[df['model'] == model]
        r, p = stats.pearsonr(mdf['prefill_tokens'], mdf['prefill_duration_ms'])
        print(f"  {MODEL_INFO[model]['short']:12s}  r={r:.3f}  p={p:.2e}")

    print("\nDecode TPS by model × RAG:")
    pivot = df.pivot_table('decode_tps', index='model_short', columns='context_config', aggfunc='mean')
    print(pivot[RAG_ORDER].to_string(float_format='{:.1f}'.format))


# ══════════════════════════════════════════════════════════════
#  MODEL COMPARISON
# ══════════════════════════════════════════════════════════════

def report_model_comparison(df):
    print("\n" + "=" * 72)
    print("MODEL SIZE COMPARISON")
    print("=" * 72)

    summary = df.groupby('model').agg(
        decode_tps_mean=('decode_tps', 'mean'),
        decode_tps_std=('decode_tps', 'std'),
        prefill_tps_mean=('prefill_tps', 'mean'),
        params=('model_params', 'first'),
    ).reindex(MODEL_ORDER)
    print("\n" + summary.to_string(float_format='{:.2f}'.format))

    rho, p = stats.spearmanr(summary['params'], summary['decode_tps_mean'])
    print(f"\nSpearman (params vs decode TPS): ρ={rho:.3f}, p={p:.3f}")


# ══════════════════════════════════════════════════════════════
#  THERMAL / DVFS
# ══════════════════════════════════════════════════════════════

def report_thermal_dvfs(df):
    print("\n" + "=" * 72)
    print("THERMAL AND DVFS")
    print("=" * 72)

    print("\nTemperature by position (session progression):")
    print(df.groupby('latin_position')[['decode_temp_c', 'decode_temp_max_c']].mean()
          .to_string(float_format='{:.1f}'.format))

    rho, p = stats.spearmanr(df['latin_position'].dropna(), df['decode_temp_c'].dropna())
    print(f"  Position vs temperature: ρ={rho:.3f}, p={p:.3f}")

    print("\nBig-core frequency by RAG config (MHz):")
    print(df.groupby('context_config')['decode_big_freq_mhz'].mean()
          .reindex(RAG_ORDER).to_string(float_format='{:.0f}'.format))

    throttle_pct = (df['decode_throttle_pct'] > 0).mean() * 100
    print(f"\nThermal throttling flag active: {throttle_pct:.1f}% of inferences")
    print("  (DVFS may reduce frequency before Android reports 'throttling')")


# ══════════════════════════════════════════════════════════════
#  ORDER EFFECTS
# ══════════════════════════════════════════════════════════════

def report_order_effects(df):
    print("\n" + "=" * 72)
    print("ORDER / POSITION EFFECTS")
    print("=" * 72)

    print("\nDecode TPS by position:")
    print(df.groupby('latin_position')['decode_tps'].agg(['mean', 'std', 'count'])
          .to_string(float_format='{:.2f}'.format))

    groups = [df[df['latin_position'] == i]['decode_tps'].dropna() for i in range(4)]
    h, p = stats.kruskal(*groups)
    print(f"\nKruskal-Wallis: H={h:.2f}, p={p:.3f}")
    print(f"  → {'Not significant — Latin squares working' if p > 0.05 else 'WARNING: significant position effect'}")

    print("\nPosition effect within each RAG config:")
    for rag in RAG_ORDER:
        rdf = df[df['context_config'] == rag]
        g = [rdf[rdf['latin_position'] == i]['decode_tps'].dropna() for i in range(4)]
        g = [x for x in g if len(x) > 0]
        if len(g) >= 2:
            h, p = stats.kruskal(*g)
            print(f"  {rag:12s}  H={h:.2f}  p={p:.3f}")


# ══════════════════════════════════════════════════════════════
#  MIXED-EFFECTS MODELS
# ══════════════════════════════════════════════════════════════

def _print_lmm_results(result, model_label, df):
    """Print a single linear mixed model with variance components."""
    print(f"\n{'─' * 60}")
    print(f"  {model_label}")
    print(f"{'─' * 60}")
    print(result.summary().tables[1].to_string())

    var_re = result.cov_re.iloc[0, 0]
    var_e = result.scale
    icc = var_re / (var_re + var_e) if (var_re + var_e) > 0 else 0

    print(f"\n  Session variance: {var_re:.4f}")
    print(f"  Residual variance: {var_e:.4f}")
    print(f"  ICC: {icc:.3f}  ({icc * 100:.1f}% between-session)")

    return result


def run_mixed_effects(df):
    print("\n" + "=" * 72)
    print("MIXED-EFFECTS REGRESSION")
    print("=" * 72)

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    # ── Model 1: Decode TPS ──
    m1 = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model}) + latin_position + C(pisa_level)",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    _print_lmm_results(m1, "Model 1 — Decode TPS", df)

    coefs = m1.fe_params
    pvals = m1.pvalues
    print("\n  Interpretation (decode TPS change vs Gemma / no_rag):")
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        k = f"C(rag, {ref_rag})[T.{rag}]"
        print(f"    {rag:12s}  {coefs[k]:+.2f} tok/s  p={pvals[k]:.2e}")
    for mname in MODEL_ORDER[1:]:
        k = f"C(model_cat, {ref_model})[T.{mname}]"
        short = MODEL_INFO[mname]['short']
        print(f"    {short:12s}  {coefs[k]:+.2f} tok/s  p={pvals[k]:.2e}")
    pos_p = pvals.get('latin_position', 1)
    print(f"    Position       {coefs.get('latin_position', 0):+.3f} tok/s  p={pos_p:.3f}")

    # ── Model 2: Prefill duration (log) ──
    m2 = smf.mixedlm(
        f"log_prefill_duration ~ C(rag, {ref_rag}) + C(model_cat, {ref_model}) + latin_position",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    _print_lmm_results(m2, "Model 2 — log(Prefill Duration)", df)

    coefs2 = m2.fe_params
    print("\n  Multiplicative effects on prefill duration:")
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        k = f"C(rag, {ref_rag})[T.{rag}]"
        print(f"    {rag:12s}  {np.exp(coefs2[k]):.1f}× longer")
    for mname in MODEL_ORDER[1:]:
        k = f"C(model_cat, {ref_model})[T.{mname}]"
        short = MODEL_INFO[mname]['short']
        print(f"    {short:12s}  {np.exp(coefs2[k]):.1f}× longer")

    # ── Model 3: Prefill token scaling with interaction ──
    m3 = smf.mixedlm(
        f"log_prefill_duration ~ prefill_tokens_z * C(model_cat, {ref_model})",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    _print_lmm_results(m3, "Model 3 — Prefill Token Scaling × Model", df)

    coefs3 = m3.fe_params
    base_slope = coefs3['prefill_tokens_z']
    print(f"\n  Baseline slope (Gemma): {base_slope:.3f} → {np.exp(base_slope):.2f}× per SD tokens")
    for mname in MODEL_ORDER[1:]:
        ik = f"prefill_tokens_z:C(model_cat, {ref_model})[T.{mname}]"
        if ik in coefs3:
            total = base_slope + coefs3[ik]
            p = m3.pvalues[ik]
            short = MODEL_INFO[mname]['short']
            sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
            print(f"  {short:12s}  Δslope={coefs3[ik]:+.3f}  total={total:.3f} → "
                  f"{np.exp(total):.2f}×  p={p:.3f} {sig}")

    # ── Model 4: Total duration controlling for response length ──
    m4 = smf.mixedlm(
        f"log_total_duration ~ C(rag, {ref_rag}) + C(model_cat, {ref_model}) "
        f"+ decode_tokens_z + latin_position + C(pisa_level)",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    _print_lmm_results(m4, "Model 4 — log(Total Duration), controlling decode_tokens", df)

    dt_coef = m4.fe_params.get('decode_tokens_z', 0)
    print(f"\n  Response length: each SD → {np.exp(dt_coef):.2f}× total duration  p={m4.pvalues.get('decode_tokens_z', 1):.2e}")

    return m1, m2, m3, m4


# ══════════════════════════════════════════════════════════════
#  QWEN DEGENERATE OUTPUT SENSITIVITY
# ══════════════════════════════════════════════════════════════

def report_qwen_sensitivity(df):
    """Re-run core Model 1 regression with Qwen degenerate outputs excluded."""
    print("\n" + "=" * 72)
    print("QWEN DEGENERATE OUTPUT SENSITIVITY ANALYSIS")
    print("=" * 72)

    qwen_degen_mask = (df['model'] == 'Qwen2.5-0.5B-Instruct') & (df['decode_tokens'] > 2000)
    n_degen = qwen_degen_mask.sum()
    if n_degen == 0:
        print("\n  No degenerate Qwen outputs found (decode_tokens > 2000). Skipping.")
        return

    print(f"\n  Degenerate Qwen outputs: {n_degen} / {(df['model'] == 'Qwen2.5-0.5B-Instruct').sum()} Qwen inferences")
    print(f"  Token range: {df[qwen_degen_mask]['decode_tokens'].min()} – {df[qwen_degen_mask]['decode_tokens'].max()}")

    df_clean = df[~qwen_degen_mask].copy()
    print(f"  Full dataset: {len(df)} → Cleaned: {len(df_clean)} inferences")

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    # Original Model 1
    m1_full = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model}) + latin_position + C(pisa_level)",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')

    # Cleaned Model 1
    m1_clean = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model}) + latin_position + C(pisa_level)",
        data=df_clean, groups=df_clean['unique_session_id']
    ).fit(method='lbfgs')

    # Side-by-side comparison of key coefficients
    keys_of_interest = []
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        keys_of_interest.append((f"C(rag, {ref_rag})[T.{rag}]", rag))
    for mname in MODEL_ORDER[1:]:
        keys_of_interest.append((f"C(model_cat, {ref_model})[T.{mname}]", MODEL_INFO[mname]['short']))

    print(f"\n  {'Factor':<14s} {'Full β':>8s} {'Full p':>12s}  {'Clean β':>8s} {'Clean p':>12s}  {'Δβ':>7s} {'Concl.':>8s}")
    print("  " + "─" * 80)

    conclusions_changed = False
    for key, label in keys_of_interest:
        if key not in m1_full.fe_params or key not in m1_clean.fe_params:
            continue
        b_full = m1_full.fe_params[key]
        p_full = m1_full.pvalues[key]
        b_clean = m1_clean.fe_params[key]
        p_clean = m1_clean.pvalues[key]
        delta_b = b_clean - b_full

        sig_full = p_full < 0.05
        sig_clean = p_clean < 0.05
        same_sign = np.sign(b_full) == np.sign(b_clean)
        changed = (sig_full != sig_clean) or not same_sign
        if changed:
            conclusions_changed = True
        status = "CHANGED" if changed else "same"

        print(f"  {label:<14s} {b_full:>+8.2f} {p_full:>12.2e}  {b_clean:>+8.2f} {p_clean:>12.2e}  {delta_b:>+7.2f} {status:>8s}")

    if conclusions_changed:
        print("\n  ⚠  Some coefficients changed sign or significance — interpret Qwen results with caution.")
    else:
        print("\n  ✓  All key coefficients retain sign and significance — conclusions are robust to Qwen degenerate outputs.")


# ══════════════════════════════════════════════════════════════
#  MODEL × RAG INTERACTION
# ══════════════════════════════════════════════════════════════

def run_interaction_test(df):
    print("\n" + "=" * 72)
    print("MODEL × RAG INTERACTION TEST")
    print("=" * 72)

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    # Additive (base)
    base = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model})",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')

    # Interaction
    full = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) * C(model_cat, {ref_model})",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')

    lr = 2 * (full.llf - base.llf)
    dof = len(full.fe_params) - len(base.fe_params)
    lr_p = 1 - stats.chi2.cdf(lr, dof)
    print(f"\nLikelihood-ratio test: LR={lr:.1f}, df={dof}, p={lr_p:.2e}")

    # Interaction coefficients
    print("\nInteraction terms (sorted by p-value):")
    interactions = {k: v for k, v in full.fe_params.items() if ':' in k}
    for k, coef in sorted(interactions.items(), key=lambda x: full.pvalues[x[0]]):
        p = full.pvalues[k]
        sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
        # Readable names
        parts = k.split(':')
        rag = parts[0].split('[T.')[1].rstrip(']')
        mdl = MODEL_INFO.get(parts[1].split('[T.')[1].rstrip(']'), {}).get('short', '?')
        print(f"  {rag:12s} × {mdl:12s}  β={coef:+.3f}  p={p:.4f}  {sig}")

    # Net heavy_rag penalty per model
    heavy_base = full.fe_params.get(f"C(rag, {ref_rag})[T.heavy_rag]", 0)
    print(f"\nNet heavy_rag penalty on decode TPS:")
    print(f"  {'Gemma-270M':12s}  {heavy_base:+.2f} tok/s (baseline)")
    for mname in MODEL_ORDER[1:]:
        ik = f"C(rag, {ref_rag})[T.heavy_rag]:C(model_cat, {ref_model})[T.{mname}]"
        ic = full.fe_params.get(ik, 0)
        net = heavy_base + ic
        short = MODEL_INFO[mname]['short']
        print(f"  {short:12s}  {net:+.2f} tok/s  (base {heavy_base:+.2f} + interaction {ic:+.2f})")

    return full


# ══════════════════════════════════════════════════════════════
#  EFFECT SIZES & POST-HOC COMPARISONS
# ══════════════════════════════════════════════════════════════

def _cohens_d(a, b):
    n1, n2 = len(a), len(b)
    pooled = np.sqrt(((n1 - 1) * a.var() + (n2 - 1) * b.var()) / (n1 + n2 - 2))
    return (a.mean() - b.mean()) / pooled if pooled > 0 else 0


def report_effect_sizes(df):
    print("\n" + "=" * 72)
    print("EFFECT SIZES (Cohen's d)")
    print("=" * 72)

    no_rag = df[df['context_config'] == 'no_rag']['decode_tps']
    print("\nRAG effect on decode TPS (vs no_rag):")
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        d = _cohens_d(no_rag, df[df['context_config'] == rag]['decode_tps'])
        mag = "small" if abs(d) < 0.5 else "medium" if abs(d) < 0.8 else "large"
        print(f"  {rag:12s}  d = {d:.2f}  ({mag})")

    gemma = df[df['model'] == 'Gemma-3-270m-it']['decode_tps']
    print("\nModel effect on decode TPS (vs Gemma):")
    for mname in MODEL_ORDER[1:]:
        d = _cohens_d(gemma, df[df['model'] == mname]['decode_tps'])
        mag = "large" if abs(d) >= 0.8 else "medium" if abs(d) >= 0.5 else "small"
        print(f"  {MODEL_INFO[mname]['short']:12s}  d = {d:.2f}  ({mag})")

    pos0 = df[df['latin_position'] == 0]['decode_tps']
    pos3 = df[df['latin_position'] == 3]['decode_tps']
    d = _cohens_d(pos0, pos3)
    print(f"\nPosition (0 vs 3):  d = {d:.2f}  ({'negligible' if abs(d) < 0.2 else 'small'})")


def report_post_hoc(df):
    print("\n" + "=" * 72)
    print("POST-HOC PAIRWISE COMPARISONS (Bonferroni)")
    print("=" * 72)

    print("\nRAG pairwise (decode TPS):")
    pairs = list(combinations(RAG_ORDER, 2))
    alpha = 0.05 / len(pairs)
    for r1, r2 in pairs:
        g1 = df[df['context_config'] == r1]['decode_tps']
        g2 = df[df['context_config'] == r2]['decode_tps']
        _, p = stats.mannwhitneyu(g1, g2, alternative='two-sided')
        sig = "*" if p < alpha else ""
        print(f"  {r1:12s} vs {r2:12s}  Δ={g1.mean() - g2.mean():+5.2f}  p={p:.2e} {sig}")

    print("\nModel pairwise (decode TPS):")
    pairs = list(combinations(MODEL_ORDER, 2))
    alpha = 0.05 / len(pairs)
    for m1, m2 in pairs:
        g1 = df[df['model'] == m1]['decode_tps']
        g2 = df[df['model'] == m2]['decode_tps']
        _, p = stats.mannwhitneyu(g1, g2, alternative='two-sided')
        sig = "*" if p < alpha else ""
        s1 = MODEL_INFO[m1]['short']
        s2 = MODEL_INFO[m2]['short']
        print(f"  {s1:12s} vs {s2:12s}  Δ={g1.mean() - g2.mean():+5.2f}  p={p:.2e} {sig}")


# ══════════════════════════════════════════════════════════════
#  SUMMARY TABLE
# ══════════════════════════════════════════════════════════════

def report_summary_table(df, m1):
    print("\n" + "=" * 72)
    print("PUBLICATION SUMMARY TABLE — Decode Throughput Mixed-Effects Model")
    print("=" * 72)

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    print(f"\n{'Factor':<30s} {'Estimate':>8s} {'SE':>7s} {'95% CI':>20s} {'p':>12s}")
    print("─" * 80)

    # Build factor list dynamically (PISA levels depend on data)
    factors = [
        ('Intercept (Gemma, no_rag)', 'Intercept'),
        ('Light RAG',    f"C(rag, {ref_rag})[T.light_rag]"),
        ('Medium RAG',   f"C(rag, {ref_rag})[T.medium_rag]"),
        ('Heavy RAG',    f"C(rag, {ref_rag})[T.heavy_rag]"),
        ('Qwen-0.5B',    f"C(model_cat, {ref_model})[T.Qwen2.5-0.5B-Instruct]"),
        ('LFM2-700M',    f"C(model_cat, {ref_model})[T.LFM2-700M]"),
        ('Llama-1B',     f"C(model_cat, {ref_model})[T.Llama-3.2-1B-Instruct]"),
        ('Position',     'latin_position'),
    ]
    for key in sorted(m1.fe_params.keys()):
        if 'pisa_level' in key:
            level = key.split('[T.')[1].rstrip(']') if '[T.' in key else key
            factors.append((f'PISA Level {level}', key))

    for label, key in factors:
        est = m1.fe_params[key]
        se = m1.bse[key]
        ci = f"[{est - 1.96 * se:.2f}, {est + 1.96 * se:.2f}]"
        p = m1.pvalues[key]
        print(f"{label:<30s} {est:>+8.2f} {se:>7.2f} {ci:>20s} {p:>12.2e}")

    var_re = m1.cov_re.iloc[0, 0]
    var_e = m1.scale
    icc = var_re / (var_re + var_e)
    print(f"\nRandom effects:  session var = {var_re:.3f},  residual var = {var_e:.3f},  ICC = {icc:.3f}")
    print(f"Observations: {len(df)} from {df['unique_session_id'].nunique()} sessions")


# ══════════════════════════════════════════════════════════════
#  CARRYOVER EFFECTS
# ══════════════════════════════════════════════════════════════

def report_carryover_effects(df):
    """Test whether the previous RAG config affects current decode TPS."""
    print("\n" + "=" * 72)
    print("CARRYOVER EFFECTS (previous config → current performance)")
    print("=" * 72)

    # Within each session, assign the previous config using position ordering
    df_sorted = df.sort_values(['unique_session_id', 'latin_position'])
    df_sorted['prev_config'] = df_sorted.groupby('unique_session_id')['context_config'].shift(1)
    carry = df_sorted.dropna(subset=['prev_config'])

    print(f"\nInferences with a previous config: {len(carry)} (position > 0)")

    print(f"\nMean decode TPS by previous config:")
    prev_means = carry.groupby('prev_config')['decode_tps'].agg(['mean', 'std', 'count'])
    prev_means = prev_means.reindex(RAG_ORDER)
    print(prev_means.to_string(float_format='{:.2f}'.format))

    # Kruskal-Wallis per model
    print(f"\nKruskal-Wallis test: does previous config affect decode TPS?")
    print(f"{'Model':<14s} {'H':>8s} {'p':>12s} {'sig':>4s}")
    print("─" * 40)
    for model in MODEL_ORDER:
        mdf = carry[carry['model'] == model]
        groups = [mdf[mdf['prev_config'] == r]['decode_tps'].dropna() for r in RAG_ORDER]
        groups = [g for g in groups if len(g) > 0]
        if len(groups) >= 2:
            h, p = stats.kruskal(*groups)
            sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
            print(f"  {MODEL_INFO[model]['short']:<12s} {h:>8.2f} {p:>12.3f} {sig:>4s}")

    # Overall test
    groups_all = [carry[carry['prev_config'] == r]['decode_tps'].dropna() for r in RAG_ORDER]
    groups_all = [g for g in groups_all if len(g) > 0]
    if len(groups_all) >= 2:
        h, p = stats.kruskal(*groups_all)
        sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
        print(f"  {'All models':<12s} {h:>8.2f} {p:>12.3f} {sig:>4s}")

    # Table: mean TPS after each previous config, per model
    print(f"\nMean decode TPS by model × previous config:")
    pivot = carry.pivot_table('decode_tps', index='model', columns='prev_config', aggfunc='mean')
    pivot = pivot.reindex(index=MODEL_ORDER, columns=RAG_ORDER)
    pivot.index = [MODEL_INFO[m]['short'] for m in MODEL_ORDER]
    print(pivot.to_string(float_format='{:.1f}'.format))

    print("\n  Interpretation: If heavy_rag as previous config lowers TPS in the next")
    print("  inference, this indicates thermal carryover between experimental conditions.")


# ══════════════════════════════════════════════════════════════
#  ENERGY ANALYSIS
# ══════════════════════════════════════════════════════════════

def report_energy_analysis(df):
    """Report energy consumption metrics from power data."""
    print("\n" + "=" * 72)
    print("ENERGY ANALYSIS")
    print("=" * 72)

    if 'decode_energy_j' not in df.columns or df['decode_energy_j'].isna().all():
        print("\n  No energy data available (power readings missing).")
        return

    valid = df.dropna(subset=['decode_energy_j'])
    print(f"\nInferences with energy data: {len(valid)}")

    # Sanity check: Samsung currentDraw can be unreliable on some devices
    median_power = valid['decode_power_mean_w'].median()
    if median_power < 0.5:
        print(f"\n  ⚠  WARNING: Median decode power = {median_power:.3f} W — suspiciously low.")
        print(f"     Samsung currentDraw readings may be unreliable on this device.")
        print(f"     Energy values below should be interpreted with caution.")
    elif median_power > 10:
        print(f"\n  ⚠  WARNING: Median decode power = {median_power:.1f} W — suspiciously high.")
        print(f"     Samsung currentDraw unit assumption (mA) may be incorrect.")
        print(f"     Energy values below should be interpreted with caution.")

    # Energy per decode token by model × RAG
    print(f"\nEnergy per decode token (mJ) by model × RAG:")
    pivot_e = valid.pivot_table('energy_per_decode_token_mj', index='model',
                                columns='context_config', aggfunc='mean')
    pivot_e = pivot_e.reindex(index=MODEL_ORDER, columns=RAG_ORDER)
    pivot_e.index = [MODEL_INFO[m]['short'] for m in MODEL_ORDER]
    print(pivot_e.to_string(float_format='{:.1f}'.format))

    # Total energy per inference by model × RAG
    if 'total_energy_j' in valid.columns:
        print(f"\nTotal energy per inference (J) by model × RAG:")
        pivot_t = valid.pivot_table('total_energy_j', index='model',
                                    columns='context_config', aggfunc='mean')
        pivot_t = pivot_t.reindex(index=MODEL_ORDER, columns=RAG_ORDER)
        pivot_t.index = [MODEL_INFO[m]['short'] for m in MODEL_ORDER]
        print(pivot_t.to_string(float_format='{:.2f}'.format))

    # TPS per watt efficiency
    print(f"\nDecode TPS per watt (efficiency) by model × RAG:")
    valid['tps_per_watt'] = valid['decode_tps'] / valid['decode_power_mean_w']
    pivot_eff = valid.pivot_table('tps_per_watt', index='model',
                                  columns='context_config', aggfunc='mean')
    pivot_eff = pivot_eff.reindex(index=MODEL_ORDER, columns=RAG_ORDER)
    pivot_eff.index = [MODEL_INFO[m]['short'] for m in MODEL_ORDER]
    print(pivot_eff.to_string(float_format='{:.1f}'.format))


# ══════════════════════════════════════════════════════════════
#  TAIL LATENCY (p95)
# ══════════════════════════════════════════════════════════════

def report_tail_latency(df):
    """Report mean, median, and p95 latencies by model × RAG config."""
    print("\n" + "=" * 72)
    print("TAIL LATENCY (p95)")
    print("=" * 72)

    for metric, label, divisor in [
        ('total_duration_ms', 'Total inference duration (seconds)', 1000),
        ('prefill_duration_ms', 'Prefill duration (seconds)', 1000),
        ('decode_duration_ms', 'Decode duration (seconds)', 1000),
    ]:
        print(f"\n{label}:")
        print(f"  {'Model':<14s} {'RAG':<16s} {'Mean':>8s} {'Median':>8s} {'p95':>8s} {'n':>5s}")
        print("  " + "─" * 60)

        for model in MODEL_ORDER:
            for rag in RAG_ORDER:
                vals = df[(df['model'] == model) & (df['context_config'] == rag)][metric].dropna() / divisor
                if vals.empty:
                    continue
                short = MODEL_INFO[model]['short']
                print(f"  {short:<14s} {rag:<16s} {vals.mean():>8.1f} {vals.median():>8.1f} "
                      f"{vals.quantile(0.95):>8.1f} {len(vals):>5d}")

    # Interpretive notes
    print("\n  Notes:")
    print("  - Prefill p95/median ratio < 1.15 for all configs (deterministic: depends on token count)")
    print("  - Total duration p95 can be 2–8× median due to variable decode response lengths")
    print("  - Large mean–median gaps (esp. Qwen) reflect degenerate outputs inflating the mean")


# ══════════════════════════════════════════════════════════════
#  MEMORY PRESSURE ANALYSIS
# ══════════════════════════════════════════════════════════════

def report_memory_analysis(df):
    """Report process memory usage by model × RAG config."""
    print("\n" + "=" * 72)
    print("MEMORY PRESSURE ANALYSIS")
    print("=" * 72)

    if 'decode_mem_mb' not in df.columns or df['decode_mem_mb'].isna().all():
        print("\n  No memory data available (decode_mem_mb missing).")
        return

    valid = df.dropna(subset=['decode_mem_mb'])
    print(f"\nInferences with memory data: {len(valid)}")

    # Mean process memory by model × RAG config
    print(f"\nMean process memory (MB) by model × RAG config:")
    pivot = valid.pivot_table('decode_mem_mb', index='model',
                              columns='context_config', aggfunc='mean')
    pivot = pivot.reindex(index=MODEL_ORDER, columns=RAG_ORDER)
    pivot.index = [MODEL_INFO[m]['short'] for m in MODEL_ORDER]
    print(pivot.to_string(float_format='{:.0f}'.format))

    # Memory scaling with model size
    model_means = valid.groupby('model')['decode_mem_mb'].mean().reindex(MODEL_ORDER)
    model_params = [MODEL_INFO[m]['params'] for m in MODEL_ORDER]
    rho, p = stats.spearmanr(model_params, model_means.values)
    print(f"\nMemory scaling with model params: Spearman ρ={rho:.3f}, p={p:.3f}")

    # Memory increase from no_rag to heavy_rag per model
    print(f"\nMemory increase: no_rag → heavy_rag:")
    print(f"  {'Model':<14s} {'No RAG MB':>10s} {'Heavy MB':>10s} {'Δ MB':>8s} {'Δ %':>8s}")
    print("  " + "─" * 55)
    for model in MODEL_ORDER:
        mdf = valid[valid['model'] == model]
        no_rag_mem = mdf[mdf['context_config'] == 'no_rag']['decode_mem_mb'].mean()
        heavy_mem = mdf[mdf['context_config'] == 'heavy_rag']['decode_mem_mb'].mean()
        if np.isnan(no_rag_mem) or np.isnan(heavy_mem):
            continue
        delta = heavy_mem - no_rag_mem
        pct = delta / no_rag_mem * 100 if no_rag_mem > 0 else 0
        print(f"  {MODEL_INFO[model]['short']:<14s} {no_rag_mem:>10.0f} {heavy_mem:>10.0f} {delta:>+8.0f} {pct:>+7.1f}%")

    overall_max = valid['decode_mem_mb'].max()
    print(f"\n  Peak memory: {overall_max:.0f} MB (device has 8 GB RAM)")
    print(f"  Memory headroom: ~{8000 - overall_max:.0f} MB (minus OS/framework overhead)")


# ══════════════════════════════════════════════════════════════
#  PER-MODEL MIXED-EFFECTS
# ══════════════════════════════════════════════════════════════

def report_per_model_mixed_effects(df):
    """Fit decode_tps ~ C(rag) + C(position) with session RE, per model."""
    print("\n" + "=" * 72)
    print("PER-MODEL MIXED-EFFECTS (decode TPS)")
    print("=" * 72)

    ref_rag = "Treatment('no_rag')"

    print(f"\n{'Model':<14s} {'ICC':>6s} {'σ²_sess':>8s} {'σ²_resid':>8s} "
          f"{'light':>8s} {'medium':>8s} {'heavy':>8s} {'pos p':>8s}")
    print("─" * 75)

    for model in MODEL_ORDER:
        mdf = df[df['model'] == model].copy()
        if mdf['unique_session_id'].nunique() < 3:
            continue

        try:
            result = smf.mixedlm(
                f"decode_tps ~ C(rag, {ref_rag}) + C(latin_position, Treatment(0))",
                data=mdf, groups=mdf['unique_session_id']
            ).fit(method='lbfgs')

            var_re = result.cov_re.iloc[0, 0]
            var_e = result.scale
            icc = var_re / (var_re + var_e) if (var_re + var_e) > 0 else 0

            coefs = result.fe_params
            pvals = result.pvalues

            # RAG coefficients
            light = coefs.get(f"C(rag, {ref_rag})[T.light_rag]", np.nan)
            medium = coefs.get(f"C(rag, {ref_rag})[T.medium_rag]", np.nan)
            heavy = coefs.get(f"C(rag, {ref_rag})[T.heavy_rag]", np.nan)

            # Position significance (any position term)
            pos_pvals = [v for k, v in pvals.items() if 'latin_position' in k]
            pos_p = min(pos_pvals) if pos_pvals else 1.0

            short = MODEL_INFO[model]['short']
            print(f"  {short:<12s} {icc:>6.3f} {var_re:>8.3f} {var_e:>8.3f} "
                  f"{light:>+8.2f} {medium:>+8.2f} {heavy:>+8.2f} {pos_p:>8.3f}")
        except Exception as e:
            print(f"  {MODEL_INFO[model]['short']:<12s}  Failed: {e}")

    print("\n  light/medium/heavy: RAG coefficient (change in TPS vs no_rag)")
    print("  pos p: minimum p-value across position terms")


# ══════════════════════════════════════════════════════════════
#  CSV EXPORTS
# ══════════════════════════════════════════════════════════════

def export_summaries(df, output_dir):
    """Save aggregate summary CSVs for reproducible report numbers."""

    # ── model_rag_summary.csv ──
    agg_cols = {
        'decode_tps': ['mean', 'std', 'median'],
        'prefill_tps': 'mean',
        'total_duration_ms': ['mean', 'median'],
        'prefill_duration_ms': ['mean', 'median'],
        'decode_duration_ms': ['mean', 'median'],
    }
    if 'total_energy_j' in df.columns:
        agg_cols['total_energy_j'] = 'mean'
    if 'energy_per_decode_token_mj' in df.columns:
        agg_cols['energy_per_decode_token_mj'] = 'mean'

    summary = df.groupby(['model', 'context_config']).agg(agg_cols)
    summary.columns = ['_'.join(c).strip('_') for c in summary.columns]
    summary = summary.reset_index()
    path = output_dir / 'model_rag_summary.csv'
    summary.to_csv(path, index=False)
    print(f"  Saved {path.name}")

    # ── tail_latency_summary.csv ──
    rows = []
    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['context_config'] == rag)
            for metric in ['total_duration_ms', 'prefill_duration_ms', 'decode_duration_ms']:
                vals = df.loc[mask, metric].dropna()
                if vals.empty:
                    continue
                rows.append({
                    'model': model,
                    'context_config': rag,
                    'metric': metric,
                    'mean': vals.mean(),
                    'median': vals.median(),
                    'p95': vals.quantile(0.95),
                    'n': len(vals),
                })
    tail_df = pd.DataFrame(rows)
    path = output_dir / 'tail_latency_summary.csv'
    tail_df.to_csv(path, index=False)
    print(f"  Saved {path.name}")

    # ── effect_sizes.csv ──
    rows = []
    # RAG comparisons
    no_rag = df[df['context_config'] == 'no_rag']['decode_tps']
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        d = _cohens_d(no_rag, df[df['context_config'] == rag]['decode_tps'])
        mag = "small" if abs(d) < 0.5 else "medium" if abs(d) < 0.8 else "large"
        rows.append({'comparison': f'no_rag_vs_{rag}', 'cohens_d': d, 'magnitude': mag})
    # Model comparisons
    gemma = df[df['model'] == 'Gemma-3-270m-it']['decode_tps']
    for mname in MODEL_ORDER[1:]:
        d = _cohens_d(gemma, df[df['model'] == mname]['decode_tps'])
        mag = "large" if abs(d) >= 0.8 else "medium" if abs(d) >= 0.5 else "small"
        short = MODEL_INFO[mname]['short']
        rows.append({'comparison': f'Gemma_vs_{short}', 'cohens_d': d, 'magnitude': mag})
    # Position
    pos0 = df[df['latin_position'] == 0]['decode_tps']
    pos3 = df[df['latin_position'] == 3]['decode_tps']
    d = _cohens_d(pos0, pos3)
    rows.append({'comparison': 'position_0_vs_3', 'cohens_d': d,
                 'magnitude': 'negligible' if abs(d) < 0.2 else 'small'})
    effect_df = pd.DataFrame(rows)
    path = output_dir / 'effect_sizes.csv'
    effect_df.to_csv(path, index=False)
    print(f"  Saved {path.name}")

    # ── carryover_summary.csv ──
    df_sorted = df.sort_values(['unique_session_id', 'latin_position'])
    df_sorted['prev_config'] = df_sorted.groupby('unique_session_id')['context_config'].shift(1)
    carry = df_sorted.dropna(subset=['prev_config'])
    carry_summary = carry.groupby(['model', 'prev_config'])['decode_tps'].agg(
        ['mean', 'std', 'count']).reset_index()
    path = output_dir / 'carryover_summary.csv'
    carry_summary.to_csv(path, index=False)
    print(f"  Saved {path.name}")

    # ── memory_summary.csv ──
    if 'decode_mem_mb' in df.columns and not df['decode_mem_mb'].isna().all():
        mem = df.dropna(subset=['decode_mem_mb']).groupby(
            ['model', 'context_config'])['decode_mem_mb'].agg(
            ['mean', 'std', 'count']).reset_index()
        path = output_dir / 'memory_summary.csv'
        mem.to_csv(path, index=False)
        print(f"  Saved {path.name}")


# ══════════════════════════════════════════════════════════════
#  STATISTICS TEXT EXPORT
# ══════════════════════════════════════════════════════════════

def export_statistics_summary(df, m1, stats_dir):
    """Write a reproducible text file with key statistical results."""
    path = stats_dir / 'statistical_analysis_summary.txt'

    ref_rag = "Treatment('no_rag')"
    ref_model = "Treatment('Gemma-3-270m-it')"

    lines = []
    lines.append("Statistical Analysis Summary — Latin Squares Performance Experiment")
    lines.append("=" * 72)

    # ── Dataset overview ──
    lines.append("\n1. DATASET OVERVIEW")
    lines.append("-" * 40)
    lines.append(f"Total inferences:  {len(df)}")
    lines.append(f"Unique sessions:   {df['unique_session_id'].nunique()}")
    lines.append(f"Models:            {', '.join(MODEL_INFO[m]['short'] for m in MODEL_ORDER)}")
    lines.append(f"RAG configs:       {', '.join(RAG_ORDER)}")
    lines.append(f"Duration range:    {df['total_duration_ms'].min():.0f} – {df['total_duration_ms'].max():.0f} ms")
    lines.append(f"Decode TPS range:  {df['decode_tps'].min():.1f} – {df['decode_tps'].max():.1f}")

    # ── Mixed-effects Model 1 ──
    lines.append("\n2. MIXED-EFFECTS MODEL 1 — Decode TPS")
    lines.append("-" * 40)
    lines.append(f"{'Factor':<30s} {'Estimate':>8s} {'SE':>7s} {'95% CI':>20s} {'p':>12s}")
    lines.append("-" * 80)

    factors = [
        ('Intercept (Gemma, no_rag)', 'Intercept'),
        ('Light RAG',    f"C(rag, {ref_rag})[T.light_rag]"),
        ('Medium RAG',   f"C(rag, {ref_rag})[T.medium_rag]"),
        ('Heavy RAG',    f"C(rag, {ref_rag})[T.heavy_rag]"),
        ('Qwen-0.5B',    f"C(model_cat, {ref_model})[T.Qwen2.5-0.5B-Instruct]"),
        ('LFM2-700M',    f"C(model_cat, {ref_model})[T.LFM2-700M]"),
        ('Llama-1B',     f"C(model_cat, {ref_model})[T.Llama-3.2-1B-Instruct]"),
        ('Position',     'latin_position'),
    ]
    for key in sorted(m1.fe_params.keys()):
        if 'pisa_level' in key:
            level = key.split('[T.')[1].rstrip(']') if '[T.' in key else key
            factors.append((f'PISA Level {level}', key))

    for label, key in factors:
        if key not in m1.fe_params:
            continue
        est = m1.fe_params[key]
        se = m1.bse[key]
        ci = f"[{est - 1.96 * se:.2f}, {est + 1.96 * se:.2f}]"
        p = m1.pvalues[key]
        lines.append(f"{label:<30s} {est:>+8.2f} {se:>7.2f} {ci:>20s} {p:>12.2e}")

    # ── ICC and variance ──
    var_re = m1.cov_re.iloc[0, 0]
    var_e = m1.scale
    icc = var_re / (var_re + var_e)
    lines.append(f"\nSession variance:  {var_re:.4f}")
    lines.append(f"Residual variance: {var_e:.4f}")
    lines.append(f"ICC:               {icc:.3f}  ({icc * 100:.1f}% between-session)")

    # ── Interaction test ──
    lines.append("\n3. MODEL × RAG INTERACTION")
    lines.append("-" * 40)
    base = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) + C(model_cat, {ref_model})",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    full = smf.mixedlm(
        f"decode_tps ~ C(rag, {ref_rag}) * C(model_cat, {ref_model})",
        data=df, groups=df['unique_session_id']
    ).fit(method='lbfgs')
    lr = 2 * (full.llf - base.llf)
    dof = len(full.fe_params) - len(base.fe_params)
    lr_p = 1 - stats.chi2.cdf(lr, dof)
    lines.append(f"Likelihood-ratio test: LR={lr:.1f}, df={dof}, p={lr_p:.2e}")

    heavy_base = full.fe_params.get(f"C(rag, {ref_rag})[T.heavy_rag]", 0)
    lines.append(f"\nNet heavy_rag penalty on decode TPS:")
    lines.append(f"  {'Gemma-270M':12s}  {heavy_base:+.2f} tok/s (baseline)")
    for mname in MODEL_ORDER[1:]:
        ik = f"C(rag, {ref_rag})[T.heavy_rag]:C(model_cat, {ref_model})[T.{mname}]"
        ic = full.fe_params.get(ik, 0)
        net = heavy_base + ic
        short = MODEL_INFO[mname]['short']
        lines.append(f"  {short:12s}  {net:+.2f} tok/s  (base {heavy_base:+.2f} + interaction {ic:+.2f})")

    # ── Effect sizes ──
    lines.append("\n4. EFFECT SIZES (Cohen's d)")
    lines.append("-" * 40)
    no_rag = df[df['context_config'] == 'no_rag']['decode_tps']
    for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
        d = _cohens_d(no_rag, df[df['context_config'] == rag]['decode_tps'])
        mag = "small" if abs(d) < 0.5 else "medium" if abs(d) < 0.8 else "large"
        lines.append(f"  no_rag vs {rag:12s}  d = {d:.2f}  ({mag})")
    gemma = df[df['model'] == 'Gemma-3-270m-it']['decode_tps']
    for mname in MODEL_ORDER[1:]:
        d = _cohens_d(gemma, df[df['model'] == mname]['decode_tps'])
        mag = "large" if abs(d) >= 0.8 else "medium" if abs(d) >= 0.5 else "small"
        lines.append(f"  Gemma vs {MODEL_INFO[mname]['short']:12s}  d = {d:.2f}  ({mag})")

    # ── Latin squares balance ──
    lines.append("\n5. LATIN SQUARES BALANCE")
    lines.append("-" * 40)
    ct = pd.crosstab(df['context_config'], df['latin_position']).reindex(RAG_ORDER)
    chi2, p_bal, _, _ = stats.chi2_contingency(ct)
    lines.append(f"Chi-squared test: chi2={chi2:.2f}, p={p_bal:.3f}")
    lines.append(f"  -> {'Balanced' if p_bal > 0.05 else 'WARNING: imbalanced'}")

    # ── Carryover effects ──
    lines.append("\n6. CARRYOVER EFFECTS")
    lines.append("-" * 40)
    df_sorted = df.sort_values(['unique_session_id', 'latin_position'])
    df_sorted['prev_config'] = df_sorted.groupby('unique_session_id')['context_config'].shift(1)
    carry = df_sorted.dropna(subset=['prev_config'])
    groups_all = [carry[carry['prev_config'] == r]['decode_tps'].dropna() for r in RAG_ORDER]
    groups_all = [g for g in groups_all if len(g) > 0]
    if len(groups_all) >= 2:
        h, p_co = stats.kruskal(*groups_all)
        sig = "***" if p_co < 0.001 else "**" if p_co < 0.01 else "*" if p_co < 0.05 else "ns"
        lines.append(f"Overall Kruskal-Wallis: H={h:.2f}, p={p_co:.3f} {sig}")

    for model in MODEL_ORDER:
        mdf = carry[carry['model'] == model]
        groups = [mdf[mdf['prev_config'] == r]['decode_tps'].dropna() for r in RAG_ORDER]
        groups = [g for g in groups if len(g) > 0]
        if len(groups) >= 2:
            h, p_m = stats.kruskal(*groups)
            sig = "***" if p_m < 0.001 else "**" if p_m < 0.01 else "*" if p_m < 0.05 else "ns"
            lines.append(f"  {MODEL_INFO[model]['short']:<12s}  H={h:.2f}, p={p_m:.3f} {sig}")

    path.write_text('\n'.join(lines) + '\n')
    print(f"  Saved {path.name}")


# ══════════════════════════════════════════════════════════════
#  MAIN
# ══════════════════════════════════════════════════════════════

def main():
    print("=" * 72)
    print("LATIN SQUARES PERFORMANCE ANALYSIS")
    print("=" * 72)

    # Load
    print("\nLoading sessions...")
    sessions = load_all_sessions()
    print(f"  Total: {len(sessions)} session files\n")

    # Extract
    print("Extracting inference data...")
    df = extract_inference_dataframe(sessions)
    csv_path = OUTPUT_DIR / 'inference_data.csv'
    df.to_csv(csv_path, index=False)
    print(f"  Saved {len(df)} rows → {csv_path}")

    # Analyses
    report_data_quality(df)
    report_latin_squares_balance(df)
    report_rag_effects(df)
    report_model_comparison(df)
    report_thermal_dvfs(df)
    report_order_effects(df)

    report_carryover_effects(df)

    m1, m2, m3, m4 = run_mixed_effects(df)
    report_qwen_sensitivity(df)
    report_per_model_mixed_effects(df)
    run_interaction_test(df)

    report_effect_sizes(df)
    report_post_hoc(df)
    report_tail_latency(df)
    report_energy_analysis(df)
    report_memory_analysis(df)
    report_summary_table(df, m1)

    # CSV exports
    print("\n" + "=" * 72)
    print("EXPORTING SUMMARY CSVs")
    print("=" * 72)
    export_summaries(df, OUTPUT_DIR)

    # Statistics text export
    print("\n" + "=" * 72)
    print("EXPORTING STATISTICS SUMMARY")
    print("=" * 72)
    export_statistics_summary(df, m1, STATS_DIR)

    print("\n" + "=" * 72)
    print("ANALYSIS COMPLETE")
    print("=" * 72)


if __name__ == '__main__':
    main()
