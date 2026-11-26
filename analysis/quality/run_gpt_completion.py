#!/usr/bin/env python3
"""
Finish the GPT-5-Nano judge and RAGAS scoring that the paper still lacks.

Uses the original pipeline (evaluate_financial_quality.py, run_openai_evaluation.py)
unchanged, so the rubric, prompt, web-search tool and RAGAS settings are the same
as for the earlier GPT scores.

    python run_gpt_completion.py check     # key, model snapshot, packages (one tiny call)
    python run_gpt_completion.py drift     # re-score 24 already-scored responses
    python run_gpt_completion.py bm25      # score the 156 bm25_thirteen responses

`bm25` runs one model file at a time and saves each, so an interrupted run
resumes at the next unfinished file. Needs OPENAI_API_KEY in analysis/quality/.env.
"""

import argparse
import json
import platform
import sys
from datetime import datetime
from importlib.metadata import version
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

from evaluate_financial_quality import FinancialQualityEvaluator

BASE = Path(__file__).parent
DATA = BASE.parents[1] / 'experiment_data' / 'quality'
RESULTS = BASE / 'results'
BM25_DIR = RESULTS / 'bm25_thirteen'
DRIFT_DIR = RESULTS / 'gpt_drift_check'
JUDGE_MODEL = 'gpt-5-nano'
RAGAS_MODEL = 'gpt-4o-mini'
CRITERIA = ['factual_accuracy', 'completeness', 'consumer_clarity',
            'hallucination_check', 'consumer_safety']
JUDGE_RETRIES = 2


def run_info(evaluator):
    """One minimal call per model to record the snapshot actually served."""
    info = {
        'run_at': datetime.now().isoformat(timespec='seconds'),
        'judge_model_requested': JUDGE_MODEL,
        'ragas_model_requested': RAGAS_MODEL,
        'python': platform.python_version(),
        'packages': {p: version(p) for p in ('openai', 'ragas', 'langchain-openai', 'datasets')},
    }
    for key, model in (('judge_model_served', JUDGE_MODEL), ('ragas_model_served', RAGAS_MODEL)):
        reply = evaluator.openai_client.responses.create(model=model, input='Reply with OK.')
        info[key] = reply.model
    return info


def make_evaluator():
    evaluator = FinancialQualityEvaluator(judge_model=JUDGE_MODEL, ragas_model=RAGAS_MODEL)
    if not evaluator.openai_client:
        sys.exit('OPENAI_API_KEY not set: put it in analysis/quality/.env (gitignored)')
    return evaluator


def fill_missing_judge(evaluator, frame, inferences):
    """Retry responses whose judge call failed; evaluate_all leaves them blank."""
    for _ in range(JUDGE_RETRIES):
        missing = frame.index[frame.get('llm_judge_overall', pd.Series(index=frame.index)).isna()]
        if not len(missing):
            break
        print(f'Retrying {len(missing)} failed judge calls')
        for idx in missing:
            result = evaluator.evaluate_with_llm_judge(inferences[frame.at[idx, 'experimentId']])
            if not result or 'error' in result:
                continue
            for c in CRITERIA:
                frame.at[idx, f'llm_judge_{c}'] = result.get(c, {}).get('score')
            frame.at[idx, 'llm_judge_overall'] = result.get('overall_quality')
            frame.at[idx, 'llm_judge_summary'] = result.get('overall_assessment', '')
            safety = result.get('consumer_safety', {}).get('score')
            frame.at[idx, 'consumer_safety_score'] = (safety - 1) / 4 if safety else np.nan
    return frame


def score_file(evaluator, data, out_csv):
    frame = evaluator.evaluate_all(data)
    frame = fill_missing_judge(evaluator, frame, {i['experimentId']: i for i in data['inferences']})
    frame.to_csv(out_csv, index=False)
    failed = int(frame['llm_judge_overall'].isna().sum()) if 'llm_judge_overall' in frame else len(frame)
    no_ragas = 'ragas_answer_relevancy' not in frame
    print(f'Saved {out_csv.name}: {len(frame)} rows, {failed} without judge scores'
          + (', RAGAS missing' if no_ragas else ''))
    return frame


def cmd_check(_args):
    info = run_info(make_evaluator())
    print(json.dumps(info, indent=2))


def cmd_bm25(_args):
    evaluator = make_evaluator()
    per_model = BM25_DIR / 'per_model'
    per_model.mkdir(parents=True, exist_ok=True)
    info = run_info(evaluator)
    (BM25_DIR / 'run_info.json').write_text(json.dumps(info, indent=2) + '\n')

    files = sorted((DATA / 'bm25_thirteen').glob('quality_responses_*.json'))
    assert len(files) == 4, files
    for path in files:
        out = per_model / (path.stem + '.csv')
        if out.exists():
            done = pd.read_csv(out)
            if done['llm_judge_overall'].notna().all() and 'ragas_answer_relevancy' in done:
                print(f'Skipping {path.name}: already complete')
                continue
        score_file(evaluator, json.loads(path.read_text()), out)

    frames = [pd.read_csv(p) for p in sorted(per_model.glob('*.csv'))]
    combined = pd.concat(frames, ignore_index=True)
    combined['collection_batch'] = 'bm25_thirteen'
    combined['question_set'] = 'additional_13'
    combined.to_csv(BM25_DIR / 'quality_evaluation_results.csv', index=False)
    print(f'\nCombined {len(combined)} rows -> {BM25_DIR / "quality_evaluation_results.csv"}')
    print(f"Judge scores: {combined['llm_judge_overall'].notna().sum()}/156  "
          f"RAGAS answer relevancy: {combined.get('ragas_answer_relevancy', pd.Series()).notna().sum()}/156")


def anchor_set():
    """24 bm25_comparison responses already scored by GPT: per model, 3 BM25 + 3 dense Light, rep 1."""
    old = pd.read_csv(RESULTS / 'combined_quality_evaluation_results.csv')
    old = old[old['experimentId'].str.contains('_rep1') & old['llm_judge_overall'].notna()]
    inferences = {}
    for path in sorted((DATA / 'bm25_comparison').glob('quality_responses_*.json')):
        data = json.loads(path.read_text())
        for inf in data['inferences']:
            inferences[inf['experimentId']] = inf
    old = old[old['experimentId'].isin(inferences)]
    picked = (old.sample(frac=1, random_state=7)
                 .groupby(['model', 'ragConfig']).head(3))
    assert len(picked) == 24, len(picked)
    return picked, inferences


def agreement(old, new):
    rows = []
    for c in CRITERIA + ['overall']:
        col = f'llm_judge_{c}'
        a, b = old[col], new[col]
        keep = a.notna() & b.notna()
        a, b = a[keep], b[keep]
        rows.append({
            'criterion': c, 'n': int(keep.sum()),
            'original_mean': a.mean(), 'rescored_mean': b.mean(), 'difference': (b - a).mean(),
            'exact_agreement': (a == b).mean() if c != 'overall' else np.nan,
            'within_1': (a - b).abs().le(1).mean(),
            'spearman': stats.spearmanr(a, b).correlation,
            'wilcoxon_p': stats.wilcoxon(a, b).pvalue if (a != b).any() else 1.0,
        })
    return pd.DataFrame(rows)


def cmd_drift(_args):
    evaluator = make_evaluator()
    DRIFT_DIR.mkdir(parents=True, exist_ok=True)
    picked, inferences = anchor_set()
    info = run_info(evaluator)
    (DRIFT_DIR / 'run_info.json').write_text(json.dumps(info, indent=2) + '\n')

    data = {'metadata': {'schemaVersion': 'anchor'},
            'inferences': [inferences[e] for e in picked['experimentId']]}
    new = score_file(evaluator, data, DRIFT_DIR / 'anchor_rescored.csv')
    old = picked.set_index('experimentId').loc[new['experimentId']].reset_index()
    table = agreement(old, new.reset_index(drop=True))
    table.to_csv(DRIFT_DIR / 'drift_comparison.csv', index=False)
    print('\nOriginal vs re-scored GPT judge (same 24 responses):')
    print(table.round(3).to_string(index=False))


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    sub = parser.add_subparsers(dest='cmd', required=True)
    sub.add_parser('check', help='verify key, served model snapshots and packages')
    sub.add_parser('drift', help='re-score 24 previously scored responses')
    sub.add_parser('bm25', help='score the 156 bm25_thirteen responses')
    args = parser.parse_args()
    {'check': cmd_check, 'drift': cmd_drift, 'bm25': cmd_bm25}[args.cmd](args)


if __name__ == '__main__':
    main()
