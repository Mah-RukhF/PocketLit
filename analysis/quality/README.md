# Quality Evaluation Analysis

This directory contains the quality evaluation pipeline for GoLLM financial literacy experiments.

## Overview

The quality evaluation system assesses LLM response quality across RAG configurations using:
- **RAGAS metrics**: Faithfulness, Answer Relevancy, Context Precision, Context Recall
- **LLM-as-judge**: Expert assessment (factual accuracy, completeness, citation quality, consumer clarity, hallucination check)
- **NLP baselines**: ROUGE-L, BERTScore

### Hierarchical Backend Selection

The evaluation script automatically selects the best available backend:

**With OpenAI API Key** (Highest Quality):
- LLM-as-judge: GPT-4 (0.679 correlation with humans)
- RAGAS backend: GPT-4 (validated, academic standard)
- Cost: ~$1.50-3.00 per 60 responses

**Without API Key** (Free & Reproducible):
- LLM-as-judge: Prometheus-2-7B (0.444 correlation, ~65% of GPT-4)
- RAGAS backend: Qwen2.5-7B-Instruct
- Cost: $0 (local inference on Apple Silicon GPU or CPU)
- Time: ~2-3 hours for 60 responses

## Workflow

### 1. Run Evaluation Script

**Batch Mode (Recommended)** - Process all models at once:

```bash
# Activate conda environment
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate gollm

# Option 1: Local models (free, reproducible) - NO API KEY NEEDED
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results

# Option 2: OpenAI models (highest quality)
export OPENAI_API_KEY="sk-your-key-here"
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results
```

**Single File Mode** - Process one model:

```bash
# Local models (default)
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality/quality_responses_gemma-3-270m-it_1761909269551.json \
  --output results

# OpenAI models (provide API key)
export OPENAI_API_KEY="sk-your-key-here"
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality/quality_responses_gemma-3-270m-it_1761909269551.json \
  --output results
```

**Outputs**:
- `results/quality_evaluation_results.csv` - Per-response metrics
- `results/rag_config_summary.csv` - Aggregated by RAG config
- `results/model_summary.csv` - Aggregated by model
- `results/figures/*.png` - Visualizations (500 DPI)

### 2. Generate Comprehensive Report

```bash
# From repository root, run slash command (processes all models in batch)
/quality-report

# Or specify custom directory
/quality-report experiment_data/quality
```

**Output**: `analysis/quality/results/QUALITY_REPORT.md` - Comprehensive markdown report with:
- Executive summary with key findings across all models
- **Model comparison and ranking**
- RAG effectiveness analysis per model
- Query-specific performance patterns
- Optimal model × RAG configuration recommendation
- Quality-cost tradeoff analysis
- Deployment recommendations

## Configuration

All evaluation settings centralized in **`quality_config.py`**:
- GPT-4 evaluation prompts
- RAGAS metric definitions
- Quality interpretation thresholds
- Visualization colors and styles (extends `visualization_config.py`)
- LaTeX table templates

## Generated Visualizations

**Single-Model Mode**:
- `rag_comparison_gpt4.png` - GPT-4 scores by RAG config
- `rag_comparison_ragas.png` - RAGAS metrics by RAG config (grouped bars)
- `hallucination_rates.png` - Hallucination detection by RAG config
- `query_category_performance.png` - Performance by query category × RAG config

**Multi-Model Mode** (batch processing):
- `model_ranking.png` - Overall quality ranking across models
- `rag_comparison_gpt4_multimodel.png` - GPT-4 scores by model and RAG config
- `rag_comparison_ragas_multimodel.png` - RAGAS metrics comparison (4-panel)
- `hallucination_rates_multimodel.png` - Hallucination rates by model and RAG config

All figures publication-ready (500 DPI PNG + EPS vector format).

## Dataset Schema

Expects unified schema v2.0.0 (same as performance experiments):
```json
{
  "metadata": {
    "experimentType": "quality_evaluation",
    "schemaVersion": "2.0.0",
    ...
  },
  "inferences": [
    {
      "experimentId": "...",
      "model": "gemma-3-270m-it",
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

## Dependencies

**Required** (always needed):
```bash
pip install ragas rouge-score bert-score pandas numpy matplotlib seaborn datasets
```

**For local models** (recommended, free):
```bash
pip install transformers torch langchain-community
```

**For OpenAI** (optional, highest quality):
```bash
pip install openai
export OPENAI_API_KEY="sk-your-key-here"
```

All dependencies should be installed in the `gollm` conda environment.

## Evaluation Methods

### RAGAS (Hierarchical Backend)
Evaluates RAG-specific quality metrics:
- Faithfulness: Response alignment with retrieved documents
- Answer Relevancy: Response relevance to query
- Context Precision: Retrieved documents relevance
- Context Recall: Coverage of necessary information

**Backend**:
- **OpenAI**: GPT-4 (validated, academic standard)
- **Local**: Qwen2.5-7B-Instruct (free, reproducible)

### LLM-as-Judge (Hierarchical Backend)
Expert assessment on 1-5 scale:
- Factual Accuracy (UK financial regulations)
- Completeness
- Citation Quality
- Consumer Clarity
- Hallucination Check

**Backend**:
- **OpenAI**: GPT-4 (0.679 correlation with humans)
- **Local**: Prometheus-2-7B (0.444 correlation, peer-reviewed)

### NLP Baselines (Always Available)
- ROUGE-L: Lexical overlap with ground truth
- BERTScore: Semantic similarity

## Comparison with Performance Evaluation

| Aspect | Performance | Quality |
|--------|------------|---------|
| **Focus** | Hardware metrics (CPU, power, thermal) | Response quality (faithfulness, hallucination) |
| **Evaluation** | Statistical modeling (mixed-effects) | Interpretive assessment (GPT-4, RAGAS) |
| **Sample size** | 200-500 experiments | 60-120 responses |
| **Workflow** | Multi-tier (explore → analyze → report) | Single-shot (evaluate → report) |
| **Metrics** | Continuous (latency, throughput, watts) | Ordinal/binary (scores, hallucination flags) |
| **Cost** | Computational (device time) | API costs ($1-3 per eval) |

## File Structure

```
analysis/quality/
├── README.md                          # This file
├── quality_config.py                  # Centralized configuration
├── evaluate_financial_quality.py     # Evaluation script
└── results/                           # Output directory
    ├── quality_evaluation_results.csv
    ├── rag_config_summary.csv
    ├── model_summary.csv
    ├── figures/
    │   ├── rag_comparison_gpt4.png
    │   ├── rag_comparison_ragas.png
    │   ├── hallucination_rates.png
    │   └── query_category_performance.png
    └── QUALITY_REPORT.md              # Generated by /quality-report command
```

## Related Documentation

- **Workflow**: `/QUALITY_EVALUATION_WORKFLOW.md` (repository root)
- **Slash command**: `/.claude/commands/quality-report.md`
- **Report skill**: `/.claude/skills/quality-report-skill.md`
- **Dataset schema**: `/DATASET_DOCUMENTATION.md`
- **Visualization standards**: `/analysis/visualization_config.py`

## Cost Estimates

### OpenAI Backend (Highest Quality)
- RAGAS (GPT-4): ~$0.50-1.00 per 60 responses
- LLM-as-judge (GPT-4): ~$1.00-2.00 per 60 responses
- **Total**: ~$1.50-3.00 per quality experiment session
- **Time**: ~10-15 minutes (API latency)

### Local Models Backend (Free & Reproducible)
- Prometheus-2-7B (LLM-as-judge): ~45-90 minutes (M4 GPU)
- Qwen2.5-7B-Instruct (RAGAS): ~45-90 minutes (M4 GPU)
- BERTScore: ~2-3 minutes
- **Total**: $0, ~2-3 hours total time
- **Note**: First run downloads models (~28 GB total)

## Quick Start Example

### Local Models (Free, No API Key Needed)

```bash
# 1. Activate environment
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate gollm

# 2. Run evaluation with local models (batch mode)
cd analysis/quality
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results

# Note: First run downloads Prometheus-2-7B + Qwen2.5-7B (~28 GB)
# Takes ~2-3 hours for 60 responses on M4 MacBook Air

# 3. Generate report (from repo root)
cd ../..
/quality-report

# 4. Review markdown report
open analysis/quality/results/QUALITY_REPORT.md
```

### OpenAI Models (Highest Quality, ~$3 per session)

```bash
# 1. Activate environment and set API key
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate gollm
export OPENAI_API_KEY="sk-..."

# 2. Run evaluation with GPT-4 (batch mode)
cd analysis/quality
python evaluate_financial_quality.py \
  --input ../../experiment_data/quality \
  --output results

# Takes ~10-15 minutes for 60 responses

# 3. Generate report and review
cd ../..
/quality-report
open analysis/quality/results/QUALITY_REPORT.md
```

## Troubleshooting

**Models not downloading**: Check internet connection. Models download from HuggingFace (~28 GB total for local backend).

**Out of memory (OOM)**: Local models require ~14-16 GB RAM. Close other applications or use OpenAI backend instead.

**Slow local inference**: Normal on CPU (~3-4 hours). Use MPS (Apple Silicon) or CUDA (NVIDIA) for 50-70% speedup.

**OpenAI API rate limits**: Add delays between requests or reduce batch size. Consider local models for unlimited throughput.

**RAGAS/Prometheus JSON parsing errors**: Retry the evaluation. Local models occasionally produce malformed JSON (~1-2% failure rate).

**Missing visualizations**: Check console output for errors. Requires matplotlib, seaborn.

## Support

For issues or questions:
1. Check `QUALITY_EVALUATION_WORKFLOW.md` for common issues
2. Review console output for specific errors
3. Verify dependencies: `pip list | grep -E "ragas|openai|rouge|bert"`
