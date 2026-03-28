# Performance Experiment Data

This directory contains raw performance experiment datasets exported from the PocketLit Android app.

> **For schema details and field definitions:** See [DATASET_DOCUMENTATION.md](../../DATASET_DOCUMENTATION.md)
> **For analysis scripts and results:** See [analysis/performance/](../../analysis/performance/)

## Directory Structure

```
performance/
├── README.md
├── latin_squares/                # Current dataset (Cycle 2, schema v6.1.0)
│   ├── gemma/                    #   41 sessions — Gemma-3-270m-it Q8_0
│   ├── qwen/                     #   16 sessions — Qwen2.5-0.5B-Instruct Q8_0
│   ├── liquid/                   #   19 sessions — LFM2-700M Q8_0
│   └── llama/                    #   12 sessions — Llama-3.2-1B-Instruct Q8_0
├── raw_exports/                  # Legacy dataset (Cycle 1, schema v5.0.0/v6.0.0)
│   ├── Gemma-3-270m-it/
│   ├── Gemma-3n-E2B-it/
│   ├── Llama-3.2-1B-Instruct/
│   └── Qwen2.5-0.5B-Instruct/
└── merge_experiment_data.py      # Merge utility (for raw_exports only)
```

## Latin Squares Dataset (Primary)

The primary dataset used for all published analysis. Uses a Latin squares experimental design to counterbalance position and order effects.

- **Schema**: v6.1.0 (`dataSource: performance_experiment_runner_v3.0.0`)
- **Total**: 88 sessions, 1,056 inferences
- **Device**: Samsung Galaxy A35 5G (Exynos 1380, 8GB LPDDR4X)
- **Design**: 4x4 Latin squares (4 models x 4 RAG configs, counterbalanced)
- **RAG corpus**: v20260119 (1,565 documents) — see [RAG Corpus Version](#rag-corpus-version) below

### Session Counts

| Model | Directory | Sessions | Inferences |
|-------|-----------|----------|------------|
| Gemma-3-270m-it (270M) | `gemma/` | 41 | 492 |
| LFM2-700M (700M) | `liquid/` | 19 | 228 |
| Qwen2.5-0.5B-Instruct (500M) | `qwen/` | 16 | 192 |
| Llama-3.2-1B-Instruct (1B) | `llama/` | 12 | 144 |
| **Total** | | **88** | **1,056** |

### File Format

Each session file contains 12 inferences (3 questions x 4 RAG configs):

```
performance_experiment_{model}_{quantization}_latin_square_s{NNN}_{timestamp}.json
```

Example: `performance_experiment_Llama-3.2-1B-Instruct_Q8_0_latin_square_s005_1769267648178.json`

### JSON Structure (v6.1.0)

```json
{
  "schemaVersion": "6.1.0",
  "dataSource": "performance_experiment_runner_v3.0.0",
  "sessionInfo": {
    "sessionId": "...",
    "sessionNumber": 5,
    "model": "Llama-3.2-1B-Instruct",
    "quantization": "Q8_0.gguf",
    "latinSquareOrder": [0, 1, 2, 3],
    "startBattery": 85,
    "endBattery": 82
  },
  "experimentConfig": {
    "design": "latin_square",
    "ragConfigs": ["no_rag", "light_rag", "medium_rag", "heavy_rag"],
    "queryCount": 3
  },
  "inferences": [
    {
      "experimentId": "...",
      "model": "Llama-3.2-1B-Instruct",
      "contextConfig": "no_rag",
      "queryId": "L2-01",
      "latinSquarePosition": 0,
      "phases": { ... },
      "systemMetrics": { ... }
    }
  ]
}
```

### How It Feeds Into Analysis

The analysis pipeline in `analysis/performance/` reads these files directly:

1. `latin_squares_analysis.py` loads all JSON sessions, extracts per-inference metrics, and produces `results/inference_data.csv` (1,056 rows)
2. `latin_squares_visualizations.py` reads that CSV and generates figures
3. `time_series_analysis.py` reads the JSON sessions directly for per-token time-series data

---

## Raw Exports (Legacy)

Cycle 1 pilot data. Each experiment session exported **4 separate files** (one per RAG config) which needed merging.

**Not used in published analysis** -- kept for reference and architectural comparison.

### Schema Generations

| Generation | Schema | Location | Data Source |
|-----------|--------|----------|-------------|
| Pre-refactor | v5.0.0 | `raw_exports/<model>/old/` | `performance_experiment_runner_v5.0.0` |
| Post-refactor | v6.0.0 | `raw_exports/<model>/` | `performance_experiment_runner_v6.0.0` |

### File Naming

```
performance_experiment_{model}_{quantization}_{ragConfig}_{timestamp}.json
```

Each session produces 4 files (no_rag, light_rag, medium_rag, heavy_rag).

### Merge Script

`merge_experiment_data.py` combines the 4 per-RAG files into a single analysis-ready file. Only needed for `raw_exports/` data -- the Latin squares sessions are already self-contained.

```bash
python merge_experiment_data.py
```

Features:
- Handles both v5.0.0 and v6.0.0 schemas
- Auto-discovers RAG config sets in `raw_exports/`
- Outputs to `merged/` directory
- Idempotent -- safe to run multiple times

## File Transfer Workflow

```bash
# Pull Latin squares sessions from device
adb pull /storage/emulated/0/Documents/PocketLit/performance_experiment_*_latin_square_*.json latin_squares/llama/

# Pull raw exports (legacy)
adb pull /storage/emulated/0/Documents/PocketLit/performance_experiment_*.json raw_exports/Llama-3.2-1B-Instruct/
```

## RAG Corpus Version

All experiments were run against **corpus version `20260119_094316`** (1,565 documents, 2 metadata chunks), built by the [corpus-sync-server](https://github.com/bcss-uog/corpus-sync-server) on January 19, 2026. The app's bundled corpus has since been updated to a newer build. Performance experiment data does not embed retrieved document text, so the RAG context used during each inference is not preserved in the export files. However, all experiments used the same corpus version, ensuring consistent retrieval across sessions.

## Notes

- All experiments use **Q8_0 quantization** (highest quality)
- RAG token budgets: no_rag (35), light (700), medium (1,200), heavy (2,400)
- Latin squares sessions are self-contained (all 4 RAG configs in one file)
- Raw export sessions are split across 4 files (require merging)
- For schema field definitions, see [DATASET_DOCUMENTATION.md](../../DATASET_DOCUMENTATION.md)
