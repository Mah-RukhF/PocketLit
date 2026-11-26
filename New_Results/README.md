# New results (updated 25 Nov 2026)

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
| Matched agreement | Agreement on each coverage set separately (balanced dense 1,200; BM25 300; all 1,644), matched on experimentId: weighted κ and Spearman per pair, Krippendorff's α for all three, with 95% cluster-bootstrap CIs (1,000 resamples of questions) |
| Pairwise agreement | Means, Spearman (on responses and on cell means with the reps averaged), exact agreement, within 1 point, weighted κ, Wilcoxon |
| Three-way alpha | Krippendorff's α for all three judges and for Opus + Grok (ordinal for the criteria, interval for the overall) |
| By model / By RAG config | Mean overall and rank under each judge. The RAG config table uses matched questions: 25 questions, 300 responses per setting |
| Safety | Critical (≤ 2) and score-5 counts for each judge on all 1,644 responses |
| Non-answers | How each judge scores the 103 hand-verified non-answers, against Gemma's real answers |
| Grok searches | How many of Grok's web searches stayed on FCA sites |
| All scores | One row per response (1,644), with the query, the response, all three judges' scores, RAGAS and a non-answer flag |

**Headlines**
- **All three judges have now scored all 1,644 responses.**
- **Opus and Grok agree closely:** α is 0.90 on the overall score and 0.83–0.90 on the content criteria. With GPT included, the three-way α drops to 0.62 (95% CI 0.50–0.70).
- **Matched agreement, three-way α on the overall score:** dense 1,200 0.62 (0.50–0.70); BM25 300 0.62 (0.46–0.72). Consumer safety is the weakest criterion (α 0.38–0.44, with CIs reaching almost 0).
- **GPT is more lenient** than both, by 0.6–0.8 points overall.
- **Results that hold under all three judges:** LFM2 is the best model. On matched questions, medium or light RAG is best and no RAG is worst or second worst.
- **Gemma's rank depends on the judge:** GPT rates it level with Llama and Qwen (3.25 vs 3.25 and 3.20), while Opus and Grok rank it clearly last.
- **Safety:** critical failures (score ≤ 2) on all 1,644 responses are GPT 60, Grok 127, Opus 184.
- **Non-answers, overall score:** GPT 3.62, Grok 2.75, Opus 2.35. Both GPT and Grok give non-answers more factual-accuracy credit than Gemma's real answers.

## 02_BM25_All25_Questions.xlsx: BM25 vs dense Light RAG on all 25 questions

The data is 300 BM25 and 300 dense Light RAG responses, all on the 568-document corpus. They are paired by model × question × repetition. The tests run on model × question means with the 3 reps averaged (100 pairs), using Wilcoxon with a Holm correction.

| Sheet | Contents |
|---|---|
| Summary | Mean overall for each judge, setting and question set |
| Paired tests | Each criterion for GPT, Opus, Grok and RAGAS on all 25 questions, the original 12 and the additional 13 |
| By model | BM25 vs dense for each model (Holm across the 8 tests) |
| By question | Per-question differences, with BM25 vs dense retrieval overlap |
| 13 questions, all settings | All five settings on the 13 questions where every setting used the same corpus |
| Paired responses | The 300 pairs with all scores |

**Headlines**
- **No significant difference between BM25 and dense Light RAG** on any criterion, for any of the three judges or RAGAS, after Holm correction. Overall difference on all 25 questions: GPT −0.04, Opus −0.06, Grok −0.06.
- **Most of dense's small edge comes from the original 12 questions** (about −0.1). On the additional 13 questions the two settings are level.
- **The per-question differences go both ways.** Dense is clearly better on CALC-01, L2-03, L4-04 and CALC-04. BM25 is better on SCEN-01, L3-05 and L4-02.
- **The old BM25 faithfulness result doesn't survive correction.** RAGAS faithfulness is slightly lower for BM25: on the original 12 p = 0.038, and on all 25 p = 0.019 (−0.04). Neither is significant after Holm (0.15 and 0.08).

## GPT-5-Nano completion run (25 Nov 2026)
`analysis/quality/run_gpt_completion.py` scored the 156 `bm25_thirteen` responses with the original pipeline, unchanged: GPT-5-Nano judge with FCA web search, plus RAGAS on gpt-4o-mini. All 156 responses got judge and RAGAS scores, with 0 failures. The served snapshots were `gpt-5-nano-2025-08-07` and `gpt-4o-mini-2024-07-18` (see `results/bm25_thirteen/run_info.json`).

**Drift check.** Before scoring, 24 responses that GPT had already scored were scored again (`results/gpt_drift_check/`). The re-scored overall mean was 0.08 higher (p = 0.18). Spearman was 0.90, and every overall score was within 1 point of the original. Per-criterion differences ranged from 0.00 to +0.17, and none was significant. The new scores can therefore be pooled with the earlier ones.

## Still missing
- **Human expert ratings.**
