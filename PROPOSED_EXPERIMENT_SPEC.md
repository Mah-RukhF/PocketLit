# GoLLM Performance Experiment Specification v2.0

## 1. Overview

This document specifies the redesigned performance experiment protocol for GoLLM mobile LLM inference testing. The new design addresses fundamental experimental validity issues that cannot be resolved through statistical analysis alone.

**Models:** Llama-3.2-1B-Instruct, Qwen2.5-0.5B-Instruct, Gemma-3-270m-it (all Q8_0)
**RAG configurations:** 35, 700, 1200, 2400 tokens
**Query domain:** Financial literacy (20 queries)
**Battery range:** 100% → 30% (natural depletion)
**Thermal range:** 25°C → 45°C (continuous buildup, extended from old 25-33°C range)
**Expected runtime:** 47-59 hours total across 3 models (includes KV cache reloads)

---

## 2. Justification for Experimental Redesign

### 2.1 Statistical Analysis Already Updated

The analysis pipeline in `analysis/performance/tier2_analysis_unified.py` has been updated to use **mixed-effects models** for most research questions (RQ1, RQ2, RQ3, RQ4, RQ7, RQ8, RQ9). These models account for data clustering by grouping observations within session-query pairs, addressing pseudoreplication concerns.

**However**, statistical techniques cannot overcome fundamental experimental design flaws. The current design suffers from three critical issues that persist despite advanced statistical modeling.

### 2.2 Critical Design Flaws in Current Experiment

**Flaw 1: Perfect Confounding Between RAG and Temperature**

The current design tests RAG configurations sequentially (35 → 700 → 1200 → 2400 tokens). This creates **perfect confounding**:
- RAG configuration perfectly predicts sequence position (r > 0.97)
- Sequence position perfectly predicts device temperature
- Result: RAG ≡ Sequence ≡ Temperature

**Why mixed-effects models cannot fix this:**
Mixed-effects models require counterfactuals—the ability to observe each RAG configuration under all temperature conditions. The current design provides no such counterfactuals. We cannot determine if performance differences are due to (a) RAG computational overhead (causal effect) or (b) thermal degradation over time (confound). ANCOVA can only estimate separate effects when treatments are independently varied.

**Flaw 2: Battery Context Differs Across Models**

Analysis of previous experiments shows each model depletes battery at different rates:
- Gemma: 95% → 85% (10% range)
- Qwen: 95% → 70% (25% range)
- Llama: 95% → 44% (51% range)

For cross-model comparisons, we need a **common battery range**. The overlap is only 95% → 85% (10% range). Using this common band requires discarding 60-80% of data and reduces Llama's effective sample to n ≈ 40 (insufficient power).

**Flaw 3: Insufficient Battery Variation**

Even within-model, battery variation is limited (10-25% range). A 10% battery range provides weak statistical power for detecting battery effects and poor ecological validity.

### 2.3 New Experimental Design Solutions

**Within-Session RAG Randomization (Latin Square)**

Each experimental session tests **all 4 RAG configurations** in randomized order:
- Session 1: [35, 700, 1200, 2400]
- Session 2: [700, 1200, 2400, 35]
- Session 3: [1200, 2400, 35, 700]
- Session 4: [2400, 35, 700, 1200]
- Pattern repeats for sessions 5+

This creates counterfactuals: each RAG config experiences all battery levels, thermal states, and sequence positions across sessions. Mixed-effects models can now validly separate RAG effects from temporal/thermal effects.

**Continuous Thermal Buildup**

The design intentionally allows temperature to rise naturally:
- No cooldowns between sessions (thermal buildup continues across experiment)
- Model reloaded between queries (~2 seconds) to clear KV cache, preserving thermal continuity
- Temperature rises from ~25°C (room temperature) to ~45°C (thermal throttling range)
- Safety pause if temperature exceeds 50°C (conservative threshold below manufacturer limits)

This captures realistic thermal degradation and mobile usage patterns, including thermal throttling effects (which typically begin at 40-45°C). Latin square randomization ensures each RAG config experiences all thermal states despite the continuous buildup. Old experiments with cooldowns ranged 25-33°C; new design extends this to the full thermal throttling spectrum.

**KV Cache Management:**
Model reloaded between queries (not between RAG configs within a query) to ensure cold KV cache for each measurement. Previous experiments showed KV cache reuse caused "very different readings" - the first query did full computation while subsequent queries reused cache. Reloads add ~40 seconds per session (~4% overhead) but ensure measurement consistency.

**Natural Battery Depletion to 30%**

All models run continuously from **100% → 30%** battery (no intervention):
- Common 70% battery range across all models (vs. 10% overlap in current design)
- No data discarded for cross-model comparisons
- 7× more battery variation than current design
- Battery depletion rate becomes a natural metric of model efficiency
- Adaptive stopping: run sessions until 30% is reached

**Pre-Computation & Export Strategy**

All 80 RAG contexts (20 queries × 4 RAG configs) pre-computed before measurement phase to eliminate retrieval overhead from inference metrics. Data exported every 20 inferences to prevent OOM errors that caused data loss in previous experiments.

**Expected sample sizes:**
- Gemma: ~1,500 inferences (~75 sessions, 19-23 hours including KV cache reloads)
- Qwen: ~1,150 inferences (~57 sessions, 15-19 hours including KV cache reloads)
- Llama: ~935 inferences (~47 sessions, 13-17 hours including KV cache reloads)

All 9 original RQs become answerable with valid causal inferences. RQ5 (RAG impact) can now use inferential statistics instead of descriptive-only.

---

## 3. Experimental Protocol

### 3.1 Pre-Computation Phase

**Objective:** Pre-compute all RAG contexts before measurement phase.

For each of 20 queries:
- For each of 4 RAG configs:
  - Compute embedding (ONNX)
  - Perform HNSW search
  - Retrieve documents to match token target
  - Cache formatted context string

**Validation:**
- Verify all 80 contexts exist
- Check token counts match targets (±10% tolerance)
- Confirm no duplicate contexts

### 3.2 Measurement Phase

**Session structure:**
1. Battery check (stop if < 30%)
2. Randomize RAG order for this session (Latin square pattern)
3. For each of 20 queries:
   - For each RAG config (in randomized order):
     - Load pre-computed context from cache
     - Run inference with cold KV cache
     - Collect metrics via EventBus
     - Wait 5-10 seconds (metric collection only)
   - **Reload model (~2 seconds to clear KV cache)**
4. Batch export (every 20 inferences with immediate validation)
5. Continue immediately to next session (no cooldown)
6. Repeat until battery < 30%

**Result:** Each session = 20 queries × 4 RAG configs = 80 inferences + 20 reloads (~40 seconds overhead)

**Controlled conditions:**
- Screen always on (constant brightness)
- Airplane mode enabled
- Background apps disabled
- Device starts at room temperature (~25°C)
- Battery starts at 100%

**Note on "cold start":**
- Not "cold device" (we want continuous thermal buildup)
- Not "unloaded model" (model stays in memory)
- "Cold KV cache" (cache cleared between queries for measurement consistency)

### 3.3 Data Export

**Export frequency:** Every 20 inferences with immediate validation (fail-fast if export fails)

**Export structure:**
```
experiment_data/performance/v2/
├── Llama-3.2-1B-Instruct_Q8_0/
│   ├── session_001_inferences_001-020.json
│   ├── session_001_inferences_021-040.json
│   └── ...
├── Qwen2.5-0.5B-Instruct_Q8_0/
└── Gemma-3-270m-it_Q8_0/
```

**Schema version:** 6.0.0 (unchanged from current experiments)

### 3.4 Query Pool (Financial Literacy)

**Basic Difficulty (8 queries):**
1. What is compound interest and how does it work?
2. What is the difference between a debit card and a credit card?
3. What is an emergency fund and why is it important?
4. What does APR mean on a credit card?
5. What is the purpose of diversification in investing?
6. What is a credit score and how is it calculated?
7. What is the difference between stocks and bonds?
8. What is a 401(k) retirement plan?

**Intermediate Difficulty (8 queries):**
9. How do I calculate the real return on an investment after accounting for inflation?
10. What is the optimal asset allocation for someone in their 30s?
11. How do tax-advantaged accounts like Roth IRAs differ from traditional IRAs?
12. What factors should I consider when choosing between fixed-rate and adjustable-rate mortgages?
13. How can I use dollar-cost averaging to reduce investment risk?
14. What is the relationship between bond prices and interest rates?
15. How do I evaluate whether a stock is overvalued or undervalued?
16. What are the tax implications of selling investments at a gain?

**Advanced Difficulty (4 queries):**
17. How can I use options strategies to hedge against market downturns while maintaining upside potential?
18. What is the impact of required minimum distributions on my retirement tax strategy?
19. How do I construct a tax-efficient portfolio across taxable and tax-advantaged accounts?
20. What are the estate planning implications of different account ownership structures?

---

## 4. Implementation Checklist

**PerformanceExperimentRunner.js:**
- [ ] Add pre-computation phase before measurement loop
- [ ] Implement Latin square RAG randomization
- [ ] Add battery check before each session (stop if < 30%)
- [ ] Reload model between queries (not between RAG configs) to clear KV cache
- [ ] Remove model reload between sessions (preserve thermal continuity)
- [ ] Update batch export to every 20 inferences (not per RAG config)
- [ ] Add session counter and inference counter to export filenames
- [ ] Reduce cooldown to 5-10 seconds (metric collection only)
- [ ] Add temperature monitoring with 50°C safety threshold and 2-3 minute pause

**PerformanceExperimentConfig.js:**
- [ ] Update `testQueries` to 20 financial literacy queries (Section 3.4)
- [ ] Set `contextLengths` to [35, 700, 1200, 2400]
- [ ] Add `BATTERY_STOP_THRESHOLD: 30` constant
- [ ] Add `BATCH_EXPORT_SIZE: 20` constant
- [ ] Remove `repetitionsPerConfig` (replaced by adaptive stopping)

**App.tsx:**
- [ ] Update experiment initialization to call pre-computation phase
- [ ] Add battery monitoring UI (current %, inferences completed)
- [ ] Add session progress UI (session N, RAG order)
- [ ] Add temperature monitoring UI

**RAGService.js:**
- [ ] Add `preComputeAllContexts(queries, ragConfigs)` method
- [ ] Return cached contexts instead of computing on-demand during measurement

**Validation checks:**
- Before: Battery 100%, device at room temperature (~25°C), airplane mode, all 80 RAG contexts cached
- During: Battery check each session, export validation each batch, temperature monitoring each inference (pause if > 50°C)
- After: Verify all batch files exported, count total inferences, validate JSON schema

---

## 5. Success Criteria & Risk Management

**Experiment is considered successful if:**
- Battery depletes to 30% or below
- At least 80% of expected inferences completed (per model)
- Complete system metrics for > 95% of inferences
- Battery range covers 100% → 30% for all models
- Temperature range covers 25°C → 45°C for all models (captures thermal throttling range)
- All batch exports validated successfully
- Mixed-effects models converge with VIF < 5 for all predictors

**Experiment must be re-run if:**
- Device shuts down before 40% battery (insufficient range)
- More than 20% of batch exports fail
- App crashes more than 3 times during single-model run
- More than 10% of inferences have missing critical metrics

**Identified risks:**
1. **Device shutdown before 30%:** Batch export every 20 inferences minimizes data loss; can resume from last batch
2. **OOM error:** Batch export prevents memory accumulation; fail-fast on export failure
3. **Thermal throttling:** Intentional design feature; temperature logged at each inference; safety pause at 50°C
4. **Experiment interruption:** Batch exports preserve completed data; natural depletion design allows resumption

**Practical outcomes enabled:**
- Identify optimal RAG configuration for battery and thermal efficiency
- Quantify prefill vs decode power consumption patterns
- Model battery-performance and thermal-performance relationships across full ranges
- Characterize thermal degradation curves and throttling thresholds
- Enable valid cross-model performance comparisons under realistic usage conditions

---

## 6. Statistical Analysis

**Mixed-effects model specification:**
```python
mixedlm('outcome ~ rag_config + battery_pct + temperature + sequence_position',
        data=df,
        groups=df['session_query']).fit()
```

**Grouping structure:** Query nested within session
**Fixed effects:** RAG config, battery level (100% → 30%), temperature (25°C → 45°C), sequence position
**Random effects:** Session intercepts, query intercepts

**No changes required to `tier2_analysis_unified.py`** - the current mixed-effects model approach is now valid with the redesigned experiment. RQ5 can now use inferential statistics (not just descriptive).

---

## 7. References

**Related documentation:**
- [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md) - Schema v6.0.0 specification
- [analysis/performance/tier2_analysis_unified.py](analysis/performance/tier2_analysis_unified.py) - Analysis pipeline
- [src/services/PerformanceExperimentRunner.js](src/services/PerformanceExperimentRunner.js) - Current implementation
