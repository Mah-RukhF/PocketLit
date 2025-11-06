# Performance Experiment Data

This directory contains performance evaluation datasets for on-device LLM inference experiments.

## Quick Start

```bash
# Merge RAG configs into single files per model
python merge_experiment_data.py

# Merged files ready for analysis:
ls merged/*.json
```

## Directory Structure

```
performance/
├── raw_exports/          # Direct transfers from phone (organized by model/quant)
│   ├── Llama-3.2-1B-Instruct/
│   │   ├── old/          # Pre-refactor datasets (schema v5.0.0)
│   │   └── *.json        # Post-refactor datasets (schema v6.0.0)
│   └── Qwen2.5-0.5B-Instruct/
├── merged/               # Python-merged files (all 4 RAG configs combined)
└── merge_experiment_data.py
```

## Dataset Generations

### Pre-Refactor (OLD) - Schema v5.0.0
- **Location**: `raw_exports/<model>/old/`
- **Timestamp range**: ~1761814352396 to ~1761940116383
- **Filename format**: `performance_experiment_<model>_<quant>.gguf_<rag_config>_<timestamp>.json`
- **Example**: `performance_experiment_Llama-3.2-1B-Instruct_Q8_0.gguf_no_rag_1761940116383.json`
- **Data source**: `performance_experiment_runner_v5.0.0`
- **File sizes**: Larger (92 MB merged for Llama-3.2-1B)
- **Schema**: Includes redundant computed fields (coreCount, avgFrequencyKhz, coresOnline, valid, frequencyVariance)

### Post-Refactor (NEW) - Schema v6.0.0
- **Location**: `raw_exports/<model>/*.json` (not in old/)
- **Timestamp range**: 1762378077953+
- **Filename format**: `performance_experiment_<model>_<quant>_<rag_config>_<timestamp>.json` (no .gguf)
- **Example**: `performance_experiment_Llama-3.2-1B-Instruct_Q8_0_no_rag_1762378077953.json`
- **Data source**: `performance_experiment_runner_v6.0.0`
- **File sizes**: ~50% smaller (47 MB merged for Llama-3.2-1B)
- **Schema**: Lean export - removed fields that can be computed during analysis

## Schema Differences

Both versions have the same structure but different top-level key names:

```json
// v5.0.0 (old)
{
  "sessionInfo": { ... },
  "inferences": [ ... ]
}

// v6.0.0 (new)
{
  "metadata": { ... },
  "inferences": [ ... ]
}
```

**Key improvements in v6.0.0:**
- **Lean schema**: Removed redundant/computed fields from exports (~50% size reduction)
  - Removed: `coreCount`, `avgFrequencyKhz`, `coresOnline`, `valid`, `frequencyVariance`
  - Principle: Export raw data only; compute derived metrics in analysis scripts
- **Performance optimizations**:
  - Flattened EventBus data (reduced overhead)
  - JSI-based battery/thermal collection (faster)
  - Optimized C++ metrics collection (~2-5s faster per experiment)
  - Removed validation code from hot path

## RAG Configurations

Each experiment runs with 4 RAG intensity levels:

| RAG Config | Target Tokens | Description |
|------------|---------------|-------------|
| `no_rag` | 35 | Baseline (system prompt only) |
| `light_rag` | 700 | Minimal context |
| `medium_rag` | 1200 | Moderate context |
| `heavy_rag` | 2400 | Maximum context |

**Important**: Target tokens represent **maximum context budgets**, not exact values. The RAG system retrieves documents to fit within the token budget, but actual context length varies per inference based on:
- Retrieved document sizes (documents have varying token counts)
- Number of documents that fit within the budget
- Query-specific retrieval results

**Example**: For `light_rag` (700 token budget), actual `contextLength` values might be 650, 680, 695, etc., depending on which documents were retrieved and their sizes.

**For analysis**:
- Filter by RAG config using the `ragConfig` field (added during merge)
- Use the `actualContextLength` field for actual token counts (flattened from `phases.prefill.tokenCount` during merge)
- Target tokens for each config are in `metadata.ragConfigTargets`

Raw exports are split by RAG config (4 files per experiment). Merged files combine all 4 for easier analysis.

## Merge Script

`merge_experiment_data.py` combines incremental RAG exports:

**Input**: `raw_exports/**/*.json` (4 files per model/quant)
**Output**: `merged/*.json` (1 file per model/quant with all RAG configs)

**Features:**
- Backward compatible (handles both schema v5.0.0 and v6.0.0)
- Preserves all original metadata
- Adds merge metadata (source files, timestamps)
- Handles both filename formats (.gguf and no .gguf)
- **Schema enhancements** for easier analysis:
  - Adds `ragConfig` field to each inference for filtering
  - Adds `actualContextLength` (flattened from `phases.prefill.tokenCount`)
  - Removes misleading `contextLength` field (was just target budget)
  - Adds `ragConfigTargets` dictionary to metadata for reference

## Analysis Guidelines

### Comparing Old vs New

**DO NOT directly compare performance metrics** between pre/post-refactor datasets:
- Different runner versions (v5.0.0 vs v6.0.0)
- Architectural changes affect timing
- ~50% file size reduction indicates data structure changes

**Use cases:**
- **Old datasets**: Baseline for architectural comparison
- **New datasets**: Current performance analysis and future comparisons
- **Cross-generation**: Only for validating architectural improvements

### Data Quality

**Post-refactor improvements:**
- Faster metrics collection (fewer "slow collection" warnings)
- More consistent timing (optimized C++ hot path)
- Reduced memory overhead (flattened data structures)

## Experiment Metadata

### Raw Export Structure (v6.0.0+)

Each RAG config file includes:

```json
{
  "metadata": {
    "experimentType": "performance_evaluation",
    "schemaVersion": "6.0.0",
    "sessionId": "performance_experiment_1762378077935",
    "ragConfig": "light_rag",           // NEW: Which RAG config
    "ragTargetTokens": 700,             // NEW: Target token budget
    "config": { ... },
    "totalInferences": 50
  },
  "inferences": [
    {
      "experimentId": "...",
      "model": "Llama-3.2-1B-Instruct",
      // NO contextLength field (removed in v6.0.0)
      "phases": {
        "prefill": {
          "tokenCount": 613            // Actual context length
        }
      }
    }
  ]
}
```

### Merged File Structure

Merged files combine all RAG configs with enhancements:

```json
{
  "metadata": {
    "experimentType": "performance_evaluation",
    "schemaVersion": "6.0.0",
    "sessionId": "performance_experiment_1762378077935",
    "ragConfigTargets": {              // NEW: Target mapping
      "no_rag": 35,
      "light_rag": 700,
      "medium_rag": 1200,
      "heavy_rag": 2400
    },
    "totalInferences": 200,            // 50 per RAG config
    "mergedFrom": [...]
  },
  "inferences": [
    {
      "experimentId": "...",
      "model": "Llama-3.2-1B-Instruct",
      "ragConfig": "light_rag",        // NEW: Added by merge
      "actualContextLength": 613,      // NEW: Flattened for easy access
      "phases": {
        "prefill": {
          "tokenCount": 613            // Original location (still present)
        }
      }
    }
  ]
}
```

## Common Analysis Tasks

```python
import json
import numpy as np

# Load merged file
with open('merged/performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json') as f:
    data = json.load(f)

# Access metadata
metadata = data['metadata']  # v6.0.0
# or: metadata = data['sessionInfo']  # v5.0.0

# Get RAG config targets from metadata
rag_targets = metadata['ragConfigTargets']
print("RAG Config Targets:", rag_targets)

# Filter by RAG config (ragConfig field added during merge)
no_rag = [inf for inf in data['inferences'] if inf['ragConfig'] == 'no_rag']
light_rag = [inf for inf in data['inferences'] if inf['ragConfig'] == 'light_rag']
medium_rag = [inf for inf in data['inferences'] if inf['ragConfig'] == 'medium_rag']
heavy_rag = [inf for inf in data['inferences'] if inf['ragConfig'] == 'heavy_rag']

# Analyze prefill performance by RAG config
for config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    config_infs = [inf for inf in data['inferences'] if inf['ragConfig'] == config]
    prefill_times = [inf['phases']['prefill']['duration'] for inf in config_infs]
    print(f"{config}: mean_prefill={np.mean(prefill_times):.1f}ms")

# Check actual vs target context lengths
for config in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    config_infs = [inf for inf in data['inferences'] if inf['ragConfig'] == config]
    # Use flattened actualContextLength for convenience
    actual_lengths = [inf['actualContextLength'] for inf in config_infs]
    target = rag_targets[config]
    print(f"{config}: target={target}, actual_mean={np.mean(actual_lengths):.1f}, "
          f"std={np.std(actual_lengths):.1f}, range=[{min(actual_lengths)}, {max(actual_lengths)}]")

# Or access from phases.prefill.tokenCount directly (same data)
for config in ['no_rag', 'light_rag']:
    config_infs = [inf for inf in data['inferences'] if inf['ragConfig'] == config]
    lengths_from_phases = [inf['phases']['prefill']['tokenCount'] for inf in config_infs]
    lengths_flattened = [inf['actualContextLength'] for inf in config_infs]
    print(f"{config}: lengths match = {lengths_from_phases == lengths_flattened}")
```

## Notes

- All experiments use Q8_0 quantization (highest quality)
- Each config runs 10 repetitions across 5 different queries (50 inferences total)
- Cold start guaranteed between repetitions (KV cache cleared)
- System metrics collected at 50ms intervals during prefill, per-token during decode
- Datasets exported incrementally (per RAG config) to manage mobile memory constraints
