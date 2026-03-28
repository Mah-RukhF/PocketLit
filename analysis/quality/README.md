# Quality Evaluation Analysis

This directory contains the quality evaluation pipeline for PocketLit financial literacy experiments.

## Overview

The quality evaluation system assesses LLM response quality across RAG configurations using the OECD PISA 2018 Financial Literacy Assessment Framework:
- **RAGAS metrics**: Faithfulness, Answer Relevancy, Context Precision, Context Recall
- **LLM-as-judge**: Expert assessment (factual accuracy, completeness, consumer clarity, consumer safety, hallucination check)
- **PISA-specific metrics**: Numerical reliability for calculation queries, consumer safety for scenario queries

### OpenAI Backend

Both evaluation scripts require an OpenAI API key:

- **LLM-as-judge** (default: `gpt-5-nano`): Reasoning models work well for structured evaluation
- **RAGAS backend** (default: `gpt-4o-mini`): Must be a standard model, not reasoning
- **Cost**: ~$1.50-3.00 per full evaluation run

Set up your key by copying the example file:

```bash
cp env.example .env
# Edit .env and add your real key
```

## Workflow

### 1. Run Evaluation

**Batch Mode (Recommended)** - Process all models at once:

```bash
# Activate conda environment
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate pocketlit

# Run with defaults (gpt-5-nano judge, gpt-4o-mini RAGAS)
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results

# Or specify custom models
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results \
  --judge-model gpt-4o --ragas-model gpt-4o-mini
```

**Single File Mode** - Process one model:

```bash
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality/quality_responses_Gemma-3-270m-it_Q8_0_1769189858894.json \
  --output results
```

**Re-evaluate numerical extraction only** (no API calls):

```bash
python evaluate_financial_quality.py \
  --input results/quality_evaluation_results.csv \
  --reeval-numerical
```

### 2. Generate Report and Visualizations

```bash
# Generate all summaries, figures, and statistical analysis from CSV results
python generate_quality_report.py \
  --input results/quality_evaluation_results.csv \
  --output results
```

Or use the slash command from the repository root:

```bash
/quality-report
```

**Output**: `results/QUALITY_REPORT.md` plus 30 publication-quality figures.

### 3. Exploratory Analysis

For granular tables and additional visualizations beyond the main report:

```bash
cd exploratory_analysis
python run_all.py
```

See [`exploratory_analysis/README.md`](exploratory_analysis/README.md) for details.

## Configuration

All evaluation settings centralized in **`quality_config.py`**:
- LLM-as-judge evaluation prompts and criteria
- RAGAS metric definitions
- Quality interpretation thresholds
- Visualization colors and styles (extends `visualization_config.py`)

## Generated Visualizations

The `generate_quality_report.py` script produces 30 publication-ready figures (500 DPI PNG + EPS):

**Model Comparison**:
- `model_ranking_llm_judge.png` / `model_ranking_ragas.png` - Overall quality rankings
- `llm_judge_radar_multimodel.png` / `ragas_radar_multimodel.png` - Spider chart metric comparison
- `model_size_vs_rag.png` - Model size vs optimal RAG context

**RAG Analysis**:
- `rag_comparison_llm_judge_multimodel.png` - LLM judge scores by model and RAG config
- `rag_comparison_ragas_multimodel.png` / `rag_comparison_ragas_overall_multimodel.png` - RAGAS by RAG config
- `rag_comparison_llm_judge_metrics_multimodel.png` - Per-metric LLM judge breakdown
- `rag_benefit_analysis.png` - RAG benefit quantification
- `question_rag_heatmap.png` - RAG effect by question x model
- `uk_vs_general_rag_effect.png` - UK-specific vs general question RAG effects

**PISA-Aligned**:
- `pisa_level_heatmap.png` / `pisa_difficulty_rag_scaling.png` - Performance by difficulty level
- `category_performance.png` / `content_area_performance.png` - By question category and content area
- `numerical_reliability.png` - Calculation query accuracy

**Safety & Reliability**:
- `consumer_safety.png` / `safety_failure_concentration.png` - Safety analysis
- `faithfulness_safety_paradox.png` / `conditional_faithfulness.png` - Faithfulness-safety correlation

**Distributions & Statistics**:
- `score_distributions_llm_judge.png` / `score_distributions_ragas.png` - Score distributions
- `variance_comparison.png` / `consistency_analysis.png` / `quality_consistency_tradeoff.png` - Consistency
- `metric_correlation.png` - Metric correlation matrix
- `statistical_significance_matrix.png` / `significance_by_rag.png` - Statistical tests

**Summary**:
- `executive_dashboard.png` - Comprehensive dashboard with all key findings

## Dataset Schema

Expects quality experiment schema v2.2.0:
```json
{
  "metadata": {
    "experimentType": "quality_evaluation",
    "schemaVersion": "2.2.0",
    ...
  },
  "inferences": [
    {
      "experimentId": "...",
      "model": "Gemma-3-270m-it",
      "ragConfig": "medium_rag",
      "query": "What is a cryptoasset?",
      "response": "...",
      "retrievedDocuments": [...],
      "performance": {...},
      "groundTruth": {...}
    }
  ]
}
```

Current dataset: 576 responses (4 models x 4 RAG configs x 36 questions).

## Dependencies

All dependencies are specified in `requirements.txt` and should be installed in the `pocketlit` conda environment:

```bash
pip install -r requirements.txt
```

Key packages: `ragas`, `openai`, `pydantic`, `langchain`, `datasets`, `pandas`, `numpy`, `matplotlib`, `seaborn`, `python-dotenv`.

## Evaluation Methods

### RAGAS
Evaluates RAG-specific quality metrics via OpenAI (default: `gpt-4o-mini`):
- Faithfulness: Response alignment with retrieved documents
- Answer Relevancy: Response relevance to query
- Context Precision: Retrieved documents relevance
- Context Recall: Coverage of necessary information

### LLM-as-Judge
Expert assessment on 1-5 scale via OpenAI (default: `gpt-5-nano`):
- Factual Accuracy (UK financial regulations)
- Completeness
- Consumer Clarity
- Consumer Safety
- Hallucination Check

### PISA-Specific Metrics
- Numerical Reliability: Extraction and comparison against expected calculation answers
- Consumer Safety: Appropriate warnings for scam/risk scenarios

## Comparison with Performance Evaluation

| Aspect | Performance | Quality |
|--------|------------|---------|
| **Focus** | Hardware metrics (CPU, power, thermal) | Response quality (faithfulness, hallucination) |
| **Evaluation** | Statistical modeling (mixed-effects) | Interpretive assessment (LLM judge, RAGAS) |
| **Sample size** | 200-500 experiments | 576 responses (4 models x 4 RAG x 36 questions) |
| **Workflow** | Multi-tier (explore -> analyze -> report) | Evaluate -> report -> exploratory analysis |
| **Metrics** | Continuous (latency, throughput, watts) | Ordinal/binary (scores, hallucination flags) |
| **Cost** | Computational (device time) | API costs (~$1.50-3.00 per eval) |

## File Structure

```
analysis/quality/
├── README.md                          # This file
├── Quality_Experiments_Report.md      # Publication-ready summary report
├── quality_config.py                  # Centralized configuration
├── evaluate_financial_quality.py      # Evaluation script (requires OpenAI API)
├── run_openai_evaluation.py           # Standalone OpenAI evaluation runner
├── generate_quality_report.py         # Report + visualization generator (no API calls)
├── report_modules/                    # Modular report generation components
│   ├── data_loader.py
│   ├── aggregations.py
│   ├── statistical_analysis.py
│   ├── helpers.py
│   └── visualizations/               # Visualization modules
├── requirements.txt                   # Python dependencies
├── env.example                        # Copy to .env and add your OpenAI API key
├── PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md  # Future experiment proposal (see below)
├── exploratory_analysis/              # Granular data science analysis
│   ├── run_all.py                     # Generates all tables + visualizations
│   ├── MASTER_FINDINGS.md             # Detailed findings narrative
│   ├── scripts/                       # Analysis scripts (config, tables, viz)
│   └── outputs/                       # Generated tables/ and visualizations/
└── results/                           # Output directory
    ├── quality_evaluation_results.csv # Per-response metrics (576 rows)
    ├── rag_config_summary.csv         # Aggregated by RAG config
    ├── model_summary.csv             # Aggregated by model
    ├── category_summary.csv           # Aggregated by question category
    ├── content_area_summary.csv       # Aggregated by PISA content area
    ├── pisa_level_summary.csv         # Aggregated by PISA level
    ├── figures/                       # 30 publication-ready visualizations (PNG + EPS)
    ├── statistics/                    # Statistical analysis outputs
    └── QUALITY_REPORT.md              # Generated by /quality-report command
```

## Proposed Future Experiment

[`PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md`](PROPOSED_CONTEXT_ABLATION_EXPERIMENT.md) describes a context quality ablation study that would test whether sub-1B models actually use retrieval signal from RAG or simply benefit from having more tokens in the prompt. The experiment adds a **random context** condition (same token budget, randomly sampled corpus chunks) alongside RAG and no-context baselines. This addresses an ambiguity that cannot be resolved with the current dataset. 336 inferences, ~3.5 hours on device.

## Related Documentation

- **Slash command**: `/.claude/commands/quality-report.md`
- **Report skill**: `/.claude/skills/quality-report-skill.md`
- **Dataset schema**: `/DATASET_DOCUMENTATION.md`
- **Visualization standards**: `/analysis/visualization_config.py`

## Troubleshooting

**OpenAI API key not set**: Set `OPENAI_API_KEY` in your environment or in a `.env` file. Both evaluation scripts require it.

**OpenAI API rate limits**: Add delays between requests or reduce batch size. The default `gpt-5-nano` and `gpt-4o-mini` models have generous rate limits.

**Missing visualizations**: Ensure `matplotlib` and `seaborn` are installed. Check console output for specific errors.

**Numerical re-evaluation**: Use `--reeval-numerical` flag to re-run numerical extraction without API calls on an existing CSV.

**Dependency issues**: Run `pip install -r requirements.txt` in the `pocketlit` conda environment. Verify with `pip list | grep -E "ragas|openai|pydantic|langchain"`.
