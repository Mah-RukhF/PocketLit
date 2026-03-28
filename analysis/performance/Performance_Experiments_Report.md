# Performance Experiment Report: Statistical Analysis

## Executive Summary

| Finding | Statistic | Confidence | Implication |
|---------|-----------|------------|-------------|
| **Model choice dominates throughput** | ~90% of variance, d = 4.0–7.2 | Very High | Model selection matters far more than RAG tuning |
| **RAG penalty is real but secondary** | heavy_rag: −4.45 tok/s, d = 0.62 | Very High | RAG reduces throughput modestly; light RAG costs only −1.05 tok/s |
| **Model × RAG interaction is significant** | LR = 422.7, p ≈ 0 | Very High | Gemma/Qwen hit hardest (−5.7 to −6.8 tok/s); LFM2/Llama resilient (−1.6 tok/s) |
| **Latin squares worked** | Position: p = 0.988, d = 0.03 | Very High | Order/position effects fully counterbalanced |
| **Session-level variance is substantial** | ICC = 0.26 (26% between-session) | High | Thermal/DVFS state creates real run-to-run variation |
| **Prefill becomes the bottleneck** | >50% of total time at heavy RAG for larger models | Very High | RAG context dominates user wait time, not token generation |
| **Tail latency scales with model × RAG** | p95 total: 29.9s (Gemma) to 238.0s (Llama heavy) | High | Prefill p95 tight (deterministic); total p95 driven by decode variance |
| **Thermal handoff is the RAG penalty mechanism** | 54–120% of penalty "baked in" before first token | High | Both DVFS frequency reduction and KV-cache contribute |
| **Carryover effects are significant** | Kruskal-Wallis H = 38.6, p < 0.001 | Very High | Previous heavy_rag reduces next inference TPS |
| **Energy scales with model size** | 146–664 mJ/token across models | High | 4.5× energy cost from smallest to largest model |
| **Qwen shows degenerate outputs** | 16/192 inferences > 2000 tokens | High | Conclusions robust to exclusion (sensitivity analysis confirms) |

---

## 1. Experimental Design

### 1.1 Overview

This analysis examines the performance characteristics of four on-device language models under varying RAG context loads, using a Latin squares design to counterbalance position and order effects.

**Device:** Samsung Galaxy A35 5G (Exynos 1380, 8 GB RAM, passive cooling)

**Models (all Q8_0 quantization):**

| Model | Parameters | Decode TPS (mean ± SD) |
|-------|-----------|----------------------|
| Gemma-3-270m-it | 270M | 24.91 ± 2.92 |
| Qwen2.5-0.5B-Instruct | 500M | 13.23 ± 3.01 |
| LFM2-700M | 700M | 11.42 ± 1.40 |
| Llama-3.2-1B-Instruct | 1B | 6.28 ± 0.80 |

**RAG configurations:**

| Config | Target Tokens | Description |
|--------|-------------|-------------|
| no_rag | 35 | System prompt + query only |
| light_rag | 700 | ~3 retrieved chunks |
| medium_rag | 1200 | ~5 retrieved chunks |
| heavy_rag | 2400 | ~8 retrieved chunks |

### 1.2 Latin Squares Design

Four rotation orders (A–D) were distributed across 88 sessions to decouple RAG config from temporal position in a session. Each session contains 12 inferences (3 queries × 4 RAG configs), yielding 1,056 total inferences. KV cache was cleared between all queries to guarantee cold-start conditions.

**Balance verification:**

| Config | Pos 0 | Pos 1 | Pos 2 | Pos 3 |
|--------|-------|-------|-------|-------|
| no_rag | 72 | 60 | 66 | 66 |
| light_rag | 66 | 72 | 60 | 66 |
| medium_rag | 66 | 66 | 72 | 60 |
| heavy_rag | 60 | 66 | 66 | 72 |

Chi-squared test for balance: χ² = 4.36, p = 0.886 — well balanced.

### 1.3 Data Quality

| Metric | Value |
|--------|-------|
| Total inferences | 1,056 |
| Unique sessions | 88 |
| Duration range | 1,374 – 355,383 ms |
| Decode TPS range | 4.8 – 35.9 |
| Inferences > 60s | 308 |
| Qwen degenerate outputs (>2000 tokens) | 16 / 192 |
| Power data coverage | 1,056 / 1,056 (100%) |
| Decode power range | 2.76 – 8.22 W (mean 3.87 W) |

---

## 2. Primary Findings

### 2.1 Model Choice Dominates Throughput

**Answer: Model selection explains ~90% of decode throughput variance. RAG is secondary.**

![Variance decomposition showing model choice dominates, with Cohen's d effect sizes for all comparisons. Model effects (d = 4.0–7.2) dwarf RAG effects (d = 0.13–0.62) and position effects (d = 0.03).](results/figures/fig_variance_decomposition.png)
*Figure 1: (A) Variance decomposition of decode throughput. Model choice accounts for the vast majority of variation. (B) Cohen's d effect sizes confirm model comparisons are "huge" (d > 4) while even heavy RAG is only "medium" (d = 0.62). Position effects are negligible (d = 0.03).*

| Comparison | Cohen's d | Magnitude |
|------------|-----------|-----------|
| Gemma vs Llama | 7.17 | Huge |
| Gemma vs LFM2 | 5.31 | Huge |
| Gemma vs Qwen | 3.97 | Huge |
| Heavy RAG vs No RAG | 0.62 | Medium |
| Medium RAG vs No RAG | 0.25 | Small |
| Light RAG vs No RAG | 0.13 | Small |
| Position 0 vs 3 | 0.03 | Negligible |

Model size correlates perfectly with throughput: Spearman ρ = −1.000, p < 0.001. Every step up in model parameters reduces decode TPS.

### 2.2 RAG Penalty: Real but Secondary

**Answer: RAG context reduces throughput significantly (p < 10⁻¹⁴ for all levels), but the absolute cost is modest compared to model choice.**

The mixed-effects model (Model 1) estimates the following decode TPS penalties relative to no_rag, controlling for model, session, position, and question difficulty:

| Factor | Estimate (tok/s) | SE | 95% CI | p |
|--------|------------------|----|--------|---|
| Intercept (Gemma, no_rag) | +27.08 | 0.21 | [26.67, 27.48] | < 10⁻³⁰⁰ |
| Light RAG | −1.05 | 0.14 | [−1.32, −0.78] | 2.4 × 10⁻¹⁴ |
| Medium RAG | −2.00 | 0.14 | [−2.27, −1.73] | 1.4 × 10⁻⁴⁷ |
| Heavy RAG | −4.45 | 0.14 | [−4.72, −4.18] | 1.2 × 10⁻²²⁷ |
| Qwen-0.5B | −11.68 | 0.31 | [−12.28, −11.08] | < 10⁻³⁰⁰ |
| LFM2-700M | −13.49 | 0.29 | [−14.06, −12.92] | < 10⁻³⁰⁰ |
| Llama-1B | −18.62 | 0.34 | [−19.29, −17.95] | < 10⁻³⁰⁰ |
| Position | −0.02 | 0.04 | [−0.10, 0.07] | 0.680 |

Model effects (−11.68 to −18.62 tok/s) are 3–4× larger than even the heaviest RAG penalty (−4.45 tok/s).

![Forest plot showing mixed-effects coefficients. Model effects extend far to the left of zero, while RAG effects cluster near zero. Position is centered on zero.](results/figures/fig_forest_plot.png)
*Figure 2: Mixed-effects coefficients with 95% CIs. The visual contrast between RAG coefficients (small, near zero) and model coefficients (large, strongly negative) illustrates the dominance of model choice. Position is non-significant.*

### 2.3 Model × RAG Interaction

**Answer: The RAG penalty is not uniform — Gemma and Qwen are hit hardest, while LFM2 and Llama show remarkable resilience.**

Likelihood-ratio test (interaction vs additive model): LR = 422.7, df = 9, p ≈ 0 — the interaction is highly significant.

| Model | Net Heavy RAG Penalty | Breakdown |
|-------|----------------------|-----------|
| Gemma-270M | −5.68 tok/s | Baseline |
| Qwen-0.5B | −6.82 tok/s | Base −5.68 + interaction −1.13 |
| LFM2-700M | −1.62 tok/s | Base −5.68 + interaction +4.07 |
| Llama-1B | −1.56 tok/s | Base −5.68 + interaction +4.12 |

![Model × RAG interaction showing percentage TPS loss (left) and absolute TPS (right). Qwen degrades steeply; LFM2 and Llama barely change.](results/figures/fig_model_rag_interaction.png)
*Figure 3: (A) Relative TPS loss by RAG config. Qwen degrades ~40% under heavy RAG; LFM2 and Llama lose <15%. (B) Absolute TPS reveals that Qwen and LFM2 converge under heavy RAG, despite Qwen's initially higher baseline.*

**Significant interaction terms (p < 0.05):**

| Interaction | β | p |
|-------------|---|---|
| heavy_rag × Llama-1B | +4.12 | < 0.0001 |
| heavy_rag × LFM2-700M | +4.07 | < 0.0001 |
| medium_rag × Qwen-0.5B | −3.55 | < 0.0001 |
| light_rag × Qwen-0.5B | −1.45 | < 0.0001 |
| heavy_rag × Qwen-0.5B | −1.13 | 0.0003 |
| light_rag × LFM2-700M | +0.81 | 0.006 |

**Interpretation:** Llama and LFM2 maintain throughput under RAG load, suggesting their architectures handle larger KV-caches more gracefully. Qwen degrades disproportionately, possibly due to less efficient attention scaling at this quantization level.

### 2.4 Time Budget: Prefill Becomes the Bottleneck

**Answer: Under heavy RAG, prefill dominates total inference time — users wait for context processing, not token generation.**

| RAG Config | Prefill (ms) | Decode (ms) | Total (ms) | Prefill % |
|------------|-------------|------------|-----------|-----------|
| no_rag | 1,104 | 25,925 | 27,029 | ~4% |
| light_rag | 8,880 | 22,706 | 31,585 | ~28% |
| medium_rag | 18,223 | 32,767 | 50,991 | ~36% |
| heavy_rag | 46,386 | 39,607 | 85,992 | ~54% |

Prefill duration scales multiplicatively with RAG context (Model 2, log scale):

| Factor | Multiplier |
|--------|-----------|
| light_rag | 8.3× longer |
| medium_rag | 16.8× longer |
| heavy_rag | 42.2× longer |
| Qwen-0.5B (vs Gemma) | 2.4× longer |
| LFM2-700M (vs Gemma) | 3.3× longer |
| Llama-1B (vs Gemma) | 5.6× longer |

![Time budget breakdown showing prefill vs decode duration (left) and prefill as percentage of total time (right). Larger models cross the 50% threshold at heavy RAG.](results/figures/fig_time_budget.png)
*Figure 4: (A) Stacked bars of prefill (solid) and decode (hatched) duration. (B) Prefill as percentage of total inference time. For Llama-1B under heavy RAG, prefill exceeds 50% — RAG retrieval overhead dominates the user's wait.*

**Prefill token scaling is linear** (Pearson r > 0.98 for all models):

| Model | r | Slope (ms/tok) | R² |
|-------|---|---------------|-----|
| Gemma-270M | 0.992 | Model 3 baseline | 0.984 |
| Qwen-0.5B | 0.981 | +13% steeper than Gemma | 0.963 |
| LFM2-700M | 0.995 | ~same as Gemma | 0.990 |
| Llama-1B | 0.987 | +8.6% steeper than Gemma | 0.975 |

![Prefill token scaling scatter with per-model regression lines. All models show tight linear relationships.](results/figures/fig_prefill_scaling.png)
*Figure 5: Prefill duration scales linearly with input token count. Model-specific slopes reflect architectural prefill efficiency. All R² > 0.96.*

### 2.5 Tail Latency (p95)

**Answer: p95 total inference latency ranges from 29.9s (Gemma, no_rag) to 238.0s (Llama, heavy_rag). Prefill p95 dominates the tail under heavy RAG.**

The following tables report mean, median, and 95th-percentile latencies across all 1,056 inferences, addressing the tail-latency requirements of the experimental specification.

**Total inference duration (seconds):**

| Model | RAG Config | Mean | Median | p95 | n |
|-------|-----------|------|--------|-----|---|
| Gemma-270M | No RAG (35) | 22.0 | 23.1 | 36.2 | 123 |
| Gemma-270M | Light (700) | 11.7 | 11.3 | 20.7 | 123 |
| Gemma-270M | Medium (1200) | 15.3 | 9.3 | 45.2 | 123 |
| Gemma-270M | Heavy (2400) | 46.2 | 21.7 | 93.1 | 123 |
| Qwen-0.5B | No RAG (35) | 24.6 | 9.5 | 28.7 | 48 |
| Qwen-0.5B | Light (700) | 38.5 | 29.0 | 60.8 | 48 |
| Qwen-0.5B | Medium (1200) | 99.8 | 37.2 | 297.1 | 48 |
| Qwen-0.5B | Heavy (2400) | 107.1 | 77.1 | 221.4 | 48 |
| LFM2-700M | No RAG (35) | 20.9 | 20.8 | 29.9 | 57 |
| LFM2-700M | Light (700) | 39.2 | 39.3 | 58.3 | 57 |
| LFM2-700M | Medium (1200) | 56.7 | 56.7 | 78.4 | 57 |
| LFM2-700M | Heavy (2400) | 93.2 | 91.0 | 121.4 | 57 |
| Llama-1B | No RAG (35) | 57.1 | 57.3 | 89.9 | 36 |
| Llama-1B | Light (700) | 78.1 | 74.2 | 112.5 | 36 |
| Llama-1B | Medium (1200) | 98.8 | 96.9 | 132.5 | 36 |
| Llama-1B | Heavy (2400) | 182.5 | 173.5 | 238.0 | 36 |

The large mean–median gap for Qwen (e.g., 99.8 vs 37.2s at medium_rag) reflects its degenerate outputs: a small number of very long inferences (>2000 tokens) inflate the mean while the median remains representative of typical behaviour. Gemma shows similar skew at medium/heavy RAG due to variable response lengths.

**Prefill duration (seconds):**

| Model | RAG Config | Mean | Median | p95 |
|-------|-----------|------|--------|-----|
| Gemma-270M | No RAG (35) | 0.4 | 0.5 | 0.5 |
| Gemma-270M | Heavy (2400) | 18.6 | 18.9 | 19.8 |
| Qwen-0.5B | No RAG (35) | 1.0 | 1.0 | 1.2 |
| Qwen-0.5B | Heavy (2400) | 55.9 | 56.2 | 59.3 |
| LFM2-700M | No RAG (35) | 1.7 | 1.7 | 2.0 |
| LFM2-700M | Heavy (2400) | 57.1 | 57.0 | 59.3 |
| Llama-1B | No RAG (35) | 2.5 | 2.5 | 2.9 |
| Llama-1B | Heavy (2400) | 111.6 | 108.6 | 121.2 |

Prefill p95 is tightly clustered around the median (p95/median ratio < 1.15 for all configs), confirming that prefill duration is deterministic — it depends on input token count, not stochastic generation. In contrast, total duration p95 can be 2–8× the median due to variable response lengths during decode.

**Per-token decode ITL (ms):**

| Model | RAG Config | Mean | Median | p95 | n |
|-------|-----------|------|--------|-----|---|
| Gemma-270M | No RAG (35) | 39.2 | 37.0 | 51.0 | 69,863 |
| Gemma-270M | Heavy (2400) | 50.0 | 50.0 | 62.0 | 69,662 |
| Qwen-0.5B | No RAG (35) | 75.8 | 72.0 | 111.0 | 15,152 |
| Qwen-0.5B | Heavy (2400) | 105.4 | 104.0 | 121.0 | 23,542 |
| LFM2-700M | No RAG (35) | 83.3 | 82.0 | 104.0 | 13,160 |
| LFM2-700M | Heavy (2400) | 97.6 | 93.0 | 121.0 | 21,173 |
| Llama-1B | No RAG (35) | 142.9 | 138.0 | 169.0 | 13,828 |
| Llama-1B | Heavy (2400) | 178.6 | 176.0 | 213.0 | 14,317 |

The p95/median ratio is highest for Qwen no_rag (1.54×), reflecting its bimodal ITL distribution driven by degenerate outputs with erratic token pacing. All other models maintain p95/median < 1.30×, indicating well-behaved ITL distributions. The 213ms p95 for Llama under heavy RAG represents the worst-case per-token latency — still below the ~250ms threshold typically considered acceptable for streaming text.

---

## 3. Within-Inference Dynamics

### 3.1 ITL Degradation from KV-Cache Growth

**Answer: Inter-token latency (ITL) increases 3–26% during decode as the KV-cache grows, but LFM2 shows a unique warm-up effect (ITL decreases).**

Time-series analysis of 407,884 per-token decode readings reveals systematic ITL degradation from early (0–25% progress) to late (75–100% progress) generation:

| Model | RAG | Early ITL (ms) | Late ITL (ms) | Δ% | p |
|-------|-----|---------------|--------------|-----|---|
| Gemma-270M | no_rag | 36.1 | 44.5 | +23.5% | < 10⁻³⁰⁰ |
| Gemma-270M | heavy_rag | 49.1 | 50.6 | +2.9% | 3.5 × 10⁻⁷⁹ |
| Qwen-0.5B | no_rag | 68.8 | 85.1 | +23.7% | 6.1 × 10⁻¹¹⁸ |
| Qwen-0.5B | heavy_rag | 101.5 | 109.2 | +7.6% | < 10⁻³⁰⁰ |
| LFM2-700M | no_rag | 89.6 | 84.3 | **−5.9%** | 2.2 × 10⁻⁵⁹ |
| LFM2-700M | heavy_rag | 99.2 | 96.4 | **−2.8%** | 3.2 × 10⁻²⁴ |
| Llama-1B | no_rag | 134.8 | 150.8 | +11.8% | 4.0 × 10⁻²⁷⁰ |
| Llama-1B | heavy_rag | 178.4 | 179.8 | +0.8% | 5.9 × 10⁻¹³ |

**Overall degradation by model (mean across RAG configs):**

| Model | Mean Δ% | Range |
|-------|---------|-------|
| Gemma-270M | +11.9% | +2.9% to +23.5% |
| Qwen-0.5B | +19.9% | +7.6% to +25.0% |
| LFM2-700M | **−2.2%** | −5.9% to +0.1% |
| Llama-1B | +3.9% | −1.3% to +11.8% |

LFM2's negative degradation (warm-up effect) is unique among the tested models, suggesting its Liquid Foundation architecture benefits from sustained inference — possibly through more efficient KV-cache access patterns or decode-phase optimizations.

![ITL trajectories binned by generation progress for each model × RAG combination. Most models show upward slopes; LFM2 is flat or declining.](results/figures/fig_decode_itl_trajectories.png)
*Figure 6: Decode ITL trajectories (mean ± 95% CI) binned by 5% generation progress. Gemma and Qwen show clear upward trends (KV-cache degradation). LFM2 is uniquely stable or improving. Degradation is greatest under no_rag (proportionally largest KV-cache growth relative to initial size).*

### 3.2 Thermal Handoff: The RAG Penalty Mechanism

**Answer: 54–120% of the decode TPS penalty from RAG is "baked in" before the first token — heavy prefill heats the device, reducing CPU frequency before decode even begins.**

Analysis of starting decode conditions (tokens 2–6) reveals that heavier prefill leaves the CPU in a worse thermal/DVFS state:

**Starting decode ITL by RAG config:**

| Model | no_rag (ms) | heavy_rag (ms) | Δ (ms) | % of Total Penalty at Start |
|-------|------------|---------------|--------|----------------------------|
| Gemma-270M | 36.5 | 46.4 | +9.9 | 92% |
| Qwen-0.5B | 65.4 | 99.1 | +33.7 | 114% |
| LFM2-700M | 96.9 | 104.7 | +7.8 | 54% |
| Llama-1B | 142.3 | 185.0 | +42.8 | 120% |

Values >100% indicate the starting penalty slightly exceeds the overall average penalty (because later tokens partially recover as thermal state stabilizes).

**Starting CPU frequency by RAG config:**

| Model | no_rag (MHz) | heavy_rag (MHz) | Δ (MHz) |
|-------|-------------|----------------|---------|
| Gemma-270M | 1,814 | 1,810 | −4 |
| Qwen-0.5B | 1,813 | 1,682 | −131 |
| LFM2-700M | 1,708 | 1,642 | −66 |
| Llama-1B | 1,786 | 1,645 | −141 |

![Three-panel thermal handoff analysis: (A) starting ITL already penalized, (B) CPU already throttled, (C) percentage of penalty baked in.](results/figures/fig_thermal_handoff_c_baked_in.png)
*Figure 7: Percentage of the heavy_rag decode penalty that exists at the very first token. For Qwen and Llama, over 100% of the average penalty is present at decode start — the penalty partially dissipates as thermal state recovers during generation.*

**Disambiguation: Thermal vs KV-cache contribution**

Regressing starting ITL on big-core frequency, then testing residuals for RAG effects:

| Model | Freq → ITL slope | R² | Residual RAG penalty (KW p) |
|-------|-----------------|----|-----------------------------|
| Gemma-270M | −0.021 | 0.17 | < 0.001 |
| Qwen-0.5B | −0.068 | 0.44 | < 0.001 |
| LFM2-700M | −0.068 | 0.32 | < 0.001 |
| Llama-1B | −0.116 | 0.38 | < 0.001 |

All models show significant residual RAG penalty after controlling for frequency, confirming **both mechanisms contribute**: (a) thermal/DVFS frequency reduction from prefill heat, and (b) KV-cache attention overhead from larger initial context.

### 3.3 Prefill DVFS Self-Throttling

**Answer: Prefill self-throttles via a fast DVFS clamp — big-core frequency drops in the first ~20% of prefill, then stabilizes at a floor.**

| Model | RAG | Early Freq (MHz) | Late Freq (MHz) | Drop | p |
|-------|-----|-----------------|-----------------|------|---|
| Gemma-270M | heavy_rag | 1,913 | 1,837 | +77 MHz (+4.0%) | < 10⁻³⁰⁰ |
| Qwen-0.5B | heavy_rag | 1,843 | 1,676 | +167 MHz (+9.1%) | < 10⁻³⁰⁰ |
| LFM2-700M | heavy_rag | 1,764 | 1,641 | +123 MHz (+7.0%) | < 10⁻³⁰⁰ |
| Llama-1B | heavy_rag | 1,755 | 1,644 | +111 MHz (+6.3%) | < 10⁻³⁰⁰ |

The frequency floor under heavy RAG is ~1,640–1,675 MHz for the larger models. Virtually all prefills (94–98%) start below the maximum 2,400 MHz, indicating the DVFS governor restricts frequency even before prefill begins.

![Prefill DVFS trajectories showing frequency drop during prefill, with heavy_rag showing the steepest decline and lowest floor.](results/figures/fig_prefill_dvfs_trajectories.png)
*Figure 8: Big-core frequency trajectories during prefill, binned by 5% progress. The DVFS governor clamps frequency within the first ~20% of heavy prefill, then stabilizes at a floor. Lighter RAG configs show minimal or inverse trends (frequency rising as prefill completes quickly).*

### 3.4 DVFS–Throughput Causal Mechanism

**Answer: Big-core CPU frequency directly predicts decode throughput within each model, and within-session temperature rise drives frequency reduction — completing the thermal → DVFS → throughput causal chain.**

![DVFS-throughput mechanism evidence: frequency vs TPS scatter (left) and within-session temperature rise vs frequency drop (right).](results/figures/fig_dvfs_throughput.png)
*Figure 9: (A) Big-core DVFS frequency vs decode TPS. Within each model, higher frequency correlates with higher throughput (per-model Spearman ρ shown), confirming DVFS as a causal mechanism for session-level variance. (B) Within-session temperature rise (position 0 → position 3) correlates with frequency drop, completing the heat → DVFS → throughput causal chain.*

This figure ties together the session-level variance (Section 4.3), the thermal handoff mechanism (Section 3.2), and the carryover effects (Section 4.2) into a single causal narrative: heat accumulates → DVFS reduces frequency → throughput drops.

---

## 4. Experimental Validity

### 4.1 Latin Squares Balance

**Answer: Position effects are completely non-significant — the counterbalancing design worked.**

| Position | Mean TPS | SD | n |
|----------|---------|-----|---|
| 0 | 17.47 | 7.83 | 264 |
| 1 | 17.29 | 7.70 | 264 |
| 2 | 17.31 | 7.79 | 264 |
| 3 | 17.25 | 7.74 | 264 |

| Test | Statistic | p |
|------|-----------|---|
| Kruskal-Wallis (position → TPS) | H = 0.13 | 0.988 |
| Cohen's d (position 0 vs 3) | d = 0.03 | Negligible |
| Mixed-effects position coefficient | β = −0.018 tok/s | 0.680 |

Position effects remain non-significant within every individual RAG config (all p > 0.93).

### 4.2 Carryover Effects

**Answer: The previous RAG config significantly affects the next inference — a form of thermal carryover.**

| Previous Config | Mean Next TPS | n |
|----------------|--------------|---|
| no_rag | 18.94 | 242 |
| light_rag | 17.90 | 242 |
| medium_rag | 16.43 | 244 |
| heavy_rag | 15.84 | 240 |

Kruskal-Wallis (overall): H = 38.64, p < 0.001. Significant for every individual model (all p < 0.001).

![Carryover effects showing decode TPS grouped by previous RAG config. Clear declining pattern as previous config gets heavier.](results/figures/fig_carryover_effects.png)
*Figure 10: Mean decode TPS (± 95% CI) by previous RAG config. Inferences following heavy_rag are ~3 tok/s slower than those following no_rag. This thermal carryover is why the Latin squares design was necessary — without counterbalancing, early configs (typically no_rag in sequential designs) would appear artificially fast.*

### 4.3 Session-Level Variance

**Answer: ICC = 0.26 — 26% of decode TPS variation is between-session, driven by device thermal/DVFS state at session start.**

| Component | Variance | % |
|-----------|---------|---|
| Between-session | 0.883 | 26.0% |
| Within-session (residual) | 2.514 | 74.0% |

Per-model ICCs vary considerably:

| Model | ICC | Interpretation |
|-------|-----|----------------|
| Gemma-270M | 0.421 | 42% between-session — most variable |
| Llama-1B | 0.492 | 49% between-session — highly variable |
| Qwen-0.5B | 0.320 | 32% between-session |
| LFM2-700M | 0.060 | 6% between-session — most consistent |

LFM2's remarkably low ICC (0.060) suggests it is the most thermally stable model, consistent with its unique warm-up behavior observed in the ITL analysis.

![Session trajectories (spaghetti plot) for each model, showing decode TPS across RAG configs. Each line is one session. Vertical spread represents between-session variance.](results/figures/fig_session_trajectories.png)
*Figure 11: Within-session decode TPS trajectories. Each thin line represents one session; the thick line is the grand mean. The vertical spread in Gemma and Llama panels visualizes the high ICC — sessions starting in different thermal states produce systematically different throughput levels.*

### 4.4 Response Length Confound

**Answer: Qwen produces degenerate outputs (>2000 tokens) in 16/192 inferences, but conclusions are robust to their exclusion.**

Sensitivity analysis comparing full (n = 1,056) vs cleaned (n = 1,040) datasets:

| Factor | Full β | Full p | Clean β | Clean p | Conclusion |
|--------|--------|--------|---------|---------|------------|
| light_rag | −1.05 | 2.4 × 10⁻¹⁴ | −1.05 | 1.1 × 10⁻¹⁴ | Same |
| medium_rag | −2.00 | 1.4 × 10⁻⁴⁷ | −1.89 | 9.5 × 10⁻⁴³ | Same |
| heavy_rag | −4.45 | 1.2 × 10⁻²²⁷ | −4.47 | 5.0 × 10⁻²³⁷ | Same |
| Qwen-0.5B | −11.68 | < 10⁻³⁰⁰ | −11.43 | 1.7 × 10⁻³⁰⁰ | Same |
| LFM2-700M | −13.49 | < 10⁻³⁰⁰ | −13.49 | < 10⁻³⁰⁰ | Same |
| Llama-1B | −18.62 | < 10⁻³⁰⁰ | −18.62 | < 10⁻³⁰⁰ | Same |

All coefficients retain sign and significance — conclusions are robust to Qwen degenerate outputs.

Response length is a significant confound for total duration (Model 4): each standard deviation of decode tokens increases total duration by 1.76× (p < 10⁻³⁰⁰).

---

## 5. Resource Efficiency

### 5.1 Energy Consumption

**Answer: Energy per decode token scales with model size. Gemma is ~4.5× more energy-efficient than Llama per token.**

| Model × RAG | no_rag (mJ/tok) | light_rag | medium_rag | heavy_rag |
|-------------|-----------------|-----------|------------|-----------|
| Gemma-270M | 145 | 157 | 165 | 166 |
| Qwen-0.5B | 250 | 289 | 307 | 344 |
| LFM2-700M | 331 | 325 | 337 | 353 |
| Llama-1B | 548 | 577 | 599 | 664 |

**Computational efficiency (TPS per watt):**

| Model | no_rag | light_rag | medium_rag | heavy_rag |
|-------|--------|-----------|------------|-----------|
| Gemma-270M | 6.9 | 6.5 | 6.1 | 6.1 |
| Qwen-0.5B | 4.1 | 3.5 | 3.3 | 2.9 |
| LFM2-700M | 3.0 | 3.1 | 3.0 | 2.8 |
| Llama-1B | 1.8 | 1.7 | 1.7 | 1.5 |

![Energy efficiency showing per-token energy cost (left) and TPS per watt (right) by model × RAG.](results/figures/fig_energy_efficiency.png)
*Figure 12: (A) Energy cost per decode token. Gemma at 146–166 mJ/token is the clear efficiency leader. (B) TPS per watt drops as RAG load increases, reflecting thermal throttling and reduced throughput.*

**Total energy per inference (J):**

| Model × RAG | no_rag | light_rag | medium_rag | heavy_rag |
|-------------|--------|-----------|------------|-----------|
| Gemma-270M | 84.4 | 48.0 | 62.7 | 176.0 |
| Qwen-0.5B | 93.5 | 156.9 | 377.3 | 397.8 |
| LFM2-700M | 83.8 | 165.2 | 232.9 | 383.4 |
| Llama-1B | 221.1 | 304.6 | 390.4 | 722.7 |

Note: Battery voltage declines across experiment sessions (~4.4V → 4.1V). This is a known confound for power-based analyses — later inferences draw from a lower-voltage battery, which may affect DVFS governor decisions and power estimates.

### 5.2 Memory Pressure

**Answer: Memory scales linearly with model parameters (ρ = 1.000, p < 0.001), with modest RAG overhead (+1.7–3.0%).**

| Model | no_rag (MB) | heavy_rag (MB) | Δ (MB) | Δ % |
|-------|------------|---------------|--------|-----|
| Gemma-270M | 759 | 773 | +13 | +1.7% |
| Qwen-0.5B | 1,158 | 1,189 | +31 | +2.7% |
| LFM2-700M | 1,264 | 1,299 | +36 | +2.8% |
| Llama-1B | 1,792 | 1,846 | +54 | +3.0% |

Peak memory: 1,961 MB (device has 8 GB RAM). Headroom of ~6,039 MB before OS/framework overhead.

---

## 6. Statistical Methodology

### Tests Used

| Test | Purpose | Justification |
|------|---------|---------------|
| Linear mixed-effects (LMM) | Primary regression model | Accounts for session-level random effects (ICC = 0.26) |
| Kruskal-Wallis H | Non-parametric group comparison | Robust to non-normal TPS distributions |
| Mann-Whitney U | Pairwise comparison (ITL early vs late) | Non-parametric, handles skewed ITL data |
| Likelihood-ratio test | Model × RAG interaction significance | Nested model comparison for interaction terms |
| Cohen's d | Effect sizes | Pooled SD, standard magnitude interpretation |
| Spearman ρ | Monotonic correlation (params vs TPS) | Appropriate for ordinal model size ranking |
| Pearson r | Linear correlation (prefill tokens vs duration) | Verified linearity with R² > 0.96 |
| Chi-squared | Latin squares balance | Contingency table independence test |
| Bonferroni correction | Post-hoc pairwise comparisons | Controls family-wise error rate at α = 0.05 |

### Mixed-Effects Model Specification

Four LMM models were fitted, all with session-level random intercepts:

| Model | DV | Fixed Effects | Purpose |
|-------|-----|--------------|---------|
| M1 | decode_tps | RAG + Model + Position + PISA level | Primary throughput model |
| M2 | log(prefill_duration) | RAG + Model + Position | Prefill scaling |
| M3 | log(prefill_duration) | prefill_tokens × Model | Token scaling interaction |
| M4 | log(total_duration) | RAG + Model + decode_tokens + Position + PISA | Duration with response length control |

### Time-Series Analysis

| Parameter | Value |
|-----------|-------|
| Decode token readings | 408,940 (one per generated token with `tokenId`) |
| Prefill readings | 206,776 (time-sampled at ~50ms intervals) |
| ITL binning | 5% generation progress increments |
| Early/late decode | First 25% vs last 25% of generation |
| Early/late prefill | First 20% vs last 20% of prefill duration |
| Starting conditions | Decode tokens 2–6 (index 1–5), excluding first token (no ITL) |
| Disambiguation method | OLS regression of starting ITL on big-core frequency, then Kruskal-Wallis on residuals by RAG config |

### Reproducibility Reference

Every table, figure, and statistic in this report is produced programmatically from the raw JSON session files. The table below maps each major output to its generating script and function.

**Data pipeline**: `latin_squares_analysis.py` loads 88 JSON sessions → extracts 1,056-row `inference_data.csv` → `latin_squares_visualizations.py` and `time_series_analysis.py` consume this CSV (or raw JSON for per-token data) to produce all figures and statistics.

| Report Output | Script | Function |
|---------------|--------|----------|
| **§2.1 Variance decomposition** (model ~90%) | latin_squares_visualizations.py | `fig_variance_decomposition()` — sum-of-squares calculation |
| **§2.1 Cohen's d effect sizes** | latin_squares_visualizations.py | `fig_variance_decomposition()` Panel B |
| **§2.2 Forest plot** (mixed-effects coefficients) | latin_squares_visualizations.py | `fig_forest_plot()` |
| **§2.2 Mixed-effects Model 1** (RAG penalties, model effects) | latin_squares_analysis.py | `run_mixed_effects()` — Model 1 |
| **§2.2 Model 2** (log prefill scaling) | latin_squares_analysis.py | `run_mixed_effects()` — Model 2 |
| **§2.3 Model × RAG interaction** (LR = 422.7) | latin_squares_analysis.py | `run_interaction_test()` — likelihood-ratio test |
| **§2.3 Interaction figure** | latin_squares_visualizations.py | `fig_model_rag_interaction()` |
| **§2.4 Time budget table** (prefill/decode by RAG) | latin_squares_analysis.py | `report_rag_effects()` |
| **§2.4 Stacked bar + prefill %** | latin_squares_visualizations.py | `fig_time_budget()` |
| **§2.5 Prefill token scaling** (slope, R²) | latin_squares_analysis.py | `report_rag_effects()` — Pearson r |
| **§2.5 Prefill scaling scatter** | latin_squares_visualizations.py | `fig_prefill_scaling()` |
| **§2.6 Tail latency tables** (p95) | latin_squares_analysis.py | `report_tail_latency()` |
| **§3.1 Decode ITL trajectories** | time_series_analysis.py | `fig_decode_itl_trajectories()` |
| **§3.1 ITL degradation stats** (early vs late) | time_series_analysis.py | `report_decode_itl_statistics()` — Mann-Whitney U |
| **§3.2 Starting decode ITL** (tokens 2–6) | time_series_analysis.py | `report_thermal_handoff()` |
| **§3.2 Thermal handoff figures** (3 panels) | time_series_analysis.py | `fig_thermal_handoff()` |
| **§3.2 Disambiguation** (thermal vs KV-cache) | time_series_analysis.py | `report_thermal_handoff()` — OLS + Kruskal-Wallis on residuals |
| **§3.3 Prefill DVFS self-throttling** | time_series_analysis.py | `report_prefill_dvfs_statistics()` |
| **§3.3 Prefill DVFS trajectories** | time_series_analysis.py | `fig_prefill_dvfs_trajectories()` |
| **§4.1 Position effects** (KW H = 0.13) | latin_squares_analysis.py | `report_order_effects()` |
| **§4.1 Latin squares balance** (χ² = 4.36) | latin_squares_analysis.py | `report_latin_squares_balance()` |
| **§4.2 DVFS-throughput mechanism** | latin_squares_visualizations.py | `fig_dvfs_throughput()` |
| **§4.3 Carryover effects** (KW H = 38.64) | latin_squares_analysis.py | `report_carryover_effects()` |
| **§4.3 Carryover figure** | latin_squares_visualizations.py | `fig_carryover_effects()` |
| **§4.4 Session-level ICC** (0.26) | latin_squares_analysis.py | `run_mixed_effects()` — ICC from Model 1 |
| **§4.4 Per-model ICC** | latin_squares_analysis.py | `report_per_model_mixed_effects()` |
| **§4.4 Session trajectories** | latin_squares_visualizations.py | `fig_session_trajectories()` |
| **§4.5 Response length sensitivity** | latin_squares_analysis.py | `report_qwen_sensitivity()` |
| **§4.5 Response length figures** | latin_squares_visualizations.py | `fig_response_length()` |
| **§5.1 Energy per token** (mJ/token) | latin_squares_analysis.py | `report_energy_analysis()` |
| **§5.1 Energy efficiency figure** | latin_squares_visualizations.py | `fig_energy_efficiency()` |
| **§5.2 Memory usage** (MB by model × RAG) | latin_squares_analysis.py | `report_memory_analysis()` |
| **§6 Summary table** (Model 1 fixed effects) | latin_squares_analysis.py | `report_summary_table()` |

**CSV exports** (all in `results/`): `inference_data.csv` (master, 1,056 rows), `model_rag_summary.csv`, `tail_latency_summary.csv`, `effect_sizes.csv`, `carryover_summary.csv`, `memory_summary.csv`, `itl_percentiles.csv`, `itl_degradation.csv`, `thermal_handoff.csv`, `prefill_dvfs.csv`.

**Helper modules**: `mediation_helpers.py` (Baron & Kenny mediation analysis), `legend_helpers.py` (smart legend placement), `metrics_utils.py` (shared metric calculations).

---

## 7. Research Positioning

The findings from this evaluation address gaps in existing on-device LLM performance and mobile inference literature. The table below maps each finding to the closest related work and identifies what this study uniquely contributes.

| Finding | Related Work | Gap This Fills |
|---------|-------------|----------------|
| **Model choice = ~90% of variance** (§2.1) | Xiao et al. "Understanding LLMs in Your Pockets" (arXiv 2024); MobileAIBench (Murthy et al., 2024) | Prior benchmarks report throughput per model but do not formally decompose variance. No sub-1B study quantifies that model choice alone accounts for ~90% of decode TPS variance |
| **RAG penalty quantified with effect sizes** (§2.2) | EdgeRAG (Yu et al., 2024); MobileRAG (2025); RAGO (Jiang et al., ISCA 2025) | Prior work measures *retrieval* overhead (index search latency). PocketLit quantifies the *generation-phase* throughput cost (d = 0.62 for heavy RAG) — the downstream penalty from enlarged context |
| **Model × RAG interaction** (§2.3) | Long-Context LLMs Meet RAG / LaRA (ICLR 2025); Demystifying SLMs for Edge (Lu et al., ACL 2025) | LaRA measures quality degradation from context length in large models. No prior work shows that sub-1B architectures differ 4× in RAG resilience (LFM2/Llama −14% vs Gemma/Qwen −22–40%) |
| **Thermal handoff mechanism** (§3.2) | FUSE: Dissecting Mobile DVFS Governors (Zhang et al., 2025); zTT (Kim et al., MobiSys 2021 Best Paper) | FUSE and zTT treat prefill and decode as independent phases. PocketLit discovers *cross-phase thermal inheritance* — 54–120% of the decode penalty is "baked in" before the first token via DVFS state set during prefill |
| **Carryover effects between inferences** (§4.2) | MLPerf Mobile Inference (Reddi et al., MLSys 2022) | MLPerf *mitigates* carryover via cooldown breaks but never *measures* it. PocketLit provides the first statistical quantification: previous heavy_rag reduces next TPS by ~3 tok/s (H = 38.6, p < 0.001) |
| **Prefill bottleneck on mobile** (§2.4) | Prefill vs Decode Bottlenecks (arXiv 2025); POD-Attention (arXiv 2024) | Server-scale studies show prefill dominates at 32K+ tokens with GPU disaggregation. PocketLit shows prefill exceeds 50% of total time at just 2,400 tokens on a mobile CPU where no disaggregation is possible |
| **DVFS–throughput causal chain** (§3.4) | Investigating Energy-DVFS Trade-offs (arXiv 2025) | Prior work *manipulates* DVFS experimentally on GPUs. PocketLit *observes* the natural causal chain (heat → DVFS → throughput) on a passive-cooled mobile SoC and confirms it via regression + residual analysis |
| **Mobile mJ/token scaling** (§5.1) | TokenPowerBench (arXiv 2024); Energy-per-Token advocacy (Wilhelm et al., EuroMLSys 2025) | Prior measurements are GPU-scale (server power meters). PocketLit provides battery-derived mJ/token for sub-1B models on mobile (146–664 mJ/tok), reflecting real deployment conditions including thermal throttling |
| **ITL degradation + LFM2 warm-up** (§3.1) | KVSwap (arXiv 2025); TidalDecode (ICLR 2025) | KV-cache work addresses *memory capacity*. PocketLit measures *per-token latency curves* showing 3–26% ITL degradation during decode, and discovers LFM2's anomalous warm-up effect (negative degradation) |
| **Latin squares for mobile benchmarking** (§4.1) | MLPerf cooldown protocols; ML Inference Latency Benchmark (Li et al., EdgeSys 2024) | No prior mobile ML benchmark uses formal counterbalanced experimental designs. PocketLit applies Latin squares and validates them (position d = 0.03, p = 0.988) while simultaneously detecting carryover effects |
| **Session-level ICC decomposition** (§4.3) | Stochasticity in Agentic Evaluations (arXiv 2025); Thermal Throttling in Edge Devices (Baller et al., 2020) | Prior work documents thermal variation descriptively. PocketLit formally decomposes it: ICC = 0.26 means 26% of TPS variance is between-session, providing a concrete reproducibility bound for mobile LLM benchmarks |

### Key Contributions for Paper

1. **Thermal handoff mechanism** — the novel finding that prefill heat "bakes in" 54–120% of the decode penalty before the first token is generated. This cross-phase thermal inheritance has not been identified in any prior mobile DVFS or LLM inference work.
2. **Variance decomposition of mobile LLM throughput** — formal quantification that model choice explains ~90% of decode TPS variance, reframing mobile LLM optimization priorities away from RAG tuning.
3. **Latin squares as a benchmarking methodology** — the first application of counterbalanced experimental designs to mobile LLM benchmarking, validated with negligible position effects (d = 0.03) while detecting significant carryover effects (H = 38.6, p < 0.001) that sequential designs would confound.
4. **Model × RAG interaction** — statistically significant evidence (LR = 422.7, p ≈ 0) that RAG resilience is architecture-dependent, with a 4× difference between the most and least resilient models.
5. **Mobile energy-per-token measurements** — the first battery-derived mJ/token values for sub-1B models under RAG workloads on a passive-cooled smartphone, filling a gap between server-scale GPU measurements and theoretical projections.

---

## 8. Limitations

1. **Single device:** All data from one Samsung Galaxy A35 5G. Thermal/DVFS behaviour is SoC-specific (Exynos 1380); Snapdragon, MediaTek, or Google Tensor devices may show different patterns.
2. **Single quantization:** All models at Q8_0. Lower quantizations (Q4_K_M, Q5_K_M) may alter model × RAG interaction patterns.
3. **Cold-start only:** KV cache cleared between queries. Conversational/multi-turn performance patterns are not captured.
4. **Passive cooling:** The Galaxy A35 has passive cooling only. Devices with vapor chambers or active cooling would show reduced thermal carryover.
5. **Battery voltage confound:** Voltage drops ~0.3V over experiment sessions, affecting power estimates and potentially DVFS governor behaviour.
6. **Response length variation:** LLMs generate variable-length responses. Duration comparisons are confounded by response length (controlled via Model 4).
7. **Qwen degenerate outputs:** 16/192 (8.3%) Qwen inferences produce >2000 tokens. While conclusions are robust to exclusion, this suggests instability at Q8_0 quantization.
8. **Three queries per config:** Limited diversity of input prompts. Query-specific effects are partially absorbed by PISA level controls.
9. **Carryover effects:** Despite Latin squares counterbalancing, thermal carryover between conditions exists. Full isolation would require cool-down periods between inferences.
10. **Thermal throttling flag underreports:** Android's thermal API reports "throttling" only after significant degradation. DVFS frequency reduction precedes this flag, so the observed 44.1% throttling incidence underestimates actual thermal management activity.

---

## 9. Recommendations

### For PocketLit Product

1. **Choose model based on throughput needs, not RAG tuning.** Model choice explains ~90% of throughput variance. Gemma-270M at 25 tok/s is 4× faster than Llama-1B at 6.3 tok/s.
2. **Light RAG is the efficiency sweet spot.** Only −1.05 tok/s cost (d = 0.13) while providing retrieval benefit. Heavy RAG costs −4.45 tok/s with diminishing quality returns (per quality report).
3. **Consider LFM2-700M for RAG-heavy deployments.** It shows the lowest RAG penalty (−1.62 tok/s), most consistent session performance (ICC = 0.060), and unique ITL stability.
4. **Warn users about prefill latency under heavy RAG.** At 2,400 tokens, prefill alone takes ~19s (Gemma), ~56s (Qwen/LFM2), or ~112s (Llama) — users should see a progress indicator.
5. **Add cool-down periods between heavy inferences.** Carryover effects reduce next-inference TPS by ~3 tok/s after heavy_rag.

### For Research Paper

1. **Lead with the variance decomposition.** Model choice explaining ~90% of throughput variance is the most impactful finding — it reframes mobile LLM optimization priorities.
2. **Emphasize the thermal handoff mechanism.** The 54–120% "baked in" penalty is a novel contribution — it's not just KV-cache attention cost, it's thermal state inheritance.
3. **Highlight LFM2's unique warm-up behaviour.** Negative ITL degradation is architecturally interesting and distinguishes it from transformer-based models.
4. **Report the Latin squares validation.** Position effects at d = 0.03 and p = 0.988 demonstrate the experimental design's rigour.
5. **Include the Model × RAG interaction.** The LR = 422.7 interaction test is compelling evidence that RAG scaling is architecture-dependent.

### For Future Experiments

1. **Add cool-down periods** between inferences to eliminate carryover effects entirely.
2. **Test multiple devices** (Snapdragon 8 Gen 3, MediaTek Dimensity 9300, Google Tensor G4) to establish generalizability.
3. **Vary quantization** (Q4_K_M, Q5_K_M, Q8_0) to understand quantization × RAG interactions.
4. **Test multi-turn conversations** with warm KV-cache to understand conversational performance.
5. **Increase query diversity** to 20+ questions for more robust per-question analysis.
6. **Profile GPU utilization** where available (Mali GPU offloading) to understand compute partitioning.

---

## Appendix: Figure Summary Table

| Figure | File | Key Insight |
|--------|------|-------------|
| Fig 1 | `fig_variance_decomposition.png` | Model choice explains ~90% of throughput variance; effect sizes confirm |
| Fig 2 | `fig_forest_plot.png` | Mixed-effects coefficients: model effects 3–4× larger than RAG |
| Fig 3 | `fig_model_rag_interaction.png` | Qwen/Gemma degrade more under RAG; LFM2/Llama are resilient |
| Fig 4 | `fig_time_budget.png` | Prefill exceeds 50% of total time under heavy RAG |
| Fig 5 | `fig_prefill_scaling.png` | Prefill duration is linear in token count (r > 0.98) |
| Fig 6 | `fig_decode_itl_trajectories.png` | ITL degrades 3–26% during decode; LFM2 uniquely stable |
| Fig 7 | `fig_thermal_handoff_c_baked_in.png` | 54–120% of decode penalty present before first token |
| Fig 8 | `fig_prefill_dvfs_trajectories.png` | DVFS clamps within first ~20% of heavy prefill |
| Fig 9 | `fig_dvfs_throughput.png` | Freq → TPS causal link; heat → freq drop within sessions |
| Fig 10 | `fig_carryover_effects.png` | Previous heavy_rag costs ~3 tok/s on next inference |
| Fig 11 | `fig_session_trajectories.png` | Between-session variance (ICC = 0.26) driven by thermal state |
| Fig 12 | `fig_energy_efficiency.png` | Gemma: 146–166 mJ/tok vs Llama: 548–664 mJ/tok |

### Additional Figures (available but not embedded)

| File | Description |
|------|-------------|
| `fig_thermal_handoff_a_starting_itl.png` | Starting ITL already penalised by RAG |
| `fig_thermal_handoff_b_starting_freq.png` | CPU already throttled when decode begins |
| `fig_response_length_a_distribution.png` | Response length distribution by model × RAG |
| `fig_response_length_b_confound.png` | Duration–length confound scatter |
| `fig_response_length_c_by_model.png` | Response length varies by model |
