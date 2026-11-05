#!/usr/bin/env python3
"""Build the two Excel workbooks in PocketLit/New_Results/.

    01_Judge_Comparison.xlsx    GPT-5-Nano vs Opus 5.5 vs Grok 4.7 on all 1,644 responses
    02_BM25_All25_Questions.xlsx  BM25 vs dense Light RAG on all 25 questions (568-doc corpus)

Reads only existing result files; it calls no judge.

    python build_new_results.py [output_dir]
"""

import sys
from pathlib import Path

import krippendorff
import numpy as np
import pandas as pd
from scipy import stats

from run_claude_evaluation import load_inferences

BASE = Path(__file__).parent
RESULTS = BASE / 'results'
OUT_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else BASE.parents[1] / 'New_Results'

CRITERIA = ['factual_accuracy', 'completeness', 'consumer_clarity',
            'hallucination_check', 'consumer_safety']
SCORES = CRITERIA + ['overall']
JUDGES = [('GPT', 'gpt'), ('Opus', 'opus'), ('Grok', 'grok')]
JUDGE_NOTES = {
    'GPT': 'GPT-5-Nano, OpenAI API (original judge in the paper)',
    'Opus': 'claude-opus-5-5, effort medium, Claude Code CLI',
    'Grok': 'grok-4.7-high, Cursor agent CLI, system prompt prepended',
}
CORPUS = {
    'initial': '~1,565 docs (v20260119)',
    'thirteen_question_expansion': '568 docs (bundled)',
    'bm25_comparison': '568 docs (bundled)',
    'bm25_thirteen': '568 docs (bundled)',
}
QUESTION_SET = {
    'initial': 'original_12', 'bm25_comparison': 'original_12',
    'thirteen_question_expansion': 'additional_13', 'bm25_thirteen': 'additional_13',
}


def wkappa(a, b):
    """Quadratic weighted kappa. Same calculation as compare_judges.wkappa."""
    observed = np.zeros((5, 5))
    for x, y in zip(a.astype(int), b.astype(int)):
        observed[x - 1, y - 1] += 1
    weights = np.array([[(i - j) ** 2 for j in range(5)] for i in range(5)]) / 16
    expected = np.outer(observed.sum(1), observed.sum(0)) / observed.sum()
    return 1 - (weights * observed).sum() / (weights * expected).sum()


def holm(pvalues):
    p = np.asarray(pvalues, dtype=float)
    order = np.argsort(p)
    adjusted = np.empty_like(p)
    running = 0.0
    for rank, idx in enumerate(order):
        running = max(running, (len(p) - rank) * p[idx])
        adjusted[idx] = min(running, 1.0)
    return adjusted


def last_scored(path, prefix):
    frame = pd.read_csv(path)
    frame = frame[frame[f'{prefix}_overall'].notna()]
    return frame.drop_duplicates('experimentId', keep='last')


def load_scores():
    """One row per response: metadata, response text and all three judges' scores."""
    inferences = load_inferences()
    base = pd.DataFrame([{
        'experimentId': key,
        'source_batch': inf['_source_batch'],
        'question_set': QUESTION_SET[inf['_source_batch']],
        'corpus': CORPUS[inf['_source_batch']],
        'model': inf.get('model'),
        'ragConfig': inf.get('ragConfig'),
        'queryId': inf.get('queryId'),
        'repetition': inf.get('repetition'),
        'query': inf.get('query'),
        'response': inf.get('response'),
    } for key, inf in inferences.items()])

    gpt = pd.read_csv(RESULTS / 'combined_quality_evaluation_results.csv')
    gpt = gpt[['experimentId'] + [f'llm_judge_{s}' for s in SCORES]
              + [c for c in gpt.columns if c.startswith('ragas_')]]
    gpt = gpt.rename(columns={f'llm_judge_{s}': f'gpt_{s}' for s in SCORES})
    opus = last_scored(RESULTS / 'opus_judge' / 'opus_cli_results.csv', 'opus')
    grok = last_scored(RESULTS / 'grok_judge' / 'grok_cli_results.csv', 'grok')

    frame = base.merge(gpt, on='experimentId', how='left')
    for prefix, judge in (('opus', opus), ('grok', grok)):
        frame = frame.merge(judge[['experimentId'] + [f'{prefix}_{s}' for s in SCORES]],
                            on='experimentId', how='left')

    non = pd.read_csv(RESULTS / 'opus_judge' / 'non_answers_verified.csv')
    frame = frame.merge(non[['experimentId', 'type']].rename(columns={'type': 'non_answer_type'}),
                        on='experimentId', how='left')
    frame.insert(10, 'non_answer', frame['non_answer_type'].notna())
    return frame.sort_values(['source_batch', 'model', 'ragConfig', 'queryId', 'repetition'])


# ---------------------------------------------------------------- workbook 1

def pair_table(frame, left, right):
    (ln, lp), (rn, rp) = left, right
    rows = []
    for s in SCORES:
        both = frame.dropna(subset=[f'{lp}_{s}', f'{rp}_{s}'])
        a, b = both[f'{lp}_{s}'], both[f'{rp}_{s}']
        cell = both.groupby(['source_batch', 'model', 'ragConfig', 'queryId'])[
            [f'{lp}_{s}', f'{rp}_{s}']].mean()
        rows.append({
            'Comparison': f'{ln} vs {rn}',
            'Criterion': s,
            'n responses': len(both),
            f'Mean A': a.mean(),
            f'Mean B': b.mean(),
            'Difference (B - A)': (b - a).mean(),
            'Spearman (responses)': stats.spearmanr(a, b).correlation,
            'Spearman (cell means, reps averaged)': stats.spearmanr(
                cell.iloc[:, 0], cell.iloc[:, 1]).correlation,
            'Exact agreement': (a == b).mean() if s != 'overall' else np.nan,
            'Within 1 point': (a - b).abs().le(1).mean(),
            'Quadratic weighted kappa': wkappa(a, b) if s != 'overall' else np.nan,
            'Wilcoxon p': stats.wilcoxon(a, b).pvalue,
        })
    return pd.DataFrame(rows)


def three_way(frame):
    three = frame.dropna(subset=[f'{p}_overall' for _, p in JUDGES])
    rows = []
    for s in SCORES:
        data = np.vstack([three[f'{p}_{s}'].to_numpy(float) for _, p in JUDGES])
        level = 'interval' if s == 'overall' else 'ordinal'
        rows.append({
            'Criterion': s, 'n responses': len(three), 'Level': level,
            "Krippendorff's alpha (all three)": krippendorff.alpha(
                reliability_data=data, level_of_measurement=level),
            "alpha Opus+Grok only": krippendorff.alpha(
                reliability_data=data[1:], level_of_measurement=level),
        })
    return pd.DataFrame(rows)


def means_by(frame, column, subset_note):
    rows = []
    for key, group in frame.groupby(column):
        row = {column: key}
        for name, p in JUDGES:
            row[f'{name} n'] = group[f'{p}_overall'].notna().sum()
            row[f'{name} mean overall'] = group[f'{p}_overall'].mean()
        rows.append(row)
    table = pd.DataFrame(rows)
    for name, _ in JUDGES:
        table[f'{name} rank'] = table[f'{name} mean overall'].rank(ascending=False, method='min')
    table['Sample'] = subset_note
    return table


def safety(frame, sample_name):
    rows = []
    for name, p in JUDGES:
        col = frame[f'{p}_consumer_safety'].dropna()
        rows.append({
            'Sample': sample_name, 'Judge': name, 'n': len(col),
            'Mean safety': col.mean(),
            'Critical (score <= 2)': int((col <= 2).sum()),
            'Critical %': (col <= 2).mean(),
            'Score = 5': int((col == 5).sum()),
            'Score = 5 %': (col == 5).mean(),
        })
    return pd.DataFrame(rows)


def non_answers(frame):
    gemma = frame[frame['model'].str.startswith('Gemma')]
    rows = []
    for name, p in JUDGES:
        nons = frame[frame['non_answer'] & frame[f'{p}_overall'].notna()]
        real = gemma[~gemma['non_answer'] & gemma[f'{p}_overall'].notna()]
        for s in SCORES:
            rows.append({
                'Judge': name, 'Criterion': s,
                'Non-answers n': len(nons), 'Non-answers mean': nons[f'{p}_{s}'].mean(),
                'Gemma real answers n': len(real), 'Gemma real answers mean': real[f'{p}_{s}'].mean(),
                'Difference (non - real)': nons[f'{p}_{s}'].mean() - real[f'{p}_{s}'].mean(),
            })
        rows.append({
            'Judge': name, 'Criterion': 'non-answers with overall >= 3 / >= 4 / = 5',
            'Non-answers n': len(nons),
            'Non-answers mean': np.nan,
            'Gemma real answers n': np.nan,
            'Gemma real answers mean': np.nan,
            'Difference (non - real)': np.nan,
            'Count': f"{(nons[f'{p}_overall'] >= 3).sum()} / {(nons[f'{p}_overall'] >= 4).sum()} / "
                     f"{(nons[f'{p}_overall'] == 5).sum()}",
        })
    return pd.DataFrame(rows)


def grok_searches():
    import json
    allowed = {'www.fca.org.uk', 'www.handbook.fca.org.uk', 'register.fca.org.uk'}
    counts = {'FCA hosts only (as instructed)': 0, 'No site: restriction': 0,
              'Other host named': 0}
    responses_with_search = 0
    for line in open(RESULTS / 'grok_judge' / 'grok_cli_searches.jsonl'):
        searches = [s for s in json.loads(line)['searches'] if not s.get('rejected')]
        responses_with_search += bool(searches)
        for s in searches:
            hosts = set(s.get('hosts') or [])
            if not hosts:
                counts['No site: restriction'] += 1
            elif hosts <= allowed:
                counts['FCA hosts only (as instructed)'] += 1
            else:
                counts['Other host named'] += 1
    total = sum(counts.values())
    rows = [{'Search type': k, 'Searches': v, 'Share': v / total} for k, v in counts.items()]
    rows.append({'Search type': 'Total', 'Searches': total, 'Share': 1.0})
    rows.append({'Search type': 'Responses with at least one search (of 1,644)',
                 'Searches': responses_with_search, 'Share': responses_with_search / 1644})
    return pd.DataFrame(rows)


def workbook_judges(frame):
    common = frame.dropna(subset=[f'{p}_overall' for _, p in JUDGES])
    pairs = pd.concat([
        pair_table(common, JUDGES[0], JUDGES[1]),
        pair_table(common, JUDGES[0], JUDGES[2]),
        pair_table(common, JUDGES[1], JUDGES[2]),
        pair_table(frame, JUDGES[1], JUDGES[2]).assign(
            Comparison='Opus vs Grok (all 1,644, incl. bm25_thirteen)'),
    ], ignore_index=True)

    # Dense configs only, one batch per question (initial + expansion), so every
    # config covers the same 25 questions x 4 models x 3 reps = 300 responses.
    dense = frame[frame['source_batch'].isin(['initial', 'thirteen_question_expansion'])]
    by_config = means_by(dense, 'ragConfig', 'Dense configs, 25 questions, 300 per config '
                                            '(initial + thirteen_question_expansion)')

    about = pd.DataFrame({
        'Item': [
            'What this is', 'Judges', '', '', 'Responses',
            'Common sample', 'Overall score', 'Repetitions',
            'RAG config table', 'BM25', 'Corpus caveat', 'Non-answers', 'Sheets',
        ],
        'Detail': [
            'Agreement between three LLM judges using the identical rubric and prompt.',
            'GPT: ' + JUDGE_NOTES['GPT'],
            'Opus: ' + JUDGE_NOTES['Opus'],
            'Grok: ' + JUDGE_NOTES['Grok'],
            '1,644 on-device responses (4 models x 5 RAG settings, 25 questions, 3 reps; '
            'light RAG and BM25 on the original 12 questions were re-run in the bm25_comparison batch).',
            '1,488 responses have all three judges. GPT has no scores for the 156 bm25_thirteen responses '
            '(needs OPENAI_API_KEY). Every three-way comparison uses the 1,488.',
            'Plain mean of the five criteria (1-5).',
            'The 3 repetitions are not independent. "Spearman (cell means)" averages them first; '
            'Wilcoxon p values on responses overstate significance.',
            'Uses only the initial + thirteen_question_expansion batches, so all four dense settings cover '
            'the same 25 questions (300 responses each).',
            'BM25 vs dense Light RAG is in 02_BM25_All25_Questions.xlsx.',
            'The initial batch (original 12 questions) used the ~1,565-doc corpus; the other batches used '
            'the 568-doc bundle. See the "corpus" column.',
            '103 hand-verified responses that make no attempt at the question (102 Gemma, 1 LFM2).',
            'Pairwise agreement | Three-way alpha | By model | By RAG config | Safety | Non-answers | '
            'Grok searches | All scores (one row per response)',
        ],
    })

    by_model = pd.concat([
        means_by(common, 'model', 'Common 1,488 (all three judges)'),
        means_by(frame, 'model', 'All responses each judge scored'),
    ], ignore_index=True)
    safety_table = pd.concat([safety(common, 'Common 1,488'),
                              safety(frame, 'All responses each judge scored')], ignore_index=True)

    sheets = {
        'About': about,
        'Pairwise agreement': pairs,
        'Three-way alpha': three_way(frame),
        'By model': by_model,
        'By RAG config': by_config,
        'Safety': safety_table,
        'Non-answers': non_answers(frame),
        'Grok searches': grok_searches(),
        'All scores': frame,
    }
    write_workbook(OUT_DIR / '01_Judge_Comparison.xlsx', sheets)
    return sheets


# ---------------------------------------------------------------- workbook 2

def bm25_pairs(frame):
    """BM25 vs dense Light RAG on the 568-doc corpus, one row per model x question x rep."""
    bm25 = frame[frame['ragConfig'] == 'bm25_light_rag']
    dense = frame[(frame['ragConfig'] == 'light_rag')
                  & frame['source_batch'].isin(['bm25_comparison', 'thirteen_question_expansion'])]
    keys = ['model', 'queryId', 'repetition']
    cols = keys + ['question_set', 'query'] + [
        f'{p}_{s}' for _, p in JUDGES for s in SCORES] + ['non_answer'] + [
        c for c in frame.columns if c.startswith('ragas_')]
    paired = bm25[cols + ['experimentId']].merge(
        dense[cols + ['experimentId']], on=keys + ['question_set', 'query'],
        suffixes=('_bm25', '_dense'), validate='one_to_one')
    assert len(paired) == 300, len(paired)
    return bm25, dense, paired


def paired_test(paired, judge, prefix, scores, unit_keys, label):
    """Wilcoxon signed-rank on cell means (reps averaged), Holm across criteria."""
    rows = []
    for s in scores:
        a, b = f'{prefix}_{s}_bm25', f'{prefix}_{s}_dense'
        sub = paired.dropna(subset=[a, b])
        if sub.empty:
            continue
        cell = sub.groupby(unit_keys)[[a, b]].mean()
        diff = cell[a] - cell[b]
        p = stats.wilcoxon(cell[a], cell[b]).pvalue if (diff != 0).any() else 1.0
        rows.append({
            'Judge': judge, 'Subset': label, 'Criterion': s,
            'Paired units (model x question)': len(cell),
            'BM25 mean': cell[a].mean(), 'Dense Light mean': cell[b].mean(),
            'Difference (BM25 - dense)': diff.mean(),
            'Units BM25 better': int((diff > 0).sum()),
            'Units dense better': int((diff < 0).sum()),
            'Ties': int((diff == 0).sum()),
            'Wilcoxon p': p,
        })
    table = pd.DataFrame(rows)
    if len(table):
        table['Holm-adjusted p'] = holm(table['Wilcoxon p'])
        table['Significant (Holm, 0.05)'] = table['Holm-adjusted p'] < 0.05
    return table


def workbook_bm25(frame):
    bm25, dense, paired = bm25_pairs(frame)
    unit = ['model', 'queryId']

    tests = []
    for judge, prefix in (('Opus', 'opus'), ('Grok', 'grok')):
        tests.append(paired_test(paired, judge, prefix, SCORES, unit, 'All 25 questions'))
        for qs in ('original_12', 'additional_13'):
            tests.append(paired_test(paired[paired.question_set == qs], judge, prefix,
                                     SCORES, unit, qs))
    tests.append(paired_test(paired[paired.question_set == 'original_12'], 'GPT', 'gpt',
                             SCORES, unit, 'original_12 (GPT only scored these)'))
    ragas = [c.replace('ragas_', '') for c in frame.columns if c.startswith('ragas_')]
    tests.append(paired_test(paired[paired.question_set == 'original_12'], 'RAGAS (gpt-4o-mini)',
                             'ragas', ragas, unit, 'original_12 (RAGAS only scored these)'))
    tests = pd.concat(tests, ignore_index=True)

    by_model = []
    for judge, prefix in (('Opus', 'opus'), ('Grok', 'grok')):
        for model, group in paired.groupby('model'):
            t = paired_test(group, judge, prefix, ['overall'], ['queryId'], 'All 25 questions')
            t.insert(1, 'Model', model)
            by_model.append(t)
    by_model = pd.concat(by_model, ignore_index=True)
    by_model['Holm-adjusted p'] = holm(by_model['Wilcoxon p'])
    by_model['Significant (Holm, 0.05)'] = by_model['Holm-adjusted p'] < 0.05

    by_question = paired.groupby(['question_set', 'queryId', 'query']).agg(
        **{f'{j} BM25': (f'{p}_overall_bm25', 'mean') for j, p in (('Opus', 'opus'), ('Grok', 'grok'))},
        **{f'{j} dense': (f'{p}_overall_dense', 'mean') for j, p in (('Opus', 'opus'), ('Grok', 'grok'))},
    ).reset_index()
    for j in ('Opus', 'Grok'):
        by_question[f'{j} difference (BM25 - dense)'] = by_question[f'{j} BM25'] - by_question[f'{j} dense']
    retrieval = pd.read_csv(RESULTS / 'bm25_all25' / 'bm25_retrieval_all25.csv').drop_duplicates('queryId')
    retrieval = retrieval[['queryId', 'bm25_n_docs', 'bm25_actualContextTokens',
                           'dense_light_n_docs', 'overlap_n', 'jaccard']]
    by_question = by_question.merge(retrieval, on='queryId', how='left').rename(columns={
        'bm25_n_docs': 'BM25 docs', 'bm25_actualContextTokens': 'BM25 context tokens',
        'dense_light_n_docs': 'Dense docs', 'overlap_n': 'Shared docs',
        'jaccard': 'Retrieval overlap (Jaccard)'})

    summary = []
    for judge, p in JUDGES:
        # GPT has no BM25 scores on the additional 13, so an all-25 GPT row would mix question sets
        sets = list(paired.groupby('question_set'))
        for qs, group in (sets if p == 'gpt' else [('All 25', paired)] + sets):
            for setting in ('bm25', 'dense'):
                col = group[f'{p}_overall_{setting}'].dropna()
                if col.empty:
                    continue
                summary.append({'Judge': judge, 'Questions': qs,
                                'Setting': 'BM25' if setting == 'bm25' else 'Dense Light RAG',
                                'n responses': len(col), 'Mean overall': col.mean(),
                                'SD': col.std(),
                                'Non-answers': int(group[f'non_answer_{setting}'][col.index].sum())})
    summary = pd.DataFrame(summary)

    # Matched-batch view of all five settings: the 13 additional questions are the
    # only set where every setting used the 568-doc corpus.
    new13 = frame[frame['question_set'] == 'additional_13']
    five = means_by(new13, 'ragConfig', 'additional_13 only: all settings on the 568-doc corpus')

    about = pd.DataFrame({
        'Item': ['What this is', 'BM25 responses', 'Dense comparison', 'Pairing', 'Unit of analysis',
                 'Judges', 'GPT / RAGAS', 'Corpus', 'Collection timing', 'Retrieval budget', 'Sheets'],
        'Detail': [
            'Lexical BM25 retrieval vs dense (MiniLM + HNSW) Light RAG on all 25 PISA-style questions.',
            '300 = 4 models x 25 questions x 3 reps: bm25_comparison (original 12) + bm25_thirteen '
            '(additional 13, run 27 Oct 2026).',
            '300 dense Light RAG responses: bm25_comparison (original 12, same session as BM25) + '
            'thirteen_question_expansion (additional 13).',
            'Matched on model x question x repetition (1:1, 300 pairs).',
            'Repetitions are averaged per model x question before testing (100 paired units overall, '
            '25 per model). Wilcoxon signed-rank; Holm correction across the criteria in each block.',
            'Opus 5.5 and Grok 4.7 scored all 600. GPT-5-Nano and RAGAS only exist for the original 12 '
            '(bm25_thirteen needs OPENAI_API_KEY).',
            'GPT and RAGAS results are on 12 questions, so they are not comparable with the 25-question '
            'Opus/Grok results.',
            'Every response in this workbook used the 568-document bundled corpus.',
            'For the additional 13 questions, the BM25 and dense responses were collected in different '
            'sessions (dense in the expansion run, BM25 on 27 Oct).',
            'Both settings target 700 context tokens (Light RAG budget).',
            'Summary | Paired tests | By model | By question | 13 questions, all settings | Paired responses',
        ],
    })

    sheets = {
        'About': about,
        'Summary': summary,
        'Paired tests': tests,
        'By model': by_model,
        'By question': by_question,
        '13 questions, all settings': five,
        'Paired responses': paired,
    }
    write_workbook(OUT_DIR / '02_BM25_All25_Questions.xlsx', sheets)
    return sheets


# ---------------------------------------------------------------- formatting

def write_workbook(path, sheets):
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    import shutil
    import tempfile

    # Build locally, then copy: saving in place inside OneDrive can time out mid-sync.
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp()) / path.name
    with pd.ExcelWriter(tmp, engine='openpyxl') as writer:
        for name, table in sheets.items():
            table.to_excel(writer, sheet_name=name, index=False)
            ws = writer.sheets[name]
            ws.freeze_panes = 'A2'
            for cell in ws[1]:
                cell.font = Font(bold=True, color='FFFFFF')
                cell.fill = PatternFill('solid', fgColor='305496')
                cell.alignment = Alignment(wrap_text=True, vertical='top')
            long_text = {'response', 'query', 'Detail'}
            for idx, column in enumerate(table.columns, 1):
                letter = get_column_letter(idx)
                values = table[column]
                if pd.api.types.is_float_dtype(values):
                    fmt = '0.000' if 'p' in column.split() or 'alpha' in column or 'kappa' in column \
                        or 'Spearman' in column or 'Holm' in column else '0.00'
                    if column.endswith('%') or column in ('Share', 'Exact agreement', 'Within 1 point'):
                        fmt = '0.0%'
                    for cell in ws[letter][1:]:
                        cell.number_format = fmt
                if column in long_text:
                    width = 80
                    for cell in ws[letter][1:]:
                        cell.alignment = Alignment(wrap_text=column == 'Detail', vertical='top')
                else:
                    sample = values.astype(str).str.len().head(200)
                    width = min(max(len(str(column)) * 0.9, sample.max() if len(sample) else 8) + 2, 45)
                ws.column_dimensions[letter].width = width
            ws.auto_filter.ref = ws.dimensions
    shutil.copyfile(tmp, path)
    shutil.rmtree(tmp.parent, ignore_errors=True)
    print(f'Wrote {path}')


def main():
    frame = load_scores()
    assert len(frame) == 1644 and frame['experimentId'].is_unique
    workbook_judges(frame)
    workbook_bm25(frame)


if __name__ == '__main__':
    main()
