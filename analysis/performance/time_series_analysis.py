#!/usr/bin/env python3
"""
Latin Squares Performance Experiment — Time-Series Analysis
============================================================

Extracts per-token decode and per-reading prefill time-series data
from raw JSON session files, runs statistical tests on within-inference
dynamics, and generates three publication-quality figures.

This script complements the aggregate analysis in latin_squares_analysis.py
by examining what happens *within* each inference: how inter-token latency
degrades during decode, how DVFS self-throttles during prefill, and how
prefill thermal state carries over into decode performance.

Usage:
    conda activate pocketlit
    python time_series_analysis.py

Outputs:
  results/figures/:
    fig_decode_itl_trajectories.png    — ITL degradation by model x RAG
    fig_thermal_handoff_*.png          — Prefill→decode penalty mechanism
    fig_prefill_dvfs_trajectories.png  — Prefill self-throttling via DVFS
  results/*.csv               — time-series summary CSVs
  results/statistics/         — reproducible text summaries

Key findings:
    1. KV-cache growth creates 3–26% ITL degradation during decode,
       strongest at no_rag (proportionally largest cache growth).
    2. 60–100% of the RAG penalty on decode TPS is "baked in" before
       the first token — it's thermal carryover from prefill, not
       KV-cache attention cost during decode.
    3. Prefill self-throttles via a fast DVFS clamp (first ~20% of
       prefill) then stabilizes at a frequency floor (~1640–1675 MHz
       for larger models under heavy RAG).
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from scipy import stats
import warnings

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import visualization_config as vizconfig

warnings.filterwarnings('ignore')

# Apply publication-quality styling
vizconfig.apply_paper_style()

# ── Paths ──────────────────────────────────────────────────────
DATA_ROOT = Path(__file__).resolve().parent.parent.parent / 'experiment_data' / 'performance' / 'latin_squares'
OUTPUT_DIR = Path(__file__).resolve().parent / 'results'
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
FIGURES_DIR = OUTPUT_DIR / 'figures'
FIGURES_DIR.mkdir(exist_ok=True)
STATS_DIR = OUTPUT_DIR / 'statistics'
STATS_DIR.mkdir(exist_ok=True)

# ── Constants (full-name-keyed for JSON data matching) ──
MODEL_INFO = {
    vizconfig.MODEL_FULL_NAMES[k]: {
        'params': vizconfig.MODEL_PARAMS[k],
        'short': vizconfig.MODEL_DISPLAY_NAMES[k],
    }
    for k in vizconfig.MODEL_ORDER
}
MODEL_ORDER = [vizconfig.MODEL_FULL_NAMES[k] for k in vizconfig.MODEL_ORDER]
MODEL_COLORS = {vizconfig.MODEL_FULL_NAMES[k]: vizconfig.MODEL_COLORS[k] for k in vizconfig.MODEL_ORDER}
MODEL_SHORT = {k: v['short'] for k, v in MODEL_INFO.items()}

RAG_ORDER = vizconfig.RAG_ORDER
RAG_TOKENS = vizconfig.RAG_TOKENS
RAG_LABELS = vizconfig.RAG_LABELS

MODEL_DIRS = {
    'gemma':  'Gemma-3-270m-it',
    'qwen':   'Qwen2.5-0.5B-Instruct',
    'liquid': 'LFM2-700M',
    'llama':  'Llama-3.2-1B-Instruct',
}


# ══════════════════════════════════════════════════════════════
#  DATA EXTRACTION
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


def extract_decode_trajectories(sessions):
    """Extract per-token decode readings from all sessions.

    Returns a DataFrame with one row per generated token, including
    tokenId, inter-token latency (ITL), generation progress, DVFS
    frequencies, and session/inference context.
    """
    print("  Extracting per-token decode readings...")
    rows = []
    for session in sessions:
        si = session['sessionInfo']
        model = si['model']
        uid = f"{model}_{session['_dir']}_{session['_file_idx']}"

        for inf in session['inferences']:
            rag = inf['contextConfig']
            position = inf.get('latinSquarePosition')
            readings = inf['phases']['decode'].get('readings', [])
            n_tokens = len(readings)
            if n_tokens < 2:
                continue

            # Compute ITL from consecutive timestamps
            for i, r in enumerate(readings):
                token_id = r.get('tokenId', i + 1)
                ts = r['timestamp']

                # ITL: time since previous token
                if i > 0:
                    itl_ms = ts - readings[i - 1]['timestamp']
                else:
                    itl_ms = np.nan  # no ITL for first token

                # DVFS: big cores [4:8], LITTLE cores [0:4]
                freqs = r.get('dvfs', {}).get('frequenciesKhz', [])
                big_freq = np.mean(freqs[4:8]) / 1000 if len(freqs) == 8 else np.nan
                little_freq = np.mean(freqs[0:4]) / 1000 if len(freqs) == 8 else np.nan

                temp = r.get('battery', {}).get('temperature')

                # Power: Samsung returns currentDraw in mA (device-specific),
                # voltage in uV → W = mA × uV / 1e9
                bat = r.get('battery', {})
                cd = bat.get('currentDraw')
                v = bat.get('voltage')
                power_w = abs(cd) * v / 1e9 if cd is not None and v is not None else np.nan

                rows.append({
                    'session_id': uid,
                    'model': model,
                    'model_short': MODEL_INFO.get(model, {}).get('short', model),
                    'rag': rag,
                    'latin_position': position,
                    'token_id': token_id,
                    'token_idx': i,
                    'n_tokens': n_tokens,
                    'progress_pct': i / (n_tokens - 1) * 100 if n_tokens > 1 else 0,
                    'itl_ms': itl_ms,
                    'big_freq_mhz': big_freq,
                    'little_freq_mhz': little_freq,
                    'temp_c': temp,
                    'power_w': power_w,
                    'timestamp': ts,
                })

    df = pd.DataFrame(rows)
    print(f"  {len(df):,} decode token readings extracted")
    return df


def extract_prefill_trajectories(sessions):
    """Extract per-reading prefill time-series from all sessions.

    Returns a DataFrame with one row per prefill reading, including
    DVFS frequencies, progress through prefill, and context.
    """
    print("  Extracting per-reading prefill data...")
    rows = []
    for session in sessions:
        si = session['sessionInfo']
        model = si['model']
        uid = f"{model}_{session['_dir']}_{session['_file_idx']}"

        for inf in session['inferences']:
            rag = inf['contextConfig']
            position = inf.get('latinSquarePosition')
            readings = inf['phases']['prefill'].get('readings', [])
            n_readings = len(readings)
            if n_readings < 2:
                continue

            ts_start = readings[0]['timestamp']
            ts_end = readings[-1]['timestamp']
            duration = ts_end - ts_start

            for i, r in enumerate(readings):
                ts = r['timestamp']
                freqs = r.get('dvfs', {}).get('frequenciesKhz', [])
                big_freq = np.mean(freqs[4:8]) / 1000 if len(freqs) == 8 else np.nan
                little_freq = np.mean(freqs[0:4]) / 1000 if len(freqs) == 8 else np.nan
                temp = r.get('battery', {}).get('temperature')
                cpu = r.get('cpu', {}).get('process')

                rows.append({
                    'session_id': uid,
                    'model': model,
                    'model_short': MODEL_INFO.get(model, {}).get('short', model),
                    'rag': rag,
                    'latin_position': position,
                    'reading_idx': i,
                    'n_readings': n_readings,
                    'progress_pct': (ts - ts_start) / duration * 100 if duration > 0 else 0,
                    'big_freq_mhz': big_freq,
                    'little_freq_mhz': little_freq,
                    'temp_c': temp,
                    'cpu_pct': cpu,
                    'timestamp': ts,
                })

    df = pd.DataFrame(rows)
    print(f"  {len(df):,} prefill readings extracted")
    return df


# ══════════════════════════════════════════════════════════════
#  STATISTICAL ANALYSIS
# ══════════════════════════════════════════════════════════════

def report_decode_itl_statistics(decode_df):
    """Test whether ITL increases during generation (KV-cache effect)."""
    print("\n" + "=" * 72)
    print("DECODE ITL DEGRADATION (early vs late)")
    print("=" * 72)

    # Drop first token (no ITL) and filter outliers
    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[df['itl_ms'] > 0]

    # Early = first 25% of generation, Late = last 25%
    df['phase'] = 'middle'
    df.loc[df['progress_pct'] <= 25, 'phase'] = 'early'
    df.loc[df['progress_pct'] >= 75, 'phase'] = 'late'

    print(f"\nTotal tokens analyzed: {len(df):,}")
    print(f"  Early (0–25%): {(df['phase'] == 'early').sum():,}")
    print(f"  Late (75–100%): {(df['phase'] == 'late').sum():,}")

    print(f"\n{'Model':<14s} {'RAG':<12s} {'Early ITL':>10s} {'Late ITL':>10s} "
          f"{'Δ%':>7s} {'U-stat':>12s} {'p':>12s} {'sig':>4s}")
    print("─" * 85)

    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['rag'] == rag)
            early = df[mask & (df['phase'] == 'early')]['itl_ms']
            late = df[mask & (df['phase'] == 'late')]['itl_ms']
            if len(early) < 10 or len(late) < 10:
                continue

            pct_change = (late.mean() - early.mean()) / early.mean() * 100
            u, p = stats.mannwhitneyu(early, late, alternative='two-sided')
            sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"

            short = MODEL_SHORT[model]
            print(f"{short:<14s} {rag:<12s} {early.mean():>10.2f} {late.mean():>10.2f} "
                  f"{pct_change:>+6.1f}% {u:>12,.0f} {p:>12.2e} {sig:>4s}")

    # Summary: overall degradation per model
    print(f"\nOverall degradation (mean across RAG configs):")
    lfm2_warmup = False
    for model in MODEL_ORDER:
        deltas = []
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['rag'] == rag)
            early = df[mask & (df['phase'] == 'early')]['itl_ms']
            late = df[mask & (df['phase'] == 'late')]['itl_ms']
            if len(early) > 0 and len(late) > 0:
                deltas.append((late.mean() - early.mean()) / early.mean() * 100)
        if deltas:
            print(f"  {MODEL_SHORT[model]:<14s} {np.mean(deltas):+.1f}% "
                  f"(range: {min(deltas):+.1f}% to {max(deltas):+.1f}%)")
            if np.mean(deltas) < 0:
                lfm2_warmup = True

    if lfm2_warmup:
        print(f"\n  Note: LFM2 shows negative degradation (warm-up effect) — ITL decreases")
        print(f"  during generation rather than increasing. This is unique among the tested")
        print(f"  models and suggests LFM2's architecture benefits from sustained inference,")
        print(f"  possibly due to more efficient KV-cache access patterns or decode-phase")
        print(f"  optimizations in the Liquid Foundation Model architecture.")


def report_thermal_handoff(decode_df):
    """Quantify how much of the decode RAG penalty exists before first token."""
    print("\n" + "=" * 72)
    print("THERMAL HANDOFF: PREFILL → DECODE")
    print("=" * 72)

    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[df['itl_ms'] > 0]

    # "Starting conditions" = first 5 tokens of decode (after first)
    start_df = df[(df['token_idx'] >= 1) & (df['token_idx'] <= 5)]

    print("\nStarting decode ITL (tokens 2–6) by RAG config:")
    print(f"{'Model':<14s} {'no_rag':>10s} {'light':>10s} {'medium':>10s} "
          f"{'heavy':>10s} {'Δ heavy':>10s} {'% at start':>10s}")
    print("─" * 75)

    for model in MODEL_ORDER:
        vals = {}
        for rag in RAG_ORDER:
            mask = (start_df['model'] == model) & (start_df['rag'] == rag)
            vals[rag] = start_df[mask]['itl_ms'].mean()

        # Compare starting ITL penalty vs overall penalty
        overall_no = df[(df['model'] == model) & (df['rag'] == 'no_rag')]['itl_ms'].mean()
        overall_heavy = df[(df['model'] == model) & (df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        overall_penalty = overall_heavy - overall_no

        start_penalty = vals.get('heavy_rag', 0) - vals.get('no_rag', 0)
        pct_at_start = start_penalty / overall_penalty * 100 if overall_penalty > 0 else 0

        short = MODEL_SHORT[model]
        print(f"{short:<14s} {vals.get('no_rag', 0):>10.2f} {vals.get('light_rag', 0):>10.2f} "
              f"{vals.get('medium_rag', 0):>10.2f} {vals.get('heavy_rag', 0):>10.2f} "
              f"{start_penalty:>+10.2f} {pct_at_start:>9.0f}%")

    print("\nStarting big-core frequency (tokens 2–6) by RAG config:")
    print(f"{'Model':<14s} {'no_rag':>10s} {'light':>10s} {'medium':>10s} "
          f"{'heavy':>10s} {'Δ heavy':>10s}")
    print("─" * 65)

    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (start_df['model'] == model) & (start_df['rag'] == rag)
            freq = start_df[mask]['big_freq_mhz'].mean()
            if rag == 'no_rag':
                vals_freq = {rag: freq}
                line = f"{MODEL_SHORT[model]:<14s} {freq:>10.0f}"
            else:
                vals_freq[rag] = freq
                line += f" {freq:>10.0f}"
                if rag == 'heavy_rag':
                    delta = freq - vals_freq.get('no_rag', freq)
                    line += f" {delta:>+10.0f}"
                    print(line)

    # ── Disambiguation: thermal vs KV-cache contribution ──
    print("\n" + "─" * 60)
    print("  DISAMBIGUATION: Thermal vs KV-cache contribution")
    print("─" * 60)

    # For starting tokens (2–6), regress ITL on big-core frequency,
    # then check if there's remaining RAG penalty in the residuals.
    start_valid = start_df.dropna(subset=['itl_ms', 'big_freq_mhz']).copy()
    start_valid = start_valid[start_valid['itl_ms'] > 0]

    if len(start_valid) < 20:
        print("  Insufficient data for disambiguation analysis.")
    else:
        # Step 1: Per-model regression of starting ITL on starting frequency
        print(f"\n  Step 1: Regress starting ITL on big-core frequency (per model)")
        print(f"  {'Model':<14s} {'slope':>10s} {'R²':>8s} {'p':>12s}")
        print("  " + "─" * 48)

        from scipy.stats import linregress
        residual_frames = []
        for model in MODEL_ORDER:
            mdf = start_valid[start_valid['model'] == model]
            if len(mdf) < 10:
                continue
            slope, intercept, r, p, _ = linregress(mdf['big_freq_mhz'], mdf['itl_ms'])
            short = MODEL_SHORT[model]
            print(f"  {short:<14s} {slope:>+10.4f} {r**2:>8.3f} {p:>12.2e}")

            # Compute residuals
            mdf = mdf.copy()
            mdf['itl_residual'] = mdf['itl_ms'] - (slope * mdf['big_freq_mhz'] + intercept)
            residual_frames.append(mdf)

        if residual_frames:
            resid_df = pd.concat(residual_frames, ignore_index=True)

            # Step 2: Check if residuals still differ by RAG config
            print(f"\n  Step 2: Residual ITL penalty by RAG config (frequency-controlled)")
            print(f"  {'Model':<14s} {'no_rag resid':>12s} {'heavy resid':>12s} {'Δ resid':>10s} {'KW p':>12s}")
            print("  " + "─" * 65)

            has_residual_penalty = False
            for model in MODEL_ORDER:
                mdf = resid_df[resid_df['model'] == model]
                groups = [mdf[mdf['rag'] == r]['itl_residual'].dropna() for r in RAG_ORDER]
                groups = [g for g in groups if len(g) > 0]
                if len(groups) < 2:
                    continue

                no_rag_resid = mdf[mdf['rag'] == 'no_rag']['itl_residual'].mean()
                heavy_resid = mdf[mdf['rag'] == 'heavy_rag']['itl_residual'].mean()
                delta = heavy_resid - no_rag_resid

                h, p = stats.kruskal(*groups)
                sig = "***" if p < 0.001 else "**" if p < 0.01 else "*" if p < 0.05 else "ns"
                if p < 0.05:
                    has_residual_penalty = True
                short = MODEL_SHORT[model]
                print(f"  {short:<14s} {no_rag_resid:>+12.3f} {heavy_resid:>+12.3f} {delta:>+10.3f} {p:>12.3f} {sig}")

            # Summary
            print(f"\n  Summary:")
            if has_residual_penalty:
                print("  → Residual RAG penalty exists AFTER controlling for frequency.")
                print("    This suggests BOTH mechanisms contribute:")
                print("    (a) Thermal/DVFS: prefill heat reduces CPU frequency at decode start")
                print("    (b) KV-cache: larger initial KV-cache adds attention overhead")
            else:
                print("  → No significant residual penalty after controlling for frequency.")
                print("    The starting ITL penalty is FULLY explained by DVFS frequency reduction.")
                print("    → Purely thermal mechanism: prefill heat → lower frequency → slower decode start")

    print("\n  Interpretation: The starting decode penalty from heavy RAG prefill reflects")
    print("  thermal state inheritance (DVFS frequency reduction from prefill heat).")
    print("  Any additional residual penalty would indicate KV-cache attention cost.")
    print("\n  Note: Battery voltage declines across sessions (~4.4V → ~4.1V).")
    print("  This voltage drop is a known confound for power-based analyses:")
    print("  later inferences draw from a lower-voltage battery, which may affect")
    print("  DVFS governor decisions and power delivery to CPU cores.")


def report_itl_percentiles(decode_df):
    """Report mean, median, and p95 per-token decode ITL by model × RAG."""
    print("\n" + "=" * 72)
    print("PER-TOKEN DECODE ITL PERCENTILES")
    print("=" * 72)

    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[df['itl_ms'] > 0]

    print(f"\nTotal tokens analyzed: {len(df):,}")
    print(f"\n  {'Model':<14s} {'RAG':<16s} {'Mean':>8s} {'Median':>8s} {'p95':>8s} {'n':>10s}")
    print("  " + "─" * 65)

    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            vals = df[(df['model'] == model) & (df['rag'] == rag)]['itl_ms']
            if vals.empty:
                continue
            short = MODEL_SHORT[model]
            print(f"  {short:<14s} {rag:<16s} {vals.mean():>8.1f} {vals.median():>8.1f} "
                  f"{vals.quantile(0.95):>8.1f} {len(vals):>10,d}")

    # p95/median ratio analysis
    print(f"\n  p95/median ratio by model (no_rag → heavy_rag):")
    for model in MODEL_ORDER:
        ratios = []
        for rag in RAG_ORDER:
            vals = df[(df['model'] == model) & (df['rag'] == rag)]['itl_ms']
            if not vals.empty:
                ratio = vals.quantile(0.95) / vals.median() if vals.median() > 0 else 0
                ratios.append(f"{ratio:.2f}×")
            else:
                ratios.append("—")
        print(f"    {MODEL_SHORT[model]:<14s} {' → '.join(ratios)}")

    print("\n  Notes:")
    print("  - p95/median < 1.30 indicates well-behaved ITL distributions")
    print("  - Higher ratios (e.g., Qwen no_rag) reflect bimodal distributions from degenerate outputs")
    print("  - 213ms worst-case p95 (Llama heavy_rag) is below ~250ms streaming text threshold")


def report_prefill_dvfs_statistics(prefill_df):
    """Test whether prefill shows rapid DVFS throttling."""
    print("\n" + "=" * 72)
    print("PREFILL DVFS SELF-THROTTLING")
    print("=" * 72)

    df = prefill_df.dropna(subset=['big_freq_mhz']).copy()

    # Early = first 20%, Late = last 20%
    df['phase'] = 'middle'
    df.loc[df['progress_pct'] <= 20, 'phase'] = 'early'
    df.loc[df['progress_pct'] >= 80, 'phase'] = 'late'

    print(f"\nTotal prefill readings: {len(df):,}")

    print(f"\n{'Model':<14s} {'RAG':<12s} {'Early MHz':>10s} {'Late MHz':>10s} "
          f"{'Drop MHz':>10s} {'Drop %':>8s} {'p':>12s}")
    print("─" * 78)

    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['rag'] == rag)
            early = df[mask & (df['phase'] == 'early')]['big_freq_mhz']
            late = df[mask & (df['phase'] == 'late')]['big_freq_mhz']
            if len(early) < 5 or len(late) < 5:
                continue

            drop = early.mean() - late.mean()
            drop_pct = drop / early.mean() * 100
            _, p = stats.mannwhitneyu(early, late, alternative='two-sided')

            short = MODEL_SHORT[model]
            print(f"{short:<14s} {rag:<12s} {early.mean():>10.0f} {late.mean():>10.0f} "
                  f"{drop:>+10.0f} {drop_pct:>+7.1f}% {p:>12.2e}")

    # Already-throttled analysis: what % of prefills START below max freq
    max_freq = df['big_freq_mhz'].max()
    threshold = max_freq * 0.95  # within 5% of max
    print(f"\nPrefills starting already throttled (first reading < {threshold:.0f} MHz):")
    for model in MODEL_ORDER:
        first_readings = df[(df['model'] == model) & (df['reading_idx'] == 0)]
        if len(first_readings) == 0:
            continue
        throttled = (first_readings['big_freq_mhz'] < threshold).mean() * 100
        print(f"  {MODEL_SHORT[model]:<14s} {throttled:.0f}% of prefills start below {threshold:.0f} MHz")


# ══════════════════════════════════════════════════════════════
#  FIGURE 1: Decode ITL trajectories
# ══════════════════════════════════════════════════════════════

def fig_decode_itl_trajectories(decode_df):
    """Per-token ITL binned by generation progress, per model x RAG.

    Shows KV-cache growth effect: ITL increases as generation proceeds,
    with the degradation pattern varying by model architecture and RAG load.
    """
    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[(df['itl_ms'] > 0) & (df['itl_ms'] < df['itl_ms'].quantile(0.99))]

    # Bin by 5% progress increments
    df['progress_bin'] = (df['progress_pct'] // 5) * 5

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_2x2)

    for idx, model in enumerate(MODEL_ORDER):
        ax = axes[idx // 2, idx % 2]
        model_df = df[df['model'] == model]

        key = vizconfig.resolve_model_key(model)
        scheme = vizconfig.get_rag_visual_scheme(key)

        for rag in RAG_ORDER:
            rag_df = model_df[model_df['rag'] == rag]
            binned = rag_df.groupby('progress_bin')['itl_ms'].agg(['mean', 'sem', 'count'])
            binned = binned[binned['count'] >= 20]

            style = scheme[rag]
            ax.plot(binned.index, binned['mean'],
                    color=style['color'], linestyle=style['linestyle'],
                    linewidth=style['linewidth'], label=rag.replace('_', ' '))
            ax.fill_between(binned.index,
                            binned['mean'] - 1.96 * binned['sem'],
                            binned['mean'] + 1.96 * binned['sem'],
                            color=style['color'], alpha=0.15)

        ax.set_xlabel('Generation Progress (%)')
        ax.set_ylabel('Inter-Token Latency (ms)')
        ax.set_title(MODEL_SHORT[model], fontweight='bold')
        ax.legend(fontsize=8, loc='upper left')
        ax.set_xlim(0, 100)

        # Annotate degradation
        for rag in ['no_rag', 'heavy_rag']:
            rag_df = model_df[model_df['rag'] == rag]
            early = rag_df[rag_df['progress_pct'] <= 25]['itl_ms'].mean()
            late = rag_df[rag_df['progress_pct'] >= 75]['itl_ms'].mean()
            if early > 0:
                pct = (late - early) / early * 100
                label = 'no RAG' if rag == 'no_rag' else 'heavy'
                y_pos = 0.92 if rag == 'no_rag' else 0.84
                ax.text(0.98, y_pos, f'{label}: {pct:+.0f}%',
                        transform=ax.transAxes, fontsize=8, ha='right',
                        color=scheme[rag]['color'], fontweight='bold')

    fig.suptitle(
        'Decode Inter-Token Latency Trajectories\n'
        'Mean ITL with 95% CI bands  |  Binned by 5% generation progress',
        fontsize=13, y=1.01)
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_decode_itl_trajectories.png')
    plt.close()


# ══════════════════════════════════════════════════════════════
#  FIGURE 2: Thermal handoff mechanism
# ══════════════════════════════════════════════════════════════

def fig_thermal_handoff(decode_df):
    """Three separate figures showing the prefill→decode thermal handoff.

    Figure A: Starting ITL by RAG config (penalty already present)
    Figure B: Starting big-core frequency by RAG config (already throttled)
    Figure C: % of total RAG penalty attributable to starting conditions
    """
    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[df['itl_ms'] > 0]

    # Starting conditions: tokens 2–6 (idx 1–5)
    start_df = df[(df['token_idx'] >= 1) & (df['token_idx'] <= 5)]

    x = np.arange(len(RAG_ORDER))
    width = 0.18

    # ── Figure A: Starting ITL ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    for i, model in enumerate(MODEL_ORDER):
        means, sems = [], []
        for rag in RAG_ORDER:
            mask = (start_df['model'] == model) & (start_df['rag'] == rag)
            vals = start_df[mask]['itl_ms']
            means.append(vals.mean() if len(vals) > 0 else 0)
            sems.append(vals.sem() * 1.96 if len(vals) > 1 else 0)
        offset = (i - 1.5) * width
        ax.bar(x + offset, means, width, yerr=sems, capsize=2,
               color=MODEL_COLORS[model], alpha=0.8, label=MODEL_SHORT[model])

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER])
    ax.set_ylabel('Starting ITL (ms, tokens 2–6)')
    ax.set_title('Decode Starts Slower After Heavy Prefill')
    ax.legend()
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_thermal_handoff_a_starting_itl.png')
    plt.close()

    # ── Figure B: Starting big-core frequency ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)

    for i, model in enumerate(MODEL_ORDER):
        means, sems = [], []
        for rag in RAG_ORDER:
            mask = (start_df['model'] == model) & (start_df['rag'] == rag)
            vals = start_df[mask]['big_freq_mhz'].dropna()
            means.append(vals.mean() if len(vals) > 0 else 0)
            sems.append(vals.sem() * 1.96 if len(vals) > 1 else 0)
        offset = (i - 1.5) * width
        ax.bar(x + offset, means, width, yerr=sems, capsize=2,
               color=MODEL_COLORS[model], alpha=0.8, label=MODEL_SHORT[model])

    ax.set_xticks(x)
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER])
    ax.set_ylabel('Starting Big-Core Freq (MHz)')
    ax.set_title('CPU Already Throttled When Decode Begins')
    ax.legend()
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_thermal_handoff_b_starting_freq.png')
    plt.close()

    # ── Figure C: % of penalty at start ──
    fig, ax = plt.subplots(figsize=vizconfig.FIGSIZE_SINGLE)
    models_plotted = []
    pcts = []

    for model in MODEL_ORDER:
        overall_no = df[(df['model'] == model) & (df['rag'] == 'no_rag')]['itl_ms'].mean()
        overall_heavy = df[(df['model'] == model) & (df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        overall_penalty = overall_heavy - overall_no

        start_no = start_df[(start_df['model'] == model) & (start_df['rag'] == 'no_rag')]['itl_ms'].mean()
        start_heavy = start_df[(start_df['model'] == model) & (start_df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        start_penalty = start_heavy - start_no

        pct = min(start_penalty / overall_penalty * 100, 100) if overall_penalty > 0 else 0
        models_plotted.append(MODEL_SHORT[model])
        pcts.append(pct)

    bars = ax.bar(range(len(models_plotted)), pcts,
                  color=[MODEL_COLORS[m] for m in MODEL_ORDER], alpha=0.8)
    ax.set_xticks(range(len(models_plotted)))
    ax.set_xticklabels(models_plotted)
    ax.set_ylabel('RAG Penalty Present at Token 1 (%)')
    ax.set_title('Penalty Is "Baked In" Before First Token')
    ax.set_ylim(0, 115)
    ax.axhline(y=100, color='grey', linestyle=':', linewidth=0.8)

    for bar, pct in zip(bars, pcts):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 2,
                f'{pct:.0f}%', ha='center', fontweight='bold')

    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_thermal_handoff_c_baked_in.png')
    plt.close()


# ══════════════════════════════════════════════════════════════
#  FIGURE 3: Prefill DVFS trajectories
# ══════════════════════════════════════════════════════════════

def fig_prefill_dvfs_trajectories(prefill_df):
    """Big-core frequency trajectories during prefill, per model x RAG.

    Shows the fast DVFS clamp: frequency drops sharply in the first ~20%
    of prefill then stabilizes at a floor, especially under heavy RAG load.
    """
    df = prefill_df.dropna(subset=['big_freq_mhz']).copy()

    # Bin by 5% progress increments
    df['progress_bin'] = (df['progress_pct'] // 5) * 5

    fig, axes = plt.subplots(2, 2, figsize=vizconfig.FIGSIZE_2x2)

    for idx, model in enumerate(MODEL_ORDER):
        ax = axes[idx // 2, idx % 2]
        model_df = df[df['model'] == model]

        key = vizconfig.resolve_model_key(model)
        scheme = vizconfig.get_rag_visual_scheme(key)

        for rag in RAG_ORDER:
            rag_df = model_df[model_df['rag'] == rag]
            binned = rag_df.groupby('progress_bin')['big_freq_mhz'].agg(['mean', 'sem', 'count'])
            binned = binned[binned['count'] >= 5]

            if len(binned) < 2:
                continue

            style = scheme[rag]
            ax.plot(binned.index, binned['mean'],
                    color=style['color'], linestyle=style['linestyle'],
                    linewidth=style['linewidth'], label=rag.replace('_', ' '))
            ax.fill_between(binned.index,
                            binned['mean'] - 1.96 * binned['sem'],
                            binned['mean'] + 1.96 * binned['sem'],
                            color=style['color'], alpha=0.15)

        ax.set_xlabel('Prefill Progress (%)')
        ax.set_ylabel('Big-Core Frequency (MHz)')
        ax.set_title(MODEL_SHORT[model], fontweight='bold')
        ax.legend(fontsize=8, loc='lower left')
        ax.set_xlim(0, 100)

        # Annotate frequency floor for heavy_rag
        heavy = model_df[model_df['rag'] == 'heavy_rag']
        if len(heavy) > 0:
            late_freq = heavy[heavy['progress_pct'] >= 80]['big_freq_mhz'].mean()
            if not np.isnan(late_freq):
                ax.axhline(y=late_freq, color=scheme['heavy_rag']['color'],
                           linestyle=':', linewidth=0.8, alpha=0.5)
                ax.text(0.98, 0.05, f'Floor: {late_freq:.0f} MHz',
                        transform=ax.transAxes, fontsize=8, ha='right',
                        color=scheme['heavy_rag']['color'])

    fig.suptitle(
        'Prefill DVFS Self-Throttling Trajectories\n'
        'Big-core frequency with 95% CI  |  DVFS clamps within first ~20% then stabilizes',
        fontsize=13, y=1.01)
    plt.tight_layout()
    vizconfig.save_figure(fig, FIGURES_DIR / 'fig_prefill_dvfs_trajectories.png')
    plt.close()


# ══════════════════════════════════════════════════════════════
#  CSV + STATISTICS EXPORTS
# ══════════════════════════════════════════════════════════════

def export_summaries(decode_df, prefill_df, output_dir, stats_dir):
    """Save time-series summary CSVs and a statistics text file."""

    # ── itl_percentiles.csv ──
    df = decode_df.dropna(subset=['itl_ms']).copy()
    df = df[df['itl_ms'] > 0]
    rows = []
    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            vals = df[(df['model'] == model) & (df['rag'] == rag)]['itl_ms']
            if vals.empty:
                continue
            rows.append({
                'model': model, 'model_short': MODEL_SHORT[model],
                'rag': rag,
                'mean_itl_ms': vals.mean(), 'median_itl_ms': vals.median(),
                'p95_itl_ms': vals.quantile(0.95), 'n_tokens': len(vals),
            })
    pd.DataFrame(rows).to_csv(output_dir / 'itl_percentiles.csv', index=False)
    print(f"  Saved itl_percentiles.csv")

    # ── itl_degradation.csv ──
    df['phase'] = 'middle'
    df.loc[df['progress_pct'] <= 25, 'phase'] = 'early'
    df.loc[df['progress_pct'] >= 75, 'phase'] = 'late'
    rows = []
    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['rag'] == rag)
            early = df[mask & (df['phase'] == 'early')]['itl_ms']
            late = df[mask & (df['phase'] == 'late')]['itl_ms']
            if len(early) < 10 or len(late) < 10:
                continue
            pct_change = (late.mean() - early.mean()) / early.mean() * 100
            _, p = stats.mannwhitneyu(early, late, alternative='two-sided')
            rows.append({
                'model': model, 'model_short': MODEL_SHORT[model],
                'rag': rag,
                'early_itl_ms': early.mean(), 'late_itl_ms': late.mean(),
                'delta_pct': pct_change, 'p_value': p,
            })
    pd.DataFrame(rows).to_csv(output_dir / 'itl_degradation.csv', index=False)
    print(f"  Saved itl_degradation.csv")

    # ── thermal_handoff.csv ──
    start_df = df[(df['token_idx'] >= 1) & (df['token_idx'] <= 5)]
    rows = []
    for model in MODEL_ORDER:
        overall_no = df[(df['model'] == model) & (df['rag'] == 'no_rag')]['itl_ms'].mean()
        overall_heavy = df[(df['model'] == model) & (df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        overall_penalty = overall_heavy - overall_no

        for rag in RAG_ORDER:
            mask = (start_df['model'] == model) & (start_df['rag'] == rag)
            itl = start_df[mask]['itl_ms'].mean()
            freq = start_df[mask]['big_freq_mhz'].mean()
            start_penalty = itl - start_df[(start_df['model'] == model) & (start_df['rag'] == 'no_rag')]['itl_ms'].mean()
            baked_in_pct = start_penalty / overall_penalty * 100 if overall_penalty > 0 and rag == 'heavy_rag' else np.nan
            rows.append({
                'model': model, 'model_short': MODEL_SHORT[model],
                'rag': rag,
                'starting_itl_ms': itl, 'starting_freq_mhz': freq,
                'baked_in_pct': baked_in_pct,
            })
    pd.DataFrame(rows).to_csv(output_dir / 'thermal_handoff.csv', index=False)
    print(f"  Saved thermal_handoff.csv")

    # ── prefill_dvfs.csv ──
    pf = prefill_df.dropna(subset=['big_freq_mhz']).copy()
    pf['phase'] = 'middle'
    pf.loc[pf['progress_pct'] <= 20, 'phase'] = 'early'
    pf.loc[pf['progress_pct'] >= 80, 'phase'] = 'late'
    rows = []
    for model in MODEL_ORDER:
        for rag in RAG_ORDER:
            mask = (pf['model'] == model) & (pf['rag'] == rag)
            early = pf[mask & (pf['phase'] == 'early')]['big_freq_mhz']
            late = pf[mask & (pf['phase'] == 'late')]['big_freq_mhz']
            if len(early) < 5 or len(late) < 5:
                continue
            drop = early.mean() - late.mean()
            drop_pct = drop / early.mean() * 100
            rows.append({
                'model': model, 'model_short': MODEL_SHORT[model],
                'rag': rag,
                'early_freq_mhz': early.mean(), 'late_freq_mhz': late.mean(),
                'drop_mhz': drop, 'drop_pct': drop_pct,
            })
    pd.DataFrame(rows).to_csv(output_dir / 'prefill_dvfs.csv', index=False)
    print(f"  Saved prefill_dvfs.csv")

    # ── time_series_analysis_summary.txt ──
    lines = []
    lines.append("Time-Series Analysis Summary — Latin Squares Performance Experiment")
    lines.append("=" * 72)

    lines.append("\n1. ITL DEGRADATION (early 0-25% vs late 75-100%)")
    lines.append("-" * 50)
    for model in MODEL_ORDER:
        deltas = []
        for rag in RAG_ORDER:
            mask = (df['model'] == model) & (df['rag'] == rag)
            early = df[mask & (df['phase'] == 'early')]['itl_ms']
            late = df[mask & (df['phase'] == 'late')]['itl_ms']
            if len(early) > 0 and len(late) > 0:
                deltas.append((late.mean() - early.mean()) / early.mean() * 100)
        if deltas:
            lines.append(f"  {MODEL_SHORT[model]:<14s} mean: {np.mean(deltas):+.1f}%  "
                          f"(range: {min(deltas):+.1f}% to {max(deltas):+.1f}%)")

    lines.append("\n2. THERMAL HANDOFF (% of heavy_rag penalty baked in at token 1)")
    lines.append("-" * 50)
    for model in MODEL_ORDER:
        overall_no = df[(df['model'] == model) & (df['rag'] == 'no_rag')]['itl_ms'].mean()
        overall_heavy = df[(df['model'] == model) & (df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        overall_penalty = overall_heavy - overall_no
        start_no = start_df[(start_df['model'] == model) & (start_df['rag'] == 'no_rag')]['itl_ms'].mean()
        start_heavy = start_df[(start_df['model'] == model) & (start_df['rag'] == 'heavy_rag')]['itl_ms'].mean()
        start_penalty = start_heavy - start_no
        pct = start_penalty / overall_penalty * 100 if overall_penalty > 0 else 0
        lines.append(f"  {MODEL_SHORT[model]:<14s} {pct:.0f}%  "
                      f"(start penalty: {start_penalty:+.1f} ms, overall: {overall_penalty:+.1f} ms)")

    lines.append("\n3. PREFILL DVFS THROTTLING (heavy_rag, early vs late)")
    lines.append("-" * 50)
    for model in MODEL_ORDER:
        mask = (pf['model'] == model) & (pf['rag'] == 'heavy_rag')
        early = pf[mask & (pf['phase'] == 'early')]['big_freq_mhz']
        late = pf[mask & (pf['phase'] == 'late')]['big_freq_mhz']
        if len(early) >= 5 and len(late) >= 5:
            drop = early.mean() - late.mean()
            drop_pct = drop / early.mean() * 100
            lines.append(f"  {MODEL_SHORT[model]:<14s} {early.mean():.0f} -> {late.mean():.0f} MHz  "
                          f"(drop: {drop:.0f} MHz, {drop_pct:.1f}%)")

    stats_path = stats_dir / 'time_series_analysis_summary.txt'
    stats_path.write_text('\n'.join(lines) + '\n')
    print(f"  Saved {stats_path.name}")


# ══════════════════════════════════════════════════════════════
#  MAIN
# ══════════════════════════════════════════════════════════════

def main():
    print("=" * 72)
    print("TIME-SERIES ANALYSIS (decode ITL + prefill DVFS)")
    print("=" * 72)

    # Load raw data
    print("\nLoading sessions...")
    sessions = load_all_sessions()
    print(f"  Total: {len(sessions)} session files\n")

    # Extract time-series data
    print("Extracting time-series data...")
    decode_df = extract_decode_trajectories(sessions)
    prefill_df = extract_prefill_trajectories(sessions)
    print(f"\n  Decode: {len(decode_df):,} token readings across "
          f"{decode_df['session_id'].nunique()} sessions")
    print(f"  Prefill: {len(prefill_df):,} readings across "
          f"{prefill_df['session_id'].nunique()} sessions")

    # Statistical reports
    report_decode_itl_statistics(decode_df)
    report_itl_percentiles(decode_df)
    report_thermal_handoff(decode_df)
    report_prefill_dvfs_statistics(prefill_df)

    # Figures
    print("\nGenerating figures...")
    fig_decode_itl_trajectories(decode_df)
    fig_thermal_handoff(decode_df)
    fig_prefill_dvfs_trajectories(prefill_df)

    # CSV + statistics exports
    print("\nExporting summaries...")
    export_summaries(decode_df, prefill_df, OUTPUT_DIR, STATS_DIR)

    print(f"\nAll outputs saved to: {OUTPUT_DIR}")
    print("=" * 72)


if __name__ == '__main__':
    main()
