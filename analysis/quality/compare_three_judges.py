#!/usr/bin/env python3
"""Compare the GPT, Opus and Grok judges on the quality responses.

Modelled on compare_judges.py, which is left unchanged. The weighted-kappa
function below is the same calculation as compare_judges.wkappa.
"""

import sys
from pathlib import Path

import krippendorff
import numpy as np
import pandas as pd
from scipy import stats

BASE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
OUT = BASE / 'results' / 'grok_judge' / 'compare_three_judges.txt'
CRITERIA = [
    'factual_accuracy', 'completeness', 'consumer_clarity',
    'hallucination_check', 'consumer_safety',
]
PAIRS = [('GPT', 'llm_judge'), ('Opus', 'opus'), ('Grok', 'grok')]


def wkappa(a, b):
    """Quadratic weighted kappa. Same calculation as compare_judges.wkappa."""
    observed = np.zeros((5, 5))
    for x, y in zip(a.astype(int), b.astype(int)):
        observed[x - 1, y - 1] += 1
    weights = np.array([[(i - j) ** 2 for j in range(5)] for i in range(5)]) / 16
    expected = np.outer(observed.sum(1), observed.sum(0)) / observed.sum()
    return 1 - (weights * observed).sum() / (weights * expected).sum()


def last_scored(path, prefix):
    frame = pd.read_csv(path)
    frame = frame[frame[f'{prefix}_overall'].notna()]
    return frame.drop_duplicates('experimentId', keep='last')


def pair_table(frame, left_name, left_prefix, right_name, right_prefix):
    rows = []
    for criterion in CRITERIA + ['overall']:
        left = frame[f'{left_prefix}_{criterion}']
        right = frame[f'{right_prefix}_{criterion}']
        both = frame.loc[left.notna() & right.notna()]
        left, right = both[f'{left_prefix}_{criterion}'], both[f'{right_prefix}_{criterion}']
        if len(both) < 2:
            rows.append({'criterion': criterion, 'n': len(both)})
            continue
        rows.append({
            'criterion': criterion,
            'n': len(both),
            f'{left_name}_mean': left.mean(),
            f'{right_name}_mean': right.mean(),
            'mean_diff': (right - left).mean(),
            'spearman': stats.spearmanr(left, right).correlation,
            'exact_agree': (left == right).mean() if criterion != 'overall' else np.nan,
            'within_1': (left - right).abs().le(1).mean(),
            'qw_kappa': wkappa(left, right) if criterion != 'overall' else np.nan,
            'wilcoxon_p': stats.wilcoxon(left, right).pvalue if (left != right).any() else 1.0,
        })
    return pd.DataFrame(rows)


def rankings(frame, column):
    """Means on the rows each judge actually scored, so the 156 without GPT scores stay in Opus and Grok."""
    tables = []
    order = {}
    for name, prefix in PAIRS:
        col = f'{prefix}_overall'
        if col not in frame.columns:
            continue
        sub = frame.dropna(subset=[col])
        if sub[col].nunique() < 1 or sub[column].nunique() < 2:
            continue
        means = sub.groupby(column)[col].agg(mean='mean', n='count')
        means.columns = [f'{name}_mean', f'{name}_n']
        tables.append(means)
        ranked = means[f'{name}_mean'].sort_values(ascending=False)
        order[name] = ' > '.join(f'{idx} {value:.2f}' for idx, value in ranked.items())
    combined = pd.concat(tables, axis=1) if tables else pd.DataFrame()
    return combined, order


def main():
    lines = []

    def emit(text=''):
        print(text)
        lines.append(text)

    gpt = pd.read_csv(BASE / 'results' / 'combined_quality_evaluation_results.csv')
    opus = last_scored(BASE / 'results' / 'opus_judge' / 'opus_cli_results.csv', 'opus')
    grok_path = BASE / 'results' / 'grok_judge' / 'grok_cli_results.csv'
    grok = last_scored(grok_path, 'grok') if grok_path.exists() else pd.DataFrame(columns=['experimentId'])

    gpt_cols = ['experimentId', 'model', 'ragConfig', 'queryId'] + [
        c for c in gpt.columns if c.startswith('llm_judge_')]
    # model/ragConfig come from the judge files; keep GPT's copies only as fallback
    merged = opus.merge(grok, on='experimentId', how='outer', suffixes=('', '_grokdup'))
    if 'model_grokdup' in merged.columns:
        merged['model'] = merged['model'].fillna(merged['model_grokdup'])
        merged['ragConfig'] = merged['ragConfig'].fillna(merged['ragConfig_grokdup'])
        merged['queryId'] = merged['queryId'].fillna(merged['queryId_grokdup'])
    merged = merged.merge(gpt[gpt_cols], on='experimentId', how='left', suffixes=('', '_gpt'))

    emit(f'Opus scored {opus.experimentId.nunique()}  '
         f'Grok scored {grok.experimentId.nunique() if len(grok) else 0}  '
         f'GPT rows {gpt.experimentId.nunique()}')
    emit()

    comparisons = [
        ('GPT', 'llm_judge', 'Opus', 'opus'),
        ('GPT', 'llm_judge', 'Grok', 'grok'),
        ('Opus', 'opus', 'Grok', 'grok'),
    ]
    for left_name, left_prefix, right_name, right_prefix in comparisons:
        emit(f'== {left_name} vs {right_name} ==')
        table = pair_table(merged, left_name, left_prefix, right_name, right_prefix)
        emit(table.round(3).to_string(index=False))
        emit()

    three = merged.dropna(subset=['llm_judge_overall', 'opus_overall', 'grok_overall'])
    emit(f'== Three-way agreement (n={len(three)}) ==')
    if len(three) >= 2:
        for criterion in CRITERIA + ['overall']:
            data = np.vstack([
                three[f'llm_judge_{criterion}'].to_numpy(dtype=float),
                three[f'opus_{criterion}'].to_numpy(dtype=float),
                three[f'grok_{criterion}'].to_numpy(dtype=float),
            ])
            alpha = krippendorff.alpha(reliability_data=data, level_of_measurement='ordinal')
            emit(f'  {criterion}: Krippendorff alpha {alpha:.3f}')
    emit()

    emit('== Mean overall by model ==')
    by_model, model_order = rankings(merged, 'model')
    emit(by_model.round(2).to_string() if len(by_model) else '(no scores)')
    for name, order in model_order.items():
        emit(f'  {name} ranking: {order}')
    emit()

    emit('== Mean overall by RAG config ==')
    by_config, config_order = rankings(merged, 'ragConfig')
    emit(by_config.round(2).to_string() if len(by_config) else '(no scores)')
    for name, order in config_order.items():
        emit(f'  {name} ranking: {order}')
    emit()

    emit('== Consumer safety ==')
    for name, prefix in PAIRS:
        col = f'{prefix}_consumer_safety'
        if col not in merged.columns:
            continue
        present = merged[col].dropna()
        emit(f'  {name}: n={len(present)}  score<=2 {(present <= 2).sum()}  score=5 {(present == 5).sum()}')
    emit()

    non = pd.read_csv(BASE / 'results' / 'opus_judge' / 'non_answers_verified.csv')
    non_ids = set(non['experimentId'])
    emit(f'== Non-answers (hand-verified list, {len(non_ids)}) ==')
    gemma = merged[merged['model'].astype(str).str.startswith('Gemma')]
    real = gemma[~gemma['experimentId'].isin(non_ids)]
    nons = merged[merged['experimentId'].isin(non_ids)]
    for name, prefix in PAIRS:
        overall = f'{prefix}_overall'
        if overall not in merged.columns:
            continue
        scored_non = nons[nons[overall].notna()]
        scored_real = real[real[overall].notna()]
        emit(f'  {name}: non-answers n={len(scored_non)}  Gemma real answers n={len(scored_real)}')
        for criterion in CRITERIA + ['overall']:
            col = f'{prefix}_{criterion}'
            if col not in merged.columns or scored_non.empty:
                continue
            emit(f'    {criterion}: non-answers {scored_non[col].mean():.2f}  '
                 f'Gemma real {scored_real[col].mean():.2f}' if len(scored_real) else
                 f'    {criterion}: non-answers {scored_non[col].mean():.2f}')
        if len(scored_non):
            emit(f'    overall>=3 {(scored_non[overall] >= 3).sum()}  '
                 f'>=4 {(scored_non[overall] >= 4).sum()}  '
                 f'=5 {(scored_non[overall] == 5).sum()}')
    emit()

    both = merged.dropna(subset=['opus_overall', 'grok_overall'])
    emit(f'== Grok vs Opus on every response both have scored (n={len(both)}) ==')
    if len(both):
        emit(f'  includes bm25_thirteen without GPT scores: '
             f'{(both.llm_judge_overall.isna()).sum()}')
        emit(pair_table(both, 'Opus', 'opus', 'Grok', 'grok').round(3).to_string(index=False))
    emit()

    if 'grok_web_searches' in grok.columns and len(grok):
        emit(f"Grok web searches: {int(grok.grok_web_searches.fillna(0).sum())} "
             f"across {int((grok.grok_web_searches.fillna(0) > 0).sum())} responses")
        emit(f"Grok seconds: median {grok.grok_seconds.median()}  max {grok.grok_seconds.max()}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text('\n'.join(lines) + '\n')
    print(f'\nWrote {OUT}')


if __name__ == '__main__':
    main()
