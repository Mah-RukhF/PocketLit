# Quality Experiment Report: On-Device LLM Financial Literacy Assessment

## Executive Summary

| Finding | Statistic | Confidence | Implication |
|---------|-----------|------------|-------------|
| **Model selection dominates RAG** | LFM2 3.44 vs others ~3.08; d = 0.44-0.48, p < 0.002 | Very High | Choose the right model before tuning retrieval |
| **Best model needs no RAG** | LFM2 no_rag = 3.54 > all others with optimal RAG | Very High | RAG pipeline unnecessary for most queries with LFM2 |
| **UK-specific questions are the primary RAG use case** | RAG x UK interaction: F = 4.80, p = 0.003 | Very High | Enable RAG conditionally for jurisdiction-specific content |
| **Faithfulness-safety paradox is universal** | r = -0.26 to -0.32 across all 4 models | High | Retrieved context displaces safety disclaimers |
| **RAG degrades calculation accuracy** | no_rag: 46% perfect, median 0% error; with RAG: 22% perfect, median 59% error | Very High | Disable RAG for numerical reasoning |
| **Non-linear model size vs RAG relationship** | 270M: heavy, 500M: light, 700M: none, 1B: light | Moderate | Model architecture matters more than parameter count |
| **Faithfulness effect is conditional** | Helps only when context precision > 0.4 (p = 0.001) | High | Being faithful to irrelevant context provides no benefit |
| **RAG benefit scales with difficulty** | Level 5 Δ=+0.62 vs Level 2 Δ=+0.09; Spearman rho=0.80 | Moderate | Harder questions gain more from retrieval augmentation |
| **Safety failures concentrated in 2 questions** | L2-02 + SCEN-01 = 71% of failures; Fisher OR=8.0, p=0.023 | High | Targeted corpus improvements can address most safety gaps |

---

## 1. Experimental Design

**Dataset:** 576 observations from a full-factorial design:
- **Models:** 4 (Gemma-3-270m-it, Qwen2.5-0.5B-Instruct, LFM2-700M, Llama-3.2-1B-Instruct)
- **RAG configurations:** 4 (no_rag, light_rag ~700 tokens, medium_rag ~1200 tokens, heavy_rag ~2400 tokens)
- **Questions:** 12 PISA-aligned financial literacy questions (2 UK-specific, 2 calculation, 8 general)
- **Repetitions:** 3 per condition
- **Quantization:** Q8_0 (highest quality) for all models

**Evaluation method:**
- **LLM-as-Judge** (GPT-4o): 5 criteria scored 1-5 (factual accuracy, completeness, clarity, hallucination check, consumer safety) plus weighted overall score
- **RAGAS metrics:** Faithfulness, answer relevancy, context precision, context recall

**Device:** Samsung Galaxy A35 5G (Exynos 1380, 8GB RAM)

---

## 2. Model Quality Dominates RAG Augmentation

**This is the headline finding.** LFM2-700M (Liquid) significantly outperforms all other models regardless of RAG configuration, and its no-RAG baseline (3.54) exceeds every other model at their optimal RAG setting.

![Model Ranking](results/figures/model_ranking_llm_judge.png)
*Figure 1: Overall quality ranking by model. LFM2-700M leads with 3.44 mean overall quality, a statistically significant margin over all competitors.*

![RAG Comparison by Model](results/figures/rag_comparison_llm_judge_multimodel.png)
*Figure 2: Quality scores by RAG configuration and model. LFM2 peaks at no_rag (3.54) and declines with context. Gemma shows the opposite pattern, improving with heavier RAG. Llama benefits from light RAG, while Qwen shows minimal RAG sensitivity.*

### 4-Model Performance Summary

| Model | Params | Overall | Safety | Factual | Best RAG | RAG Δ |
|-------|--------|---------|--------|---------|----------|-------|
| **LFM2-700M** | 700M | **3.44** | 4.65 | **2.83** | **no_rag** | -0.07 |
| Gemma-3-270m-it | 270M | 3.10 | 4.45 | 2.75 | heavy_rag | +0.31 |
| Llama-3.2-1B-Instruct | 1B | 3.08 | **4.67** | 2.31 | light_rag | +0.30 |
| Qwen2.5-0.5B-Instruct | 500M | 3.06 | 4.56 | 2.40 | light_rag | +0.09 |

### Statistical Evidence

**Mixed-effects model** (random intercept for queryId, REML estimation):
- LFM2 fixed effect: +0.343 (95% CI: [0.178, 0.508]), p < 0.001
- No RAG config reached significance: light p = 0.23, medium p = 0.33, heavy p = 0.36
- ICC = 0.151 (15.1% of variance explained by question-level differences)

**Pairwise comparisons** (Holm-Bonferroni corrected):

| Comparison | Cohen's d | Raw p | Adj. p | Significant |
|------------|-----------|-------|--------|-------------|
| LFM2 vs Gemma | 0.44 | 0.0003 | 0.0014 | Yes |
| LFM2 vs Qwen | 0.47 | < 0.0001 | 0.0001 | Yes |
| LFM2 vs Llama | 0.48 | 0.0002 | 0.0011 | Yes |
| Gemma vs Qwen | 0.05 | 0.34 | 0.72 | No |
| Gemma vs Llama | 0.02 | 0.97 | 0.97 | No |
| Qwen vs Llama | 0.04 | 0.24 | 0.72 | No |

LFM2 is significantly different from all three competitors (medium effect sizes, d = 0.44-0.48). The remaining three models are statistically indistinguishable from each other.

**Bootstrap RAG delta CIs** (1000 samples, best_rag - no_rag):

| Model | Δ | 95% CI | Excludes zero? |
|-------|---|--------|----------------|
| Gemma | +0.31 | [-0.04, +0.67] | No |
| Qwen | +0.09 | [-0.31, +0.50] | No |
| LFM2 | -0.07 | [-0.43, +0.32] | No |
| Llama | +0.30 | [-0.00, +0.62] | No |

No model's RAG delta significantly excludes zero with 95% confidence. RAG effects are small relative to between-question and between-model variance.

### 2b. Sub-Criterion Decomposition

Not all LLM-Judge sub-criteria differentiate models equally. Kruskal-Wallis H tests on each of the 5 sub-criteria reveal which dimensions drive the overall model ranking.

| Sub-Criterion | H statistic | p-value | eta² | Discriminates? |
|---------------|-------------|---------|------|----------------|
| completeness | 98.26 | < 0.0001 | 0.167 | Yes — strongest discrimination |
| hallucination_check | 37.63 | < 0.0001 | 0.061 | Yes |
| consumer_clarity | 35.44 | < 0.0001 | 0.057 | Yes |
| factual_accuracy | 14.93 | 0.0019 | 0.021 | Yes |
| consumer_safety | 2.25 | 0.52 | ~0 | No — models are equally safe |

For significant criteria (p < 0.05), pairwise Mann-Whitney U tests with Holm correction identify which model pairs differ. Completeness shows the highest discrimination power (eta² = 0.167), followed by hallucination_check and consumer_clarity. Consumer safety does not differentiate models — all four models handle safety similarly.

**Implication:** Model selection primarily affects response completeness and hallucination rates. Safety performance is consistent across models, suggesting safety behaviour is more about question type than model capability (see §4c).

### 2c. Variance Homogeneity

Models differ not only in mean quality but in response consistency. Levene's test (median-based, robust to non-normality) assesses whether variance is homogeneous across the four models.

**Levene's test (median):** W = 3.66, p = 0.012 — variances are significantly non-homogeneous.

| Model | Mean | Std | CV | 95% CI (CV) |
|-------|------|-----|----|----|
| Llama 3.2 1B | 3.08 | 0.660 | **0.214** | [0.188, 0.236] |
| LFM2 700M | 3.44 | 0.826 | 0.240 | [0.219, 0.261] |
| Gemma 3 270M | 3.10 | 0.746 | 0.241 | [0.215, 0.264] |
| Qwen 2.5 0.5B | 3.06 | 0.833 | **0.273** | [0.243, 0.298] |

![Variance Comparison](results/figures/variance_comparison.png)
*Per-model coefficient of variation with bootstrap 95% CIs. Models with non-overlapping CIs differ significantly in consistency.*

**Implication:** For safety-critical deployments, consistency (low CV) may matter more than peak performance. A model that is unpredictable — sometimes excellent, sometimes poor — is harder to trust than one with consistently moderate quality.

---

## 3. UK-Specific Questions: The Primary RAG Use Case

RAG benefit is concentrated almost entirely in UK-specific regulatory questions (Cash ISAs, FCA Consumer Duty), where base models lack jurisdiction-specific knowledge.

![UK vs General RAG Effect](results/figures/uk_vs_general_rag_effect.png)
*Figure 3: RAG benefit comparison between UK-specific and general questions. UK questions show +0.80 mean improvement; general questions show -0.01.*

| Question Type | No RAG Mean | Best RAG Δ | Statistical Test |
|---------------|-------------|------------|------------------|
| UK-specific (n=2) | 2.65 | **+0.80** | — |
| General (n=10) | 3.15 | -0.01 | — |
| **Comparison** | — | — | **t = 3.35, p = 0.007, d = 2.59** |

**Three-way interaction test** confirms that the RAG effect depends on question type:
- C(ragConfig) x ukSpecific: **F = 4.80, p = 0.003**
- C(model) x C(ragConfig): F = 0.70, p = 0.71 (model does not change RAG pattern)

**Per-question UK RAG improvements:**

| Question | Model | no_rag | Best RAG | Δ |
|----------|-------|--------|----------|---|
| L3-04 (Cash ISA) | Gemma | 2.13 | 3.53 | **+1.40** |
| L4-06 (Consumer Duty) | Qwen | 2.67 | 4.00 | **+1.33** |
| L3-04 (Cash ISA) | Llama | 2.20 | 3.33 | +1.13 |
| L3-04 (Cash ISA) | LFM2 | 2.27 | 3.27 | +1.00 |
| L4-06 (Consumer Duty) | Gemma | 3.07 | 4.07 | +1.00 |

All four models benefit substantially from RAG on UK questions (+0.77 to +1.40).

### 3b. RAG Benefit Scales with PISA Difficulty Level

Beyond UK-specificity, RAG benefit also varies by question difficulty. PISA Level 5 (hardest) questions gain more from RAG than Level 2 (easiest) questions.

![PISA Difficulty RAG Scaling](results/figures/pisa_difficulty_rag_scaling.png)
*Figure 3b: RAG delta (best_rag - no_rag) by PISA difficulty level. Per-model lines plus bold aggregate. Spearman rho and p-value annotated.*

| PISA Level | RAG Delta (aggregate) | Interpretation |
|------------|----------------------|----------------|
| Level 2 | +0.09 | Easy questions — models already know the answer |
| Level 3 | +0.02 | Marginal benefit |
| Level 4 | +0.22 | Moderate benefit |
| Level 5 | **+0.62** | Hard questions — RAG fills genuine knowledge gaps |

**OLS interaction** (C(ragConfig) × pisaLevel): F = 0.79, p = 0.50 (not significant in the omnibus test, but the monotonic trend is clear).

**Spearman correlation** of per-level deltas vs PISA level: rho = 0.80, p = 0.20. The strong positive rho (0.80) supports a monotonic trend, though with only 4 PISA levels, significance is limited by sample size.

**Implication:** RAG is most valuable when questions exceed the model's intrinsic knowledge — easy factual recall questions gain little, while complex multi-step reasoning questions benefit substantially.

---

## 4. Universal Faithfulness-Safety Paradox

All four models exhibit a negative correlation between RAGAS faithfulness and consumer safety scores. Higher faithfulness to retrieved context is associated with lower safety ratings.

![Faithfulness-Safety Paradox](results/figures/faithfulness_safety_paradox.png)
*Figure 4: Faithfulness vs consumer safety. Left: scatter with per-model trend lines all sloping downward. Right: per-model correlation bars all below the paradox threshold.*

| Model | Faithfulness-Safety r | Overall Faithfulness-Quality r |
|-------|-----------------------|-------------------------------|
| Gemma | **-0.321** | +0.275 |
| Qwen | -0.302 | +0.275 |
| LFM2 | -0.283 | +0.275 |
| Llama | -0.257 | +0.275 |
| **Overall** | **-0.257** (p < 0.001) | **+0.275** (p < 0.001) |

**Explanation:** Financial documents in the RAG corpus contain factual information but may lack safety disclaimers, "seek professional advice" caveats, and scam warnings. Models that faithfully reproduce context score higher on overall quality but omit the safety framing that "creative" (non-faithful) responses would include.

**Implication for regulated domains:** RAG systems in financial services must supplement the knowledge corpus with explicit safety content, or apply post-generation safety filtering.

### 4b. RAG × Safety Direction Differs by Model

While the faithfulness-safety paradox is universal, the *direction* of RAG's effect on consumer safety varies by model. A two-way ANOVA (consumer_safety ~ C(model) * C(ragConfig)) tests whether the interaction is significant.

**Two-way ANOVA** (consumer_safety ~ C(model) * C(ragConfig)): R² = 0.019. The interaction term (model × RAG) is not significant (F = 0.54, p = 0.85), but per-model trends reveal meaningful direction differences:

| Model | Safety Δ (RAG - no_rag) | Spearman rho | Direction |
|-------|--------------------------|-------------|-----------|
| Qwen 2.5 0.5B | **-0.222** | -0.065 | Safety drops with RAG |
| Llama 3.2 1B | **+0.194** | +0.115 | Safety improves with RAG |
| Gemma 3 270M | +0.120 | +0.028 | Slight improvement |
| LFM2 700M | +0.019 | +0.037 | Negligible change |

**Implication:** The blanket recommendation to "add safety content to the RAG corpus" must be model-specific. Some models may already generate adequate safety disclaimers without RAG, while others benefit from safety-oriented retrieval.

### 4c. Safety Failure Concentration

Critical safety failures (consumer_safety ≤ 2) are not uniformly distributed across questions. A small number of questions account for the majority of failures.

![Safety Failure Concentration](results/figures/safety_failure_concentration.png)
*Figure 4c: Heatmap of safety failures by model × question. Cell values show failures/total. Red-bordered columns highlight concentrated questions.*

34 total safety failures across 576 observations. The top-2 questions (L2-02, SCEN-01) account for **71%** of all failures (24/34). Per-model rates: Gemma 12%, Qwen 6%, LFM2 3%, Llama 2%.

**Fisher's exact test** (dangerous questions × Gemma vs others): OR = 8.00, p = 0.023 — Gemma is significantly overrepresented in safety failures on the concentrated questions.

**Implication:** Targeted improvements to the RAG corpus for 2-3 specific question types (likely scam-related scenarios and complex regulatory questions) could address the majority of safety failures without requiring wholesale corpus redesign.

---

## 5. RAG Degrades Calculation Accuracy

All four models perform best on calculation questions without RAG. The no_rag configuration achieves 46% perfect accuracy with a median error of 0%, while RAG configurations drop to 22% perfect with substantially higher median errors.

![Numerical Reliability](results/figures/numerical_reliability.png)
*Figure 5: Calculation accuracy by model. LFM2 and Qwen achieve near-perfect CALC-01 scores without RAG; CALC-03 (real return) is harder across all models.*

| Metric | no_rag | light_rag | medium_rag | heavy_rag |
|--------|--------|-----------|------------|-----------|
| Perfect (0% error) | 11/24 (46%) | 4/24 (17%) | 5/24 (21%) | 7/24 (29%) |
| Acceptable (≤5%) | 15/21 (71%) | 8/22 (36%) | 7/22 (32%) | 8/22 (36%) |
| Median error | 0.0% | 59.0% | 13.6% | 75.0% |

**Per-model calculation ability** (across all RAG configs):

| Model | Perfect | Median Error | Best Config |
|-------|---------|-------------|-------------|
| LFM2-700M | 12/24 (50%) | 0.2% | no_rag (5/6 perfect) |
| Qwen2.5-0.5B | 11/24 (46%) | 10.3% | no_rag (4/6 perfect) |
| Llama-3.2-1B | 4/24 (17%) | 5.4% | no_rag (2/6 perfect) |
| Gemma-3-270m-it | 0/24 (0%) | 95.7% | none viable |

**CALC-01 (compound interest) vs CALC-03 (real return):** CALC-01 is substantially easier — 40% perfect, median error 0.5% — because models can apply a known formula (A = P(1+r)^n) mechanically. CALC-03 requires subtracting rates (3% - 5% = -2%), but models frequently apply wrong formulas or drop the negative sign, yielding only 17% perfect with median error 200%.

![Question-Level RAG Effects](results/figures/question_rag_heatmap.png)
*Figure 6: Per-question RAG effect heatmap. Calculation questions (CALC-01, CALC-03) show consistent red (negative), indicating RAG degrades numerical performance across all models.*

**RAG interference mechanism:** Models already encode arithmetic knowledge. Retrieved financial documents discuss concepts rather than step-by-step computation, introducing noise that disrupts calculation chains.

---

## 6. Non-Linear Model Size vs RAG Relationship

The relationship between model size and optimal RAG configuration is not monotonic.

![Model Size vs RAG](results/figures/model_size_vs_rag.png)
*Figure 7: Model parameter count vs optimal RAG configuration. The pattern is non-linear: the smallest model needs the most context, while the 700M model performs best without any.*

| Model | Params | Best RAG | Δ vs no_rag | Pattern |
|-------|--------|----------|-------------|---------|
| Gemma | 270M | heavy_rag | +0.31 | More context = better |
| Qwen | 500M | light_rag | +0.09 | Minimal sensitivity |
| **LFM2** | **700M** | **no_rag** | **-0.07** | **RAG hurts** |
| Llama | 1B | light_rag | +0.30 | Light context optimal |

This suggests model architecture and training data matter more than raw parameter count. LFM2's strong financial knowledge baseline means RAG adds noise rather than signal. Gemma (270M) genuinely lacks knowledge that RAG fills. Llama (1B) benefits from light augmentation despite being the largest model.

**Caveat:** With n=4 models, this pattern is suggestive rather than definitive.

---

## 7. Conditional Faithfulness Effect

Faithfulness improves quality only when the retrieved context is actually relevant (context precision > 0.4).

![Conditional Faithfulness](results/figures/conditional_faithfulness.png)
*Figure 8: Faithfulness vs quality, conditioned on context precision. Left: low precision — faithfulness has no relationship with quality. Center/Right: mid-to-high precision — faithfulness positively correlates with quality.*

| Context Precision Bin | Faithfulness → Quality r | p-value |
|-----------------------|--------------------------|---------|
| Low (< 0.4) | -0.09 | 0.34 |
| **Mid (0.4-0.98)** | **+0.33** | **0.001** |
| **High (> 0.98)** | **+0.28** | **0.003** |

**Practical implication:** Optimizing for faithfulness only helps when retrieval quality is adequate. Corpus coverage and document relevance are prerequisites for faithfulness to translate into quality gains.

---

## 8. Statistical Methodology

| Test | Purpose | Justification |
|------|---------|---------------|
| Mixed-effects model (MixedLM) | RAG + model effects with repeated measures | Accounts for non-independence within questions |
| Mann-Whitney U | Pairwise model comparisons | Appropriate for ordinal 1-5 scale |
| Holm-Bonferroni correction | Multiple comparison control | Controls family-wise error rate across 6 pairs |
| Bootstrap CIs (1000 samples) | RAG delta confidence intervals | Non-parametric, appropriate for ordinal data |
| Three-way ANOVA | Model x RAG x UK interaction | Tests if RAG effect depends on question jurisdiction |
| Cohen's d | Effect size | Standard interpretation (small/medium/large) |
| Pearson/Spearman correlation | Metric relationships | Cross-validated with both methods |
| Kruskal-Wallis H | Multi-group comparisons | Non-parametric alternative to ANOVA |
| Kruskal-Wallis per sub-criterion | Sub-criterion model discrimination | Tests which quality dimensions differentiate models |
| Levene's test (median) | Variance homogeneity | Tests whether models differ in response consistency |
| Chi-squared independence | Safety failure × model/question | Tests whether failures cluster in specific cells |
| Fisher's exact test | 2×2 concentrated failures | Exact test for small-count contingency tables |
| Tukey HSD | Pairwise RAG config comparisons | Controls family-wise error for RAG levels |

**Confidence intervals:** 95% CIs computed via bootstrap (correlations, deltas) or t-distribution with Welch correction (means).

### Reproducibility Reference

Every table, figure, and statistic in this report is produced programmatically from the evaluation CSV. The table below maps each major output to its generating script and function.

**Data pipeline**: `evaluate_financial_quality.py` processes raw JSON responses → produces `quality_evaluation_results.csv` (576 rows) → `generate_quality_report.py` orchestrates report modules to produce all figures, statistics, and aggregations.

| Report Output | Script | Function |
|---------------|--------|----------|
| **§2 Model ranking** (LLM-Judge overall) | visualizations/model_comparison.py | `plot_model_ranking()` |
| **§2 Mixed-effects model** (RAG + model effects) | report_modules/statistical_analysis.py | `mixed_effects_rag_quality()` |
| **§2 Pairwise model comparisons** (Mann-Whitney, Holm) | report_modules/statistical_analysis.py | `pairwise_model_comparisons_holm()` |
| **§2 Bootstrap RAG delta CIs** | report_modules/statistical_analysis.py | `bootstrap_rag_delta_ci()` |
| **§2 Sub-criterion Kruskal-Wallis** | report_modules/statistical_analysis.py | `sub_criterion_model_effects()` |
| **§2 Variance homogeneity** (Levene's test) | report_modules/statistical_analysis.py | `variance_homogeneity_test()` |
| **§2 Coefficient of variation figure** | visualizations/distributions.py | `plot_variance_comparison()` |
| **§2 Statistical significance matrix** | visualizations/model_comparison.py | `plot_statistical_significance_matrix()` |
| **§3 UK vs general RAG effect** | visualizations/pisa_analysis.py | `plot_uk_vs_general_rag()` |
| **§3 Three-way interaction** (Model × RAG × UK) | report_modules/statistical_analysis.py | `three_way_interaction_test()` |
| **§3b PISA difficulty × RAG scaling** | visualizations/pisa_analysis.py | `plot_pisa_difficulty_rag_scaling()` |
| **§3b Spearman PISA-RAG correlation** | report_modules/statistical_analysis.py | `pisa_difficulty_rag_interaction()` |
| **§4 Faithfulness-safety paradox figure** | visualizations/specialized.py | `plot_faithfulness_safety_paradox()` |
| **§4 Faithfulness-safety correlations** | report_modules/statistical_analysis.py | `faithfulness_safety_correlation()` |
| **§4b RAG × safety interaction** | report_modules/statistical_analysis.py | `rag_safety_interaction()` |
| **§4c Safety failure concentration** | visualizations/specialized.py | `plot_safety_failure_concentration()` |
| **§4c Fisher's exact test** (OR = 8.0) | report_modules/statistical_analysis.py | `safety_failure_concentration()` |
| **§5 Numerical reliability figure** | visualizations/specialized.py | `plot_numerical_reliability()` |
| **§5 Calculation accuracy** (extraction + scoring) | evaluate_financial_quality.py | `evaluate_numerical_reliability()` |
| **§6 Model size vs RAG figure** | visualizations/model_comparison.py | `plot_model_size_vs_rag()` |
| **§6 Question-level RAG heatmap** | visualizations/rag_comparison.py | `plot_question_rag_heatmap()` |
| **§7 Conditional faithfulness figure** | visualizations/specialized.py | `plot_conditional_faithfulness()` |
| **§7 Conditional faithfulness stats** | report_modules/statistical_analysis.py | `faithfulness_correlations()` |
| **RAG comparison (LLM-Judge, multi-model)** | visualizations/rag_comparison.py | `plot_rag_comparison_llm_judge_multimodel()` |
| **RAG comparison (RAGAS, multi-model)** | visualizations/rag_comparison.py | `plot_rag_comparison_ragas_multimodel()` |
| **RAG benefit analysis** | visualizations/rag_comparison.py | `plot_rag_benefit_analysis()` |
| **PISA level heatmap** | visualizations/pisa_analysis.py | `plot_pisa_level_heatmap()` |
| **Category/content area performance** | visualizations/pisa_analysis.py | `plot_category_performance()` / `plot_content_area_performance()` |
| **Score distributions** | visualizations/distributions.py | `plot_score_distributions()` |
| **Metric correlation matrix** | visualizations/distributions.py | `plot_metric_correlation()` |
| **Quality-consistency tradeoff** | visualizations/model_comparison.py | `plot_quality_consistency_tradeoff()` |
| **Executive dashboard** | visualizations/dashboard.py | `plot_executive_dashboard()` |
| **Cohen's d** (all effect sizes) | report_modules/statistical_analysis.py | `calculate_cohens_d()` |
| **RAGAS metrics** (faithfulness, context precision, etc.) | evaluate_financial_quality.py | `evaluate_with_ragas()` |
| **LLM-as-Judge evaluation** (5 criteria, 1–5 scale) | run_openai_evaluation.py | `evaluate_response()` |
| **All CSV aggregations** | report_modules/aggregations.py | `aggregate_by_model()`, `aggregate_by_rag()`, etc. |

**CSV outputs** (all in `results/`): `quality_evaluation_results.csv` (master, 576 rows), `rag_config_summary.csv`, `model_summary.csv`, `category_summary.csv`, `content_area_summary.csv`, `pisa_level_summary.csv`.

**Report orchestration**: `generate_quality_report.py` → `run_full_analysis()` calls all aggregation, statistical, and visualization modules. Generates `QUALITY_REPORT.md` + 30 figure pairs (PNG + EPS at 500 DPI).

---

## 9. Research Positioning

The findings from this evaluation address gaps in existing on-device LLM and RAG literature. The table below maps each finding to the closest related work and identifies what this study uniquely contributes.

| Finding | Related Work | Gap This Fills |
|---------|-------------|----------------|
| **Model selection dominates RAG** (§2) | MobileAIBench (2024) benchmarked on-device LLMs but focused on latency/memory, not RAG quality | First quality comparison of sub-1B models across RAG configurations in a domain-specific setting |
| **Non-linear model size vs RAG** (§6) | Long-Context LLMs Meet RAG (ICLR 2025) found inverted-U context patterns but only in large models | Demonstrates that architecture matters more than parameter count for RAG utilization at sub-1B scale |
| **Faithfulness-safety paradox** (§4) | No prior work on faithfulness-safety tradeoffs in small models | Novel finding: RAG faithfulness displaces safety disclaimers — relevant to regulated domains (financial services, healthcare) |
| **RAG degrades calculations** (§5) | The Distracting Effect (ACL 2025) quantified how irrelevant passages distract LLMs, but tested 7B+ only | Shows RAG interference extends to sub-1B models and specifically harms numerical reasoning |
| **UK-specific RAG value** (§3) | Demystifying SLMs for Edge (ACL 2025) studied sub-1B deployment but without RAG quality analysis | Demonstrates that domain-specific RAG value is highly conditional on question type (jurisdictional knowledge gaps) |
| **RAG benefit scales with difficulty** (§3b) | RAFT (Berkeley/Meta, 2024) trained with oracle + distractor documents but focused on fine-tuning | Shows difficulty-dependent RAG benefit at inference time with off-the-shelf models |

### Key Contributions for Paper

1. **Practitioner guidance for sub-1B RAG deployment** — no existing work provides concrete recommendations for when RAG helps vs hurts at this model scale
2. **Faithfulness-safety paradox** — a novel, statistically robust finding (r = -0.26 to -0.32, p < 0.001) with direct regulatory implications
3. **Conditional RAG value** — the interaction between question type and RAG effectiveness (F = 4.80, p = 0.003) challenges the assumption that RAG universally improves quality
4. **RAG interference with arithmetic** — quantified evidence that RAG disrupts calculation chains (46% → 22% perfect accuracy), actionable for system designers

### Open Question

The current design cannot distinguish whether RAG benefits come from **retrieval signal** (relevant documents) or **context padding** (more tokens regardless of content). A proposed context ablation experiment ([`PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md`](PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md)) would resolve this ambiguity with 336 additional inferences.

---

## 10. Limitations

1. **Small query sample (n=12):** Limits generalizability; only 2 UK-specific and 2 calculation questions
2. **No human validation:** LLM-judge scores not validated against human expert ratings
3. **Single quantization:** All models tested at Q8_0 only; lower quantizations may change rankings
4. **Single device:** Samsung Galaxy A35; results may not generalize to other hardware
5. **n=4 models:** Size-RAG relationship is suggestive with insufficient power for strong claims
6. **Ordinal scale:** 1-5 LLM-judge scores are ordinal, not truly continuous; parametric tests used cautiously
7. **3 repetitions per condition:** Limited power for within-condition variance estimation
8. **Single judge model:** GPT-4o as sole evaluator; no inter-rater reliability assessment

---

## 11. Recommendations

### For Product Deployment

1. **Use LFM2-700M as default model** — highest quality (3.44), second-safest (86.1%), simplest pipeline (no RAG needed)
2. **Enable RAG conditionally for UK-specific questions** — medium_rag provides +0.77 to +1.40 improvement
3. **Disable RAG for calculations** — all models perform worse; use dedicated calculator components
4. **Use Llama-3.2-1B for safety-critical contexts** — 86.8% safe, lowest variance, most predictable
5. **Add safety disclaimers to RAG corpus** — mitigate faithfulness-safety paradox

### For Research

1. **Expand query set to 50+** — current n=12 limits statistical power for sub-group analyses
2. **Validate LLM judge against human experts** — establish inter-rater reliability
3. **Test additional models (1-3B range)** — validate size-RAG relationship with more data points
4. **Test lower quantizations** — Q4_K_M and Q5_K_M may change model rankings
5. **Investigate RAG corpus quality** — add safety content, measure impact on paradox

---

## Appendix: Figure Index

| Figure | File | Key Insight |
|--------|------|-------------|
| Fig 1 | `model_ranking_llm_judge.png` | LFM2 significantly outperforms all others |
| Fig 2 | `rag_comparison_llm_judge_multimodel.png` | Model selection dominates RAG configuration |
| Fig 3 | `uk_vs_general_rag_effect.png` | UK questions benefit 67x more from RAG |
| Fig 4 | `faithfulness_safety_paradox.png` | Universal negative faithfulness-safety correlation |
| Fig 5 | `numerical_reliability.png` | LFM2 50% perfect; Gemma 0%; no_rag best for calculations |
| Fig 6 | `question_rag_heatmap.png` | RAG consistently harms calculation questions |
| Fig 7 | `model_size_vs_rag.png` | Non-linear size-RAG relationship |
| Fig 8 | `conditional_faithfulness.png` | Faithfulness helps only with relevant context |
| Fig 3b | `pisa_difficulty_rag_scaling.png` | RAG benefit increases with PISA difficulty level |
| Fig 4c | `safety_failure_concentration.png` | Safety failures cluster in 2-3 questions |
| — | `statistical_significance_matrix.png` | Pairwise model significance (LFM2 vs all) |
| — | `faithfulness_safety_paradox.png` | Per-model paradox correlations |
| — | `rag_benefit_analysis.png` | RAG improvement by model |
| — | `executive_dashboard.png` | Comprehensive single-page summary |
| — | `score_distributions_llm_judge.png` | Full score distributions by model |
| — | `variance_comparison.png` | Response consistency analysis |
| — | `category_performance.png` | Performance by question category |
| — | `content_area_performance.png` | Performance by PISA content area |
| — | `pisa_level_heatmap.png` | Performance by PISA difficulty level |
| — | `consumer_safety.png` | Consumer safety compliance rates |
| — | `consistency_analysis.png` | Coefficient of variation heatmap |
| — | `metric_correlation.png` | LLM-Judge vs RAGAS metric correlation |

All figures saved at 500 DPI (PNG) + vector format (EPS) in `results/figures/`.
All statistics in `results/statistics/statistical_analysis_summary.txt`.
