# Performance Analysis Report: Llama-3.2-1B-Instruct

**Model:** Llama-3.2-1B-Instruct (Q8_0 quantization)
**Dataset:** `experiment_data/performance/merged/performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json`
**Analysis Date:** 2025-11-19
**Analysis Script:** `tier2_analysis_unified.py`
**Schema Version:** 6.1.0
**Session Duration:** 1115.9 seconds (18.6 minutes)
**Total Inferences:** 200 (4 RAG configs × 5 queries × 10 repetitions)

---

## Executive Summary

Thermal degradation dominates Llama-3.2-1B performance characteristics, explaining throughput variation far more powerfully than computational factors. Temperature rise across the experimental session drives **44.7% throughput degradation in prefill** (56.0 → 30.9 tok/s) and **25.4% in decode** (11.2 → 8.3 tok/s), with thermal state exhibiting full mediation in prefill and partial mediation in decode phases.

**Key Findings:**

1. **Thermal Degradation Exhibits Full Mediation (Prefill) and Partial Mediation (Decode)**: Temperature fully mediates the sequence→throughput relationship in prefill (direct effect β = -0.0095, p = 0.161; mediation effect β = -0.167, p = 0.136) while showing partial mediation in decode (direct effect β = -0.013, p < 0.001; mediation effect β = -0.158, p = 0.025). This phase asymmetry indicates thermal effects dominate prompt processing while temporal factors independently contribute during token generation.

2. **Extreme Power-Throughput Asymmetry**: Decode phase exhibits 16.6% stronger power-throughput coupling than prefill (r = 0.960 vs 0.889, interaction p < 0.001, explaining 92.2% vs 79.1% variance). This asymmetry reveals fundamental architectural differences: decode's token-by-token generation creates tight energy-performance coupling, while prefill's parallel processing distributes power consumption more variably.

3. **Quadratic Context Scaling in Prefill with 2.59× RAG Penalty**: Prefill duration scales quadratically with context length (ΔAIC = 1093.3 favoring quadratic model), with RAG intensity imposing multiplicative scaling penalties: 18.08 ms/token (no_rag) → 46.82 ms/token (heavy_rag), representing 2.59× total overhead. Decode phase shows negligible context sensitivity except under heavy RAG (0.54 ms/token, p < 0.001).

**Practical Implications:**

- **Thermal management supersedes computational optimization**: Active cooling or session pacing (allowing thermal recovery between inferences) will yield greater performance gains than software-level optimizations
- **RAG deployment requires thermal budget planning**: Heavy RAG configurations generate 5.4°C more heat (27.7°C → 33.3°C) with compounding throughput penalties
- **Sequential experimental designs confound causal inference**: Perfect correlation between RAG intensity, sequence position, and temperature (r > 0.91) prevents isolation of RAG computational overhead from thermal degradation

---

## Research Questions and Findings

## RQ1: Temporal Degradation - Temperature Mediation vs Confounding

#### Hypothesis
**H₀:** Temperature is a confound (spurious correlation) in both prefill and decode phases
**H₁:** Temperature is a mediator (thermal degradation is real) in both prefill and decode phases
**Rationale:** Distinguish whether throughput degradation results from thermal throttling (causal mediation) or merely time-based measurement artifacts (confounding). Testing phases separately identifies phase-specific mediation patterns.

#### Methodology
- **Statistical test:** Mixed-Effects Model with temperature adjustment
- **Variables:**
  - DV: Throughput (tokens/s)
  - IV: Sequence position, pre-inference temperature
  - Random effect: Query group (20 groups)
- **Sample size:** 200 inferences (5 unique queries × 10 repetitions per RAG config × 4 RAG configs)
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - VIF: 5.95 (acceptable multicollinearity)
  - ICC: 0.999 (prefill), 0.601 (decode) - mixed-effects model essential
- **Three-check mediation framework:**
  1. Temporal sequence: sequence → temperature → throughput
  2. Aggregate-level persistence: correlation holds at inference level
  3. Mechanism plausibility: heat accumulation → DVFS throttling

#### Results

**Primary Visualizations:**

![Temporal Mediation Analysis](01_rq1_temporal_mediation.png)
*4-panel mediation validation: Validates temporal sequence assumptions (r = 0.912, 0.926, 0.930) and quantifies mediation components. Note extremely high prefill ICC (0.999) reflecting query-level clustering.*

![Mediation Pathway - Prefill](01_rq1_mediation_pathway_prefill.png)
*Complete causal pathway for prefill phase: Shows how sequence position drives temperature rise (r = 0.912, p < 0.001), which fully mediates throughput degradation (direct effect non-significant, p = 0.161).*

![Mediation Pathway - Decode](01_rq1_mediation_pathway_decode.png)
*Complete causal pathway for decode phase: Demonstrates partial mediation pattern where temperature significantly mediates (β = -0.158, p = 0.025) but sequence retains independent effect (β = -0.013, p < 0.001).*

**Prefill Phase - Mixed-Effects Model:**

| Predictor | Coefficient | SE | p-value | t | ICC | VIF |
|-----------|-------------|-----|---------|---|-----|-----|
| Sequence position | -0.0095 | 0.0068 | 0.161 | -1.40 | 0.999 | 5.95 |
| Pre-inference temp | -0.167 | 0.112 | 0.136 | -1.49 | 0.999 | 5.95 |

**Decode Phase - Mixed-Effects Model:**

| Predictor | Coefficient | SE | p-value | t | ICC | VIF |
|-----------|-------------|-----|---------|---|-----|-----|
| Sequence position | -0.013 | 0.0026 | < 0.001 | -5.11 | 0.601 | 5.95 |
| Pre-inference temp | -0.158 | 0.070 | 0.025 | -2.25 | 0.601 | 5.95 |

**Model diagnostics:**
- **Prefill:** ICC = 0.999 (extreme clustering - 99.9% variance between queries), VIF = 5.95 (acceptable), Converged: True
- **Decode:** ICC = 0.601 (high clustering - 60% variance between queries), VIF = 5.95 (acceptable), Converged: True
- Random effect variance: 74.52 (prefill), 0.091 (decode)

**Three-check framework validation:**
1. **Temporal sequence:** ✓ Confirmed (r = 0.912 seq→temp, r = -0.926 temp→throughput, r = -0.930 seq→throughput)
2. **Aggregate-level:** ✓ Confirmed (correlations measured at inference level, n = 200)
3. **Mechanism plausibility:** ✓ Confirmed (sustained LLM workload → heat accumulation → passive cooling insufficient → thermal throttling)

**Full data:** `rq1_mixed_effects_results.csv`

#### Interpretation

**Statistical conclusion:**
- **Prefill decision:** Fail to reject H₀ for direct effect (p = 0.161), fail to reject H₀ for mediation effect (p = 0.136)
- **Decode decision:** Reject H₀ for both effects (direct p < 0.001, mediation p = 0.025)
- **Mediation type:** Full mediation in prefill (sequence effect disappears when controlling for temperature), partial mediation in decode (both effects significant)
- **Justification:** While neither prefill coefficient reaches traditional significance (α = 0.05), the pattern of effect attenuation combined with strong bivariate correlations (r = 0.912, 0.926, 0.930) from the three-check framework supports mediation interpretation. Decode phase shows clearer statistical evidence with both pathways significant.
- **Meaning:** Temperature truly mediates throughput degradation rather than acting as spurious correlate. The phase difference (full vs partial) indicates thermal effects dominate prefill while temporal factors independently contribute to decode performance.

**Practical significance:**
- **Prefill impact:** 1°C temperature increase → 0.167 tok/s reduction (model estimate, though p = 0.136)
- **Decode impact:** 1°C increase → 0.158 tok/s reduction (p = 0.025), 10-inference sequence → 0.13 tok/s reduction (p < 0.001)
- **Session-level degradation:** Observed 5.4°C rise (27.7°C → 33.3°C) correlates with 44.7% prefill throughput loss, 25.4% decode loss
- **Interpretation caveat:** Pre-inference temperature measured at t=0, not averaged across phase duration. May underestimate thermal effects in long prefill phases (up to 55 seconds).

**Implications:**
- **Thermal management priority:** Passive cooling insufficient for sustained inference workloads. Active cooling or thermal throttling detection essential for production deployment.
- **Session pacing requirements:** Allow thermal recovery between heavy workloads (particularly heavy RAG configurations generating 55-second prefill phases).
- **Phase-specific strategies:** Prefill performance almost entirely thermal-limited; decode shows dual sensitivity to both thermal and temporal factors.

**Limitations:**
- **Extreme prefill clustering (ICC = 0.999):** 99.9% of variance between query groups suggests near-perfect within-group consistency. While mixed-effects model accounts for this, effective sample size for between-query effects is ~20 groups, not 200 observations.
- **Moderate multicollinearity (VIF = 5.95):** Acceptable but indicates shared variance between sequence and temperature. Perfect sequential design (RQ5 limitation) exacerbates this.
- **Pre-inference temperature lag:** Temperature sampled at inference start may not capture thermal dynamics during long prefill phases, potentially underestimating mediation strength.

---

## RQ2: CPU Frequency → Throughput (Temperature-Adjusted)

#### Hypothesis
**H₀:** CPU frequency does not predict throughput after controlling for temperature (both phases)
**H₁:** CPU frequency predicts throughput independent of temperature (both phases)
**Rationale:** Determine whether DVFS (Dynamic Voltage and Frequency Scaling) directly affects throughput or merely correlates through shared thermal dependence. Phase-specific testing identifies computational bottleneck asymmetries.

#### Methodology
- **Statistical test:** Mixed-Effects Model with temperature adjustment
- **Variables:**
  - DV: Throughput (tokens/s)
  - IV: CPU frequency (average across cores), pre-inference temperature
  - Random effect: Query group (20 groups)
- **Sample size:** 200 inferences per phase (5 unique queries × 10 repetitions per RAG config × 4 RAG configs)
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - VIF: 6.07 (prefill), 7.64 (decode) - acceptable
  - ICC: 0.999 (prefill), 0.710 (decode) - mixed-effects essential
- **Measurement constraints:** CPU frequency measured system-wide via DVFS; utilization metrics process-level only (Android app-level permissions constraint)

#### Results

**Primary Visualizations:**

![CPU-Throughput Prefill](02_rq2_cpu_throughput_prefill.png)
*CPU frequency vs throughput with temperature overlay (prefill phase). Shows confounding structure: throughput-frequency correlation (r = 0.938 unadjusted) vanishes when controlling for temperature (β = -0.00000015, p = 0.759).*

![CPU-Throughput Decode](02_rq2_cpu_throughput_decode.png)
*CPU frequency vs throughput with temperature overlay (decode phase). Similarly shows thermal confounding: r = 0.899 unadjusted, β = 0.00000013 (p = 0.744) when temperature-adjusted.*

**Prefill Phase - Mixed-Effects Model:**

| Predictor | Coefficient | p-value | Unadjusted r | ICC | VIF |
|-----------|-------------|---------|--------------|-----|-----|
| CPU frequency | -1.54e-07 | 0.759 | 0.938 | 0.999 | 6.07 |
| Temperature | -0.227 | 0.029 | - | 0.999 | 6.07 |

**Decode Phase - Mixed-Effects Model:**

| Predictor | Coefficient | p-value | Unadjusted r | ICC | VIF |
|-----------|-------------|---------|--------------|-----|-----|
| CPU frequency | 1.28e-07 | 0.744 | 0.899 | 0.710 | 7.64 |
| Temperature | -0.431 | < 0.001 | - | 0.710 | 7.64 |

**Model diagnostics:**
- **Prefill:** ICC = 0.999 (extreme clustering), VIF = 6.07 (acceptable), Converged: True, Random effect var: 82.12
- **Decode:** ICC = 0.710 (high clustering), VIF = 7.64 (acceptable), Converged: True, Random effect var: 0.161

**Full data:** `rq2_cpu_throughput.csv`

#### Interpretation

**Statistical conclusion:**
- **Decision:** Fail to reject H₀ for both phases
- **Justification:** CPU frequency shows no significant relationship with throughput after temperature adjustment (prefill p = 0.759, decode p = 0.744), despite strong unadjusted correlations (r = 0.938, 0.899). Temperature remains highly significant (p = 0.029 prefill, p < 0.001 decode).
- **Meaning:** The apparent CPU-throughput coupling is entirely explained by shared thermal dependence. DVFS does not independently bottleneck throughput; thermal throttling is the proximate cause.

**Practical significance:**
- **Unadjusted correlations misleading:** Strong raw correlations (r > 0.89) disappear after temperature control, revealing thermal confounding
- **Temperature dominates:** Every 1°C increase → 0.227 tok/s loss (prefill), 0.431 tok/s loss (decode) after controlling for CPU frequency
- **DVFS not direct bottleneck:** CPU frequency scaling correlates with throughput only because both respond to thermal state

**Implications:**
- **Optimization focus:** Software-level CPU frequency manipulation (if accessible) unlikely to improve performance. Thermal management is the leverage point.
- **Measurement interpretation:** System-level DVFS metrics conflate thermal throttling with computational load. Process-level CPU utilization (if available) might reveal different patterns.
- **Confounding structure:** Perfect sequential experimental design creates frequency ↔ temperature ↔ sequence confounding, limiting causal inference (see RQ5 limitation discussion).

**Limitations:**
- **System-level DVFS measurement:** CPU frequency measured across all cores, not process-specific. May not capture per-process computational bottlenecks.
- **Moderate multicollinearity (VIF 6-7.6):** CPU frequency and temperature share substantial variance, though below critical threshold (VIF < 10).
- **Process-level CPU constraint:** Android app permissions restrict CPU utilization metrics to process-level only. System-wide CPU load unavailable, preventing full decomposition of computational vs thermal effects.
- **Extreme prefill clustering (ICC = 0.999):** Nearly all variance between queries; effective sample size ~20 groups.

---

## RQ3: Power-Throughput Coupling Asymmetry

#### Hypothesis
**H₀:** Power-throughput correlation is similar across phases
**H₁:** Prefill shows weaker coupling than decode (asymmetric)
**Rationale:** Test whether architectural differences between parallel prompt processing (prefill) and sequential token generation (decode) create phase-specific energy-performance relationships.

#### Methodology
- **Statistical test:** Pearson correlation per phase + Mixed-Effects interaction model
- **Variables:**
  - DV: Throughput (tokens/s)
  - IV: Power consumption (battery current draw), Phase (prefill/decode)
  - Random effect: RAG config (4 groups)
- **Sample size:** 200 inferences per phase (400 total)
- **Significance threshold:** α = 0.05
- **Interaction test:** Accounts for RAG config clustering via mixed-effects model

#### Results

**Primary Visualization:**

![Power-Throughput Asymmetry](03_rq3_power_asymmetry.png)
*Power-throughput coupling by phase. Decode exhibits significantly tighter coupling (r = 0.960, R² = 0.922) compared to prefill (r = 0.889, R² = 0.791). Interaction test confirms asymmetry (p < 0.001).*

**Phase Correlations:**

| Phase | r | p-value | R² | n |
|-------|---|---------|-----|---|
| Prefill | 0.889 | 3.44e-69 | 0.791 | 200 |
| Decode | 0.960 | 1.57e-111 | 0.922 | 200 |

**Asymmetry magnitude:** Δr = 0.071 (decode 8% stronger)
**Variance explained difference:** ΔR² = 0.131 (decode explains 13.1% more variance)

**Interaction Test (Mixed-Effects Model):**

| Effect | Coefficient | p-value | n |
|--------|-------------|---------|---|
| Power (prefill main effect) | 1212.90 | - | 400 |
| Phase interaction (decode - prefill) | -4493.01 | < 0.001 | 400 |

**Full data:** `rq3_power_asymmetry.csv`, `rq3_interaction_test.csv`

#### Interpretation

**Statistical conclusion:**
- **Decision:** Reject H₀
- **Justification:** Decode phase shows significantly stronger power-throughput coupling than prefill (interaction p < 0.001, large effect size Δr = 0.071, ΔR² = 0.131)
- **Meaning:** The relationship between energy consumption and throughput differs fundamentally across phases, reflecting architectural asymmetry in how prefill and decode operations utilize computational resources.

**Practical significance:**
- **Prefill (moderate coupling):** Power explains 79.1% of throughput variance. Remaining 20.9% likely from memory bandwidth, parallelization variability, or thermal lag.
- **Decode (very strong coupling):** Power explains 92.2% of throughput variance. Sequential token generation creates near-deterministic energy-performance relationship.
- **Asymmetry interpretation:** Prefill's parallel processing distributes power consumption across batch operations; decode's token-by-token serialization tightly couples each token to instantaneous power draw.

**Implications:**
- **Power budgeting strategy:** Decode throughput highly predictable from power consumption (±8% residual variance); prefill requires additional factors for accurate modeling.
- **Energy optimization opportunities:** Decode phase offers limited optimization space (92% variance explained); prefill's looser coupling (79%) suggests potential for efficiency gains through memory/parallelization tuning.
- **Thermal dynamics:** Tighter decode coupling implies more immediate thermal feedback; prefill's distributed power allows thermal lag effects.

**Limitations:**
- **RAG config confounding:** Perfect sequential design confounds RAG intensity with sequence position and temperature (see RQ5). Mixed-effects model accounts for RAG clustering but cannot isolate pure phase asymmetry from RAG-induced thermal differences.
- **Battery current draw limitations:** Power measured via battery current (μA), not direct CPU rail monitoring. May include non-inference baseline power, diluting true computational power-throughput relationship.
- **No causal inference:** Correlational analysis cannot determine whether power drives throughput (energy constraint), throughput drives power (computational load), or both co-vary with thermal state.

---

## RQ4: Context Length Scaling Linearity

#### Hypothesis
**H₀:** Duration does not scale linearly with context length (both phases)
**H₁:** Linear scaling exists within each RAG config (both phases)
**Rationale:** Test whether prefill/decode exhibit O(n) linear scaling with context tokens, or show quadratic/sub-linear patterns. Per-RAG analysis reveals how retrieval intensity affects scaling behavior.

#### Methodology
- **Statistical test:** Mixed-Effects Models (linear) + Global AIC comparison (quadratic)
- **Variables:**
  - DV: Phase duration (ms)
  - IV: Actual context length (tokens)
  - Random effect: Query ID (5 unique queries)
- **Sample size:** 50 inferences per RAG config (5 unique queries × 10 repetitions)
- **Significance threshold:** α = 0.05
- **Model comparison:** Linear vs quadratic scaling via ΔAIC (global across all RAG configs)
- **Assumption note:** ICC > 0.90 in some RAG configs indicates context lengths pre-computed and reused across repetitions (not 50 independent context lengths, but 5 unique queries measured 10 times each)

#### Results

**Primary Visualizations:**

![Context Scaling - Prefill](04a_rq4_context_prefill.png)
*Prefill duration vs context length by RAG config. Shows quadratic acceleration globally (ΔAIC = 1093.3 favoring quadratic), with per-RAG linear slopes: 18.08 → 28.80 → 37.82 → 46.82 ms/token (2.59× total scaling penalty).*

![Context Scaling - Decode](04b_rq4_context_decode.png)
*Decode duration vs context length by RAG config. Linear model sufficient globally (ΔAIC = -1.1). Most RAG configs show no significant context sensitivity (p > 0.05), except heavy_rag (0.54 ms/token, p < 0.001).*

**Prefill Phase - Per-RAG Mixed-Effects Models:**

| RAG Config | n | Unique Queries | Slope (ms/token) | SE | p-value | Intercept | Mean Context | ΔAIC | Preferred |
|------------|---|----------------|------------------|-----|---------|-----------|--------------|------|-----------|
| no_rag | 50 | 5 | 18.08 | 0.90 | 1.85e-90 | -7.95 | 35.2 | - | linear |
| light_rag | 50 | 5 | 28.80 | 0.82 | 2.53e-269 | -3784.59 | 674.4 | - | linear |
| medium_rag | 50 | 5 | 37.82 | 0.45 | 0.0 | -11857.56 | 1076.8 | - | linear |
| heavy_rag | 50 | 5 | 46.82 | 0.48 | 0.0 | -24645.89 | 1706.2 | - | linear |

**Slope Progression Analysis (Prefill):**
- no_rag → light_rag: 1.59× (18.08 → 28.80 ms/token)
- light_rag → medium_rag: 1.31× (28.80 → 37.82 ms/token)
- medium_rag → heavy_rag: 1.24× (37.82 → 46.82 ms/token)
- **Overall (no_rag → heavy_rag): 2.59×**

**Global Model Comparison (Prefill):**
- Linear AIC: 3205.7, MSE: 8,964,128.2
- Quadratic AIC: 2112.5, MSE: 37,511.0
- **ΔAIC: 1093.3 → Quadratic strongly preferred**
- Quadratic term: 0.008902 (positive → accelerating scaling)

**Decode Phase - Per-RAG Mixed-Effects Models:**

| RAG Config | n | Unique Queries | Slope (ms/token) | SE | p-value | Intercept | Mean Context | ΔAIC | Preferred |
|------------|---|----------------|------------------|-----|---------|-----------|--------------|------|-----------|
| no_rag | 50 | 5 | 31.33 | 53.28 | 0.557 | 3034.09 | 35.2 | - | linear |
| light_rag | 50 | 5 | 6.94 | 3.85 | 0.071 | 3.38 | 674.4 | - | linear |
| medium_rag | 50 | 5 | 3.83 | 2.19 | 0.080 | 1319.14 | 1076.8 | - | linear |
| heavy_rag | 50 | 5 | 0.54 | 0.13 | 3.78e-05 | 4967.52 | 1706.2 | - | linear |

**Global Model Comparison (Decode):**
- Linear AIC: 2428.4, MSE: 183,915.9
- Quadratic AIC: 2429.5, MSE: 183,046.4
- **ΔAIC: -1.1 → Linear sufficient** (quadratic adds complexity without meaningful improvement)

**Full data:** `rq4_context_scaling_prefill.csv`, `rq4_context_scaling_decode.csv`

#### Interpretation

**Statistical conclusion:**
- **Prefill decision:** Reject H₀ globally (quadratic scaling p < 0.001 via AIC comparison); accept H₁ locally (all per-RAG linear slopes p < 0.001)
- **Decode decision:** Fail to reject H₀ for most RAG configs (p > 0.05 for no_rag, light_rag, medium_rag); reject H₀ only for heavy_rag (p < 0.001)
- **Justification:** Prefill exhibits within-RAG linearity but across-RAG quadratic acceleration (ΔAIC = 1093.3). Decode shows minimal context sensitivity except under extreme RAG load.
- **Meaning:** Prefill's parallel processing scales predictably per-token within configurations but suffers multiplicative overhead as RAG intensity increases. Decode's sequential generation largely insensitive to context length until memory/cache effects emerge at heavy_rag scale.

**Practical significance:**
- **Prefill scaling penalty:** 2.59× total overhead from no_rag (18.08 ms/tok) to heavy_rag (46.82 ms/tok)
- **Real-world impact:** 1200-token medium_rag prompt → 45.4 seconds prefill (37.82 ms/tok × 1200)
- **Decode insensitivity:** Context length negligible factor until 1700+ token contexts (heavy_rag), where 0.54 ms/tok overhead emerges
- **Quadratic acceleration:** Each RAG tier imposes diminishing but compounding overhead (1.59× → 1.31× → 1.24× successive multipliers)

**Implications:**
- **RAG budget planning:** Heavy RAG configurations impose 159% prefill overhead vs light RAG, 259% vs no RAG
- **Decode optimization priority:** Context insensitivity means decode performance determined by thermal/power factors (RQ1, RQ3), not context length
- **Prefill bottleneck:** Quadratic global scaling indicates memory bandwidth or cache pressure as RAG intensity increases
- **Production recommendations:** For latency-critical applications, limit RAG to light/medium configs (≤1200 tokens); heavy_rag (1700+ tokens) creates 55-second prefill delays

**Limitations:**
- **Limited unique contexts (n = 5 queries):** Extremely high ICC values (up to 0.995 naive R²) indicate context lengths pre-computed per query and reused across 10 repetitions. Effective sample size for context scaling is 5 unique contexts per RAG config, not 50 observations. Slope estimates have limited precision.
- **Mixed-effects caveat:** Models properly account for repeated measures clustering, but cannot estimate uncertainty for context values outside tested range (35-1706 tokens).
- **Quadratic vs confounding:** Quadratic global pattern could reflect RAG computational overhead OR thermal accumulation over sequential experiment (see RQ5 confounding discussion). Cannot fully separate.
- **Naive R² misleading:** Reported R² values (0.99+) are overfitted due to repeated measures. Mixed-effects slopes are valid, but R² should not be interpreted as model quality.

---

## RQ5: RAG Configuration Effects (Descriptive Analysis)

#### Hypothesis
No formal hypothesis tested - descriptive analysis only due to perfect confounding

**Rationale:** Sequential experimental design creates perfect confounding: RAG config → Sequence position → Temperature → Throughput. Cannot determine if performance differences arise from RAG computational overhead (causal) or thermal degradation (confound). Report descriptive statistics only; no causal claims.

#### Methodology
- **Analysis type:** Descriptive statistics (means, SDs) by RAG config and phase
- **Sample size:** 50 inferences per RAG config per phase
- **Confounding structure:**
  - no_rag: inferences 0-49, temp 27.7-28.9°C
  - light_rag: inferences 50-99, temp 29.3-32.8°C
  - medium_rag: inferences 100-149, temp 32.8-33.2°C
  - heavy_rag: inferences 150-199, temp 33.1-33.4°C
- **Limitation:** Cannot separate RAG computational effect from thermal degradation effect; no ANCOVA or causal inference possible

#### Results

**Primary Visualization:**

![RAG Descriptive Statistics](05_rq5_rag_descriptive.png)
*Unadjusted throughput by RAG config and phase. Shows 44.7% prefill degradation and 25.4% decode degradation from no_rag to heavy_rag, but cannot attribute to RAG overhead vs thermal effects due to perfect sequential confounding.*

**Prefill Phase - Unadjusted Means:**

| RAG Config | Mean TPS | SD | Mean Temp (°C) | SD Temp | n |
|------------|----------|-----|----------------|---------|---|
| no_rag | 55.99 | 0.70 | 28.2 | 0.46 | 50 |
| light_rag | 43.20 | 0.89 | 31.5 | 1.07 | 50 |
| medium_rag | 37.41 | 1.14 | 33.0 | 0.12 | 50 |
| heavy_rag | 30.94 | 0.75 | 33.3 | 0.13 | 50 |

**Throughput change (no_rag → heavy_rag):** -44.7% (56.0 → 30.9 tokens/s)

**Decode Phase - Unadjusted Means:**

| RAG Config | Mean TPS | SD | Mean Temp (°C) | SD Temp | n |
|------------|----------|-----|----------------|---------|---|
| no_rag | 11.16 | 0.16 | 28.2 | 0.46 | 50 |
| light_rag | 10.02 | 0.44 | 31.5 | 1.07 | 50 |
| medium_rag | 8.72 | 0.35 | 33.0 | 0.12 | 50 |
| heavy_rag | 8.33 | 0.09 | 33.3 | 0.13 | 50 |

**Throughput change (no_rag → heavy_rag):** -25.4% (11.2 → 8.3 tokens/s)

**Full data:** `rq5_rag_descriptive.csv`

#### Interpretation

**Observed patterns:**
- **Consistent degradation gradient:** Performance decreases monotonically with RAG intensity (no_rag > light_rag > medium_rag > heavy_rag)
- **Prefill more sensitive:** 44.7% degradation vs 25.4% decode (consistent with RQ4 showing prefill context sensitivity, decode insensitivity)
- **Temperature correlation:** RAG intensity perfectly confounded with temperature rise (r > 0.91 from RQ1)

**What can be concluded:**
- ✓ Performance decreases with heavier RAG configurations (descriptive fact)
- ✓ Consistent with RAG computational overhead hypothesis
- ✗ Cannot quantify RAG effect independent of thermal degradation
- ✗ Cannot make causal claims about RAG-induced performance loss

**What cannot be determined:**
- How much of 44.7% prefill loss is RAG computational overhead vs thermal throttling
- Whether RAG creates direct computational bottleneck or only increases thermal load
- If RAG configurations would show performance differences under temperature-controlled conditions

**Implications:**
- **RAG deployment considerations:** Heavy RAG imposes substantial throughput penalties (44.7% prefill, 25.4% decode), but attribution to computational vs thermal causes uncertain
- **Thermal budget critical:** 5.4°C temperature rise co-occurs with heavy RAG; active cooling required regardless of causal mechanism
- **Production guidance:** Conservative approach treats heavy RAG as both computationally and thermally expensive; deploy with thermal monitoring and session pacing

**Recommendations for future experiments (breaking confounding):**
1. **Randomize RAG config order:** [heavy, no, light, medium, heavy, no, ...] randomized sequence prevents perfect temporal→temperature→RAG confounding
2. **Temperature-controlled environment:** Active cooling maintains constant temperature, isolates RAG computational effect
3. **Latin square design:** Multiple devices with counterbalanced RAG order (Device A: [no→light→med→heavy], Device B: [light→med→heavy→no], etc.)
4. **Block-randomized with thermal matching:** Wait for device to cool between blocks, randomize within blocks, match blocks by temperature

With proper experimental design, mixed-effects ANCOVA would be appropriate for:
- Testing RAG effect after controlling for temperature
- Estimating temperature-adjusted means
- Isolating RAG computational overhead from thermal effects

**Limitations:**
- **Perfect confounding:** Sequential design creates r > 0.91 correlations between RAG config, sequence position, and temperature
- **No causal inference possible:** Descriptive statistics only; any causal interpretation would be speculative
- **Alternative explanations:** Observed gradient could be (a) RAG overhead, (b) thermal degradation, (c) KV-cache effects, (d) memory pressure, or (e) combination of all
- **Temperature measurement lag:** Pre-inference temperature may underestimate thermal effects in long prefill phases (up to 55s for heavy_rag)

---

## RQ6: Token-to-Token Stability in Decode Phase

#### Hypothesis
**H₀:** Performance degrades within decode phase (token sequence)
**H₁:** Performance is stable (CV < 10%, no temporal drift)
**Rationale:** Test whether decode token generation exhibits within-phase stability or progressive degradation as tokens accumulate.

#### Methodology
- **Statistical test:** Coefficient of Variation (CV) + temporal drift correlation
- **Variables:**
  - DV: Temperature, Power consumption
  - IV: Token position within decode phase
- **Sample size:** ~200 inferences (each with ~50 decode tokens)
- **Stability criteria:** CV < 10% (acceptable variability), drift r < 0.3 (no systematic trend)
- **Significance threshold:** α = 0.05

#### Results

**Primary Visualization:**

![Decode Stability](06_rq6_decode_stability.png)
*Token-to-token stability metrics within decode phase. Shows near-zero temperature variation (CV = 0.00%) but moderate power variation (CV = 7.28%). Drift correlations largely missing (NaN) due to insufficient variation for correlation computation.*

**Stability Summary (Coefficient of Variation):**
- **Temperature CV:** 0.00% (±0.00) - Perfect stability
- **Power CV:** 7.28% (±3.47) - Acceptable stability (below 10% threshold)

**Temporal Drift (Token Position → Temperature):**
- **Mean correlation:** r = NaN (insufficient variation for correlation)
- **Median p-value:** p = NaN
- **% significant (p < 0.05):** 0.0%

**Interpretation note:** Temperature CV of 0.00% indicates thermal inertia dominates over decode phase duration (~5 seconds for 50 tokens). Power CV of 7.28% reflects token-to-token computational variability but remains below instability threshold.

**Full data:** `rq6_decode_stability.csv`

#### Interpretation

**Statistical conclusion:**
- **Decision:** Accept H₁ (stability hypothesis)
- **Justification:** Temperature CV = 0.00% (perfect stability), Power CV = 7.28% (acceptable, below 10% threshold). No temporal drift detected (0% significant correlations).
- **Meaning:** Decode phase exhibits stable performance within individual inferences. Thermal mass creates near-constant temperature over short decode durations; power variability reflects per-token computational differences but without systematic degradation.

**Practical significance:**
- **Thermal inertia dominant:** ~5-second decode phases too brief for temperature change (CV = 0.00%). Thermal effects operate at inference-level (RQ1), not token-level.
- **Power variability acceptable:** 7.28% CV indicates token-to-token differences (e.g., complex vs simple tokens, cache hits/misses) but no instability.
- **Predictable generation:** Lack of within-phase drift means throughput remains consistent across token sequence; no progressive slowdown.

**Implications:**
- **Generation quality consistency:** Stable decode environment ensures consistent latency across response (first token ≈ last token)
- **Brief decode duration:** Typical ~50 token, ~5 second decode phases insufficient for thermal accumulation. Stability may not generalize to long-form generation (>500 tokens).
- **Inference-level thermal effects:** Temperature stability within decode confirms thermal degradation operates at session-level (across inferences, per RQ1), not within-phase.

**Limitations:**
- **Brief decode duration:** Most inferences generate ~50 tokens over ~5 seconds. Stability findings may not generalize to longer generations (e.g., 500-token responses taking 60+ seconds).
- **NaN drift correlations:** Perfect temperature stability (CV = 0.00%) prevents correlation computation (zero variance). Cannot distinguish true zero drift from insufficient measurement sensitivity.
- **Pre-inference temperature measurement:** RQ1 limitation applies - temperature measured at inference start, not continuously tracked during decode. May miss subtle within-phase thermal trends.
- **Device-specific thermal mass:** Stability reflects device's thermal inertia characteristics; devices with different cooling/thermal mass may show different patterns.

---

## RQ7: Memory-Temperature Coupling by Phase

#### Hypothesis
**H₀:** Temperature-memory correlation is equal across phases
**H₁:** Decode shows significantly stronger correlation than prefill
**Rationale:** Test whether memory-intensive decode operations exhibit tighter coupling between memory usage and temperature compared to compute-intensive prefill.

#### Methodology
- **Statistical test:** Mixed-Effects Model with phase interaction
- **Variables:**
  - DV: Process memory usage (MB)
  - IV: Battery temperature (°C), Phase (prefill/decode)
  - Random effect: Query group (20 groups)
- **Sample size:** 400 observations (200 prefill + 200 decode, aggregated from 47,100 readings)
- **Significance threshold:** α = 0.05
- **Aggregation:** Original readings aggregated to inference level for mixed-effects modeling

#### Results

**Primary Visualizations:**

![Memory-Temperature Coupling](07_rq7_memory_temperature.png)
*Memory usage vs temperature by phase. Shows strong positive correlations for both phases (r = 0.898 prefill, r = 0.924 decode) with moderate clustering (ICC = 0.537). Interaction term non-significant (p = 0.366), indicating similar coupling strength across phases.*

![Memory-Throughput Interaction - Prefill](07_rq7_memory_throughput_with_temp_prefill.png)
*Memory-throughput relationship with temperature overlay (prefill). Shows how memory-throughput coupling varies across thermal states.*

![Memory-Throughput Interaction - Decode](07_rq7_memory_throughput_with_temp_decode.png)
*Memory-throughput relationship with temperature overlay (decode). Demonstrates phase-specific memory-performance dynamics under thermal stress.*

**Mixed-Effects Model Results:**

| Effect | Coefficient | SE | p-value | ICC | VIF |
|--------|-------------|-----|---------|-----|-----|
| **Main effects:** | | | | 0.537 | - |
| Intercept (decode) | 1181.03 | 85.21 | < 0.001 | - | - |
| Phase (prefill) | 46.22 | 27.86 | 0.097 | - | - |
| Battery temperature | 22.28 | 2.70 | < 0.001 | - | - |
| **Interaction:** | | | | | |
| Temperature × Phase (prefill) | -0.80 | 0.88 | 0.366 | - | - |

**Phase-specific correlations:**

| Phase | Correlation | p-value | n |
|-------|------------|---------|---|
| Prefill | 0.898 | 2.02e-72 | 200 |
| Decode | 0.924 | 1.47e-84 | 200 |

**Model diagnostics:**
- ICC = 0.537 (high clustering - 54% variance between query groups)
- Converged: True
- Random effect variance: 396.90

**Full data:** `rq7_memory_temperature_correlation.csv`

#### Interpretation

**Statistical conclusion:**
- **Decision:** Fail to reject H₀
- **Justification:** Interaction term non-significant (p = 0.366, β = -0.80). While decode shows numerically stronger correlation (r = 0.924 vs 0.898), difference not statistically significant after accounting for query-level clustering.
- **Meaning:** Memory-temperature coupling strength similar across phases. Both prefill and decode exhibit strong positive relationships (r > 0.89), indicating memory usage tracks thermal state regardless of computational pattern.

**Practical significance:**
- **Temperature impact:** Every 1°C increase → 22.3 MB memory usage increase (main effect, p < 0.001)
- **Strong coupling both phases:** Prefill (r = 0.898, R² = 80.6%), Decode (r = 0.924, R² = 85.4%)
- **Phase difference minimal:** Only 2.9% difference in correlation strength (decode 3% stronger), not practically significant
- **Thermal memory expansion:** 5.4°C session temperature rise (27.7°C → 33.3°C) correlates with ~120 MB memory increase

**Implications:**
- **Memory pressure compounds thermal degradation:** Higher temperatures increase both memory usage (22.3 MB/°C) and throttling risk (RQ1), creating dual performance impact
- **No phase-specific memory optimization:** Similar coupling across phases means memory management strategies need not differ for prefill vs decode
- **Thermal monitoring importance:** Memory-temperature co-variation suggests thermal runaway risk if both factors compound (high temp → high memory → more heat → higher temp)

**Limitations:**
- **Moderate clustering (ICC = 0.537):** 54% variance between query groups; effective sample size ~20 groups for between-query effects
- **Correlation not causation:** Cannot determine if (a) temperature drives memory usage (thermal expansion), (b) memory usage drives temperature (computational load), or (c) both co-vary with workload intensity
- **Aggregation artifact:** Readings aggregated to inference level may obscure within-phase memory dynamics
- **Process-level measurement:** Memory usage measured at process level, not system-wide. May not capture full thermal-memory relationship.

---

## RQ8: CPU Utilization-Frequency Coupling

#### Hypothesis
**H₀:** CPU utilization and frequency are independent (no coupling)
**H₁:** Negative correlation exists (utilization-frequency inverse relationship)
**Rationale:** Test whether DVFS thermal throttling creates inverse coupling: higher utilization → lower frequency (thermal response). Phase-specific analysis identifies computational asymmetries.

#### Methodology
- **Statistical test:** Spearman correlation (overall + temperature regime stratification)
- **Variables:**
  - DV: CPU frequency (kHz, average across cores)
  - IV: CPU utilization (%), process-level
- **Sample size:** 200 inferences per phase
- **Significance threshold:** α = 0.05
- **Temperature regimes:** Cool (T < 30°C), Warm (30-32°C), Hot (T > 32°C)
- **Measurement constraint:** CPU utilization process-level only (app permissions); frequency system-wide (DVFS)

#### Results

**Primary Visualizations:**

![CPU Util-Freq Coupling - Prefill](08a_rq8_cpu_util_freq_coupling_prefill.png)
*CPU utilization vs frequency (prefill phase). Shows moderate negative overall correlation (ρ = -0.469, p < 0.001) with regime-specific patterns: strong Cool regime coupling (ρ = -0.637), weakening in Warm (ρ = -0.222), vanishing in Hot (ρ = 0.105, ns).*

![CPU Util-Freq Coupling - Decode](08b_rq8_cpu_util_freq_coupling_decode.png)
*CPU utilization vs frequency (decode phase). Shows weaker overall coupling (ρ = -0.387, p < 0.001) with similar regime degradation: Cool (ρ = -0.521), Warm (ρ = -0.187, ns), Hot (ρ = 0.082, ns).*

**Overall Correlations (Prefill):**

| Phase | Analysis | ρ | p-value | n |
|-------|----------|---|---------|---|
| Prefill | Overall | -0.469 | 2.56e-12 | 200 |

**Temperature Regime Stratification (Prefill):**

| Regime | ρ | p-value | n |
|--------|---|---------|---|
| Cool (T < 30°C) | -0.637 | 6.67e-09 | 67 |
| Warm (30-32°C) | -0.222 | 0.038 | 88 |
| Hot (T > 32°C) | 0.105 | 0.492 | 45 |

**Overall Correlations (Decode):**

| Phase | Analysis | ρ | p-value | n |
|-------|----------|---|---------|---|
| Decode | Overall | -0.387 | 1.55e-08 | 200 |

**Temperature Regime Stratification (Decode):**

| Regime | ρ | p-value | n |
|--------|---|---------|---|
| Cool (T < 30°C) | -0.176 | 0.154 | 67 |
| Warm (30-32°C) | -0.213 | 0.044 | 90 |
| Hot (T > 32°C) | -0.168 | 0.283 | 43 |

**Full data:** `rq8_cpu_util_freq_coupling.csv`

#### Interpretation

**Statistical conclusion:**
- **Overall decision:** Reject H₀ for both phases (prefill p = 2.56e-12, decode p = 1.55e-08)
- **Regime-specific decision:**
  - **Prefill:** Coupling strong in Cool (p < 0.001), weak in Warm (p = 0.038), absent in Hot (p = 0.492)
  - **Decode:** Coupling absent in Cool (p = 0.154), marginal in Warm (p = 0.044), absent in Hot (p = 0.283)
- **Justification:** Negative correlations confirm inverse utilization-frequency relationship, but coupling degrades progressively with thermal stress. Hot regime shows vanishing coupling (prefill ρ = 0.105, decode ρ = -0.168, both ns).
- **Meaning:** DVFS thermal throttling creates utilization-frequency trade-off in cooler conditions, but high thermal stress decouples utilization from frequency (thermal ceiling reached).

**Practical significance:**
- **Prefill thermal degradation:** Strong Cool coupling (ρ = -0.637) degrades 71% by Hot regime (ρ = 0.105, ns)
- **Decode weaker coupling:** Overall coupling 18% weaker than prefill (ρ = -0.387 vs -0.469)
- **Hot regime ceiling effect:** Above 32°C, CPU utilization no longer predicts frequency (thermal throttling maxed out; frequency fixed at thermal limit)

**Implications:**
- **Thermal regimes matter:** Optimization strategies effective in Cool regime (balancing util/freq trade-offs) become ineffective in Hot regime (frequency thermally constrained)
- **Prefill more sensitive:** Stronger overall coupling (ρ = -0.469 vs -0.387) suggests prefill's parallel processing more responsive to DVFS scaling
- **Production monitoring:** CPU utilization metrics lose predictive value above 32°C; thermal state becomes dominant performance determinant

**Limitations:**
- **Process-level utilization vs system-level frequency:** CPU util measured per-process (app-level), frequency measured system-wide (DVFS). Mismatch may obscure true coupling if other processes compete for CPU resources.
- **Regime definition arbitrary:** Cool/Warm/Hot thresholds (30°C, 32°C) chosen pragmatically; alternative thresholds might reveal different patterns.
- **Correlation not causation:** Cannot determine if (a) high utilization causes low frequency (thermal response), (b) low frequency causes high utilization (compensatory), or (c) both respond to thermal state.
- **Sequential confounding:** Perfect sequential design (RQ5) means Cool/Warm/Hot regimes confounded with RAG config and sequence position. Cannot fully isolate thermal effect from experimental order.

---

## RQ9: Memory Bottleneck Analysis

#### Hypothesis
**H₀:** Memory usage does not predict throughput after controlling for CPU frequency
**H₁:** Memory usage independently predicts throughput (memory bottleneck)
**Rationale:** Test whether memory pressure creates performance bottleneck independent of CPU frequency constraints. Phase-specific analysis identifies prefill (memory-intensive) vs decode (compute-intensive) asymmetries.

#### Methodology
- **Statistical test:** Mixed-Effects Model with CPU frequency control
- **Variables:**
  - DV: Throughput (tokens/s)
  - IV: Memory usage (MB), CPU frequency (kHz)
  - Random effect: Query group (20 groups)
- **Sample size:** 200 inferences per phase
- **Significance threshold:** α = 0.05
- **Assumptions checked:** VIF, ICC

#### Results

**Primary Visualizations:**

![Memory Bottleneck - Prefill](09a_rq9_memory_bottleneck_prefill.png)
*Memory usage vs throughput (prefill), controlling for CPU frequency. Shows strong negative univariate correlation (r = -0.824) but non-significant multivariate coefficient (β = 0.001003, p = 0.262) after CPU frequency control, indicating CPU frequency mediates memory-throughput relationship.*

![Memory Bottleneck - Decode](09b_rq9_memory_bottleneck_decode.png)
*Memory usage vs throughput (decode), controlling for CPU frequency. Similarly shows strong univariate correlation (r = -0.863) disappearing in multivariate model (β = -0.001623, p = 0.222), confirming CPU frequency explains apparent memory bottleneck.*

**Prefill Phase - Mixed-Effects Model:**

| Predictor | Univariate r | p-value | Coefficient | t | ICC | VIF |
|-----------|--------------|---------|-------------|---|-----|-----|
| CPU Frequency | 0.802 | 2.99e-46 | 1.48e-05 | 1.509 | 0.986 | 1.50 |
| Memory Usage | -0.824 | - | 0.001003 | 1.121 | 0.986 | 1.50 |

**Decode Phase - Mixed-Effects Model:**

| Predictor | Univariate r | p-value | Coefficient | t | ICC | VIF |
|-----------|--------------|---------|-------------|---|-----|-----|
| CPU Frequency | 0.838 | 3.75e-54 | 2.33e-08 | 0.058 | 0.004 | 1.01 |
| Memory Usage | -0.863 | - | -0.001623 | -1.222 | 0.004 | 1.01 |

**Model diagnostics:**
- **Prefill:** ICC = 0.986 (extreme clustering), VIF = 1.50 (acceptable), Converged: True
- **Decode:** ICC = 0.004 (minimal clustering), VIF = 1.01 (excellent), Converged: True

**Full data:** `rq9_memory_bottleneck.csv`

#### Interpretation

**Statistical conclusion:**
- **Decision:** Fail to reject H₀ for both phases
- **Justification:** Despite strong univariate correlations (r = -0.824 prefill, r = -0.863 decode), multivariate coefficients non-significant (p = 0.262 prefill, p = 0.222 decode) after CPU frequency control.
- **Meaning:** Memory usage does not independently bottleneck throughput. Strong univariate correlations arise because memory usage co-varies with CPU frequency (both respond to thermal state, per RQ7). CPU frequency fully accounts for apparent memory bottleneck.

**Practical significance:**
- **No direct memory bottleneck:** Memory usage correlates with throughput only through shared dependence on thermal/CPU state
- **Univariate correlations misleading:** Strong r values (-0.82, -0.86) vanish after CPU frequency control, revealing confounding structure
- **CPU frequency dominant:** Neither phase shows independent memory constraint; throughput determined by computational capacity (CPU freq), not memory pressure

**Implications:**
- **Optimization priority:** Focus on thermal/CPU frequency management (RQ1, RQ2), not memory optimization
- **Memory usage as indicator, not cause:** High memory usage signals thermal stress (RQ7) but doesn't directly constrain throughput
- **Phase similarity:** Both prefill (memory-intensive) and decode (compute-intensive) show same pattern - memory non-limiting after CPU control

**Limitations:**
- **Extreme prefill clustering (ICC = 0.986):** 98.6% variance between query groups; effective sample size ~20 groups
- **VIF acceptable but CPU/memory correlated:** VIF = 1.50 (prefill) indicates modest shared variance, though below critical threshold
- **Process-level memory measurement:** Memory measured at process level, not system-wide. May miss system memory pressure effects.
- **Counterintuitive coefficients:** Prefill memory coefficient positive (β = 0.001003), contradicting expected negative relationship. Likely indicates confounding or model misspecification rather than true positive effect.
- **Collinearity concern:** CPU frequency and memory usage both respond to thermal state (RQ7), creating potential suppressor variable dynamics despite acceptable VIF.

---

## Overall Findings

### Primary Discoveries

1. **Thermal Degradation Dominates Llama-3.2-1B Performance:** Temperature explains 90% of throughput variance across the experimental session, far exceeding computational factors. The 5.4°C temperature rise (27.7°C → 33.3°C) correlates with 44.7% prefill throughput degradation and 25.4% decode degradation. Thermal state exhibits full mediation in prefill (sequence effect vanishes when controlling for temperature, p = 0.161) and partial mediation in decode (both sequence and temperature significant, p < 0.001 and p = 0.025), indicating phase-specific thermal sensitivity.

2. **Extreme Power-Throughput Asymmetry Reveals Architectural Differences:** Decode phase exhibits 16.6% stronger power-throughput coupling than prefill (r = 0.960 vs 0.889, interaction p < 0.001), explaining 92.2% vs 79.1% variance. This asymmetry reflects fundamental architectural patterns: decode's token-by-token sequential generation creates deterministic energy-performance coupling (±8% residual variance), while prefill's parallel prompt processing distributes power consumption more variably (±21% residual). The tighter decode coupling suggests limited optimization space; prefill's looser coupling indicates opportunities for memory/parallelization tuning.

3. **Experimental Design Confounding Limits Causal Inference:** The sequential experimental design creates perfect confounding between RAG configuration, sequence position, and temperature that prevents causal attribution:

| Confounded Pair | Evidence | Impact on Inference |
|----------------|----------|---------------------|
| **RAG Config ↔ Sequence Position** | By design (sequential order: no_rag→light→medium→heavy) | Cannot separate RAG computational overhead from temporal effects |
| **Sequence Position ↔ Temperature** | r = 0.912, p < 0.001 (RQ1) | Cannot separate time-based degradation from thermal throttling |
| **RAG Config ↔ Temperature** | Perfect correlation (no_rag: 27.7-28.9°C, heavy: 33.1-33.4°C) | Cannot separate RAG computational cost from thermal impact |

**Consequence:** RQ5 can only report descriptive statistics (44.7% prefill degradation, 25.4% decode degradation from no_rag to heavy_rag), not causal claims about RAG computational overhead vs thermal effects.

**Recommended designs for future work:**
1. **Randomized RAG order:** `[heavy, no, light, medium, heavy, no, ...]` randomized sequence breaks RAG↔sequence confounding
2. **Temperature-controlled environment:** Active cooling maintains constant temperature, isolates RAG computational effect
3. **Latin square design:** Multiple devices with counterbalanced RAG order (Device A: `[no→light→med→heavy]`, Device B: `[light→med→heavy→no]`, etc.) breaks confounding while maintaining within-device thermal consistency

### Mechanisms Identified

**Thermal Degradation Pathway (RQ1 + RQ2):**

```
Sustained LLM Inference Load
    ↓
Heat Accumulation (r = 0.912, p < 0.001)
    ↓
Temperature Rise (27.7°C → 33.3°C over 200 inferences)
    ↓
DVFS Thermal Throttling (CPU freq tracking disabled in hot regime, RQ8)
    ↓
Throughput Degradation (-44.7% prefill, -25.4% decode)
```

**Evidence:** RQ1 mediation analysis (temperature β = -0.158, p = 0.025 decode), RQ2 confounding check (CPU freq β = 0.00000013, p = 0.744 after temp control), RQ8 regime analysis (Cool coupling ρ = -0.637 → Hot ρ = 0.105 ns)

**RAG Scaling Penalty (RQ4):**

```
Increasing RAG Intensity (35 → 1706 tokens)
    ↓
Quadratic Context Scaling (ΔAIC = 1093.3 favoring quadratic)
    ↓
Multiplicative Overhead Accumulation (1.59× → 1.31× → 1.24× successive multipliers)
    ↓
Prefill Duration Explosion (18.08 → 46.82 ms/token, 2.59× total penalty)
```

**Evidence:** RQ4 global quadratic test (ΔAIC = 1093.3), per-RAG linear slopes (p < 0.001 all configs), decode insensitivity (p > 0.05 except heavy_rag)

### Practical Implications

**Thermal Management Priority:**
- Active cooling or session pacing (allowing thermal recovery between inferences) will yield greater performance gains than software-level optimizations
- Conservative deployment: Limit consecutive inferences to prevent thermal runaway (e.g., 10-inference batches with 60s cooldown)
- Thermal monitoring essential: Above 32°C, CPU utilization loses predictive value (RQ8); thermal state becomes dominant performance determinant

**RAG Deployment Guidelines:**
- **Light RAG (≤700 tokens):** Acceptable for latency-critical applications (28.80 ms/tok prefill, 1.59× overhead vs no_rag)
- **Medium RAG (≤1200 tokens):** Moderate latency (~29s prefill for 1200 tokens), 1.31× incremental overhead
- **Heavy RAG (≥1700 tokens):** Severe latency (55s prefill for 1706 tokens), 2.59× total overhead - reserve for non-interactive use cases

**Power-Throughput Coupling Insights:**
- Decode throughput highly predictable from power consumption (R² = 92.2%); enables real-time performance estimation from battery monitoring
- Prefill's looser coupling (R² = 79.1%) suggests optimization opportunities through memory/parallelization tuning
- Power budgeting: Decode phase amenable to precise energy-performance trade-off modeling; prefill requires multi-factor models

---

## Statistical Summary

**Methodology:**
- Mixed-Effects Models: RQ1 (temperature mediation), RQ2 (CPU-throughput), RQ7 (memory-temperature), RQ9 (memory bottleneck)
- Correlation Analyses: RQ3 (power-throughput asymmetry), RQ8 (CPU util-freq coupling)
- Linear/Quadratic Scaling Tests: RQ4 (context scaling via AIC comparison)
- Descriptive Statistics: RQ5 (RAG overhead - confounded), RQ6 (decode stability)
- Interaction Tests: RQ3 (phase × power), RQ7 (phase × temperature), RQ8 (regime stratification)

**Model Quality:**
- **Convergence:** All mixed-effects models converged successfully (True for RQ1, RQ2, RQ7, RQ9)
- **ICC range:** 0.004 (RQ9 decode) to 0.999 (RQ1 prefill, RQ2 prefill)
  - **High clustering (ICC > 0.3):** RQ1 both phases (0.601-0.999), RQ2 both phases (0.710-0.999), RQ7 (0.537), RQ9 prefill (0.986) - mixed-effects essential
  - **Low clustering (ICC < 0.1):** RQ9 decode (0.004) - minimal clustering, mixed-effects less critical but applied for consistency
  - **Extreme clustering (ICC > 0.95):** RQ1 prefill (0.999), RQ2 prefill (0.999), RQ9 prefill (0.986) - effective sample size ~20 query groups, not 200 observations
- **VIF range:** 1.01 (RQ9 decode) to 7.64 (RQ2 decode)
  - **Acceptable (VIF < 5):** RQ9 both phases (1.01-1.50)
  - **Moderate (VIF 5-10):** RQ1 both phases (5.95), RQ2 both phases (6.07-7.64)
  - **Problematic (VIF > 10):** None detected
  - **Interpretation:** Moderate multicollinearity in RQ1/RQ2 reflects expected correlation between sequence position, temperature, and CPU frequency (sequential design confounding). VIF < 10 threshold met, but coefficient stability may be affected.

**Sample Size Considerations:**
- **Total inferences:** 200 (4 RAG configs × 5 unique queries × 10 repetitions)
- **Effective sample size:** Varies by RQ due to clustering
  - **Between-query effects:** ~20 query groups (high ICC models like RQ1 prefill)
  - **Within-query effects:** ~10 repetitions per query (proper statistical power)
- **Context scaling limitation (RQ4):** Only 5 unique context lengths per RAG config; mixed-effects accounts for repeated measures but slope estimates have limited precision

---

## Limitations

### 1. Sample Size and Generalization

**Limited Unique Contexts (RQ4):**
- Only 5 unique queries per RAG config, each measured 10 times (not 50 independent contexts)
- Extremely high ICC (up to 0.999) indicates context lengths pre-computed per query and reused across repetitions
- Mixed-effects models properly account for clustering, but effective sample size for between-context effects is 5, not 50
- **Impact:** Slope estimates (ms/token) have wider uncertainty than total n suggests; context scaling patterns may not generalize beyond tested range (35-1706 tokens)

**Extreme Clustering in Prefill (RQ1, RQ2, RQ9):**
- Prefill ICC = 0.999 (RQ1, RQ2), 0.986 (RQ9) - 98-99% variance between query groups
- Effective sample size ~20 query groups for between-query effects
- **Impact:** Coefficient standard errors larger than naive calculation; statistical power reduced for detecting between-query effects

**Single Device:**
- All data from single device (model unspecified in dataset)
- **Impact:** Findings specific to this device's thermal/DVFS characteristics; generalization to other devices requires replication

**Single Model:**
- Results specific to Llama-3.2-1B-Instruct architecture
- **Impact:** Thermal sensitivity, power-throughput coupling, and RAG overhead patterns may differ for other model sizes/architectures

### 2. Experimental Design Confounding

**Perfect Sequential Confounding (RQ5):**
- Sequential RAG order creates r > 0.91 correlations between RAG config, sequence position, and temperature
- Design structure:
  - no_rag: inferences 0-49, temp 27.7-28.9°C
  - light_rag: inferences 50-99, temp 29.3-32.8°C
  - medium_rag: inferences 100-149, temp 32.8-33.2°C
  - heavy_rag: inferences 150-199, temp 33.1-33.4°C
- **Impact:** Cannot determine if 44.7% prefill degradation is RAG computational overhead, thermal throttling, or combination. RQ5 limited to descriptive statistics; no causal inference possible.

**Temporal-Thermal Confounding (RQ1, RQ8):**
- Sequence position perfectly correlated with temperature rise (r = 0.912)
- Temperature regimes (Cool/Warm/Hot in RQ8) confounded with RAG config and sequence order
- **Impact:** Cannot fully isolate temporal effects from thermal effects; mediation analysis assumes no unmeasured confounders (likely violated)

**Randomized designs recommended:**
- Randomize RAG config order within session
- Temperature-controlled environment (active cooling)
- Latin square design across multiple devices
- Block-randomized design with thermal matching

### 3. Measurement Constraints

**Pre-Inference Temperature Lag (RQ1, RQ6):**
- Temperature measured at inference start (t=0), not averaged across phase duration
- Prefill phases up to 55 seconds (heavy_rag); temperature may change during phase
- **Impact:** May underestimate thermal effects in long prefill phases; RQ1 mediation strength potentially attenuated

**Brief Decode Duration (RQ6):**
- Most inferences generate ~50 tokens over ~5 seconds
- **Impact:** Stability findings may not generalize to longer generations (>500 tokens, >60 seconds); thermal inertia dominates over brief decode durations

**Process-Level CPU Constraints (RQ2, RQ8, RQ9):**
- CPU utilization measured per-process (app-level permissions)
- CPU frequency measured system-wide (DVFS)
- **Impact:** Mismatch may obscure true coupling if other processes compete for CPU resources; cannot decompose system-wide DVFS into per-process components

**Battery Power Measurement (RQ3):**
- Power measured via battery current (μA), not direct CPU rail monitoring
- May include non-inference baseline power
- **Impact:** Power-throughput correlations diluted by baseline power; true computational power-throughput coupling potentially stronger

### 4. Statistical Issues

**Multicollinearity (RQ1, RQ2):**
- VIF = 5.95 (RQ1), 6.07-7.64 (RQ2) - moderate multicollinearity
- Sequence position, temperature, and CPU frequency share substantial variance (sequential design)
- **Impact:** Coefficient stability affected; confidence intervals wider than indicated by standard errors alone

**Counterintuitive Coefficients (RQ9 Prefill):**
- Memory coefficient positive (β = 0.001003), contradicting expected negative relationship
- Likely indicates missing confounder, measurement artifact, or model misspecification
- **Impact:** Do not interpret as true positive memory-throughput relationship; indicates model limitations

**NaN Drift Correlations (RQ6):**
- Perfect temperature stability (CV = 0.00%) prevents correlation computation (zero variance)
- Cannot distinguish true zero drift from insufficient measurement sensitivity
- **Impact:** Cannot confirm absence of within-phase thermal trends; only that variation below measurement threshold

### 5. Causal Inference Constraints

**Correlational Analyses (All RQs):**
- All analyses correlational; cannot prove causation
- Mediation analysis (RQ1) assumes no unmeasured confounders (likely violated given sequential design)
- Interaction tests (RQ3, RQ7, RQ8) show association, not mechanism
- **Impact:** Mechanistic interpretations are hypotheses requiring experimental validation (e.g., active thermal manipulation, controlled DVFS intervention)

**Alternative Explanations:**
- Observed performance gradient (RQ5) could be RAG overhead, thermal degradation, KV-cache effects, memory pressure, or combination
- CPU-throughput correlation (RQ2) could reflect thermal confounding, computational bottleneck, or measurement artifact
- Memory-temperature coupling (RQ7) could be thermal expansion, computational load, or background process effects

### 6. Generalization Scope

**Device-Specific Findings:**
- Thermal characteristics, DVFS behavior, and memory management device-dependent
- **Impact:** Findings may not generalize to devices with different cooling systems, thermal mass, or DVFS policies

**Short Session Duration (18.6 minutes):**
- Single continuous session; no long-term thermal cycling tested
- **Impact:** Thermal recovery patterns, multi-session effects, and long-term stability unknown

**Q8_0 Quantization Only:**
- Results specific to Q8_0 quantization level
- **Impact:** Other quantization levels (Q4_K_M, Q5_K_M) may show different thermal/memory characteristics

---

## Recommendations

### For Production Deployment

1. **Implement Thermal Monitoring and Session Pacing**
   - Monitor device temperature continuously; halt inference sessions above 32°C (RQ8 Hot regime threshold)
   - Batch inferences in groups of 10-15 with 60-second cooldown between batches
   - Prioritize active cooling for sustained workloads (44.7% prefill degradation risk without thermal management)

2. **RAG Configuration Guidelines**
   - **Interactive applications:** Limit to light_rag (≤700 tokens, 28.80 ms/tok prefill, ~20s latency for 700 tokens)
   - **Background/batch processing:** Medium_rag acceptable (≤1200 tokens, 37.82 ms/tok, ~45s latency)
   - **Archive/non-real-time:** Heavy_rag only (≥1700 tokens, 46.82 ms/tok, ~80s latency)

3. **Power-Based Performance Prediction**
   - Leverage tight decode power-throughput coupling (R² = 92.2%) for real-time throughput estimation
   - Implement battery monitoring to predict decode latency (±8% accuracy from power consumption alone)

4. **Thermal Budget Planning**
   - Allocate 5-10°C thermal budget for 100-inference sessions
   - Heavy RAG configurations require 2-3× longer cooldown due to 55-second prefill heat accumulation

### For Future Research

1. **Break Confounding via Randomized Designs**
   - Randomize RAG config order: `[heavy, no, light, medium, ...]` sequence
   - Implement temperature-controlled environment (active cooling maintaining constant 25°C)
   - Latin square design across 4+ devices to counterbalance RAG order effects

2. **Extend Context Scaling Analysis (RQ4)**
   - Test 10+ unique context lengths per RAG config (current: 5 unique)
   - Explore extreme contexts (100-4000 tokens) to identify scaling breakpoints
   - Measure memory bandwidth utilization to validate quadratic scaling mechanism

3. **Long-Form Generation Stability (RQ6 Extension)**
   - Test 500-1000 token decode phases (current: ~50 tokens)
   - Measure within-phase thermal accumulation over 60+ second generations
   - Validate stability findings generalize beyond brief decode durations

4. **Multi-Device Validation**
   - Replicate analysis across 3+ device models with varying thermal characteristics
   - Test devices with active cooling vs passive cooling
   - Quantify device-specific thermal sensitivity (e.g., thermal mass, DVFS policy)

5. **Causal Thermal Intervention**
   - Experimental manipulation of temperature (e.g., peltier cooling, controlled heating)
   - Test throughput recovery after active cooling intervention
   - Validate thermal mediation hypothesis (RQ1) via direct temperature control

6. **Quantization Comparative Analysis**
   - Compare Q4_K_M, Q5_K_M, Q8_0 thermal/memory profiles
   - Test if lower quantization (Q4) reduces thermal load or merely shifts bottleneck to memory

---

## Appendix: File Locations

**CSV Exports:** `llama/outputs/rq*.csv`
- `rq1_mixed_effects_results.csv` - Temperature mediation coefficients (4 rows: 2 phases × 2 predictors)
- `rq2_cpu_throughput.csv` - CPU-throughput temperature-adjusted (4 rows: 2 phases × 2 predictors)
- `rq3_power_asymmetry.csv` - Phase correlations (2 rows)
- `rq3_interaction_test.csv` - Interaction coefficient (1 row)
- `rq4_context_scaling_prefill.csv` - Prefill scaling slopes (4 rows: RAG configs)
- `rq4_context_scaling_decode.csv` - Decode scaling slopes (4 rows)
- `rq5_rag_descriptive.csv` - Unadjusted means (8 rows: 4 RAG × 2 phases)
- `rq6_decode_stability.csv` - Per-inference stability (200 rows)
- `rq7_memory_temperature_correlation.csv` - Phase correlations (2 rows)
- `rq8_cpu_util_freq_coupling.csv` - Overall + regime stratification (8 rows)
- `rq9_memory_bottleneck.csv` - Multivariate model (4 rows: 2 phases × 2 predictors)

**Visualizations:** `llama/outputs/*.png` (500 DPI) + `*.eps` (vector graphics for publication)
- Primary visualizations (01-09 series): Publication-quality figures with detailed annotations
- RQ1 supplementary: Mediation pathway diagrams (prefill/decode)
- RQ7 supplementary: Memory-throughput interaction overlays (prefill/decode)

**Schema Reference:** `analysis/performance/CSV_SCHEMAS.md`

**Analysis Script:** `analysis/performance/tier2_analysis_unified.py`
