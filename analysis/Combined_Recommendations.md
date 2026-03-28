# Combined Deployment Recommendations

This document synthesises findings from the [Performance Experiments Report](performance/Performance_Experiments_Report.md) and the [Quality Experiments Report](quality/Quality_Experiments_Report.md) into unified deployment guidance for PocketLit.

**Experimental context:** 4 models (Gemma-3-270m-it, Qwen2.5-0.5B-Instruct, LFM2-700M, Llama-3.2-1B-Instruct), 4 RAG configurations (no\_rag, light\_rag, medium\_rag, heavy\_rag), Q8\_0 quantization, Samsung Galaxy A35 5G (Exynos 1380, 8 GB RAM). Performance data: 1,056 inferences across 88 sessions. Quality data: 576 LLM-judged responses across 12 queries.

---

## Model Scorecard

| Metric | Gemma-270M | Qwen-0.5B | LFM2-700M | Llama-1B |
|--------|-----------|-----------|-----------|----------|
| Quality (LLM-Judge, 1–5) | 3.10 | 3.06 | **3.44** | 3.08 |
| Safety score (1–5) | 4.45 (worst) | 4.56 | 4.65 | **4.67** |
| Safety failure rate | 12% | 6% | 3% | **2%** |
| Decode TPS (no\_rag) | **27.08** | 15.40 | 13.59 | 8.46 |
| Heavy RAG penalty | −5.68 tok/s | −6.82 tok/s | **−1.62 tok/s** | −1.56 tok/s |
| Energy (mJ/token, no\_rag→heavy) | **145–166** | 250–344 | 331–353 | 548–664 |
| Session consistency (ICC) | 0.421 | 0.320 | **0.060** | 0.492 |
| Needs RAG for quality? | heavy | light | **no** | light |
| Prefill latency (heavy\_rag) | **18.6 s** | 55.9 s | 57.1 s | 111.6 s |
| Calculation accuracy (no\_rag) | 0% perfect | 46% perfect | **50% perfect** | 17% perfect |

Bold = best in row. LFM2-700M leads or ties in 7 of 10 metrics.

---

## Deployment Recommendations

### 1. LFM2-700M is the clear default model

LFM2 is the rare model that dominates both quality and performance dimensions simultaneously. It achieves the highest quality score (3.44, Cohen's d = 0.44–0.48 vs all competitors, p < 0.002) *without needing RAG at all* — its no\_rag score of 3.54 exceeds every other model at their optimal RAG configuration. On the performance side, it has the lowest heavy RAG penalty (−1.62 tok/s, under 15% throughput loss) and the most consistent session-to-session behaviour (ICC = 0.060, meaning 94% of variance is within-session rather than between-session drift). The only trade-off is ~14 tok/s decode throughput versus Gemma's ~27 tok/s, but as Recommendation 5 explains, that speed gap is a trap.

### 2. Enable light RAG for UK-specific and regulatory queries

The single largest effect size in either report is the RAG benefit on UK-specific questions: no\_rag mean quality = 2.65 versus best RAG delta = +0.80 (d = 2.59, interaction F = 4.80, p = 0.003). By contrast, general financial literacy questions show essentially no RAG benefit (delta = −0.01). This means RAG should be enabled conditionally based on query type, not globally:

- **UK-specific queries** (regulation, FCA guidance, UK tax rules): Enable light RAG — large quality improvement at minimal throughput cost (−1.05 tok/s)
- **General queries** (budgeting basics, compound interest concepts): RAG adds cost without benefit, especially for LFM2 which already scores 3.54 without retrieval

This is the most actionable finding for query routing: a simple UK-relevance classifier can determine whether to activate the retrieval pipeline.

### 3. Disable RAG for calculation queries

All models perform worse on numerical reasoning when RAG context is provided:

- No\_rag: 46% perfect accuracy, 0.0% median error
- With RAG (any config): 17–29% perfect accuracy, 13.6–75.0% median error

RAG context introduces irrelevant financial data that displaces the model's arithmetic focus. Combined with Recommendation 2, this suggests a three-way routing strategy: UK-specific queries get light RAG, calculation queries get no RAG, and general queries depend on the model (no RAG for LFM2, light RAG for others).

### 4. Light RAG is the Pareto-optimal configuration when retrieval is needed

When RAG is warranted (per Recommendations 2–3), light\_rag is the clear choice across both reports:

- **Performance cost:** −1.05 tok/s (d = 0.13, small effect), with 8.3× prefill scaling versus 42.2× for heavy\_rag
- **Quality benefit:** +0.30 for Llama, +0.09 for Qwen — meaningful retrieval augmentation at minimal cost
- **Safety:** Avoids the faithfulness–safety paradox that intensifies under heavy RAG (r = −0.26 to −0.32 between faithfulness and safety across all models)
- **Calculation:** Less degradation than medium or heavy RAG (17% perfect vs 21–29%, all below no\_rag's 46%)

Heavy RAG is a lose-lose: highest performance penalty (−4.45 tok/s, d = 0.62) AND calculation/safety degradation. Medium RAG offers diminishing returns at double the cost of light.

### 5. Skip Gemma-270M despite its speed advantage

Gemma is 4× faster than Llama and 2× faster than LFM2/Qwen, but this speed advantage is offset by:

- Lowest quality among all models (3.10, statistically indistinguishable from Qwen and Llama)
- Worst safety profile (4.45/5, 12% failure rate — 6× higher than Llama's 2%)
- Zero calculation accuracy (0/24 perfect across all RAG configs vs LFM2's 50%)
- Requires heavy RAG to reach its best quality (delta +0.31), which incurs the worst absolute throughput penalty (−5.68 tok/s)

Users receive answers faster but the answers are measurably worse. For mobile financial literacy, quality and safety outweigh raw throughput.

### 6. Use Llama-1B only when safety is paramount

Llama is the safest model (86.8% safe, 2% failure rate, lowest CV = 0.214) but comes at a steep performance cost:

- 2× slower decode than LFM2 (8.46 vs 13.59 tok/s)
- 111.6 s prefill under heavy RAG (vs LFM2's 57.1 s)
- Highest energy per token (548–664 mJ/token, 3.8× Gemma's cost)
- Highest session variability (ICC = 0.492, meaning 49% of throughput variance is between-session)

Reserve Llama for safety-critical deployment scenarios (e.g., vulnerable user populations, regulated advice contexts). For general use, LFM2 offers nearly equivalent safety (86.1% vs 86.8%) at roughly double the throughput.

### 7. Add progress indicators for medium and heavy RAG

Prefill latency ranges from 18.6 s (Gemma, heavy) to 111.6 s (Llama, heavy). Under heavy RAG, prefill becomes over 50% of total inference time. Users need visual feedback during these waits:

- Light RAG: 8.3× baseline prefill (generally under 10 s for all models)
- Medium RAG: 16.8× baseline (18–57 s range across models)
- Heavy RAG: 42.2× baseline (19–112 s range across models)

Consider streaming prefill progress or displaying a context-loading indicator with estimated time remaining.

---

## RAG Decision Matrix

```
Query arrives
│
├─ Is it a calculation / numerical query?
│   └─ YES → Disable RAG entirely (all models worse with RAG context)
│
├─ Is it UK-specific or regulatory?
│   └─ YES → Enable light or medium RAG
│          (UK questions: no_rag mean = 2.65, best RAG delta = +0.80, d = 2.59)
│
├─ Is it a safety-critical scenario?
│   └─ YES → Use Llama-1B with light RAG + add corpus disclaimers
│
└─ General financial literacy question
    ├─ LFM2-700M → No RAG needed (no_rag = 3.54, best score of any model × config)
    └─ Other models → Light RAG (small quality boost, minimal performance cost)
```

---

## Key Trade-offs

| Trade-off | Finding | Implication |
|-----------|---------|-------------|
| Speed vs quality | Gemma 4× faster but lowest quality (3.10 vs LFM2's 3.44, d = 0.44) | Speed is not useful if outputs are poor |
| RAG depth vs returns | Diminishing quality gains + increasing performance cost beyond light RAG | Heavy RAG costs −4.45 tok/s but quality CIs all cross zero |
| Faithfulness vs safety | Faithful responses omit safety disclaimers (r = −0.26 to −0.32) | Add safety framing to RAG corpus or post-process |
| Model consistency | LFM2 ICC 0.060 vs Llama ICC 0.492 | LFM2 delivers more predictable user experience |
| Energy vs capability | Gemma 145 mJ/tok vs Llama 548 mJ/tok (3.8×) | Llama costs 3.8× more energy for 2% lower safety failure rate |

---

## Source Reports

- **Performance:** [Performance Experiments Report](performance/Performance_Experiments_Report.md) — mixed-effects modelling of decode throughput, prefill scaling, energy efficiency, and session consistency across 1,056 inferences
- **Quality:** [Quality Experiments Report](quality/Quality_Experiments_Report.md) — LLM-judge evaluation of response quality, safety, faithfulness, and calculation accuracy across 576 responses
