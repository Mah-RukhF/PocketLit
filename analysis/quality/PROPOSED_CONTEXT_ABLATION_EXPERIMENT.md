# Proposed Experiment: Context Quality Ablation for On-Device SLMs

**Date:** 2026-02-24
**Status:** Proposed — awaiting supervisor approval

---

## 1. Research Question

**Do sub-1B on-device language models actually use retrieval signal from RAG, or do they simply benefit from having more tokens in the prompt?**

## 2. What Cycle 1 Already Established

Our existing quality evaluation (576 observations, 4 models, temp=0.7, 3 reps) produced several statistically robust findings:

- **Model ranking:** LFM2-700M significantly outperforms all others (d = 0.44–0.48, p < 0.002, n=144 per model). Gemma/Qwen/Llama are statistically indistinguishable.
- **UK-specific questions are the primary RAG use case:** +0.80 improvement vs -0.01 for general questions (F = 4.80, p = 0.003). Effect size d = 2.59.
- **RAG universally harms calculations:** 0% perfect accuracy across 87 attempts.
- **Faithfulness-safety paradox:** r = -0.26 to -0.32 across all 4 models, p < 0.001. Retrieved context displaces safety disclaimers.
- **Safety failures concentrated in 2 questions:** 71% of failures in L2-02 and SCEN-01.

These findings survive scrutiny — the sample sizes (n=144 per model) are large enough to average through temperature=0.7 per-response variance.

## 3. What Cycle 1 Cannot Answer

However, Cycle 1 has one fundamental blind spot: **every RAG finding is ambiguous about mechanism.**

When UK questions score +0.80 higher with RAG context, there are two possible explanations:

1. **Retrieval signal:** The model reads and uses the UK-specific financial documents to generate a better answer.
2. **Context padding:** The model simply benefits from having more tokens in the prompt — the content of those tokens is irrelevant.

These are indistinguishable with only RAG vs no-RAG comparisons. No amount of re-analysis of Cycle 1 data can resolve this, because no condition supplies irrelevant context at the same token budget.

This ambiguity affects every RAG-related finding in the current report:

| Current finding | If retrieval signal matters | If it's just token padding |
|----------------|---------------------------|---------------------------|
| UK questions benefit from RAG (+0.80) | RAG pipeline justified for UK content | Any documents would work equally well |
| RAG hurts calculations | Retrieved docs disrupt arithmetic | Any context disrupts arithmetic |
| Faithfulness-safety paradox | Fixable by adding safety docs to corpus | Adding safety docs won't help if model doesn't read them |
| Model-specific optimal RAG tiers | Architecture determines retrieval utilization | Differences are just noise around a context-length effect |

## 4. Experiment Design

**Three context conditions per query, at three RAG token budgets:**

| Condition | Description |
|-----------|-------------|
| **No context** | Baseline — query only, no documents |
| **RAG context** | Standard retrieval — top documents by HNSW similarity |
| **Random context** | Same token budget, randomly sampled corpus chunks |

**Parameters:**
- **Models:** 4 (Gemma-3-270m-it, Qwen2.5-0.5B-Instruct, LFM2-700M, Llama-3.2-1B-Instruct)
- **Quantization:** Q8_0 (consistent with Cycle 1)
- **Token budgets:** 700 (light), 1200 (medium), 2400 (heavy)
- **Queries:** 12 (existing PISA-aligned question set)
- **Temperature:** 0 (deterministic)
- **Repetitions:** 1 per condition (deterministic output = no variance)
- **Total inferences:** 4 models × 12 queries × 7 conditions = **336**

Temperature=0 is chosen not because Cycle 1's statistics are unreliable (they aren't at n=144), but because it gives clean per-query paired comparisons (RAG vs random vs no-context for the same query) with zero within-query noise.

## 5. What This Proves

### The core question: does retrieval quality matter?

| Comparison | What it tells you |
|-----------|-------------------|
| RAG > No context | RAG helps (Cycle 1 already shows this for UK questions) |
| RAG > Random | RAG helps **because the documents are relevant** — the model reads and uses the retrieval signal |
| RAG ≈ Random | RAG helps only as padding — the model doesn't care what the documents say, just that there are more tokens in the prompt |

### Three possible outcomes per model

| Outcome | Meaning | Implication |
|---------|---------|-------------|
| RAG > Random > No context | Model uses retrieval signal AND benefits from context length | RAG pipeline is justified for this model |
| RAG ≈ Random > No context | Model ignores retrieval quality — just benefits from more tokens | RAG retrieval is wasted effort; any context works equally well |
| RAG > No context ≈ Random | Model uses retrieval signal; irrelevant context actively hurts | RAG is valuable but retrieval quality is critical — bad context is worse than none |

Each outcome is a publishable finding. The second — that small models cannot distinguish relevant from irrelevant context — would be significant for the on-device RAG community and would fundamentally change how practitioners deploy RAG on resource-constrained devices.

### How this strengthens or reinterprets Cycle 1

- **If RAG > Random for UK questions:** The +0.80 UK finding is validated at a deeper level — the retrieval pipeline genuinely provides jurisdictional knowledge.
- **If RAG ≈ Random for UK questions:** The +0.80 benefit is real but the HNSW pipeline is unnecessary — any documents would produce the same improvement.
- **If RAG ≈ Random for calculations:** "RAG hurts calculations" should be restated as "any context hurts calculations" — a stronger and more general finding.
- **If RAG > Random for some models but not others:** Model architecture determines whether retrieval signal can be utilized — the most actionable finding for practitioners choosing models.

## 6. How It Runs

The experiment uses PocketLit's existing on-device quality experiment pipeline:

1. **On phone** (Samsung Galaxy A35 5G): `QualityExperimentRunner` loads each model via llama.rn, retrieves documents via native Rust HNSW search, runs inference, and exports JSON with full responses + context
2. **Random context addition:** For random conditions, documents are sampled randomly from the same corpus instead of by HNSW similarity — same token budget, same formatting, just irrelevant content
3. **Offline evaluation** (Python): GPT-as-judge scoring (factual accuracy, completeness, clarity, hallucination, safety) + RAGAS metrics (faithfulness, relevancy, context precision/recall)

The infrastructure already exists. The only addition is a random retrieval path alongside the existing HNSW retrieval.

## 7. Practical Cost

| Metric | Cycle 1 (existing) | This experiment |
|--------|-------------------|-----------------|
| Total inferences | 576 (with 3 reps) | 336 (no reps needed) |
| Estimated phone time | ~6 hours | ~3.5 hours |
| Sessions required | 1 | 1 |
| OpenAI evaluation cost | ~$5–10 | ~$3–6 |

Less work than Cycle 1, and answers a question Cycle 1 structurally cannot.

## 8. Positioning Against Existing Research

| Paper | What they did | What's missing |
|-------|--------------|----------------|
| **The Distracting Effect** (ACL 2025) | Quantified how irrelevant passages distract LLMs; found random passages don't hurt | Tested 7B+ models only — unclear if sub-1B models behave the same |
| **RAFT** (Berkeley/Meta, 2024) | Trained with oracle + distractor documents | Fine-tuning study, not inference-time evaluation of off-the-shelf models |
| **Long-Context LLMs Meet RAG** (ICLR 2025) | Found inverted-U pattern as context grows | Large models, no random-context ablation |
| **MobileAIBench** (2024) | Benchmarked on-device LLMs | Focused on latency/memory, not RAG quality |
| **Demystifying SLMs for Edge** (ACL 2025) | Sub-1B edge deployment study | Task accuracy only, no RAG context quality analysis |

**Gap this fills:** No published work tests whether sub-1B on-device models can distinguish relevant from irrelevant RAG context in a domain-specific (financial literacy) setting with deterministic evaluation.

## 9. Limitations

- **Temperature=0 only.** Results prove the deterministic causal effect of context quality. They are directionally valid at higher temperatures but don't quantify temperature sensitivity. A small follow-up (2–3 queries, temp=0.7, 5 reps) could address this if needed.
- **Single device.** Results are specific to the Samsung Galaxy A35 5G, though quality (as opposed to performance) should be device-independent since the same GGUF models produce identical outputs at temp=0.
- **Single corpus.** Findings are specific to the UK financial literacy domain and our 384-dim MiniLM-L6-v2 embeddings.

## 10. Decision

**Approve / Reject / Modify**

If approved, implementation requires:
1. Add random retrieval function to `RAGService.js` (~20 lines)
2. Add `random_rag` conditions to `QualityExperimentConfig.js` and `ExperimentConfigService.js`
3. Add temperature selector to `ExperimentConfigScreen.tsx` (backend `setQualityGenerationSettings()` already supports temperature 0–2, but the UI has no control for it — needs a segmented button like the repetitions control)
4. Add LFM2-700M to `MODEL_CONFIGS` in `ModelConfig.js` (required for the model to appear in the experiment config UI, which derives its model list from `MODEL_CONFIGS`)
5. Run on device (~3.5 hours)
6. Evaluate with existing Python pipeline
