# Quality Experiment Data

This directory contains raw quality experiment response datasets collected on-device via the PocketLit app.

> **For evaluation and analysis:** See [analysis/quality/](../../analysis/quality/)
> **For dataset schema details:** See [DATASET_DOCUMENTATION.md](../../DATASET_DOCUMENTATION.md)

## Response Datasets

Four JSON files, one per model, containing on-device LLM responses:

| File | Model | Inferences |
|------|-------|------------|
| `quality_responses_Gemma-3-270m-it_Q8_0_1769189858894.json` | Gemma-3-270m-it (270M) | 144 |
| `quality_responses_Qwen2.5-0.5B-Instruct_Q8_0_1769189858894.json` | Qwen2.5-0.5B-Instruct (500M) | 144 |
| `quality_responses_LFM2-700M_Q8_0_1769706753504.json` | LFM2-700M (700M) | 144 |
| `quality_responses_Llama-3.2-1B-Instruct_Q8_0_1769189858894.json` | Llama-3.2-1B-Instruct (1B) | 144 |

**Total**: 576 responses (4 models x 36 questions x 4 RAG configs).

- **Schema**: v2.2.0 (`dataSource: quality_experiment_runner_v2.2.0`)
- **Question set**: OECD PISA 2018 Financial Literacy Assessment Framework
- **RAG configs**: no_rag, light_rag, medium_rag, heavy_rag
- **RAG corpus**: v20260119 (1,565 documents) — see [RAG Corpus Version](#rag-corpus-version) below
- **Device**: Samsung Galaxy A35 5G (Exynos 1380)

### File Naming

```
quality_responses_{model}_{quantization}_{timestamp}.json
```

### JSON Structure (v2.2.0)

```json
{
  "metadata": {
    "experimentType": "quality_evaluation",
    "schemaVersion": "2.2.0",
    "dataSource": "quality_experiment_runner_v2.2.0",
    "totalInferences": 144,
    "config": {
      "models": [...],
      "ragConfigurations": [...],
      "queries": [...]
    },
    "pisaCoverage": { ... }
  },
  "inferences": [
    {
      "experimentId": "...",
      "ragConfig": "medium_rag",
      "query": "What is a cryptoasset?",
      "response": "...",
      "retrievedDocuments": [...],
      "groundTruth": { ... },
      "performance": { ... }
    }
  ]
}
```

### How It Feeds Into Analysis

The evaluation pipeline in `analysis/quality/` reads these files:

1. `evaluate_financial_quality.py` loads the JSONs, runs RAGAS + LLM-as-judge evaluation (requires OpenAI API), and produces `results/quality_evaluation_results.csv`
2. `generate_quality_report.py` reads that CSV and generates figures + report

## File Structure

```
experiment_data/quality/
├── README.md                                                  # This file
├── quality_responses_Gemma-3-270m-it_Q8_0_*.json             # On-device responses
├── quality_responses_Qwen2.5-0.5B-Instruct_Q8_0_*.json
├── quality_responses_LFM2-700M_Q8_0_*.json
└── quality_responses_Llama-3.2-1B-Instruct_Q8_0_*.json
```

## RAG Corpus Version

All experiments were run against **corpus version `20260119_094316`** (1,565 documents, 2 metadata chunks), built by the [corpus-sync-server](https://github.com/bcss-uog/corpus-sync-server) on January 19, 2026. This corpus combined:
- Scraped UK financial literacy web sources (GOV.UK, FCA, Citizens Advice, etc.)
- Semantic chunks extracted from local PDF textbooks via Gemma 3 12B

The app's bundled corpus has since been updated to a newer, smaller build (568 documents). The experiment data is self-contained — each inference includes the full text of all retrieved documents in the `retrievedDocuments` field — so analysis does not depend on the bundled corpus version.

Doc IDs in the experiment data range from `doc_3` to `doc_1556` (165 unique documents retrieved across all queries).

## Related Documentation

- **Evaluation pipeline**: [analysis/quality/README.md](../../analysis/quality/README.md)
- **Dataset schema**: [DATASET_DOCUMENTATION.md](../../DATASET_DOCUMENTATION.md)
- **Performance data**: [experiment_data/performance/](../performance/)
- **Local experiment scripts**: [scripts/local_rag/](../../scripts/local_rag/) (development tools for quick iteration)
- **Question definitions**: [src/config/BaseQuestions.js](../../src/config/BaseQuestions.js)
