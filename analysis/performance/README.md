# Performance Experiment Analysis

This directory contains the statistical analysis and visualization pipeline for PocketLit's Latin squares performance experiments.

## Overview

The performance analysis examines on-device LLM inference characteristics across model sizes and RAG configurations using a Latin squares experimental design:
- **4 models**: Gemma-270M, Qwen-0.5B, LFM2-700M, Llama-1B (all Q8_0 quantization)
- **4 RAG configs**: no_rag (35 tokens), light (700), medium (1,200), heavy (2,400)
- **88 sessions** with 4x4 Latin squares counterbalancing position/order effects
- **1,056 total inferences** (88 sessions x 12 inferences/session)
- **Single device**: Samsung Galaxy A35 5G (Exynos 1380, 8GB LPDDR4X)

No API keys are required -- all analysis is pure local statistical computation.

## Workflow

### 1. Statistical Analysis

```bash
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate pocketlit

python latin_squares_analysis.py
```

Loads raw JSON session files from `experiment_data/performance/latin_squares/`, extracts inference-level metrics, runs mixed-effects regressions, and outputs the master CSV plus aggregate summaries.

**Outputs**: `results/inference_data.csv` (1,056 rows, 50+ columns), 5 aggregate CSVs, `results/statistics/statistical_analysis_summary.txt`

### 2. Visualizations

```bash
python latin_squares_visualizations.py
```

Reads the inference-level CSV from step 1 and generates publication-quality figures for the aggregate analysis (forest plots, interaction effects, variance decomposition, energy efficiency, etc.).

**Outputs**: 10 figure pairs (PNG + EPS) in `results/figures/`

### 3. Time-Series Analysis

```bash
python time_series_analysis.py
```

Extracts per-token decode and per-reading prefill time-series data directly from raw JSON session files. Examines within-inference dynamics: ITL degradation, thermal handoff from prefill to decode, and DVFS self-throttling.

**Outputs**: 7 figure pairs (PNG + EPS) in `results/figures/`, 4 time-series CSVs, `results/statistics/time_series_analysis_summary.txt`

## Generated Outputs

### Figures (17 pairs, PNG 500 DPI + EPS vector)

**From `latin_squares_visualizations.py`**:
- `fig_forest_plot` -- Mixed-effects regression coefficients
- `fig_session_trajectories` -- Within-session decode TPS (ICC spaghetti plot)
- `fig_response_length_a_distribution` -- Response length distribution
- `fig_response_length_b_confound` -- Response length as confound analysis
- `fig_response_length_c_by_model` -- Response length by model
- `fig_model_rag_interaction` -- Model x RAG interaction effect
- `fig_time_budget` -- Prefill vs decode time breakdown
- `fig_variance_decomposition` -- Variance attribution + Cohen's d
- `fig_dvfs_throughput` -- DVFS-throughput mechanism evidence
- `fig_energy_efficiency` -- Energy efficiency across configurations

**From `time_series_analysis.py`**:
- `fig_prefill_scaling` -- Prefill latency scaling with context size
- `fig_carryover_effects` -- Thermal carryover between inferences
- `fig_decode_itl_trajectories` -- ITL degradation by model x RAG
- `fig_thermal_handoff_a_starting_itl` -- Starting ITL penalty from prefill
- `fig_thermal_handoff_b_starting_freq` -- Starting CPU frequency after prefill
- `fig_thermal_handoff_c_baked_in` -- % of RAG penalty baked in at token 1
- `fig_prefill_dvfs_trajectories` -- Prefill self-throttling via DVFS

### CSVs (10 files)

| File | Description | Source |
|------|-------------|--------|
| `inference_data.csv` | Master dataset (1,056 rows, 50+ columns) | `latin_squares_analysis.py` |
| `model_rag_summary.csv` | Aggregated by model x RAG config | `latin_squares_analysis.py` |
| `tail_latency_summary.csv` | P95/P99 latency percentiles | `latin_squares_analysis.py` |
| `effect_sizes.csv` | Cohen's d effect sizes | `latin_squares_analysis.py` |
| `carryover_summary.csv` | Position/carryover effects | `latin_squares_analysis.py` |
| `memory_summary.csv` | Memory usage summary | `latin_squares_analysis.py` |
| `itl_percentiles.csv` | Per-token ITL percentile trajectories | `time_series_analysis.py` |
| `itl_degradation.csv` | ITL degradation (early vs late) | `time_series_analysis.py` |
| `thermal_handoff.csv` | Prefill-to-decode thermal carryover | `time_series_analysis.py` |
| `prefill_dvfs.csv` | Prefill DVFS throttling trajectories | `time_series_analysis.py` |

### Statistics Reports (2 files)

- `statistics/statistical_analysis_summary.txt` -- Mixed-effects model results, variance decomposition, effect sizes
- `statistics/time_series_analysis_summary.txt` -- ITL degradation rates, thermal handoff percentages, DVFS throttling

## File Structure

```
analysis/performance/
├── README.md                          # This file
├── Performance_Experiments_Report.md  # Publication-ready summary report
├── latin_squares_analysis.py          # Step 1: data loading + statistical analysis
├── latin_squares_visualizations.py    # Step 2: aggregate figures
├── time_series_analysis.py            # Step 3: within-inference time-series
├── metrics_utils.py                   # DVFS and power computation utilities
├── mediation_helpers.py               # Baron & Kenny mediation analysis
├── legend_helpers.py                  # Intelligent legend placement
└── results/                           # Output directory
    ├── inference_data.csv             # Master dataset (1,056 rows)
    ├── model_rag_summary.csv          # Aggregated by model x RAG
    ├── tail_latency_summary.csv       # P95/P99 latency
    ├── effect_sizes.csv               # Cohen's d effect sizes
    ├── carryover_summary.csv          # Position/carryover effects
    ├── memory_summary.csv             # Memory usage
    ├── itl_percentiles.csv            # Per-token ITL trajectories
    ├── itl_degradation.csv            # ITL degradation rates
    ├── thermal_handoff.csv            # Prefill→decode thermal carryover
    ├── prefill_dvfs.csv               # Prefill DVFS throttling
    ├── figures/                        # 17 publication-ready figure pairs (PNG + EPS)
    └── statistics/                     # 2 reproducible text reports
```

## Helper Modules

| Module | Purpose |
|--------|---------|
| `metrics_utils.py` | DVFS frequency variance, core activation ratio, power consumption (P = I x V) |
| `mediation_helpers.py` | Baron & Kenny (1986) mediation type classification for causal pathway analysis |
| `legend_helpers.py` | Data-density-aware legend placement to avoid occluding plot data |

All three are imported by the visualization and time-series scripts.

## Dependencies

All scripts use the `pocketlit` conda environment:

```bash
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate pocketlit
```

Key packages: `pandas`, `numpy`, `matplotlib`, `seaborn`, `scipy`, `statsmodels`.

All scripts import `visualization_config.py` from the parent `analysis/` directory for consistent model colors, RAG labels, and publication-quality figure styling (500 DPI PNG + EPS vector).

## Comparison with Quality Evaluation

| Aspect | Performance | Quality |
|--------|------------|---------|
| **Focus** | Hardware metrics (CPU, power, thermal, DVFS) | Response quality (faithfulness, hallucination) |
| **Evaluation** | Statistical modeling (mixed-effects, time-series) | Interpretive assessment (LLM judge, RAGAS) |
| **Sample size** | 1,056 inferences (88 sessions) | 576 responses (4 models x 4 RAG x 36 questions) |
| **Design** | Latin squares (counterbalanced order) | Full factorial |
| **Workflow** | Analysis → visualizations → time-series | Evaluate → report → exploratory analysis |
| **Metrics** | Continuous (latency, throughput, watts, MHz) | Ordinal/binary (scores, hallucination flags) |
| **Cost** | Computational (device time) | API costs (~$1.50-3.00 per eval) |

## Related Documentation

- **Summary report**: [`Performance_Experiments_Report.md`](Performance_Experiments_Report.md)
- **Dataset schema**: [`/DATASET_DOCUMENTATION.md`](../../DATASET_DOCUMENTATION.md)
- **Raw experiment data**: [`/experiment_data/performance/`](../../experiment_data/performance/)
- **Visualization standards**: [`/analysis/visualization_config.py`](../visualization_config.py)
- **Quality analysis**: [`/analysis/quality/README.md`](../quality/README.md)
