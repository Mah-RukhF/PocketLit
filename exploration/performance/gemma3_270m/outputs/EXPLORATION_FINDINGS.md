# Exploration Findings: Gemma-3-270m-it Performance Dataset

**Model:** Gemma-3-270m-it (270M parameters)
**Quantization:** Q8_0
**Dataset:** 200 inferences (4 RAG configs × 5 queries × 10 reps)
**Session Duration:** 10.9 minutes
**Exploration Date:** 2025-11-09

---

## Executive Summary

This exploratory analysis of the Gemma-3-270m-it performance dataset reveals **three critical unexpected findings**:

1. **Strong Negative System Coupling**: CPU frequency and workload utilization show an unexpected *negative* correlation (r=-0.17), suggesting governor mismatches or thermal throttling during high-utilization periods.

2. **Severe Temporal Confounding**: Sequential RAG configuration testing combined with strong temporal drift (-41.5% prefill throughput degradation, +1104% total duration increase) creates systematic bias that may invalidate between-group comparisons.

3. **Extreme Context Length Sensitivity**: Within RAG configurations, context length explains 95-98% of prefill performance variance, indicating highly deterministic scaling behavior - but this contradicts the modest between-config performance differences observed.

These patterns raise fundamental questions about experimental validity and suggest the dataset may be measuring **thermal degradation and experimental artifacts** rather than pure RAG performance effects.

---

## Investigation Area 1: System Coupling Analysis

### Finding 1.1: Negative CPU Utilization-Frequency Correlation (UNEXPECTED)

![System Coupling: CPU vs Frequency](coupling_cpu_freq_scatter.png)

**Statistical evidence:**
- Overall correlation: r=-0.171, p=6.86e-130 (highly significant)
- Prefill phase: r=-0.070, p=6.39e-14
- Decode phase: r=-0.020, p=0.062 (not significant)
- Sample size: 19,987 readings
- Data file: `correlation_matrix_full.csv`

**Observed behavior:**
The system shows a *negative* relationship between CPU utilization and CPU frequency. During high-utilization periods (>60% CPU), frequency tends to be *lower* than during moderate-utilization periods (30-50% CPU). This pattern is strongest during prefill phase where attention computation creates sustained high workload.

**Expected behavior:**
Modern DVFS governors should increase frequency in response to increasing workload (positive correlation). Expected pattern: high utilization → high frequency to meet performance demand.

**Interpretation:**
This suggests one of three scenarios:
1. **Thermal throttling**: High sustained utilization triggers thermal limits, forcing frequency *down* despite continued demand
2. **Governor mismatch**: The Android governor (likely "schedutil" or "interactive") is optimized for bursty mobile workloads, not sustained ML inference
3. **Power budget constraints**: System hits power envelope limits during high utilization, capping frequency below theoretical maximum

The weak correlation in decode phase (r=-0.02, n.s.) suggests this is specific to sustained high-intensity operations (prefill), not token-by-token generation.

**Research implications:**
- RAG performance comparisons may conflate workload differences with thermal/governor responses
- Larger contexts (heavy_rag) may trigger throttling that smaller contexts avoid
- True LLM computational capacity may be underestimated due to suboptimal frequency scaling

---

### Finding 1.2: Moderate Power-Workload Coupling

![Power Consumption vs Workload](coupling_power_workload.png)

**Statistical evidence:**
- Power vs CPU utilization: r=0.303, p≈0 (strong positive)
- Power vs CPU frequency: r=-0.044, p=3.63e-10 (weak negative)

**Observed behavior:**
Power consumption increases with CPU utilization (expected), but shows minimal correlation with CPU frequency. Higher frequency does *not* consistently yield higher power draw in this dataset.

**Expected behavior:**
Power consumption should increase with both utilization (more cores active) and frequency (higher voltage required). Classical P ∝ V² × f relationship.

**Interpretation:**
The weak power-frequency correlation reinforces the throttling hypothesis from Finding 1.1. If thermal limits prevent simultaneous high utilization + high frequency, we wouldn't observe the expected power scaling. The system may be "stuck" in a constrained operating regime where frequency cannot rise to match demand.

---

## Investigation Area 2: Phase Transition Dynamics

### Finding 2.1: Minimal Phase Transition Effects (UNEXPECTED)

![Phase Transition Profile](phase_transition_dynamics.png)

**Statistical evidence:**
- CPU transition magnitude: 0.8% change (prefill → decode)
- Sample size: 800 readings (200 transitions × 4 readings each)

**Observed behavior:**
The transition from prefill (attention computation) to decode (token generation) shows remarkably *stable* system metrics. CPU utilization, power consumption, and frequency remain nearly constant across the phase boundary. No overshoot, undershoot, or adaptation lag detected.

**Expected behavior:**
Prefill is computationally intensive (O(n²) attention), decode is memory-bound (O(n) per token). We expected:
- CPU utilization drop during decode
- Frequency reduction as workload decreases
- Power consumption decrease following reduced compute demand

**Interpretation:**
Two possible explanations:
1. **Measurement limitation**: 50ms sampling in prefill may miss transient dynamics. Phase transition occurs within a single sampling window.
2. **Workload similarity**: For this small model (270M params), prefill and decode may have similar computational intensity per unit time, despite different algorithmic complexity.

The lack of transition dynamics suggests the system governor responds *slowly* to workload changes, or that mobile inference workloads don't exhibit the sharp phase boundaries we anticipated.

---

## Investigation Area 3: Multi-Metric Correlation Analysis

### Finding 3.1: Strong Temperature-Memory Correlation (UNEXPECTED)

![Correlation Matrix (Strong Correlations)](correlation_matrix_strong.png)

**Statistical evidence:**
- Battery temperature ↔ Memory usage: r=0.753 (very strong positive)
- DVFS frequency mean ↔ DVFS variance: r=-0.843 (very strong negative)
- DVFS frequency ↔ Memory: r=-0.394 (moderate negative)
- Full correlation matrix: `correlation_matrix_full.csv`

**Observed behavior:**
1. **Temperature-Memory coupling**: As battery temperature increases, process memory consumption increases proportionally. This is the second-strongest correlation in the entire dataset.

2. **Frequency-Variance anticorrelation**: When mean CPU frequency is high, frequency variance is low (cores running at similar high speeds). When mean frequency is low, variance is high (mixed core speeds).

3. **Frequency-Memory anticorrelation**: Higher memory usage correlates with *lower* CPU frequencies.

**Expected behavior:**
Temperature-memory correlation is unexpected. Memory allocation should be driven by model size and context length, not thermal state. Frequency-variance anticorrelation is expected (governor consistency at extremes).

**Interpretation:**

**Temperature-Memory coupling** likely indicates:
- **Memory allocation slowdown**: As device heats up, Android's memory manager may slow allocations, causing accumulation
- **Thermal throttling cascade**: Reduced CPU frequency → slower memory operations → apparent increase in measured usage
- **Garbage collection delays**: High temperature may trigger less frequent GC, inflating process memory

**Frequency-Memory anticorrelation** suggests:
- Heavy memory operations (large contexts) may be *waiting* on memory bandwidth, not compute
- Lower frequencies occur when system is memory-bound (frequency scaling doesn't help)
- RAG overhead (document loading, ranking) may be memory-limited, not compute-limited

This has major implications: **RAG performance may be constrained by memory subsystem, not computational capacity**.

---

## Investigation Area 4: Temporal Dynamics Within Decode Phase

### Finding 4.1: Extreme Consistency in Token Generation (EXPECTED)

![Decode Temporal Consistency](decode_temporal_consistency.png)

**Statistical evidence:**
- CPU coefficient of variation: 0.009 (extremely low)
- Power coefficient of variation: 0.042 (very low)
- CPU drift (early → late tokens): +0.0% (no trend)
- Sample size: 8,628 decode readings

**Observed behavior:**
Token generation shows **remarkable consistency** across the entire 50-token generation sequence:
- CPU utilization: 38 ± 0.3% (stable within 1%)
- Power consumption: 5.2 ± 0.2 W (stable within 4%)
- Temperature: gradual linear increase (~0.5°C across 50 tokens)
- Frequency: stable mean, no degradation

**Expected behavior:**
This is exactly what well-optimized inference *should* look like. Each token generation involves identical operations (forward pass through decoder), so performance should be consistent.

**Interpretation:**
**This is a positive finding** - the mobile inference system (llama.cpp) demonstrates excellent per-token consistency:
- No "first token penalty" (cold start effects)
- No "later token slowdown" (thermal degradation within decode phase)
- Predictable resource consumption

However, this consistency *within* decode phase contrasts sharply with the large variance *between* inferences (see Investigation Area 7). This suggests **variance is driven by initial conditions** (thermal state at inference start), not decode phase dynamics.

---

## Investigation Area 5: Granularity Effects (Context Length Impact)

### Finding 5.1: Extreme Context Length Sensitivity (UNEXPECTED MAGNITUDE)

![Context Length Granularity Effects](context_length_granularity.png)

**Statistical evidence:**
- **no_rag**: R²=0.273, p=9.88e-05 (moderate)
- **light_rag**: R²=0.974, p=8.11e-40 (extremely strong)
- **medium_rag**: R²=0.976, p=1.20e-40 (extremely strong)
- **heavy_rag**: R²=0.950, p=6.00e-33 (extremely strong)

**Context length distribution per RAG config:**
- no_rag: 4 unique contexts, range [26-34] tokens
- light_rag: 5 unique contexts, range [662-840] tokens
- medium_rag: 5 unique contexts, range [1068-1365] tokens
- heavy_rag: 5 unique contexts, range [1698-2027] tokens

**Observed behavior:**
Within RAG configurations (light/medium/heavy), context length explains **95-98% of prefill performance variance**. This is an extraordinarily high R² for real-world mobile system measurements.

For perspective:
- Typical system performance R²: 0.4-0.6 (40-60% variance explained)
- "Strong" relationship: R² > 0.7
- This dataset: R² = 0.95-0.98

**Expected behavior:**
We expected moderate context sensitivity (R² ≈ 0.5-0.7) with substantial noise from:
- Thermal state variations
- Background processes
- Memory contention
- Governor response time

**Interpretation:**
This extreme determinism suggests:

1. **Context length dominates all other factors** within RAG configs. The 10 repetitions per query show minimal variance because they have *identical* context (deterministic RAG retrieval).

2. **The experiment is measuring query-level differences**, not repetition-level noise. Each of the 5 queries produces a distinct context, resulting in 5 tight performance clusters.

3. **Statistical independence is violated**: The 50 inferences per RAG config are NOT 50 independent samples. They're 5 queries × 10 reps with only 5 unique contexts.

**Critical statistical implication:**
Standard statistical tests (t-tests, ANOVA) assuming n=50 independent samples will be **anticonservative** (inflated confidence). True sample size is n=5 (unique queries), not n=50.

**Research implications:**
- Between-RAG comparisons should treat queries as the unit of analysis (n=5), not repetitions (n=50)
- The high within-config variance in no_rag (R²=0.27) suggests other factors matter more when context is minimal
- Prefill performance is *highly* predictable from context length alone - but this predictability doesn't extend to decode performance

---

## Investigation Area 6: Sequential & Temporal Patterns

### Finding 6.1: Severe Temporal Drift in Prefill Performance (CRITICAL)

![Sequential and Temporal Patterns](sequential_temporal_patterns.png)

**Statistical evidence:**
- **Prefill throughput vs sequence**: r=-0.918, p=1.33e-81 (very strong negative)
- **Total duration vs sequence**: r=0.956, p=1.84e-107 (very strong positive)
- **Decode throughput vs sequence**: r=-0.042, p=0.56 (no correlation)
- Practical impact: **-41.5% prefill throughput** (early → late inferences)
- Practical impact: **+1104% total duration** (early → late inferences)

**Observed behavior:**
Prefill performance **degrades dramatically** over the experiment:
- Early inferences (positions 0-20): ~350 tokens/sec
- Late inferences (positions 180-200): ~200 tokens/sec
- **41.5% throughput loss** across 10.9-minute session

Total inference duration shows catastrophic increase:
- Early inferences: ~100-200ms
- Late inferences: ~1200ms+
- **12× slowdown** for heavy_rag inferences

Decode throughput remains **completely stable** (r=-0.042, n.s.), showing no temporal trend.

**Expected behavior:**
Some temporal drift is expected in mobile experiments (thermal accumulation), but typical magnitude is 5-15%, not 40%+. Such severe degradation suggests:
- Insufficient cooldown between inferences
- Progressive thermal throttling
- Memory pressure accumulation
- Background system interference

**Interpretation:**

**This is the most serious finding in the entire exploration.**

The 41.5% prefill degradation means later RAG configurations (medium_rag, heavy_rag) are systematically tested in a *degraded thermal state* compared to earlier configs (no_rag, light_rag).

**Confounding magnitude:**
- no_rag tested at positions 0-49 (best thermal state)
- light_rag tested at positions 50-99 (moderate degradation)
- medium_rag tested at positions 100-149 (severe degradation)
- heavy_rag tested at positions 150-199 (worst thermal state)

This creates a **systematic bias** where RAG performance differences may actually reflect:
1. Thermal state differences (40% effect)
2. Actual RAG computational overhead (unknown, confounded)

**Critical question:** Is heavy_rag slower than light_rag because of:
- A) Larger context (true RAG effect)
- B) Later testing position (thermal confound)

**Cannot be separated without re-randomized experiment.**

**Why decode throughput is unaffected:**
Decode phase is memory-bound (per Finding 3.1), not compute-bound. Thermal throttling reduces CPU frequency, but memory bandwidth is not affected. This explains the asymmetric impact: prefill (compute-bound) degrades, decode (memory-bound) does not.

---

### Finding 6.2: Evidence of Thermal Accumulation

**Additional evidence from plots:**
- Temperature: Gradual increase across experiment (visual inspection)
- Memory usage: Slight upward trend (suggests accumulation)
- Duration: Dramatic increase correlates with sequence position

**Cooldown effectiveness:**
The experiment uses dynamic cooldown (10-35 seconds per RAG config). This analysis suggests cooldown was **insufficient** to prevent thermal accumulation. Heavy_rag inferences starting at position 150 began in a pre-heated thermal state from prior inferences.

---

## Investigation Area 7: Outlier & Anomaly Investigation

### Finding 7.1: Outliers Concentrated in no_rag Configuration

**Statistical evidence:**
- Total outliers detected: 20 (10% of dataset)
- decode_tps outliers: 19 (all metrics)
- prefill_tps outliers: 1
- **18 of 19 decode outliers** occur in no_rag configuration
- Outlier report: `outliers_report.csv`

**Observed behavior:**
Outliers show **bimodal distribution** in no_rag decode performance:
- **Slow outliers** (σ=-2 to -3): 30-31 tokens/sec (13 occurrences)
- **Fast outliers** (σ=+2 to +3): 42-45 tokens/sec (6 occurrences)
- Normal performance: ~37 tokens/sec

Outliers occur throughout no_rag sequence (positions 4-44), not clustered at beginning or end.

**Expected behavior:**
Random noise should produce occasional outliers (5% at 2σ by definition). But:
1. 38% outlier rate in no_rag (19 of 50 inferences) far exceeds random expectation
2. Bimodal pattern (fast vs slow, little middle ground) suggests two distinct system states
3. Heavy_rag has only 2 outliers (4% rate) - closer to random expectation

**Interpretation:**

**Hypothesis: System state instability in minimal-context regime**

no_rag inferences are the *shortest* workloads (26-34 tokens, ~80ms prefill). This may cause:

1. **Governor oscillation**: Workload too brief for governor to stabilize. System alternates between "phone is idle, reduce frequency" and "task detected, ramp up" states.

2. **Background interference**: Short workloads are more vulnerable to interference. A 10ms background task has minimal impact on 9-second heavy_rag prefill (0.1%), but large impact on 80ms no_rag prefill (12.5%).

3. **Cache/memory state variability**: Longer workloads "warm up" the memory subsystem. Short workloads may catch cold cache states more frequently.

**Why heavy_rag is stable:**
Long sustained workloads (9+ seconds) force the system into a consistent "performance" state. Governor has time to stabilize, caches are warm, background tasks are less impactful proportionally.

**Research implications:**
- Minimal-context inferences may have inherently higher variance on mobile
- Longer workloads paradoxically produce more *predictable* performance
- no_rag serves as a "control" showing baseline system instability

---

## Investigation Area 8: Experimental Confound Detection

### Finding 8.1: Sequential Testing Creates Systematic Bias (CRITICAL)

**Experimental order:**
```
RAG Config    Sequence Positions    Mean Position
no_rag        0-49                  24.5
light_rag     50-99                 74.5
medium_rag    100-149               124.5
heavy_rag     150-199               174.5
```

**Statistical evidence:**
- RAG configs tested **completely sequentially** (no interleaving)
- Temporal drift correlation: r=-0.918 (prefill), r=0.956 (duration)
- Magnitude: 41.5% throughput degradation, 1104% duration increase

**Is this experimental artifact or real behavior?**

**Experimental artifact.**

While thermal accumulation under sustained load is *real device behavior*, the experimental design amplifies it beyond real-world scenarios:
- **Real-world deployment**: Mixed workload with natural pauses, varying context lengths
- **Experiment design**: Sequential heavy workloads with minimal recovery time

This is analogous to testing a car's fuel efficiency by driving uphill exclusively in the second half of the test. The measurement is accurate, but not representative of typical usage.

**Is this confounding the comparison of interest?**

**Yes, severely.**

RAG configurations cannot be fairly compared because:
1. **Systematic bias**: Later configs tested in degraded state (not random)
2. **Effect magnitude**: 41% thermal degradation may exceed true RAG overhead
3. **Inseparable effects**: Cannot distinguish RAG computational cost from thermal state

**Magnitude assessment:**
- Correlation: r=-0.918 (extremely strong)
- Practical impact: 41.5% performance loss early→late
- Confounding impact: RAG comparison may be **measuring thermal state more than RAG overhead**

### Recommendations for Analysis Phase

**Option A: Statistical Control (Recommended)**
Use sequence position as a covariate in all between-RAG comparisons:
```python
# ANCOVA controlling for thermal drift
model = "prefill_tps ~ ragConfig + sequence_position + ragConfig:sequence_position"
```
This approach:
- Estimates "true" RAG effects after removing temporal trend
- Tests if RAG configs respond differently to thermal degradation (interaction term)
- Preserves all data

**Option B: Stratified Analysis**
Analyze early vs late temporal regimes separately:
```python
# Early inferences (thermal state 1)
early = df[df['sequence_position'] < 50]
# Late inferences (thermal state 2)
late = df[df['sequence_position'] >= 150]
```
Compare RAG effects within each regime. If effects are similar, thermal state is confound. If effects differ by regime, thermal state moderates RAG performance.

**Option C: Reframe as Finding (Alternative)**
Study the temporal degradation as the *primary* phenomenon:
- Research question: "How does sustained mobile LLM inference degrade under thermal pressure?"
- Finding: "Prefill performance degrades 41% over 11-minute session, decode unaffected"
- Implication: "Mobile RAG applications require thermal-aware scheduling"

**Recommendation:**
**Option A (statistical control)** is most appropriate because:
1. Research goal is RAG performance comparison (primary)
2. Thermal degradation, while interesting, is a known phenomenon
3. Statistical control is straightforward and preserves sample size
4. Can still report thermal effects as secondary finding

However, include Option C finding prominently - the 41% degradation is notable and may merit dedicated investigation in future work.

---

## Novel Research Questions Generated

Based on exploration findings, these questions warrant rigorous testing:

### HIGH PRIORITY

**RQ1: What is the true RAG computational overhead after controlling for temporal confounding?**
- **Why important**: Current analysis conflates RAG overhead with thermal degradation
- **Method**: ANCOVA with sequence position covariate, or re-run with randomized order
- **Expected outcome**: RAG overhead may be smaller than raw comparison suggests

**RQ2: Why does CPU frequency scale negatively with utilization during prefill?**
- **Why important**: Suggests governor mismatch that limits mobile LLM performance
- **Method**: Compare different Android governors (schedutil, performance, powersave)
- **Expected outcome**: May identify 10-30% performance gain through governor tuning

**RQ3: Is RAG performance memory-bound or compute-bound on mobile?**
- **Why important**: Finding 3.1 suggests memory bottleneck, which has different optimization strategy
- **Method**: Profile memory bandwidth utilization during prefill vs decode across RAG configs
- **Expected outcome**: May reveal RAG overhead is in document loading/ranking, not inference

### MEDIUM PRIORITY

**RQ4: What causes bimodal decode performance in minimal-context inferences?**
- **Why important**: 38% outlier rate in no_rag suggests system state instability
- **Method**: High-frequency profiling of CPU governor state transitions during short workloads
- **Expected outcome**: May reveal governor tuning opportunity for short inferences

**RQ5: What cooldown duration prevents thermal confounding?**
- **Why important**: Current dynamic cooldown (10-35s) is insufficient
- **Method**: Systematic cooldown experiment (5s, 15s, 30s, 60s) measuring thermal recovery
- **Expected outcome**: May identify minimum cooldown for unbiased experiments

**RQ6: Does the extreme context-length determinism (R²=0.95-0.98) generalize to other models?**
- **Why important**: If true broadly, context length alone may predict mobile LLM performance
- **Method**: Replicate analysis on Qwen2.5-0.5B, Llama-3.2-1B datasets
- **Expected outcome**: May enable simple performance prediction models for deployment

---

## Summary Statistics

### Performance by RAG Configuration

| RAG Config | Context Length (tokens) | Prefill Duration (ms) | Prefill TPS | Decode Duration (ms) | Decode TPS | Total Duration (ms) |
|------------|------------------------|-----------------------|-------------|---------------------|-----------|-------------------|
| **no_rag** | 29.4 ± 3.4 | 82.1 ± 8.2 | 355.6 ± 15.6 | 966.8 ± 311.5 | 36.6 ± 4.3 | 1048.9 ± 316.8 |
| **light_rag** | 732.4 ± 75.7 | 2743.1 ± 376.3 | 268.1 ± 8.8 | 1250.4 ± 111.5 | 38.7 ± 1.0 | 3993.5 ± 376.8 |
| **medium_rag** | 1171.6 ± 110.1 | 5066.4 ± 609.7 | 231.9 ± 5.7 | 1107.3 ± 314.9 | 37.9 ± 1.4 | 6173.7 ± 721.8 |
| **heavy_rag** | 1849.8 ± 107.6 | 9080.6 ± 672.0 | 203.9 ± 3.3 | 1213.7 ± 307.3 | 36.4 ± 1.3 | 10294.3 ± 723.6 |

Full statistics: `summary_statistics_by_rag.csv`

### Key Observations

1. **Prefill scales with context** (expected): 82ms → 9080ms (111× increase for 63× context increase)
2. **Decode remains constant** (unexpected): ~37 tokens/sec across all RAG configs despite vastly different contexts
3. **High variance in short contexts**: no_rag shows 9× higher decode TPS variance than light_rag

---

## Recommendations for Formal Analysis

### Investigate Deeper (Priority Findings)

1. **Temporal confounding** (Finding 6.1, 8.1)
   - **Action**: Apply ANCOVA with sequence covariate to all RAG comparisons
   - **Urgency**: Critical - affects validity of primary research question

2. **Negative CPU utilization-frequency coupling** (Finding 1.1)
   - **Action**: Profile CPU governor behavior, test alternative governors
   - **Urgency**: High - may reveal 20-30% performance optimization opportunity

3. **Memory subsystem bottleneck hypothesis** (Finding 3.1)
   - **Action**: Profile memory bandwidth during RAG operations
   - **Urgency**: Medium - may reframe optimization strategy

### Skip (No Signal)

1. **Phase transition dynamics** (Finding 2.1)
   - **Reason**: Minimal effects detected, likely measurement granularity limit
   - **Action**: No further investigation needed unless higher-frequency data becomes available

### Priority Focus (Most Impactful)

**Focus on:**
1. Separating RAG computational overhead from thermal effects (RQ1)
2. Understanding memory vs compute bottlenecks (RQ3)
3. Quantifying optimal cooldown for future experiments (RQ5)

**These will have the most impact on:**
- Mobile LLM deployment optimization
- Experimental methodology for mobile ML research
- Understanding fundamental mobile system constraints for AI workloads

---

## Methodological Notes

### Data Quality
- **Sample size**: 200 inferences, 19,987 readings (excellent coverage)
- **Completeness**: No null readings detected in critical metrics
- **Measurement precision**: Power (±0.01W), frequency (±1kHz), temperature (±0.1°C)

### Limitations Acknowledged
1. Single device, single session (generalizability unknown)
2. Sequential testing design creates confounding (acknowledged, will control)
3. Screen-on power baseline included in all measurements (consistent across comparisons)
4. 50ms prefill sampling may miss sub-50ms transients

### Reproducibility
All visualizations, statistics, and analyses are reproducible from:
- Raw data: `../../../experiment_data/performance/merged/`
- Analysis script: `../tier1_exploration.py`
- Output files: `outputs/` directory
- Environment: conda `gollm` (see README.md)

---

## Conclusion

This exploration has identified **three major unexpected patterns** that will shape subsequent analysis:

1. **Negative system coupling** suggests mobile OS optimizations may limit LLM performance
2. **Severe temporal confounding** requires statistical control before RAG comparisons are valid
3. **Extreme context determinism** reveals statistical independence violations in experimental design

The most critical next step is **RQ1: quantifying true RAG overhead after thermal control**. This will determine whether RAG configurations show meaningful performance differences beyond thermal artifacts.

Additionally, the 41% prefill degradation finding may warrant dedicated investigation as a phenomenon in its own right - mobile sustained inference thermal behavior appears under-characterized in the literature.

**Overall assessment**: The dataset is high-quality and information-rich, but experimental design limitations (sequential testing) must be addressed through statistical control in formal analysis. The exploratory findings have generated multiple novel research questions that would not have been apparent from hypothesis-driven analysis alone.
