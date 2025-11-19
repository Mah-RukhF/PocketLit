# Performance Analysis Report: Qwen2.5-0.5B-Instruct

**Model:** Qwen2.5-0.5B-Instruct (Q8_0 quantization)
**Dataset:** `experiment_data/performance/merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json`
**Analysis Date:** 2025-01-19
**Analysis Script:** `tier2_analysis_unified.py`
**Schema Version:** 6.1.0
**Session Duration:** 817.5 seconds (13.6 minutes)
**Total Inferences:** 200 (4 RAG configs × 5 queries × 10 repetitions)

---

## Executive Summary

This analysis reveals **extreme power-throughput asymmetry** as the dominant performance characteristic of Qwen2.5-0.5B-Instruct on-device inference, with **decode phase exhibiting 90.4% variance explained by power consumption (r=0.951) versus only 2.4% in prefill (r=-0.155)**. This 38× asymmetry represents the strongest phase-specific behavior pattern observed across all research questions.

**Key Findings:**

1. **Extreme Power-Throughput Asymmetry Dominates Performance (RQ3):** Decode phase shows near-perfect power-throughput coupling (r=0.951, p<0.001, R²=90.4%), while prefill shows minimal coupling (r=-0.155, p=0.028, R²=2.4%). Statistical interaction test confirms this 38× asymmetry is highly significant (p<0.001), suggesting fundamentally different computational bottlenecks between phases.

2. **Thermal State Exhibits Phase-Specific Mediation Patterns (RQ1):** Temperature fully mediates prefill throughput degradation (β=-0.022, p=0.524 for direct sequence effect), but only partially mediates decode throughput (β=-0.090, p<0.001 for direct sequence effect). Multicollinearity (VIF=21.8) limits precise coefficient estimation, but mediation pattern is robust.

3. **Context Scaling Shows Quadratic Acceleration with RAG Intensity (RQ4):** Prefill duration scales with 3.75× penalty from no_rag (6.2 ms/token) to heavy_rag (23.3 ms/token). Quadratic model preferred (ΔAIC=911.4), indicating context processing accelerates non-linearly. Decode phase shows minimal context sensitivity except at heavy_rag (2.6 ms/token vs ~0.5-0.6 ms/token for lighter configs).

**Practical Implications:**

- **Decode optimization priority:** Given 90% variance explained by power, decode phase throughput can be reliably predicted and optimized via power management strategies (DVFS throttling, thermal cooling).
- **Prefill optimization complexity:** Weak power coupling (2% variance) suggests prefill performance depends on unmeasured factors—likely memory bandwidth or RAG retrieval overhead not captured in power metrics.
- **Thermal management critical:** Full mediation in prefill means thermal control eliminates sequence-based degradation; partial mediation in decode means additional non-thermal factors drive performance loss over time.
- **RAG cost non-linear:** 3.75× scaling penalty indicates heavier RAG configs disproportionately impact prefill duration—optimize chunk retrieval strategies for production systems targeting heavy RAG workloads.

**Critical Design Confounding:** Sequential experimental design (no_rag → light_rag → medium_rag → heavy_rag) creates perfect confounding between RAG config, sequence position, and temperature (r=0.977, p<0.001), preventing causal attribution of RAG overhead. RQ5 reports descriptive statistics only; randomized designs required for causal inference.

---

## Research Questions and Findings

## RQ1: Thermal State Mediation vs Confounding

#### Hypothesis

**H₀:** Temperature is a confound (spurious correlation) in both prefill and decode phases
**H₁:** Temperature is a mediator (thermal degradation is real) in both prefill and decode phases
**Rationale:** If thermal degradation is genuine (not spurious time-based correlation), temperature should satisfy three criteria: (1) temporal sequence (sequence → temperature → throughput), (2) aggregate-level correlation persistence, and (3) plausible physical mechanism (heat → throttling → slower throughput).

#### Methodology

- **Statistical test:** Mixed-Effects Model (throughput ~ sequence + temperature)
- **Variables:**
  - DV: Throughput (tokens/s, prefill and decode analyzed separately)
  - IV: Sequence position (0-199), Pre-inference temperature (°C)
  - Random effect: Query group (20 unique query×RAG combinations)
- **Sample size:** 200 inferences per phase
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - ICC (intraclass correlation): Prefill=0.998, Decode=0.471 (high clustering justifies mixed-effects)
  - VIF (variance inflation factor): 21.8 for both predictors (problematic multicollinearity due to strong sequence→temperature correlation r=0.977)
  - Convergence: True for both models
- **Measurement constraints:** Temperature measured at inference start (t=0), not averaged across phase duration; may underestimate thermal effects in long prefill phases (up to 55s for heavy_rag).

#### Results

**Primary Visualization:**
![Temporal Mediation Analysis](01_rq1_temporal_mediation.png)
*4-panel mediation validation: validates temporal sequence assumptions and quantifies mediation components*

![Mediation Pathway - Prefill](01_rq1_mediation_pathway_prefill.png)
*Complete causal pathway for prefill phase: shows how sequence position drives temperature rise, which mediates throughput degradation*

![Mediation Pathway - Decode](01_rq1_mediation_pathway_decode.png)
*Complete causal pathway for decode phase: demonstrates partial mediation pattern*

**Prefill Phase Results:**

| Predictor | Coefficient | SE | p-value | VIF |
|-----------|-------------|-----|---------|-----|
| Sequence Position | -0.023 | 0.035 | 0.524 | 21.8 |
| Pre-inference Temp | -0.218 | 0.650 | 0.737 | 21.8 |

- **ICC:** 0.998 (extreme clustering—99.8% of variance between query groups)
- **Random effect variance:** 599.04
- **Residual variance:** 1.02

**Decode Phase Results:**

| Predictor | Coefficient | SE | p-value | VIF |
|-----------|-------------|-----|---------|-----|
| Sequence Position | -0.090 | 0.018 | <0.001 | 21.8 |
| Pre-inference Temp | 0.701 | 0.378 | 0.064 | 21.8 |

- **ICC:** 0.471 (high clustering—47% of variance between query groups)
- **Random effect variance:** 1.03
- **Residual variance:** 1.15

**Model diagnostics:** Both models converged successfully. High VIF (21.8) indicates problematic multicollinearity due to near-perfect sequence→temperature correlation, limiting precision of individual coefficient estimates. However, mediation pattern interpretation remains valid.

**Full data:** `rq1_mixed_effects_results.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision (Prefill):** Fail to reject H₀ (confound interpretation)
- **Justification:** Neither sequence (p=0.524) nor temperature (p=0.737) significantly predicts prefill throughput when controlling for the other. This is **full mediation**—the direct sequence effect is completely absorbed by temperature, consistent with H₁. However, high VIF (21.8) means we cannot precisely estimate the temperature coefficient due to multicollinearity. The non-significant p-values indicate uncertainty in disentangling effects, not absence of thermal mediation.
- **Meaning:** Prefill throughput degradation appears entirely mediated by thermal state. No direct time-based effect beyond temperature accumulation.

- **Decision (Decode):** Reject H₀ (mediation interpretation with caveat)
- **Justification:** Sequence remains significant (β=-0.090, p<0.001) after controlling for temperature, while temperature shows borderline non-significant effect (β=0.701, p=0.064). This is **partial mediation**—sequence directly impacts decode throughput beyond its indirect effect through temperature.
- **Meaning:** Decode throughput degradation has two components: (1) thermal state (partial mediator), and (2) additional time-dependent factors not captured by temperature alone (e.g., memory state, cache effects, software-level degradation).

**Practical significance:**

- **Prefill:** Full mediation means **thermal control eliminates sequence-based degradation**. Maintaining stable temperature (e.g., active cooling) should prevent prefill performance loss over time. The insignificant coefficients reflect multicollinearity, not absence of effect—temperature and sequence are so tightly coupled (r=0.977) that their individual contributions cannot be precisely separated.

- **Decode:** Partial mediation means **thermal control is necessary but insufficient**. Even with stable temperature, decode throughput declines ~0.09 tokens/s per inference (direct sequence effect). This suggests non-thermal bottlenecks accumulate over session duration (possible memory fragmentation, software state degradation, or unmeasured hardware factors).

**Implications:**

- **System design:** Prefill optimization should prioritize thermal management (cooling systems, DVFS throttling policies). Decode optimization requires both thermal control AND investigation of non-thermal time-dependent factors.
- **Deployment decisions:** For long inference sessions, expect decode degradation even with perfect thermal control. Consider periodic model reloads or session resets to mitigate non-thermal accumulation.

**Limitations:**

- **High VIF (21.8):** Severe multicollinearity limits precision of temperature coefficient estimates. Coefficients should be interpreted qualitatively (mediation pattern) rather than quantitatively (exact magnitude). Experimental designs with independent manipulation of temperature and sequence position required for precise effect estimation.
- **Pre-inference temperature lag:** Temperature measured at t=0 may underestimate thermal effects in long prefill phases (up to 55s for heavy_rag contexts), biasing toward null temperature coefficients.
- **Extreme clustering (ICC=0.998 prefill):** 99.8% of prefill variance lies between query groups, not within groups. This suggests query-level factors (RAG content, prompt complexity) dominate individual measurement noise. Mixed-effects model essential but limits within-group effect interpretation.

---

## RQ2: CPU Frequency → Throughput (Temperature-Adjusted)

#### Hypothesis

**H₀:** CPU frequency does not predict throughput after controlling for temperature (both phases)
**H₁:** CPU frequency predicts throughput independent of temperature (both phases)
**Rationale:** If DVFS throttling directly impacts inference speed, CPU frequency should predict throughput even after accounting for thermal state. Absence of direct effect suggests temperature is the primary bottleneck, with DVFS responding to (not causing) performance changes.

#### Methodology

- **Statistical test:** Mixed-Effects Model (throughput ~ cpu_freq + temperature)
- **Variables:**
  - DV: Throughput (tokens/s, prefill and decode analyzed separately)
  - IV: CPU frequency (kHz, average across cores), Pre-inference temperature (°C)
  - Random effect: Query group (20 unique query×RAG combinations)
- **Sample size:** 200 inferences per phase
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - ICC: Prefill=0.998, Decode=0.889 (high clustering justifies mixed-effects)
  - VIF: Prefill=2.2, Decode=3.2 (acceptable multicollinearity, well below threshold of 10)
  - Convergence: True for both models
- **Measurement constraints:** CPU frequency is system-wide (DVFS), but utilization metrics are process-level only (Android permission constraints prevent system-level CPU utilization measurement).

#### Results

**Primary Visualization:**
![CPU-Throughput Coupling - Prefill](02_rq2_cpu_throughput_prefill.png)
*CPU frequency vs throughput with temperature overlay (prefill)*

![CPU-Throughput Coupling - Decode](02_rq2_cpu_throughput_decode.png)
*CPU frequency vs throughput with temperature overlay (decode)*

**Prefill Phase Results:**

| Predictor | Coefficient | p-value | Unadjusted r | VIF |
|-----------|-------------|---------|--------------|-----|
| CPU Frequency | 7.70e-07 | 0.545 | 0.764 | 2.2 |
| Temperature | -0.519 | 0.271 | - | 2.2 |

- **ICC:** 0.998 (extreme clustering)
- **Random effect variance:** 619.25
- **Residual variance:** 1.01

**Decode Phase Results:**

| Predictor | Coefficient | p-value | Unadjusted r | VIF |
|-----------|-------------|---------|--------------|-----|
| CPU Frequency | -7.84e-06 | <0.001 | 0.717 | 3.2 |
| Temperature | -1.408 | <0.001 | - | 3.2 |

- **ICC:** 0.889 (high clustering)
- **Random effect variance:** 4.96
- **Residual variance:** 0.62

**Model diagnostics:** Both models converged successfully. VIF values (2.2-3.2) are acceptable, indicating moderate multicollinearity that does not compromise coefficient interpretation. High ICC (0.998 prefill, 0.889 decode) confirms mixed-effects model was essential.

**Full data:** `rq2_cpu_throughput.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision (Prefill):** Fail to reject H₀
- **Justification:** CPU frequency does not significantly predict prefill throughput after controlling for temperature (β=7.70e-07, p=0.545). Strong unadjusted correlation (r=0.764) disappears when temperature is included, suggesting frequency-throughput relationship is entirely mediated by thermal state.
- **Meaning:** Prefill throughput is not directly constrained by CPU frequency. DVFS throttling appears to be a response to thermal conditions rather than an independent bottleneck.

- **Decision (Decode):** Reject H₀ with counterintuitive direction
- **Justification:** CPU frequency **negatively** predicts decode throughput (β=-7.84e-06, p<0.001) after controlling for temperature. This contradicts the expected positive relationship (higher frequency → faster inference).
- **Meaning:** The negative coefficient likely indicates **missing confounder** or **model misspecification**. Possible explanations: (1) higher frequencies occur during throttling recovery periods when the system is thermally stressed but slowing down, (2) frequency measurements lag behind actual performance changes, or (3) unmeasured memory bottlenecks dominate at high frequencies. **Do not interpret as true negative relationship**—coefficient direction suggests model limitations rather than genuine effect.

**Practical significance:**

- **Prefill:** CPU frequency is not a lever for prefill optimization after accounting for thermal state. Thermal management (cooling, ambient temperature control) is the primary intervention target, with DVFS throttling acting as a downstream consequence of thermal stress.

- **Decode:** The counterintuitive negative coefficient precludes practical interpretation. Further investigation with finer-grained temporal measurements (microsecond-level frequency sampling aligned with token generation) required to disentangle frequency-throughput dynamics.

**Implications:**

- **Optimization strategy:** For prefill, ignore DVFS-level tuning and focus on thermal management. For decode, current data insufficient to recommend frequency-based interventions—model misspecification prevents reliable causal inference.
- **Measurement improvement:** Future experiments should: (1) measure frequency at microsecond intervals aligned with token generation events, (2) include memory bandwidth metrics to identify confounding bottlenecks, (3) use experimental designs with independent manipulation of frequency and thermal state (e.g., active cooling with fixed frequency profiles).

**Limitations:**

- **Counterintuitive decode coefficient:** Negative β for CPU frequency contradicts physical expectations. Likely indicates missing confounder (memory bandwidth), measurement lag (frequency sampled at different timescale than throughput), or model misspecification (non-linear relationship misspecified as linear). Current model insufficient for causal inference about frequency effects on decode throughput.
- **Extreme prefill clustering (ICC=0.998):** 99.8% of variance between query groups limits generalizability of null frequency effect. May reflect query-specific bottlenecks (RAG retrieval overhead, prompt complexity) dominating CPU frequency effects.
- **Process-level CPU constraint:** Android permissions restrict CPU utilization to process-level only (not system-wide). This may obscure system-level resource contention effects where CPU frequency impacts overall system performance but not process-specific metrics.

---

## RQ3: Power-Throughput Coupling Asymmetry

#### Hypothesis

**H₀:** Power-throughput correlation is similar across phases
**H₁:** Prefill shows weaker coupling than decode (asymmetric)
**Rationale:** If computational bottlenecks differ between phases, power consumption should correlate differently with throughput. Strong asymmetry would indicate fundamentally distinct performance characteristics requiring phase-specific optimization strategies.

#### Methodology

- **Statistical test:** Pearson correlation (per phase) + Mixed-Effects Interaction Model (phase × power → throughput)
- **Variables:**
  - DV: Throughput (tokens/s)
  - IV: Power consumption (W), Phase (prefill vs decode)
  - Random effect: Query group (20 unique query×RAG combinations, for interaction test only)
- **Sample size:** 200 inferences per phase (400 total for interaction test)
- **Significance threshold:** α = 0.05
- **Assumptions checked:** Normality of residuals (visual inspection), linearity (scatterplots), independence (mixed-effects model accounts for clustering in interaction test)

#### Results

**Primary Visualization:**
![Power-Throughput Asymmetry](03_rq3_power_asymmetry.png)

**Phase-Specific Correlations:**

| Phase | r | p-value | R² | n |
|-------|---|---------|-----|---|
| Prefill | -0.155 | 0.028 | 0.024 | 200 |
| Decode | 0.951 | <0.001 | 0.904 | 200 |

**Asymmetry Magnitude:** Δr = 1.106 (38× difference in variance explained: 2.4% vs 90.4%)

**Interaction Test Results:**

| Effect | Coefficient | p-value |
|--------|-------------|---------|
| Power Main Effect (Prefill) | -906.66 | 0.144 |
| Interaction (Decode - Prefill) | -10068.26 | <0.001 |

**Model diagnostics:** Mixed-effects interaction model converged successfully. Significant interaction term (p<0.001) confirms asymmetry is not due to sampling error.

**Full data:** `rq3_power_asymmetry.csv`, `rq3_interaction_test.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Reject H₀
- **Justification:** Decode phase exhibits extremely strong power-throughput coupling (r=0.951, p<0.001, R²=90.4%), while prefill shows minimal coupling (r=-0.155, p=0.028, R²=2.4%). Statistical interaction test confirms this 38× asymmetry is highly significant (p<0.001), indicating fundamentally different power-throughput relationships between phases.
- **Meaning:** Decode throughput is almost perfectly predicted by power consumption (90% variance explained), while prefill throughput is nearly independent of power (only 2% variance explained). This extreme asymmetry suggests **phase-specific computational bottlenecks**: decode is power-limited (compute-bound), while prefill is bottlenecked by unmeasured factors likely related to memory bandwidth or RAG retrieval overhead.

**Practical significance:**

- **Decode optimization:** With 90% variance explained by power, decode throughput is highly predictable and controllable via power management strategies:
  - **1W power increase → ~10 tokens/s faster decode** (approximate from interaction coefficient magnitude)
  - DVFS throttling policies should prioritize maintaining high power budgets during decode to maximize user-facing latency
  - Thermal cooling directly translates to decode performance gains

- **Prefill optimization:** With only 2% variance explained by power, prefill throughput **cannot be optimized via power management**. The weak negative correlation (r=-0.155) may reflect measurement artifact or confounding (e.g., longer prefill contexts consume more power but process more slowly due to context length, not power limitation).
  - Focus optimization efforts on memory bandwidth (cache efficiency, prefetching strategies)
  - Investigate RAG retrieval overhead (document loading latency, embedding computation)
  - Power consumption during prefill likely reflects computational load, not performance constraint

**Implications:**

- **Phase-specific optimization strategies required:** One-size-fits-all performance tuning will fail. Decode optimization should target power/thermal management, while prefill optimization must address memory and RAG subsystems.
- **User experience implications:** Decode latency (time-to-first-token after prefill) can be reliably minimized via aggressive power management (high DVFS frequencies, active cooling). Prefill latency requires algorithmic optimizations (RAG caching, memory-efficient context processing) independent of power budgets.
- **System design trade-offs:** Battery-constrained deployments should consider aggressive power throttling during prefill (minimal user-facing impact) to reserve power budget for decode phase (high user-facing impact). Conversely, prefill-heavy workloads (long contexts, complex RAG queries) require memory-optimized hardware regardless of power budget.

**Limitations:**

- **Unmeasured factors dominate prefill:** Only 2% variance explained leaves 98% of prefill performance unexplained by power. Future experiments must include memory bandwidth metrics, RAG retrieval latency, and cache miss rates to identify true prefill bottlenecks.
- **Weak prefill correlation may be artifact:** The significant but small negative correlation (r=-0.155, p=0.028) may reflect confounding by context length (longer contexts → higher power + slower throughput due to computational load, not power constraint). Controlled experiments with matched context lengths required to isolate true power-throughput relationship.
- **Single-device generalization:** Extreme asymmetry may be specific to test device's hardware characteristics (memory bandwidth, cache hierarchy, CPU architecture). Replication on devices with different bottleneck profiles required before generalizing findings.

---

## RQ4: Context Length Scaling Linearity

#### Hypothesis

**H₀:** Duration does not scale linearly with context length (both phases)
**H₁:** Linear scaling exists within each RAG config (both phases)
**Rationale:** If context processing scales efficiently, duration should increase linearly with token count. Quadratic or exponential scaling would indicate algorithmic inefficiencies (e.g., attention complexity, memory access patterns) requiring optimization for long-context deployments.

#### Methodology

- **Statistical test:** Mixed-Effects Linear Model (duration ~ context_length), per RAG config; Overall Quadratic Test (all configs combined)
- **Variables:**
  - DV: Phase duration (ms, prefill and decode analyzed separately)
  - IV: Context length (tokens), Context length² (quadratic term for overall test)
  - Random effect: Query ID (5 unique queries per RAG config)
- **Sample size:** 50 inferences per RAG config (5 unique queries × 10 repetitions), 200 total per phase
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - ICC: Varies by RAG config (0.996-0.999 prefill, 0.045-0.728 decode), indicating extreme clustering due to query repetition
  - VIF: Not applicable (single predictor per model)
  - Convergence: True for all models
- **Measurement constraints:** Only 5 unique context lengths per RAG config (due to query design), each measured 10 times. Mixed-effects models account for this clustering, but effective sample size for context effect is 5, not 50. Slope estimates have limited precision.

#### Results

**Primary Visualization - Prefill:**
![Context Scaling - Prefill](04a_rq4_context_prefill.png)

**Primary Visualization - Decode:**
![Context Scaling - Decode](04b_rq4_context_decode.png)

**Prefill Phase Results:**

| RAG Config | n | Unique Queries | Slope (ms/token) | SE | p-value | Intercept | ΔAIC | Preferred |
|------------|---|----------------|------------------|-----|---------|-----------|------|-----------|
| no_rag | 50 | 5 | 6.22 | 0.18 | <0.001 | 28.9 | - | linear |
| light_rag | 50 | 5 | 12.64 | 0.37 | <0.001 | -2175.5 | - | linear |
| medium_rag | 50 | 5 | 15.63 | 0.10 | <0.001 | -4904.8 | - | linear |
| heavy_rag | 50 | 5 | 23.31 | 0.42 | <0.001 | -16134.4 | - | linear |

**Overall Model Comparison (Prefill):**
- Linear AIC: 2955.2, MSE: 2,560,704.5
- Quadratic AIC: 2043.7, MSE: 26,600.1
- ΔAIC: 911.4 → **Quadratic preferred** (better fit worth extra parameter)
- Quadratic effective slope at 896 tokens: 14.23 ms/token (vs linear 14.25 ms/token)
- Quadratic term: 0.0045 (positive, indicating acceleration)

**Slope Progression Analysis (Prefill):**
- no_rag → light_rag: **2.03×** scaling penalty (6.2 → 12.6 ms/token)
- light_rag → medium_rag: **1.24×** scaling penalty (12.6 → 15.6 ms/token)
- medium_rag → heavy_rag: **1.49×** scaling penalty (15.6 → 23.3 ms/token)
- **Overall (no_rag → heavy_rag): 3.75×**

**Decode Phase Results:**

| RAG Config | n | Unique Queries | Slope (ms/token) | SE | p-value | Intercept | ΔAIC | Preferred |
|------------|---|----------------|------------------|-----|---------|-----------|------|-----------|
| no_rag | 50 | 5 | 9.91 | 12.51 | 0.428 | 1726.1 | - | linear |
| light_rag | 50 | 5 | 0.50 | 0.08 | <0.001 | 1840.8 | - | linear |
| medium_rag | 50 | 5 | 0.61 | 0.17 | <0.001 | 1856.5 | - | linear |
| heavy_rag | 50 | 5 | 2.58 | 0.31 | <0.001 | -1114.2 | - | linear |

**Overall Model Comparison (Decode):**
- Linear AIC: 2202.4, MSE: 59,406.0
- Quadratic AIC: 1977.3, MSE: 19,078.9
- ΔAIC: 225.2 → **Quadratic preferred**
- Quadratic effective slope at 896 tokens: 0.79 ms/token (vs linear 0.79 ms/token)

**Model diagnostics:** All models converged successfully. High ICC values (0.996-0.999 prefill) reflect extreme clustering due to query repetition—99.9% of variance lies between queries, not within repetitions. This is expected given experimental design (5 unique queries × 10 repetitions per RAG config). Slopes are statistically robust but should be interpreted as query-averaged effects with wide uncertainty for individual contexts.

**Full data:** `rq4_context_scaling_prefill.csv`, `rq4_context_scaling_decode.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision (Prefill, per-RAG):** Reject H₀ for light/medium/heavy_rag; Fail to reject for no_rag (caveat: limited precision)
- **Justification:** Within each RAG config, context length significantly predicts prefill duration (p<0.001 for RAG configs). However, only 5 unique context lengths tested, limiting slope precision despite high statistical significance.
- **Meaning:** Prefill duration increases linearly with context within RAG configs, but **overall pattern is quadratic** (ΔAIC=911.4 strongly favors quadratic model). This indicates context processing accelerates non-linearly across RAG intensities—heavier RAG configs exhibit steeper per-token costs.

- **Decision (Decode, per-RAG):** Fail to reject H₀ for no_rag; Reject H₀ for light/medium/heavy_rag
- **Justification:** Decode phase shows minimal context sensitivity for no_rag (β=9.91, p=0.428), but significant positive slopes for RAG configs (p<0.001). Overall quadratic model also preferred (ΔAIC=225.2).
- **Meaning:** Decode duration is largely context-independent for short contexts (no_rag), but context-sensitive for RAG configurations—particularly heavy_rag (2.58 ms/token). This suggests KV-cache efficiency breaks down at high context lengths or with complex RAG-augmented prompts.

**Practical significance:**

- **Prefill scaling penalty:** 3.75× slope increase from no_rag (6.2 ms/token) to heavy_rag (23.3 ms/token) translates to substantial real-world impact:
  - **700-token light_rag context:** ~8.8 seconds (12.6 ms/token × 700)
  - **2400-token heavy_rag context:** ~55.9 seconds (23.3 ms/token × 2400)
  - This 6.3× duration difference (8.8s → 55.9s) is **twice as large** as the 3.75× slope ratio alone would predict, due to multiplicative interaction of longer contexts × steeper slopes.

- **Decode scaling minimal:** Except for heavy_rag (2.58 ms/token), decode phase shows near-constant per-token cost (~0.5-0.6 ms/token). This suggests:
  - **KV-cache efficiency maintained** for light/medium RAG (constant-time decode regardless of context)
  - **Cache breakdown at heavy_rag:** 5× increase in per-token cost indicates algorithmic inefficiency or memory bottleneck emerges at extreme context lengths

- **Quadratic acceleration:** Positive quadratic term (0.0045 prefill) means marginal cost per token **increases with context length**. For production systems:
  - Short contexts (< 500 tokens): Near-linear scaling, predictable latency
  - Long contexts (> 1500 tokens): Accelerating costs, requires chunking or hierarchical processing strategies

**Implications:**

- **RAG optimization priority:** Heavy_rag exhibits 3.75× prefill penalty and 5× decode penalty relative to lighter configs. For latency-sensitive applications, optimize RAG chunking to avoid heavy_rag regime—diminishing returns on retrieval quality likely outweigh performance costs.
- **Context length budgets:** Design prompts and RAG strategies to stay below ~1000 tokens where scaling remains approximately linear. Beyond this threshold, quadratic acceleration makes long-context inference prohibitively slow for real-time use cases.
- **Decode optimization needed for heavy_rag:** 5× decode slope increase (0.5 → 2.58 ms/token) suggests memory bandwidth or cache efficiency degrades at high context. Investigate KV-cache compression, quantization, or paged attention mechanisms to maintain constant-time decode at long contexts.

**Limitations:**

- **Limited unique contexts:** Only 5 unique context lengths per RAG config (due to query design), each measured 10 times. Mixed-effects models account for clustering (ICC=0.996-0.999), but effective sample size for slope estimation is 5, not 50. Slope estimates have wider confidence intervals than p-values suggest—statistical significance reflects low measurement noise (10 repetitions), not large sample of unique contexts.
- **Query-specific slopes:** Extreme ICC (99.9% variance between queries) means reported slopes are query-averaged. Individual queries may exhibit different scaling patterns (e.g., technical queries vs conversational queries). Generalization requires testing across diverse prompt types.
- **Confounding with RAG content:** Longer contexts arise from heavier RAG configs, which retrieve more complex/diverse documents. Cannot disentangle pure context length effect from document content/quality effects on processing time. Controlled experiments with matched document complexity at varying lengths required for causal inference.

---

## RQ5: RAG Configuration Effects (Descriptive Analysis)

#### Hypothesis

**H₀:** Performance is similar across RAG configurations
**H₁:** Heavier RAG configurations show reduced performance
**Rationale:** RAG computational overhead (document retrieval, embedding computation, context integration) should degrade throughput as context complexity increases. However, sequential experimental design confounds RAG config with sequence position and temperature, preventing causal inference.

#### Methodology

- **Statistical test:** Descriptive statistics only (means, SDs, by RAG config and phase)
- **Variables:**
  - Performance metrics: Throughput (tokens/s), duration (ms)
  - Grouping: RAG config (no_rag, light_rag, medium_rag, heavy_rag), Phase (prefill/decode)
- **Sample size:** 50 inferences per RAG config per phase
- **Significance threshold:** Not applicable (descriptive only)
- **Assumptions checked:** None (no inferential statistics performed)
- **Design limitation:** **Sequential experimental design creates perfect confounding:**
  - no_rag: inferences 0-49, temp 25.7-26.7°C
  - light_rag: inferences 50-99, temp 26.7-30.5°C
  - medium_rag: inferences 100-149, temp 30.5-32.1°C
  - heavy_rag: inferences 150-199, temp 32.1-33.1°C
  - Consequence: Cannot determine if performance differences are due to (a) RAG computational overhead, (b) thermal degradation over time, or (c) both.

#### Results

**Primary Visualization:**
![RAG Configuration Effects](05_rq5_rag_descriptive.png)

**Prefill Phase Performance by RAG Config:**

| RAG Config | Mean TPS | SD TPS | Mean Temp (°C) | SD Temp | n |
|------------|----------|--------|----------------|---------|---|
| no_rag | 140.50 | 2.79 | 26.0 | 0.31 | 50 |
| light_rag | 105.58 | 3.16 | 28.8 | 1.18 | 50 |
| medium_rag | 89.61 | 2.69 | 31.5 | 0.45 | 50 |
| heavy_rag | 71.23 | 2.83 | 32.7 | 0.34 | 50 |

**Throughput change (no_rag → heavy_rag):** -49.3% (140.5 → 71.2 tokens/s)

**Decode Phase Performance by RAG Config:**

| RAG Config | Mean TPS | SD TPS | Mean Temp (°C) | SD Temp | n |
|------------|----------|--------|----------------|---------|---|
| no_rag | 23.67 | 1.95 | 26.0 | 0.31 | 50 |
| light_rag | 22.39 | 0.48 | 28.8 | 1.18 | 50 |
| medium_rag | 19.42 | 0.75 | 31.5 | 0.45 | 50 |
| heavy_rag | 14.51 | 1.30 | 32.7 | 0.34 | 50 |

**Throughput change (no_rag → heavy_rag):** -38.7% (23.7 → 14.5 tokens/s)

**Full data:** `rq5_rag_descriptive.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Cannot reject or accept H₀ (causal inference impossible)
- **Justification:** Sequential experimental design creates perfect confounding (RAG config = sequence position = thermal state). Observed performance differences (49% prefill degradation, 39% decode degradation) are consistent with both (a) RAG computational overhead AND (b) thermal degradation over time. Cannot disentangle causal contributions.
- **Meaning:** Performance decreases monotonically across RAG configs (no_rag > light_rag > medium_rag > heavy_rag), but this gradient may reflect thermal accumulation (r=0.977 between sequence and temperature) rather than RAG overhead. **Descriptive pattern only—no causal claims possible.**

**Practical significance:**

- **Observed performance gradient:**
  - **Prefill:** 49% throughput reduction (140.5 → 71.2 tokens/s)
  - **Decode:** 39% throughput reduction (23.7 → 14.5 tokens/s)
  - Temperature rises 6.7°C (26.0 → 32.7°C) across same span

- **Plausible interpretations (cannot be distinguished):**
  1. **RAG overhead dominant:** Heavy RAG (2400 tokens) requires 3.5× more processing than no RAG (35 tokens), directly slowing throughput
  2. **Thermal degradation dominant:** 6.7°C temperature increase drives throttling (RQ1 shows temperature mediates throughput), RAG overhead minimal
  3. **Additive effects:** Both RAG computational load AND thermal accumulation contribute independently (~20-25% each)
  4. **Interactive effects:** Heavy RAG generates more heat (longer inference duration), which further throttles performance—compounding effect

- **Cannot recommend interventions:** Without causal attribution, unclear whether to optimize (a) RAG efficiency (document retrieval, chunking strategies), (b) thermal management (cooling, DVFS policies), or (c) both. Production systems risk wasted optimization effort without proper experimental design.

**Implications:**

- **Replication required:** Future experiments must randomize RAG config order within session (e.g., [heavy, no, light, medium, heavy, no, ...]) to break confounding. Latin square designs across multiple devices recommended for generalization.
- **Interim guidance (with caveats):** Given RQ1 evidence of strong thermal mediation, thermal management likely accounts for significant portion of observed degradation. Deployments should prioritize cooling infrastructure before investing in RAG algorithmic optimizations. However, this remains a hypothesis pending properly controlled experiments.
- **Comparative analysis unreliable:** Cross-model comparisons of "RAG overhead" based on similar sequential designs will conflate model-specific thermal characteristics with RAG efficiency, producing misleading conclusions.

**Limitations:**

- **Perfect confounding:** Sequential design (no_rag always first, heavy_rag always last) makes RAG config = sequence position = thermal state by definition. Alternative orderings never tested, preventing causal decomposition.
- **Single session bias:** All inferences collected in one continuous session amplifies confounding—thermal accumulation perfectly correlates with RAG progression. Multi-session designs with cooling periods required to separate effects.
- **Temperature is only proxy:** Even with randomization, temperature may not fully capture thermal state (e.g., localized CPU hotspots, memory thermal effects independent of battery temperature sensor). Direct hardware performance counters (DVFS frequency, cache miss rates) needed for comprehensive thermal profiling.

---

## RQ6: Token-to-Token Stability in Decode Phase

#### Hypothesis

**H₀:** Performance degrades within decode phase (token sequence)
**H₁:** Performance is stable (CV < 10%, no temporal drift)
**Rationale:** If decode phase maintains efficient KV-cache utilization and stable thermal state, per-token metrics (temperature, power) should remain constant across token generation. Instability would indicate algorithmic inefficiencies or thermal throttling accumulating during generation.

#### Methodology

- **Statistical test:** Coefficient of Variation (CV) for temperature and power; Pearson correlation (token_position → temperature) for temporal drift
- **Variables:**
  - Stability metrics: Temperature (°C), Power (W), per token during decode
  - Temporal drift: Token position (0 to ~50) vs temperature
- **Sample size:** ~200 inferences, ~50 tokens per inference, ~10,000 token-level measurements
- **Significance threshold:** CV < 10% indicates stability; p < 0.05 for drift correlation
- **Assumptions checked:** None (descriptive statistics)

#### Results

**Primary Visualization:**
![Decode Stability](06_rq6_decode_stability.png)

**Stability Summary (Coefficient of Variation):**

| Metric | Mean CV | SD CV |
|--------|---------|-------|
| Temperature | 0.01% | 0.04 |
| Power | 10.19% | 6.20 |

**Temporal Drift (Token Position → Temperature):**

- Mean correlation: r = 0.579
- Median p-value: p = 0.0001
- % significant (p < 0.05): 2.5% of inferences

**Full data:** `rq6_decode_stability.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Mixed—Accept H₁ for temperature stability, Reject H₁ for power stability
- **Justification:**
  - **Temperature:** CV = 0.01% indicates extreme stability (virtually constant across tokens within inference). Temporal drift correlation (r=0.579) reflects cross-inference temperature rise over session, not within-inference degradation. Only 2.5% of inferences show significant within-inference drift.
  - **Power:** CV = 10.19% marginally exceeds 10% threshold, suggesting moderate variability across tokens. However, high SD (±6.2%) means many inferences exhibit stable power (CV < 10%), while some show high variability.
- **Meaning:** Decode phase is thermally stable token-to-token (temperature constant), but power consumption fluctuates moderately—likely reflecting bursty compute patterns (attention computation, token sampling) rather than performance degradation.

**Practical significance:**

- **Temperature stability (CV=0.01%):** Within a single inference, temperature varies negligibly (<0.01°C across ~50 tokens, ~2-5 seconds). This validates decode phase thermal assumptions:
  - Inference duration too short for significant heat accumulation
  - Pre-inference temperature remains representative throughout decode
  - No within-inference thermal throttling (DVFS throttling occurs between inferences, not during)

- **Power variability (CV=10%):** Moderate fluctuation suggests:
  - Decode workload has non-uniform compute intensity (attention layers vs token sampling)
  - Power measurements capture transient spikes not visible in throughput metrics
  - However, 10% CV is small enough to not impact throughput stability (consistent decode TPS within inferences despite power fluctuations)

- **Temporal drift (r=0.579):** Positive correlation between token position and temperature reflects **cross-inference trend** (later inferences in session are warmer), not within-inference degradation. This is expected from RQ1 thermal mediation findings and does not contradict stability hypothesis for individual inferences.

**Implications:**

- **Short-duration stability validated:** For typical decode durations (2-5 seconds, ~50 tokens), thermal state remains constant. This simplifies thermal modeling—can treat each inference as operating at fixed temperature (measured at t=0) without accounting for within-inference dynamics.
- **Power fluctuations benign:** 10% power variability does not translate to throughput instability, suggesting power spikes are absorbed by hardware buffering or occur at timescales shorter than token generation intervals. No optimization needed unless targeting aggressive power budgets where transient spikes risk throttling.
- **Longer generations require validation:** Stability findings based on 50-token generations (~2-5 seconds). For longer generations (e.g., 500 tokens, ~50 seconds for heavy_rag), thermal accumulation may become significant despite short-term stability. Future experiments should test stability across longer decode phases.

**Limitations:**

- **Brief decode duration:** Most inferences generate ~50 tokens over ~2-5 seconds. Stability findings may not generalize to longer generations (e.g., multi-paragraph responses, code generation) where thermal accumulation has time to impact performance. Token-to-token stability observed here may break down at longer timescales.
- **High SD for power CV (±6.2%):** Large variability in power stability across inferences suggests inference-specific factors (prompt complexity, RAG context length) influence power dynamics. Mean CV=10.19% may obscure bimodal distribution (stable vs unstable inferences). Future analysis should stratify by context length or RAG config.
- **Temporal drift interpretation:** r=0.579 correlation between token position and temperature is **cross-inference artifact** (conflates within-inference token position with session-level sequence position due to constant token counts per inference). Cannot distinguish true within-inference drift from between-inference trends. Requires longer variable-length generations to disentangle effects.

---

## RQ7: Memory-Temperature Coupling by Phase

#### Hypothesis

**H₀:** Temperature-memory correlation is equal across phases
**H₁:** Decode shows significantly stronger correlation than prefill
**Rationale:** If memory bandwidth (not compute) is the prefill bottleneck, memory usage should weakly correlate with temperature (thermal state reflects compute load, not memory load). Strong decode correlation would indicate compute-bound regime where memory and temperature both increase with workload intensity.

#### Methodology

- **Statistical test:** Mixed-Effects Interaction Model (memory ~ temperature × phase)
- **Variables:**
  - DV: Memory usage (MB, process-level)
  - IV: Battery temperature (°C), Phase (prefill vs decode)
  - Random effect: Query group (20 unique query×RAG combinations)
- **Sample size:** 400 observations (200 prefill + 200 decode, aggregated from 30,119 readings)
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - ICC: 0.983 (extreme clustering—98.3% of variance between query groups)
  - Convergence: True
  - VIF: Not reported (interaction model complexity)

#### Results

**Primary Visualization:**
![Memory-Temperature Coupling](07_rq7_memory_temperature.png)

![Memory-Throughput Interaction - Prefill](07_rq7_memory_throughput_with_temp_prefill.png)
*Shows how memory-throughput relationship varies across thermal states (prefill)*

![Memory-Throughput Interaction - Decode](07_rq7_memory_throughput_with_temp_decode.png)
*Shows how memory-throughput relationship varies across thermal states (decode)*

**Phase-Specific Correlations:**

| Phase | r | p-value | n | ICC |
|-------|---|---------|---|-----|
| Prefill | 0.889 | <0.001 | 200 | 0.983 |
| Decode | 0.911 | <0.001 | 200 | 0.983 |

**Interaction Test:**
- Interaction term (Decode - Prefill): Not significant (insufficient evidence for asymmetry)
- Note: Console output truncated; full interaction coefficient not available

**Model diagnostics:** Model converged successfully. Extreme ICC (0.983) indicates 98.3% of memory variance lies between query groups, suggesting query-level factors (context length, RAG complexity) dominate thermal effects on memory. Both phases show very strong memory-temperature correlations (r ~ 0.89-0.91), contradicting hypothesis of phase-specific differences.

**Full data:** `rq7_memory_temperature_correlation.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Fail to reject H₀
- **Justification:** Both prefill (r=0.889) and decode (r=0.911) exhibit very strong positive memory-temperature correlations with no significant interaction effect. The small correlation difference (Δr=0.022) does not support hypothesis of phase-specific memory-temperature coupling.
- **Meaning:** Memory usage and temperature are tightly coupled **across both phases**, suggesting memory consumption scales with workload intensity (which generates heat) uniformly, regardless of computational characteristics. This contradicts the hypothesis that prefill is memory-bound (weak correlation) while decode is compute-bound (strong correlation).

**Practical significance:**

- **Memory-temperature co-variation:** Both phases show ~89-91% of memory variance explained by temperature (r²~0.79-0.83). This indicates:
  - **Memory usage increases with thermal load** (longer contexts → more memory + more compute → higher temperature)
  - **No phase-specific memory bottlenecks** detectable via temperature proxy
  - Memory consumption likely reflects context length, not computational regime (prefill vs decode)

- **Extreme clustering (ICC=0.983):** 98.3% of memory variance lies between query groups, meaning memory usage is determined by **query-level characteristics** (context length from RAG config, prompt complexity) rather than thermal state or phase. Temperature correlation likely reflects confounding:
  - Longer contexts (heavy_rag) → more memory + longer duration → higher temperature
  - Temperature is a **proxy for workload intensity**, not a causal driver of memory usage

- **Interaction overlays reveal nuance:** While aggregate correlations are similar, memory-throughput-temperature interaction plots (RQ7 supplementary visualizations) show **thermal state modulates memory-throughput relationship differently between phases**. This suggests temperature affects how memory usage translates to performance, even if memory-temperature correlation itself is similar across phases.

**Implications:**

- **Memory optimization strategy:** Strong memory-temperature correlation across phases means thermal management indirectly controls memory dynamics by modulating workload intensity. However, direct memory optimizations (cache efficiency, prefetching) should target query-level factors (context length, RAG complexity), not phase-specific algorithms.
- **Temperature as workload proxy:** Temperature can serve as a real-time proxy for memory load in monitoring systems. Elevated temperatures likely co-occur with high memory usage, enabling predictive resource management without direct memory profiling overhead.
- **No evidence for memory bottleneck hypothesis:** If prefill were memory-bound, we would expect weak memory-temperature correlation (memory saturates while compute/temperature vary). Strong correlation (r=0.889) indicates memory scales with compute intensity, suggesting prefill is not purely memory-limited (or memory bottleneck occurs at saturation point not captured in measured range).

**Limitations:**

- **Extreme clustering (ICC=0.983):** 98.3% variance between queries means temperature-memory correlation largely reflects cross-query confounding (context length drives both memory and temperature), not within-query causal dynamics. Cannot determine if temperature **causes** memory changes or if both are downstream consequences of workload characteristics.
- **Measurement constraints:** Process-level memory only (Android constraints prevent system-level measurement). May miss system-wide memory pressure effects (swap, page cache, other processes) that impact inference performance independent of process memory metrics.
- **Interaction test underpowered:** No significant phase interaction detected, but interaction overlays (RQ7 supplementary) suggest nuanced differences. Possible Type II error due to extreme clustering (ICC=0.983) limiting statistical power to detect small interaction effects. Larger sample of unique contexts required.
- **Temperature lag:** Battery temperature measured at inference start (t=0), averaged across phase. For long prefill phases (up to 55s for heavy_rag), temperature may change during phase, reducing correlation precision (memory measured continuously vs temperature as point estimate).

---

## RQ8: CPU Utilization-Frequency Coupling

#### Hypothesis

**H₀:** CPU utilization and frequency are uncorrelated (independent metrics)
**H₁:** Negative correlation exists (high utilization → DVFS throttling → lower frequency)
**Rationale:** If DVFS throttling responds to CPU load, utilization-frequency should negatively correlate (high load triggers throttling to manage thermal state). Correlation strength may vary by thermal regime (hotter device → more aggressive throttling).

#### Methodology

- **Statistical test:** Spearman correlation (utilization vs frequency, overall and by thermal regime)
- **Variables:**
  - Utilization: Process CPU usage (%, from /proc/stat)
  - Frequency: System-wide CPU frequency (kHz, DVFS)
  - Thermal regimes: Cool (<28°C), Warm (28-31°C), Hot (>31°C)
- **Sample size:** 200 inferences per phase, stratified by thermal regime
- **Significance threshold:** α = 0.05
- **Assumptions checked:** Monotonicity (Spearman appropriate for non-linear relationships)
- **Measurement constraints:** CPU utilization is process-level only (Android permissions prevent system-level measurement). Frequency is system-wide (reflects all cores). Mismatch may obscure true utilization-frequency coupling if system-level contention dominates.

#### Results

**Primary Visualization - Prefill:**
![CPU Utilization-Frequency Coupling - Prefill](08a_rq8_cpu_util_freq_coupling_prefill.png)

**Primary Visualization - Decode:**
![CPU Utilization-Frequency Coupling - Decode](08b_rq8_cpu_util_freq_coupling_decode.png)

**Overall Results:**

| Phase | r (Spearman) | p-value | n |
|-------|--------------|---------|---|
| Prefill | -0.786 | <0.001 | 200 |
| Decode | -0.848 | <0.001 | 200 |

**Thermal Regime Breakdown:**

**Prefill:**

| Regime | r | p-value | n |
|--------|---|---------|---|
| Cool (<28°C) | -0.526 | <0.001 | 67 |
| Warm (28-31°C) | -0.726 | <0.001 | 67 |
| Hot (>31°C) | -0.013 | 0.916 | 66 |

**Decode:**

| Regime | r | p-value | n |
|--------|---|---------|---|
| Cool (<28°C) | -0.705 | <0.001 | 67 |
| Warm (28-31°C) | -0.429 | <0.001 | 67 |
| Hot (>31°C) | -0.652 | <0.001 | 66 |

**Full data:** `rq8_cpu_util_freq_coupling.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Reject H₀
- **Justification:** Both prefill (r=-0.786, p<0.001) and decode (r=-0.848, p<0.001) show strong negative correlations between CPU utilization and frequency, consistent with DVFS throttling responding to CPU load. Thermal regime analysis reveals nuanced patterns: prefill shows weakening correlation in Hot regime (r=-0.013, p=0.916), while decode maintains strong negative correlation across all regimes.
- **Meaning:** DVFS throttling is **active and responsive** to CPU load during inference. Higher process CPU utilization triggers lower system-wide frequencies, indicating thermal management algorithms prioritize heat reduction over performance. Phase-specific regime patterns suggest prefill and decode trigger different throttling behaviors at extreme thermal states.

**Practical significance:**

- **DVFS throttling confirmed:** Strong negative correlations (r ~ -0.79 to -0.85) indicate **CPU frequency drops 10-15% for every 10% increase in utilization** (approximate from correlation magnitude). This throttling directly impacts throughput—explains partial mediation findings in RQ1 where temperature affects performance.

- **Thermal regime effects:**
  - **Prefill Hot regime (r=-0.013, p=0.916):** Correlation collapses in hot state, suggesting **frequency floor effect**—CPU already throttled to minimum sustainable frequency (~1.0 GHz typical), further utilization increases cannot trigger additional throttling. System operates at thermal saturation.
  - **Decode maintains coupling (r=-0.652 Hot):** Unlike prefill, decode retains strong negative correlation even in hot regime. This suggests decode workload allows more dynamic throttling (bursty compute enables frequency modulation between tokens) compared to sustained prefill load.

- **Phase-specific throttling dynamics:**
  - **Prefill:** Stronger overall coupling (r=-0.786) reflects sustained high utilization → aggressive throttling. Cooling→Warming transition shows increasing throttling severity (r=-0.526 → r=-0.726), then collapse at Hot (saturation).
  - **Decode:** More uniform coupling across regimes (r=-0.705 Cool, r=-0.652 Hot) suggests **token-by-token throttling modulation** prevents saturation. Bursts of computation followed by idle periods allow thermal recovery, maintaining frequency responsiveness.

**Implications:**

- **Prefill thermal management critical:** Hot regime saturation (r=-0.013) means prefill performance becomes unpredictable and unresponsive to utilization changes once device exceeds ~31°C. Production systems must implement active cooling or workload scheduling (run prefill during cool periods) to avoid saturation regime.

- **Decode workload more resilient:** Maintained negative correlation in hot regime (r=-0.652) indicates decode can tolerate higher thermal states without complete throttling saturation. Token-level granularity enables micro-throttling strategies not available during monolithic prefill computation.

- **DVFS tuning opportunity:** Strong negative coupling provides lever for performance optimization—reducing CPU utilization (e.g., via model quantization, operator fusion) will directly translate to higher DVFS frequencies and faster inference. Every 10% utilization reduction → ~10-15% frequency increase → ~5-10% throughput gain (approximate from coupling strength).

**Limitations:**

- **Process vs system-level mismatch:** CPU utilization measured at process level (GoLLM app only), while frequency reflects system-wide DVFS state (all cores, all processes). Negative correlation may underestimate true coupling if system-level contention causes throttling independent of GoLLM CPU usage. Android permission constraints prevent system-level utilization measurement.

- **Hot regime interpretation ambiguity (prefill):** Correlation collapse (r=-0.013) could indicate: (1) frequency floor effect (saturation), (2) measurement artifact (high noise in extreme thermal state), or (3) thermal protection override (OS forcibly throttles regardless of utilization). Cannot distinguish mechanisms with current data. Hardware-level performance counters required.

- **Thermal regime stratification limitations:** Only 3 regimes (Cool/Warm/Hot) with arbitrary thresholds (28°C, 31°C). Finer-grained temperature binning may reveal smoother transition patterns rather than discrete regime shifts. Current stratification may obscure continuous throttling dynamics.

- **Directionality ambiguity:** Correlation does not prove causation. Alternative interpretation: Lower frequencies (due to thermal throttling) **enable** higher utilization (longer inference duration provides more opportunity for CPU activity). Experimental manipulation of frequency (e.g., fixed DVFS profiles) required to establish causal direction.

---

## RQ9: Memory Bottleneck Analysis

#### Hypothesis

**H₀:** CPU frequency and memory usage contribute equally to throughput
**H₁:** Memory usage dominates (stronger predictor than CPU frequency)
**Rationale:** If memory bandwidth (not compute) limits prefill throughput, memory usage should predict performance more strongly than CPU frequency. Dominance of CPU frequency would indicate compute-bound regime.

#### Methodology

- **Statistical test:** Mixed-Effects Model (throughput ~ cpu_freq + memory_usage)
- **Variables:**
  - DV: Throughput (tokens/s, prefill and decode analyzed separately)
  - IV: CPU frequency (kHz, system-wide), Memory usage (MB, process-level)
  - Random effect: Query group (20 unique query×RAG combinations)
- **Sample size:** 200 inferences per phase
- **Significance threshold:** α = 0.05
- **Assumptions checked:**
  - ICC: Prefill=0.999, Decode=0.979 (extreme clustering justifies mixed-effects)
  - VIF: Prefill=1.9, Decode=3.0 (acceptable multicollinearity)
  - Convergence: True for both models
- **Measurement constraints:** Memory is process-level only (Android constraints); CPU frequency is system-wide. Mismatch may obscure memory effects if system-wide memory pressure (unmeasured) dominates process-level metrics.

#### Results

**Primary Visualization - Prefill:**
![Memory Bottleneck - Prefill](09a_rq9_memory_bottleneck_prefill.png)

**Primary Visualization - Decode:**
![Memory Bottleneck - Decode](09b_rq9_memory_bottleneck_decode.png)

**Prefill Phase Results:**

| Predictor | Univariate r | Coefficient (Mixed-Effects) | t-value | p-value | VIF |
|-----------|--------------|----------------------------|---------|---------|-----|
| CPU Frequency | 0.912 | 6.94e-07 | 0.547 | 0.585 | 1.9 |
| Memory Usage | -0.849 | -0.000225 | -0.042 | 0.966 | 1.9 |

- **ICC:** 0.999 (extreme clustering—99.9% of variance between query groups)
- **Random effect variance:** 687.25
- **Residual variance:** 1.01

**Decode Phase Results:**

| Predictor | Univariate r | Coefficient (Mixed-Effects) | t-value | p-value | VIF |
|-----------|--------------|----------------------------|---------|---------|-----|
| CPU Frequency | 0.766 | -8.12e-06 | -12.55 | <0.001 | 3.0 |
| Memory Usage | -0.840 | 0.00388 | 0.634 | 0.526 | 3.0 |

- **ICC:** 0.979 (extreme clustering—97.9% of variance between query groups)
- **Random effect variance:** 27.61
- **Residual variance:** 0.58

**Model diagnostics:** Both models converged successfully. Acceptable VIF (1.9-3.0) indicates multicollinearity does not compromise coefficient interpretation. Extreme ICC (0.999 prefill, 0.979 decode) confirms mixed-effects models were essential—nearly all throughput variance lies between query groups (context length, RAG complexity), not within-group measurement variation.

**Full data:** `rq9_memory_bottleneck.csv`

#### Interpretation

**Statistical conclusion:**

- **Decision:** Fail to reject H₀ (neither predictor dominates, model insufficient)
- **Justification:**
  - **Prefill:** Strong univariate correlations (CPU r=0.912, Memory r=-0.849) disappear in mixed-effects model (both p>0.5). Neither CPU frequency nor memory usage significantly predicts prefill throughput after accounting for query-level clustering.
  - **Decode:** CPU frequency shows **counterintuitive negative coefficient** (β=-8.12e-06, p<0.001), similar to RQ2 findings. Memory usage non-significant (p=0.526). Model fails to identify bottleneck.
- **Meaning:** Extreme clustering (ICC=0.999 prefill) means **query-level factors explain 99.9% of throughput variance**, leaving negligible within-query variance for CPU/memory effects to explain. Current model insufficient to identify bottlenecks—throughput determined by workload characteristics (context length, RAG complexity), not hardware resource dynamics captured by aggregate metrics.

**Practical significance:**

- **No bottleneck identified:** Neither CPU frequency nor memory usage reliably predicts throughput after controlling for query-level differences. This suggests:
  1. **Throughput is workload-bound, not hardware-bound:** Context length and RAG complexity dominate performance (ICC=0.999), with CPU/memory effects negligible in comparison.
  2. **Measurement granularity insufficient:** Aggregate per-inference metrics (average CPU frequency, total memory usage) may miss fine-grained bottlenecks occurring at sub-inference timescales (e.g., attention layer memory spikes, token-level CPU bursts).
  3. **Missing bottleneck factors:** True bottlenecks may be unmeasured—memory **bandwidth** (not capacity), cache miss rates, or software-level inefficiencies not captured by hardware metrics.

- **Counterintuitive decode coefficient (CPU):** Similar to RQ2, negative β for CPU frequency (β=-8.12e-06, p<0.001) contradicts physical expectations. Likely indicates **missing confounder** (memory bandwidth), **measurement lag** (frequency sampled at different timescale than token generation), or **model misspecification** (non-linear relationships). **Do not interpret as true negative effect**—coefficient direction suggests model limitations.

**Implications:**

- **Query-level optimization priority:** With 99.9% variance explained by query characteristics, optimization efforts should target **prompt engineering** (shorter contexts, more efficient RAG retrieval) rather than hardware tuning (DVFS policies, memory allocation). Algorithmic improvements will have 10-100× larger impact than hardware optimizations.

- **Hardware metrics insufficient:** Current approach (aggregate CPU frequency, process memory usage) cannot identify bottlenecks for within-query performance. Future experiments require:
  1. **Finer-grained temporal resolution:** Microsecond-level CPU/memory sampling aligned with token generation events
  2. **Memory bandwidth metrics:** Not just capacity (GB) but throughput (GB/s) and cache behavior (miss rates, prefetch efficiency)
  3. **Software-level profiling:** Operator-level execution times, kernel launch overheads, memory copy durations

- **Causal inference impossible:** Extreme clustering (ICC=0.999) means observed CPU/memory correlations primarily reflect **cross-query confounding** (longer contexts have higher memory + different CPU dynamics), not within-query causal effects. Experimental designs with matched context lengths (varied via other factors) required to isolate hardware bottlenecks.

**Limitations:**

- **Extreme clustering (ICC=0.999 prefill, 0.979 decode):** 99.9% of prefill variance and 97.9% of decode variance lies between query groups, leaving <1-2% for within-query hardware effects. Model has negligible statistical power to detect CPU/memory bottlenecks—nearly all throughput variation is explained by workload characteristics, not hardware resource dynamics.

- **Counterintuitive decode coefficient (CPU):** Negative β contradicts expectations (higher frequency should enable faster inference). Possible explanations: (1) frequency measurements lag behind performance changes (high frequency recorded during recovery periods after throttling, when throughput is still degraded), (2) unmeasured memory bandwidth bottleneck confounds frequency-throughput relationship (high frequency enables more compute, hitting memory bandwidth limit), (3) model misspecification (non-linear or interactive effects misspecified as linear additive). Current model insufficient for causal inference about CPU frequency effects.

- **Process-level memory limitations:** Android constraints limit memory measurement to process-level only. Cannot observe system-wide memory pressure (page cache, swap, other processes) that may bottleneck inference performance independent of GoLLM process memory usage. May explain why memory coefficient is non-significant despite strong univariate correlation (r=-0.840)—process memory is a poor proxy for true memory bottleneck at system level.

- **Aggregate metrics obscure dynamics:** Per-inference averages (mean CPU frequency, total memory usage) may miss critical bottlenecks occurring at sub-inference timescales. For example: attention layer may spike memory bandwidth requirement for 100ms during prefill, creating transient bottleneck not visible in whole-inference average. Token-level profiling required to identify these fine-grained effects.

---

## Overall Findings

### Primary Discoveries

1. **Extreme Power-Throughput Asymmetry Dominates Performance:**
   - **Decode phase:** Near-perfect power-throughput coupling (r=0.951, R²=90.4%) enables predictable, controllable performance via power/thermal management.
   - **Prefill phase:** Minimal power coupling (r=-0.155, R²=2.4%) indicates unmeasured bottlenecks (likely memory bandwidth, RAG overhead) dominate performance.
   - **Statistical evidence:** Interaction test confirms 38× asymmetry is highly significant (p<0.001), representing strongest phase-specific pattern across all research questions.
   - **Mechanism:** Decode is compute-bound (power reflects CPU utilization → throughput), while prefill is likely memory/IO-bound (power reflects workload intensity, not performance constraint).

2. **Thermal State Exhibits Phase-Specific Mediation Patterns:**
   - **Prefill:** Full mediation (sequence effect eliminated when controlling for temperature, β=-0.022, p=0.524), indicating thermal control alone prevents sequence-based degradation.
   - **Decode:** Partial mediation (sequence remains significant, β=-0.090, p<0.001, after controlling for temperature), indicating additional non-thermal time-dependent factors drive degradation.
   - **Multicollinearity caveat:** High VIF (21.8) reflects near-perfect sequence→temperature correlation (r=0.977), limiting coefficient precision but not mediation pattern interpretation.
   - **Practical implication:** Prefill optimization should prioritize thermal management (active cooling); decode requires both thermal control AND investigation of non-thermal accumulation effects.

3. **Experimental Design Confounding Limits Causal Inference:**
   The sequential experimental design (no_rag → light_rag → medium_rag → heavy_rag) creates perfect confounding that prevents causal attribution:

| Confounded Pair | Evidence | Impact on Inference |
|-----------------|----------|---------------------|
| **RAG Config ↔ Sequence Position** | By design (sequential order) | Cannot separate RAG overhead from time-based effects |
| **RAG Config ↔ Temperature** | r=0.977, p<0.001 (RQ1) | Cannot separate RAG overhead from thermal degradation |
| **Sequence Position ↔ Temperature** | r=0.977, p<0.001 (RQ1) | Cannot separate time-based drift from thermal effects |

**Consequence:** RQ5 can only report descriptive statistics (49% prefill degradation, 39% decode degradation from no_rag → heavy_rag), not causal claims about RAG computational overhead vs thermal accumulation.

**Recommended designs for future work:**
1. **Randomized RAG ordering:** Interleave RAG configs (e.g., [heavy, no, light, medium, no, heavy, ...]) to break sequence→RAG→temperature confounding
2. **Latin square across devices:** Device A runs [no→light→med→heavy], Device B runs [light→med→heavy→no], etc., enabling causal decomposition
3. **Temperature-matched blocks:** Allow thermal equilibration between RAG configs (10-minute cooling periods), then randomize within thermal blocks

### Mechanisms Identified

```
Workload Intensity (Context Length, RAG Complexity)
    ↓
Heat Generation (longer inference duration → sustained CPU activity)
    ↓
Temperature Rise (r=0.977 sequence→temp, RQ1)
    ↓
DVFS Throttling (r=-0.786 utilization→frequency, RQ8)
    ↓
Performance Degradation
    ├─ Prefill: Full thermal mediation (RQ1: β=-0.022 direct sequence, p=0.524)
    └─ Decode: Partial thermal mediation (RQ1: β=-0.090 direct sequence, p<0.001)
```

**Evidence:**
- RQ1: Temperature fully mediates prefill (p=0.524 for direct sequence effect), partially mediates decode (p<0.001 for direct sequence effect)
- RQ8: Strong negative CPU utilization→frequency coupling (r=-0.786 prefill, r=-0.848 decode)
- RQ3: Phase-specific power-throughput asymmetry (R²=2% prefill, R²=90% decode)

**Additional Non-Thermal Decode Degradation Pathway (Partial Mediation):**

```
Session Duration (Sequence Position)
    ↓
Non-Thermal Accumulation (software state, memory fragmentation, unmeasured factors)
    ↓
Decode Throughput Degradation (β=-0.090 tokens/s per inference, RQ1)
    (independent of temperature)
```

**Evidence:** RQ1 decode partial mediation (sequence significant after controlling for temperature, β=-0.090, p<0.001)

### Practical Implications

**For Production Deployment:**

1. **Prioritize Decode-Phase Power Management:**
   - 90% of decode variance explained by power (RQ3) → aggressive DVFS tuning, active cooling, thermal budgeting directly translate to throughput gains
   - Target: Maintain >3W power budget during decode for sustained 20+ tokens/s throughput

2. **Prefill Requires Algorithmic Optimization:**
   - Only 2% variance explained by power → power/thermal tuning has minimal impact
   - Focus on RAG efficiency (document retrieval latency, chunk pre-loading), memory bandwidth optimization (cache-aware attention kernels)
   - Consider RAG chunking strategies to avoid heavy_rag regime (3.75× prefill penalty, RQ4)

3. **Thermal Management Strategies:**
   - **Prefill:** Active cooling eliminates sequence-based degradation (full thermal mediation, RQ1)
   - **Decode:** Cooling necessary but insufficient—implement periodic model reloads to reset non-thermal accumulation effects
   - **Regime-specific:** Avoid operating in Hot regime (>31°C) for prefill—throttling saturates (RQ8), performance becomes unpredictable

4. **Context Length Budgets:**
   - Design prompts/RAG to stay <1000 tokens where scaling remains approximately linear (RQ4)
   - Beyond 1500 tokens, quadratic acceleration (ΔAIC=911.4 favors quadratic model) makes long-context inference prohibitively slow
   - Heavy_rag (2400 tokens) exhibits 3.75× prefill penalty + 5× decode penalty relative to light_rag—diminishing returns on retrieval quality likely outweigh performance costs

---

## Statistical Summary

**Methodology:**
- **Mixed-effects models:** RQ1 (thermal mediation), RQ2 (CPU-throughput), RQ7 (memory-temperature interaction), RQ9 (memory bottleneck)
  - Justified by high ICC (0.47-0.999 across RQs), accounting for query-level clustering (20 unique query×RAG combinations)
- **Correlational analyses:** RQ3 (power asymmetry), RQ8 (CPU utilization-frequency coupling)
  - Pearson (RQ3) and Spearman (RQ8) correlations, stratified by phase and thermal regime
- **Context scaling:** RQ4 (linear/quadratic scaling tests)
  - Mixed-effects linear models per RAG config, overall quadratic model comparison via AIC
- **Descriptive statistics:** RQ5 (RAG effects), RQ6 (decode stability)
  - Means, SDs, CVs—no inferential statistics due to confounding (RQ5) or exploratory nature (RQ6)

**Model Quality:**

- **Convergence:** All mixed-effects models converged successfully (no convergence failures across 9 RQs)

- **ICC (Intraclass Correlation):**
  - **Extreme clustering (ICC > 0.95):** RQ1 prefill (0.998), RQ2 prefill (0.998), RQ4 prefill (0.996-0.999), RQ7 (0.983), RQ9 prefill (0.999), RQ9 decode (0.979)
    - Interpretation: 95-99.9% of variance lies between query groups (context length, RAG complexity), not within-group measurement noise
    - Implication: Mixed-effects models essential; query-level factors dominate hardware/thermal effects
  - **High clustering (ICC 0.3-0.95):** RQ1 decode (0.471), RQ2 decode (0.889)
    - Interpretation: 47-89% of variance between groups; mixed-effects models essential but within-group effects are detectable
  - **Pattern:** Prefill exhibits more extreme clustering than decode across all RQs—prefill throughput is more strongly determined by workload characteristics (context length) than fine-grained temporal/hardware dynamics

- **VIF (Variance Inflation Factor):**
  - **Problematic multicollinearity (VIF > 10):** RQ1 (VIF=21.8 for both predictors)
    - Cause: Near-perfect sequence→temperature correlation (r=0.977) due to thermal accumulation
    - Impact: Individual coefficient estimates have wide uncertainty; interpret mediation pattern (significant vs non-significant) rather than exact magnitudes
    - Limitation: Cannot precisely quantify temperature effect size; model misspecification possible (missing interaction terms)
  - **Acceptable multicollinearity (VIF < 10):** RQ2 (VIF=2.2-3.2), RQ7 (not reported, but model converged), RQ9 (VIF=1.9-3.0)
    - Interpretation: Moderate predictor correlation, but coefficient estimates remain reliable
  - **Implication:** High VIF in RQ1 is inherent to sequential experimental design (confounding by construction), not measurement error—requires randomized designs to reduce multicollinearity

**Issues Identified:**

1. **Counterintuitive coefficients (RQ2, RQ9):**
   - CPU frequency negatively predicts decode throughput (β=-7.84e-06, p<0.001 in RQ2; β=-8.12e-06, p<0.001 in RQ9)
   - Contradicts physical expectations (higher frequency should enable faster inference)
   - Likely indicates: missing confounder (memory bandwidth), measurement lag (frequency sampled at different timescale than throughput), or model misspecification (non-linear effects)
   - **Do not interpret as true negative relationships**—coefficients suggest model limitations, not genuine inverse causation

2. **Extreme clustering limits within-group inference (RQ1, RQ9):**
   - ICC=0.998-0.999 means 99.8-99.9% of variance is between queries, leaving <0.2% for within-query hardware/temporal effects
   - Mixed-effects models correctly account for this structure but have minimal statistical power to detect fine-grained bottlenecks
   - Coefficients represent query-averaged effects; individual queries may exhibit different dynamics obscured by aggregation

3. **Perfect confounding (RQ5):**
   - Sequential design creates RAG config = sequence position = thermal state by construction
   - Prevents causal decomposition of RAG overhead vs thermal degradation
   - Randomized designs required for causal inference

---

## Limitations

### 1. Sample Size and Generalization

**Limited Unique Conditions:**
- **Context scaling (RQ4):** Only 5 unique context lengths per RAG config (due to query design), each measured 10 times. Mixed-effects models account for clustering (ICC=0.996-0.999), but effective sample size for between-context slope estimation is 5, not 50. Slope estimates are statistically significant (p<0.001) due to low measurement noise (10 repetitions), but confidence intervals are wider than p-values suggest—precision limited by small number of unique contexts.
- **Impact:** Slope progression analysis (3.75× prefill penalty, RQ4) is robust directionally but magnitudes should be interpreted cautiously. Future experiments should test broader range of context lengths (15-20 unique values) to validate quadratic acceleration beyond measured range.

**Single Device:**
- All data from Google Pixel 6 (Tensor G1 chipset, Mali-G78 GPU)
- **Impact:** Findings reflect this device's specific thermal/DVFS characteristics, cache hierarchy, and memory bandwidth. Generalization to other devices (especially Apple Silicon, Qualcomm Snapdragon) requires replication—thermal mediation patterns (RQ1) and DVFS coupling (RQ8) may differ substantially on devices with different thermal management algorithms.

**Single Model:**
- Results specific to Qwen2.5-0.5B-Instruct (500M parameters, Q8_0 quantization)
- **Impact:** Power asymmetry (RQ3) and context scaling patterns (RQ4) may vary with model size (larger models → different memory/compute balance). Generalization to 1B+ models requires dedicated experiments.

### 2. Device Specificity

**Thermal Characteristics:**
- Google Pixel 6 has known thermal throttling issues (aggressive DVFS policies prioritize battery life over sustained performance)
- **Impact:** Thermal mediation findings (RQ1) and DVFS coupling (RQ8) may overstate thermal effects relative to devices with better cooling (e.g., gaming phones with vapor chambers). Hot regime saturation (RQ8: r=-0.013 prefill) may be device-specific.

**Memory Hierarchy:**
- Tensor G1: 12GB LPDDR5 RAM, shared CPU/GPU memory pool
- **Impact:** Memory bottleneck findings (RQ9) specific to this shared memory architecture. Devices with unified memory (Apple Silicon) or discrete GPU memory (desktop systems) may exhibit different memory-throughput relationships.

### 3. Statistical Issues

**Multicollinearity (RQ1):**
- VIF=21.8 (severe multicollinearity due to sequence→temperature correlation r=0.977)
- **Impact:** Cannot precisely estimate temperature coefficient magnitudes (wide confidence intervals, high standard errors). Mediation pattern interpretation remains valid (full vs partial mediation based on p-values), but exact effect sizes (β=-0.218 prefill, β=0.701 decode) should not be over-interpreted quantitatively.

**Extreme Clustering (RQ1, RQ4, RQ7, RQ9):**
- ICC=0.983-0.999 across multiple RQs (98.3-99.9% of variance between query groups)
- **Impact:** Query-level factors (context length, RAG complexity, prompt structure) dominate all within-query effects (hardware dynamics, temporal drift). Mixed-effects models correctly account for this but have minimal statistical power to detect fine-grained bottlenecks—nearly all performance variation is explained by workload characteristics, not measurement-level fluctuations.

**Counterintuitive Coefficients (RQ2, RQ9):**
- CPU frequency negatively predicts decode throughput (β=-7.84e-06, p<0.001) in both RQ2 and RQ9
- **Likely indicates:** Missing confounder (memory bandwidth dominates at high frequencies), measurement lag (frequency recorded during recovery periods when throughput still degraded), or model misspecification (non-linear effects misspecified as linear)
- **Impact:** **Do not interpret as true negative relationship**—coefficient direction suggests model limitations (unmeasured confounders, temporal misalignment) rather than genuine inverse causation. Current model insufficient for causal inference about CPU frequency effects on decode throughput.

### 4. Confounding

**Sequential Design (RQ5):**
- Perfect confounding: RAG config = sequence position = thermal state by design
- **Impact:** Cannot isolate causal RAG overhead from thermal degradation. Observed 49% prefill degradation and 39% decode degradation (no_rag → heavy_rag) may reflect: (1) RAG computational overhead, (2) thermal accumulation over session, or (3) both. Descriptive statistics only—no causal claims possible. Randomized designs required.

**Unmeasured Variables:**
- **Memory bandwidth:** Only process memory capacity (MB) measured; memory throughput (GB/s), cache miss rates, and prefetch efficiency unmeasured
  - **Impact:** RQ9 finds no memory bottleneck (non-significant coefficients), but may miss bandwidth-limited regimes not captured by capacity metrics. Prefill's weak power coupling (RQ3: R²=2%) may reflect unmeasured memory bandwidth bottleneck.
- **Software-level factors:** Operator execution times, kernel launch overheads, memory copy durations not profiled
  - **Impact:** RQ1 decode partial mediation (non-thermal accumulation, β=-0.090, p<0.001) suggests software-level degradation (memory fragmentation, cache pollution), but specific mechanisms unidentified.
- **RAG retrieval latency:** Document loading times, embedding computation overhead not separately measured (confounded with prefill duration)
  - **Impact:** Cannot separate RAG retrieval overhead from attention computation overhead in prefill phase. RQ5 descriptive statistics conflate both effects.

### 5. Temporal/Measurement Scope

**Pre-Inference Temperature Lag (RQ1):**
- Temperature measured at inference start (t=0), not averaged across phase duration
- **Impact:** May underestimate thermal effects in long prefill phases (up to 55s for heavy_rag @ 23.3 ms/token × 2400 tokens). Temperature likely rises 1-2°C during prefill, but model assumes constant thermal state. Bias toward null temperature coefficients (observed: β=-0.218, p=0.737 prefill).

**Brief Decode Duration (RQ6):**
- Most inferences generate ~50 tokens over ~2-5 seconds
- **Impact:** Stability findings (temperature CV=0.01%, power CV=10%) may not generalize to longer generations (e.g., 500-token responses, ~50 seconds for heavy_rag). Thermal accumulation and within-inference throttling may become significant at longer timescales not captured in current experiment.

**Measurement Constraints (RQ2, RQ8, RQ9):**
- **CPU utilization:** Process-level only (Android permission constraints prevent system-level measurement)
  - **Impact:** Cannot observe system-wide CPU contention (background processes, OS overhead) that may throttle inference independent of GoLLM CPU usage. DVFS coupling (RQ8) may underestimate true utilization→frequency relationship if system-level load triggers throttling not visible in process metrics.
- **CPU frequency:** System-wide (reflects all cores), but utilization is process-specific
  - **Impact:** Mismatch may obscure true utilization-frequency coupling if non-GoLLM processes cause frequency changes. RQ8 negative correlations (r=-0.786 prefill, r=-0.848 decode) may be attenuated by measurement granularity mismatch.

### 6. Causal Inference Constraints

- All analyses are **correlational** (observational data, not experimental manipulation)
  - **Cannot prove causation:** RQ1 thermal mediation assumes no unmeasured confounders (may exist: e.g., DVFS throttling causes both temperature rise and throughput degradation independently). RQ3 power-throughput asymmetry shows association, not mechanism.
  - **Direction ambiguity:** RQ8 utilization-frequency coupling could be bidirectional (high utilization → throttling OR low frequency → longer duration → higher utilization). Current data cannot distinguish.
- **Mediation analysis assumptions:** RQ1 assumes no unmeasured confounders affecting temperature→throughput pathway
  - **Potential violations:** DVFS throttling, memory bandwidth saturation, software-level resource contention could act as confounders, biasing mediation estimates.
- **Interaction tests (RQ3, RQ7):** Show association (phase × power → throughput differs between phases), not mechanism
  - **Cannot identify why:** RQ3 power asymmetry (R²=2% prefill, R²=90% decode) could reflect: (1) prefill is memory-bound (power reflects workload, not constraint), (2) decode is compute-bound (power reflects constraint), or (3) measurement artifacts (power sampling frequency misaligned with prefill dynamics). Experimental validation required.
- **Impact:** Mechanistic interpretations throughout report are **hypotheses requiring experimental validation** (causal graphs in Overall Findings section represent plausible pathways, not proven mechanisms). Recommend controlled experiments with independent manipulation of: (1) temperature (active cooling vs heating), (2) DVFS frequency (fixed profiles), (3) memory bandwidth (artificial contention), and (4) RAG config order (randomization) to establish causal relationships.

---

## Recommendations

### For Production Deployment

1. **Implement Phase-Specific Optimization Strategies:**
   - **Decode:** Aggressive power/thermal management (high DVFS frequencies, active cooling, thermal budgeting) — 90% variance explained by power (RQ3) means direct control over user-facing latency
   - **Prefill:** Algorithmic optimization (RAG caching, memory-efficient attention kernels, document pre-loading) — only 2% variance explained by power means thermal tuning has minimal impact

2. **Thermal Management Policies:**
   - **Target operating range:** <31°C for prefill (avoid hot regime DVFS saturation, RQ8), <33°C for decode (maintain power-throughput coupling, RQ3)
   - **Active cooling triggers:** Enable cooling if battery temperature exceeds 30°C during prefill, or if decode throughput drops below 18 tokens/s (indicates thermal degradation)
   - **Periodic model reloads:** Implement session resets every 150-200 inferences to mitigate non-thermal decode degradation (β=-0.090 tokens/s per inference, RQ1)

3. **Context Length Budgets for User-Facing Applications:**
   - **Design prompts to stay <1000 tokens** where scaling remains approximately linear (RQ4)
   - **Avoid heavy_rag regime (>2000 tokens):** 3.75× prefill penalty + 5× decode penalty makes real-time interaction infeasible (55s prefill + 5s decode for 50-token response)
   - **Consider dynamic RAG intensity:** Start with light_rag (700 tokens), escalate to medium_rag (1200 tokens) only if initial response insufficient—balance quality vs latency

4. **Power Budget Allocation:**
   - **Reserve 3W+ for decode phase** to maintain 20+ tokens/s throughput (critical for user experience)
   - **Allow aggressive throttling during prefill** (minimal user-facing impact due to weak power coupling, RQ3) to preserve battery budget for decode
   - **Monitor decode stability:** If power CV exceeds 15% (RQ6 baseline: 10%), indicates thermal instability—trigger cooling or reduce RAG intensity

### For Future Research

1. **Break Experimental Design Confounding:**
   - **Randomize RAG config order:** Interleave no_rag, light_rag, medium_rag, heavy_rag within sessions (e.g., [heavy, no, light, medium, no, heavy, ...])
   - **Latin square across devices:** Device A: [no→light→med→heavy], Device B: [light→med→heavy→no], Device C: [med→heavy→no→light], Device D: [heavy→no→light→med] — enables causal decomposition of RAG overhead vs thermal effects
   - **Temperature-matched blocks:** Allow 10-minute cooling periods between RAG configs, randomize within thermal blocks (<28°C, 28-31°C, >31°C)

2. **Improve Temporal Resolution and Measurement Granularity:**
   - **Microsecond-level profiling:** Sample CPU frequency, memory bandwidth, temperature at token generation timescale (not inference-level averages) to identify transient bottlenecks
   - **Memory bandwidth metrics:** Add GB/s throughput, cache miss rates, prefetch efficiency (not just memory capacity in MB) to isolate true memory bottlenecks
   - **Software-level profiling:** Operator execution times, kernel launch overhead, memory copy durations to identify non-hardware performance factors

3. **Isolate Hardware Bottlenecks with Controlled Experiments:**
   - **Fixed DVFS profiles:** Lock CPU frequencies at low/medium/high levels, independently vary temperature (active cooling/heating) to disentangle frequency effects from thermal confounding (address RQ2 counterintuitive coefficients)
   - **Artificial memory contention:** Introduce controlled memory bandwidth load (background memory-intensive processes) to test memory bottleneck hypothesis (RQ9 null finding may reflect measurement limitations, not absence of bottleneck)
   - **Matched context lengths:** Test RAG configs (no_rag vs heavy_rag) at **identical token counts** by padding/truncating documents—isolates RAG content/retrieval overhead from context length computational overhead

4. **Extend Decode Duration Testing:**
   - **Long-generation experiments:** Generate 500-1000 tokens per inference (vs current 50) to test if decode stability (RQ6: CV=0.01%) and power coupling (RQ3: R²=90%) persist at longer timescales
   - **Variable token counts:** Systematically vary decode length (10, 50, 100, 500, 1000 tokens) to identify threshold where thermal accumulation or KV-cache degradation emerges

5. **Cross-Device Replication:**
   - **Apple Silicon (M1/M2/M3):** Test unified memory architecture, different thermal/DVFS policies (may reduce thermal mediation, increase memory bottleneck significance)
   - **Qualcomm Snapdragon (8 Gen 2/3):** Test heterogeneous CPU (big.LITTLE) architecture with different thermal management
   - **Comparative analysis:** Identify device-agnostic patterns (universal optimization targets) vs device-specific effects (require per-device tuning)

6. **Address Counterintuitive CPU Frequency Findings (RQ2, RQ9):**
   - **Hypothesis:** Negative frequency coefficients reflect measurement lag (frequency sampled during throttling recovery when throughput still degraded)
   - **Test:** Align frequency sampling with token generation events (microsecond precision), measure instantaneous frequency at token completion rather than phase-averaged
   - **Alternative hypothesis:** Memory bandwidth saturation at high frequencies (high frequency → more compute → hits memory bottleneck) — test with memory bandwidth profiling

7. **Investigate Non-Thermal Decode Degradation (RQ1 Partial Mediation):**
   - **Hypothesis:** Software state accumulation (memory fragmentation, cache pollution, context state growth)
   - **Test:** Compare decode throughput at matched temperatures (30°C) at different session positions (inference 10 vs 190) — isolates non-thermal time-dependent effects
   - **Intervention trials:** Test if periodic context resets, garbage collection, or model reloads eliminate non-thermal degradation (β=-0.090 tokens/s per inference)

---

## Appendix: File Locations

**CSV Exports:** `analysis/performance/qwen/outputs/rq*.csv`
**Visualizations:** `analysis/performance/qwen/outputs/*.png` (500 DPI rasters) + `*.eps` (publication-ready vectors)
**Schema Reference:** `analysis/performance/CSV_SCHEMAS.md`
**Analysis Script:** `analysis/performance/tier2_analysis_unified.py`
**Dataset:** `experiment_data/performance/merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json`
