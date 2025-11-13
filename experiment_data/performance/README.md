# Performance Experiment Data - File Organization

This directory contains performance evaluation datasets for on-device LLM inference experiments.

> **For schema details, experimental design, and analysis methodology:** See [DATASET_DOCUMENTATION.md](../../DATASET_DOCUMENTATION.md)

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

## Dataset Generations & File Organization

### Pre-Refactor (OLD) - Schema v5.0.0
- **Location**: `raw_exports/<model>/old/`
- **Timestamp range**: ~1761814352396 to ~1761940116383
- **Filename format**: `performance_experiment_<model>_<quant>.gguf_<rag_config>_<timestamp>.json`
- **Example**: `performance_experiment_Llama-3.2-1B-Instruct_Q8_0.gguf_no_rag_1761940116383.json`
- **Data source**: `performance_experiment_runner_v5.0.0`
- **File sizes**: Larger (92 MB merged for Llama-3.2-1B)
- **Top-level key**: `sessionInfo` (old naming)

### Post-Refactor (NEW) - Schema v6.0.0
- **Location**: `raw_exports/<model>/*.json` (not in old/)
- **Timestamp range**: 1762378077953+
- **Filename format**: `performance_experiment_<model>_<quant>_<rag_config>_<timestamp>.json` (no .gguf)
- **Example**: `performance_experiment_Llama-3.2-1B-Instruct_Q8_0_no_rag_1762378077953.json`
- **Data source**: `performance_experiment_runner_v6.0.0`
- **File sizes**: ~50% smaller (47 MB merged for Llama-3.2-1B)
- **Top-level key**: `metadata` (harmonized naming)

**Why the size reduction?**
v6.0.0 removed redundant computed fields from exports:
- Removed: `coreCount`, `avgFrequencyKhz`, `coresOnline`, `valid`, `frequencyVariance`
- Principle: Export raw data only; compute derived metrics during analysis
- Additional optimizations: Flattened EventBus data, JSI-based collection, optimized C++ hot path

## File Naming Patterns

### Raw Exports (per RAG config)
```
performance_experiment_{modelName}_{quantization}_{ragConfig}_{timestamp}.json
```

Examples:
- `performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_no_rag_1762416299266.json`
- `performance_experiment_Llama-3.2-1B-Instruct_Q8_0_heavy_rag_1762378077953.json`

Each experiment session produces **4 files** (one per RAG config: no_rag, light_rag, medium_rag, heavy_rag).

### Merged Files (all RAG configs combined)
```
performance_experiment_{modelName}_{quantization}_{session_timestamp}.json
```

Examples:
- `performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json`
- `performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json`

The timestamp in merged files matches the session start time (from `metadata.sessionId`).

## Merge Script Usage

`merge_experiment_data.py` combines the 4 RAG config files into a single analysis-ready file.

**Features:**
- Backward compatible (handles both schema v5.0.0 and v6.0.0)
- Auto-detects schema version from metadata
- Combines all RAG configs while preserving original data
- Adds convenience fields for easier analysis:
  - `ragConfig` - Added to each inference for filtering
  - `actualContextLength` - Flattened from `phases.prefill.tokenCount`
  - `ragConfigurations` - Consolidated object with `targetTokens` and `cooldownMs` per config
  - `datasetStructure` - Experimental design metadata (inferences per config, queries, repetitions)

**Input:** 4 files per experiment session in `raw_exports/`
```
raw_exports/Qwen2.5-0.5B-Instruct/
├── performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_no_rag_1762416299266.json
├── performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_light_rag_1762416299266.json
├── performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_medium_rag_1762416299266.json
└── performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_heavy_rag_1762416299266.json
```

**Output:** 1 merged file in `merged/`
```
merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json
```

**Running the script:**
```bash
python merge_experiment_data.py
```

The script auto-discovers all RAG config sets in `raw_exports/` and merges them.

## File Transfer Workflow

**From Android device to analysis:**

1. **Export on device:** Experiments export incrementally (per RAG config) to device storage
2. **Transfer to computer:** Copy `raw_exports/` directory via ADB, USB, or cloud sync
3. **Organize by model:** Place in `raw_exports/{modelName}/` subdirectory
4. **Merge for analysis:** Run `merge_experiment_data.py`
5. **Analyze:** Use merged files with analysis scripts

**ADB transfer example:**
```bash
# Pull from device
adb pull /storage/emulated/0/Documents/GoLLM/performance_experiment_*.json raw_exports/Qwen2.5-0.5B-Instruct/

# Merge
python merge_experiment_data.py

# Files ready in merged/
```

## Schema Version Compatibility

### v5.0.0 (Old) Structure:
```json
{
  "sessionInfo": {
    "sessionId": "...",
    "config": { ... }
  },
  "inferences": [ ... ]
}
```

### v6.0.0 (New) Structure:
```json
{
  "metadata": {
    "sessionId": "...",
    "schemaVersion": "6.0.0",
    "ragConfig": "light_rag",
    "ragTargetTokens": 700,
    "config": { ... }
  },
  "inferences": [ ... ]
}
```

**Merge script handles both automatically.** Detects version from top-level key (`sessionInfo` vs `metadata`).

## Dataset Versioning Best Practices

### Organizing Old vs New Datasets

**Keep old datasets separate:**
```
raw_exports/
├── Llama-3.2-1B-Instruct/
│   ├── old/                    # Pre-refactor (v5.0.0)
│   └── *.json                  # Post-refactor (v6.0.0)
```

**DO NOT mix versions in analysis:**
- Old (v5.0.0): Use for architectural comparison only
- New (v6.0.0): Use for current performance analysis
- Performance metrics are **not directly comparable** due to runner optimizations

**File size indicator:**
- v5.0.0 merged: ~90-100 MB (includes computed fields)
- v6.0.0 merged: ~45-50 MB (raw data only)

If a merged file is >80 MB, it's likely v5.0.0.

## Analysis Workflow

**Recommended workflow:**

1. **Start with merged files** in `merged/` directory (already combined RAG configs)
2. **Load schema reference:** Read DATASET_DOCUMENTATION.md for field definitions
3. **Understand structure:** Review experimental design section in DATASET_DOCUMENTATION.md
4. **Run analysis:** Use Python scripts in `analysis/performance/` directory
5. **Refer to raw exports** only if investigating specific RAG config or debugging merge issues

**Quick check of merged file:**
```python
import json

with open('merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json') as f:
    data = json.load(f)

print(f"Schema version: {data['metadata']['schemaVersion']}")
print(f"Total inferences: {data['metadata']['totalInferences']}")
print(f"RAG configs: {data['metadata']['ragConfigurationsIncluded']}")
print(f"Session duration: {data['metadata']['duration']}ms")
```

## File Size Reference

**Typical file sizes (per model):**

| Schema | RAG Config File | Merged File | Notes |
|--------|-----------------|-------------|-------|
| v5.0.0 | ~20-25 MB | ~90-100 MB | Includes computed metrics |
| v6.0.0 | ~10-12 MB | ~45-50 MB | Raw data only |

**Per inference data:**
- Prefill phase: ~2-10 readings (50ms intervals)
- Decode phase: ~48-50 readings (per token)
- Each reading: ~15-20 fields (CPU, memory, battery, thermal, DVFS)

v6.0.0 is smaller because:
- Removed 5 computed DVFS fields per reading
- Flattened nested structures (less JSON overhead)
- No redundant metadata duplication

## Troubleshooting

**Merge script errors:**

1. **"No RAG config files found"**
   - Check files are in `raw_exports/{model}/` subdirectory
   - Verify filename format matches expected pattern
   - Ensure all 4 RAG configs present (no_rag, light_rag, medium_rag, heavy_rag)

2. **"Session ID mismatch"**
   - RAG config files must be from same experiment session
   - Check timestamps in filenames match
   - Verify all files have same `metadata.sessionId`

3. **"Schema version mismatch"**
   - Don't mix v5.0.0 and v6.0.0 files in same merge
   - Keep old datasets in separate `old/` subdirectory

**File organization tips:**
- Use model-specific subdirectories (prevents filename collisions)
- Keep session files together (all 4 RAG configs)
- Archive old schema versions in `old/` subdirectory
- Use timestamps to identify experiment sessions

## Notes

- All current experiments use **Q8_0 quantization** (highest quality)
- RAG configs are exported **incrementally** (4 separate files) to manage mobile memory
- Merge script is **idempotent** - safe to run multiple times
- Merged files are **analysis-ready** - no further preprocessing needed
- For schema details, see **DATASET_DOCUMENTATION.md**
