# New results (2 Nov 2026)

Two workbooks, rebuilt from the existing result files by
`analysis/quality/build_new_results.py`. The script calls no judge, so re-running it is free:

```bash
cd analysis/quality
python build_new_results.py      # needs pandas, scipy, krippendorff, openpyxl
```

The judge scripts are `analysis/quality/run_claude_evaluation.py` (Opus), `run_grok_evaluation.py` (Grok)
and `run_openai_evaluation.py` (GPT). The raw judge outputs are in `analysis/quality/results/opus_judge/` and
`results/grok_judge/`.

Each workbook opens on an **About** sheet that explains the samples and caveats. Every sheet has filters and a frozen header row.

## 01_Judge_Comparison.xlsx: GPT-5-Nano vs Opus 5.5 vs Grok 4.7

| Sheet | Contents |
|---|---|
| Pairwise agreement | Means, Spearman (on responses and on cell means with the reps averaged), exact agreement, within 1 point, weighted κ, Wilcoxon |
| Three-way alpha | Krippendorff's α for all three judges and for Opus + Grok (ordinal for the criteria, interval for the overall) |
| By model / By RAG config | Mean overall and rank under each judge. The RAG config table uses matched questions: 25 questions, 300 responses per setting |
| Safety | Critical (≤ 2) and score-5 counts, on the common 1,488 responses and on everything each judge scored |
| Non-answers | How each judge scores the 103 hand-verified non-answers, against Gemma's real answers |
| Grok searches | How many of Grok's web searches stayed on FCA sites |
| All scores | One row per response (1,644), with the query, the response, all three judges' scores, RAGAS and a non-answer flag |

**Headlines**
- **Opus and Grok agree closely:** α is 0.90 on the overall score and 0.83–0.89 on the content criteria. With GPT included, the three-way α drops to 0.60.
- **GPT is more lenient** than both, by 0.6–0.8 points overall.
- **Results that hold under all three judges:** LFM2 is the best model. On matched questions, medium or light RAG is best and no RAG is worst or second worst.
- **Gemma's rank depends on the judge:** GPT ranks it 2nd, while Opus and Grok rank it last.
- **Safety:** critical failures (score ≤ 2) on the same 1,488 responses are GPT 58, Grok 119, Opus 173.
- **Non-answers, overall score:** GPT 3.60, Grok 2.75, Opus 2.35. Both GPT and Grok give non-answers more factual-accuracy credit than Gemma's real answers.

## 02_BM25_All25_Questions.xlsx: BM25 vs dense Light RAG on all 25 questions

The data is 300 BM25 and 300 dense Light RAG responses, all on the 568-document corpus. They are paired by model × question × repetition. The tests run on model × question means with the 3 reps averaged (100 pairs), using Wilcoxon with a Holm correction.

| Sheet | Contents |
|---|---|
| Summary | Mean overall for each judge, setting and question set |
| Paired tests | Each criterion for Opus and Grok on all 25 questions, the original 12 and the additional 13. GPT and RAGAS are on the original 12 only |
| By model | BM25 vs dense for each model (Holm across the 8 tests) |
| By question | Per-question differences, with BM25 vs dense retrieval overlap |
| 13 questions, all settings | All five settings on the 13 questions where every setting used the same corpus |
| Paired responses | The 300 pairs with all scores |

**Headlines**
- **No significant difference between BM25 and dense Light RAG** on any criterion, for either judge, after Holm correction. Overall difference: Opus −0.06, Grok −0.06.
- **Most of dense's small edge comes from the original 12 questions** (about −0.1). On the additional 13 questions the two settings are level.
- **The per-question differences go both ways.** Dense is clearly better on CALC-01, L2-03, L4-04 and CALC-04. BM25 is better on SCEN-01, L3-05 and L4-02.
- **The old BM25 faithfulness result doesn't survive correction.** RAGAS on the original 12 gives p = 0.038, which is not significant after Holm.

## Still missing
- **GPT-5-Nano and RAGAS scores for the 156 `bm25_thirteen` responses.** These need `OPENAI_API_KEY`. Until then, BM25 on all 25 questions rests on Opus and Grok only.
- **Human expert ratings.**
