import sys
import numpy as np
import pandas as pd
from scipy import stats

from pathlib import Path
base = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).parent)
o = pd.read_csv(f'{base}/results/opus_judge/opus_cli_results.csv')
o = o[o['opus_overall'].notna()].drop_duplicates('experimentId', keep='last')
g = pd.read_csv(f'{base}/results/combined_quality_evaluation_results.csv')
m = o.merge(g[['experimentId', 'ukSpecific', 'category'] + [c for c in g.columns if c.startswith('llm_judge_')]],
            on='experimentId')
print(f'n = {len(m)}  models={m.model.nunique()} configs={m.ragConfig.nunique()}')
print('cells:', m.groupby(['model', 'ragConfig']).size().to_dict(), '\n')


def wkappa(a, b):
    O = np.zeros((5, 5))
    for x, y in zip(a.astype(int), b.astype(int)):
        O[x - 1, y - 1] += 1
    W = np.array([[(i - j) ** 2 for j in range(5)] for i in range(5)]) / 16
    E = np.outer(O.sum(1), O.sum(0)) / O.sum()
    return 1 - (W * O).sum() / (W * E).sum()


crit = ['factual_accuracy', 'completeness', 'consumer_clarity', 'hallucination_check', 'consumer_safety']
rows = []
for c in crit + ['overall']:
    gp, op = m[f'llm_judge_{c}'], m[f'opus_{c}']
    r = stats.spearmanr(gp, op).correlation
    rows.append({'criterion': c, 'GPT_mean': gp.mean(), 'Opus_mean': op.mean(),
                 'mean_diff(O-G)': (op - gp).mean(), 'spearman': r,
                 'exact_agree': (gp == op).mean() if c != 'overall' else np.nan,
                 'within_1': ((gp - op).abs() <= 1).mean(),
                 'qw_kappa': wkappa(gp, op) if c != 'overall' else np.nan,
                 'wilcoxon_p': stats.wilcoxon(gp, op).pvalue if (gp != op).any() else 1.0})
print(pd.DataFrame(rows).round(3).to_string(index=False), '\n')

print('Mean overall by RAG config:')
print(m.groupby('ragConfig')[['llm_judge_overall', 'opus_overall']].mean().round(2).to_string(), '\n')
print('Mean overall by model:')
print(m.groupby('model')[['llm_judge_overall', 'opus_overall']].mean().round(2).to_string(), '\n')
print('Critical safety failures (score <= 2): GPT', int((m.llm_judge_consumer_safety <= 2).sum()),
      ' Opus', int((m.opus_consumer_safety <= 2).sum()))
print('Safety = 5: GPT', int((m.llm_judge_consumer_safety == 5).sum()), ' Opus', int((m.opus_consumer_safety == 5).sum()))
print('\nWeb searches:', int(m.opus_web_searches.sum()), 'across', int((m.opus_web_searches > 0).sum()), 'responses')
print('Seconds per response: median', m.opus_seconds.median(), ' max', m.opus_seconds.max())
print('Attempts >1:', int((m.opus_attempts.fillna(1) > 1).sum()))
d = (m.opus_overall - m.llm_judge_overall)
print('\nLargest disagreements:')
print(m.assign(diff=d).reindex(d.abs().sort_values(ascending=False).index)
      [['model', 'ragConfig', 'queryId', 'llm_judge_overall', 'opus_overall', 'diff']].head(5).to_string(index=False))
