# Unified Tier 2 Analysis Script

**File:** `tier2_analysis_unified.py`

## Overview

This parameterized script runs **identical statistical analyses** across all three models (Qwen, Llama, Gemma), enabling direct cross-model comparison and ensuring methodological consistency.

## Key Features

- **Model-agnostic:** Single script works with any model's data
- **Consistent RQs:** All 9 research questions tested identically
- **Publication-ready:** Generates both raster (.png, 500 DPI) and vector (.eps) outputs
- **Industry standard:** Same methodology enables valid cross-model conclusions

## Research Questions Tested

1. **RQ1:** Temporal degradation (temperature mediation vs confounding)
2. **RQ2:** CPU frequency → throughput coupling (temperature-adjusted)
3. **RQ3:** Power-throughput asymmetry by phase
4. **RQ4a/b:** Context length scaling linearity (prefill + decode)
5. **RQ5:** RAG effects after temperature control (ANCOVA)
6. **RQ6:** Token-to-token stability in decode phase
7. **RQ7:** Memory-temperature coupling by phase
8. **RQ8:** CPU utilization ↔ frequency coupling
9. **RQ9a/b:** Memory bottleneck analysis (prefill + decode)

**Total:** 9 RQs with 11 visualizations (a/b variants for dual-phase analyses)

## Usage

### Basic Syntax

```bash
python tier2_analysis_unified.py <model_name> --data <json_file> [--output <dir>]
```

### Arguments

- `model_name` (required): One of `qwen`, `llama`, or `gemma3_270m`
- `--data` (required): Path to performance experiment JSON file (schema v6.0.0+)
- `--output` (optional): Output directory for results (default: `outputs/`)

### Examples

#### Qwen Analysis
```bash
cd analysis/performance
python tier2_analysis_unified.py qwen \
  --data ../../experiment_data/performance/merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json \
  --output qwen/outputs
```

#### Llama Analysis
```bash
python tier2_analysis_unified.py llama \
  --data ../../experiment_data/performance/merged/performance_experiment_Llama-3.2-1B-Instruct_Q8_0_1762378077953.json \
  --output llama/outputs
```

#### Gemma Analysis
```bash
python tier2_analysis_unified.py gemma3_270m \
  --data ../../experiment_data/performance/merged/performance_experiment_Gemma-3-270m-it_Q8_0_1762429076788.json \
  --output gemma3_270m/outputs
```

## Output Structure

Each run generates:

### Visualizations (11 files)
- `01_rq1_temporal_mediation.png/.eps`
- `02_rq2_cpu_throughput.png/.eps`
- `03_rq3_power_asymmetry.png/.eps`
- `04a_rq4_context_prefill.png/.eps`
- `04b_rq4_context_decode.png/.eps`
- `05_rq5_rag_ancova.png/.eps`
- `06_rq6_decode_stability.png/.eps`
- `07_rq7_memory_temperature.png/.eps`
- `08_rq8_cpu_util_freq_coupling.png/.eps`
- `09a_rq9_memory_bottleneck_prefill.png/.eps`
- `09b_rq9_memory_bottleneck_decode.png/.eps`

### Data Files (10 CSV files)
- `rq1_ancova_results.csv` - Mediation analysis with ANCOVA
- `rq2_cpu_throughput.csv` - CPU-throughput correlations by phase
- `rq3_power_asymmetry.csv` - Power-throughput coupling statistics
- `rq4_context_scaling_prefill.csv` - Context scaling regressions (prefill)
- `rq4_context_scaling_decode.csv` - Context scaling regressions (decode)
- `rq5_rag_ancova_adjusted_means.csv` - Temperature-adjusted RAG means
- `rq5_rag_ancova_summary.txt` - ANCOVA F-test results
- `rq6_decode_stability.csv` - Token-to-token stability metrics
- `rq7_memory_temperature_correlation.csv` - Memory-temperature by phase
- `rq8_cpu_util_freq_coupling.csv` - CPU-frequency coupling by regime
- `rq9_memory_bottleneck.csv` - Memory bottleneck regression results

## Cross-Model Comparison Workflow

### Step 1: Run Analysis for All Models
```bash
# From analysis/performance/ directory
for model in qwen llama gemma3_270m; do
  python tier2_analysis_unified.py $model \
    --data ../../experiment_data/performance/merged/${model}_experiment.json \
    --output ${model}/outputs
done
```

### Step 2: Compare Results
All models now have:
- Identical statistical tests (same RQs)
- Consistent visualization layouts
- Comparable CSV outputs

**Example comparison:**
```bash
# Compare context scaling penalties across models
echo "Model,Slope_no_rag,Slope_heavy_rag,Penalty"
for model in qwen llama gemma3_270m; do
  # Parse CSV and compare slopes from rq4_context_scaling_prefill.csv
done
```

## Dependencies

### Python Environment
```bash
conda activate gollm
```

### Required Modules
- `pandas`, `numpy`, `matplotlib`, `seaborn`
- `scipy`, `statsmodels`
- `visualization_config.py` (analysis/)
- `metrics_utils.py` (analysis/performance/)
- `mediation_helpers.py`, `legend_helpers.py` (qwen/ or current dir)

## Design Rationale

### Why Parameterize?

1. **Reproducibility:** Same code = same methodology across models
2. **Comparability:** Direct statistical comparison without confounds
3. **Efficiency:** No code duplication or version drift
4. **Publication quality:** Reviewers expect consistent analytical framework

### Industry Standard Practice

**Mobile systems research standard:**
- Test identical hypotheses across hardware/software variants
- Report both per-condition results AND cross-condition comparisons
- Use consistent statistical procedures (same tests, same corrections)
- Enable meta-analysis and generalization claims

**Example paper structure:**
```
Methods:
  "We tested 9 research questions across all 3 models using
   tier2_analysis_unified.py with identical parameters."

Results:
  Section 4.1: Qwen Results (RQ1-9)
  Section 4.2: Llama Results (RQ1-9)
  Section 4.3: Gemma Results (RQ1-9)
  Section 4.4: Cross-Model Comparison

Discussion:
  "RQ3 power asymmetry was consistent across all models (r>0.9),
   suggesting universal mobile LLM behavior..."
```

## Validation

**Tested on:**
- ✅ Qwen2.5-0.5B-Instruct (200 inferences, schema v6.0.0)
- 🔄 Llama-3.2-1B-Instruct (pending)
- 🔄 Gemma-3-270m-it (pending)

**Validation:**
- All 9 RQs execute successfully
- All 11 visualizations generated
- All 10 CSV files exported
- Model-specific colors/markers applied correctly

## Troubleshooting

### Import Errors
If `mediation_helpers` or `legend_helpers` not found:
```bash
# Copy helpers from qwen directory
cp qwen/mediation_helpers.py .
cp qwen/legend_helpers.py .
```

### Wrong Model Colors
Check `visualization_config.py` has entries for your model:
```python
MODEL_COLORS = {
    'qwen': '#2ecc71',
    'llama': '#3498db',
    'gemma3_270m': '#e74c3c'
}
```

### Path Issues
Script expects to be run from `analysis/performance/` directory:
```bash
cd /path/to/GoLLM/analysis/performance
python tier2_analysis_unified.py ...
```

## Future Extensions

**Potential enhancements:**
- Automatic cross-model comparison table generation
- Meta-analysis combining all three models
- Interactive parameter tuning (ANCOVA covariates, confidence intervals)
- Batch processing with parallel execution

## Contact

For issues or questions about the unified analysis framework, refer to:
- `CLAUDE.md` - Project technical documentation
- `DATASET_DOCUMENTATION.md` - Schema specifications
- Model-specific exploration findings in `exploration/performance/<model>/`
