# Quality Evaluation Quick Start Guide

This guide walks you through running a complete quality evaluation experiment from data collection to analysis.

## Prerequisites

- ✅ GoLLM app with quality experiment runner integrated
- ✅ Python 3.8+ installed on your desktop
- ✅ OpenAI API key (optional but recommended)

## Step-by-Step Workflow

### Step 1: Configure Experiment (5 minutes)

Edit `src/config/QualityExperimentConfig.js`:

```javascript
// Choose models to evaluate
models: [
  "Qwen2.5-0.5B-Instruct",
  "Llama-3.2-1B-Instruct"
],

// Keep Q8_0 for quality baseline
quantizationLevels: ["Q8_0.gguf"],

// Test all RAG configurations
contextLengths: [
  { tokens: 35, ragChunks: 0, label: "no_rag" },
  { tokens: 700, ragChunks: 3, label: "light_rag" },
  { tokens: 1200, ragChunks: 5, label: "medium_rag" },
  { tokens: 2400, ragChunks: 8, label: "heavy_rag" }
],

// 3 repetitions sufficient for quality
repetitionsPerConfig: 3
```

**Expected experiments**: 2 models × 4 RAG × 5 queries × 3 reps = **120 experiments**
**Estimated time**: ~60-90 minutes

### Step 2: Run Experiments on Mobile Device (60-90 min)

1. **Open GoLLM app**
2. **Navigate to Model Selection**
3. **Tap "Start Quality Experiments"** (or similar button)
4. **Let it run** - device can be locked but app must remain in foreground
5. **Wait for completion message**

**Output**: `quality_responses_TIMESTAMP.json` in device Documents folder

### Step 3: Transfer Data to Desktop (2 minutes)

#### Android

```bash
# List files
adb shell ls /sdcard/Documents/quality_*

# Pull the file
adb pull /sdcard/Documents/quality_responses_1706634000000.json ./data/
```

#### iOS

1. Open **Files** app
2. Navigate to **On My iPhone → GoLLM → Documents**
3. Select `quality_responses_*.json`
4. Share → Save to Files → iCloud Drive
5. Download from iCloud on desktop

### Step 4: Setup Python Environment (5 minutes, one-time)

```bash
# Navigate to evaluation directory
cd quality_evaluation

# Create virtual environment (recommended)
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

**Note**: This may take a few minutes due to PyTorch and Transformers.

### Step 5: Run Evaluation Pipeline (10-30 minutes)

#### Option A: Full Evaluation with GPT-4 (Recommended)

```bash
export OPENAI_API_KEY="sk-your-api-key-here"

python evaluate_financial_quality.py \
  --input ../data/quality_responses_1706634000000.json \
  --output ../results/quality_eval_20250130
```

**Cost**: ~$0.50-2.00 for 120 responses
**Time**: ~15-30 minutes (API calls are slow)

#### Option B: Local Models Only (Free)

```bash
python evaluate_financial_quality.py \
  --input ../data/quality_responses_1706634000000.json \
  --output ../results/quality_eval_20250130 \
  --use-local-models
```

**Cost**: Free
**Time**: ~10-20 minutes (depends on CPU)
**Note**: Skips GPT-4-as-judge evaluation

### Step 6: Review Results (10 minutes)

```bash
cd ../results/quality_eval_20250130

# View summary
cat evaluation_report.txt

# Open detailed results
open quality_evaluation_results.csv  # macOS
# or
start quality_evaluation_results.csv  # Windows
```

### Step 7: Integrate into Research Paper (15 minutes)

1. **Review key findings** from `evaluation_report.txt`
2. **Copy LaTeX table** from `rag_comparison_table.tex`
3. **Add to Section 5.X** of your paper:

```latex
\subsection{Output Quality Evaluation}

We evaluated response quality across RAG configurations using the RAGAS framework~\cite{ragas2024} and GPT-4-as-judge methodology. Results demonstrate significant quality improvements with RAG augmentation.

\input{results/quality_eval_20250130/rag_comparison_table.tex}

Our analysis reveals that medium RAG (1200 tokens) achieves optimal quality-cost balance, improving faithfulness from 0.62 (no RAG) to 0.89 while reducing hallucination rates from 34\% to 8\%.
```

## Expected Results

### Example Output (Hypothetical)

```
==========================================
RAGAS METRICS BY RAG CONFIGURATION
==========================================

no_rag:       Faithfulness: 0.62  Hallucination: 34%
light_rag:    Faithfulness: 0.78  Hallucination: 18%
medium_rag:   Faithfulness: 0.89  Hallucination: 8%   ✓ OPTIMAL
heavy_rag:    Faithfulness: 0.91  Hallucination: 6%   (diminishing returns)

GPT-4 DOMAIN EXPERT SCORES (1-5 scale)
==========================================

medium_rag:
  - Factual Accuracy:  4.2/5
  - Completeness:      4.3/5
  - Citation Quality:  4.5/5
  - Consumer Clarity:  4.1/5
```

### Key Findings to Look For

1. **RAG validation**: Does faithfulness increase with RAG?
2. **Hallucination reduction**: Does RAG reduce false claims?
3. **Optimal configuration**: Where do diminishing returns appear?
4. **Model comparison**: Can smaller models + RAG match larger models?

## Troubleshooting

### "No module named 'ragas'"

```bash
pip install ragas --upgrade
# If still fails, try:
pip install ragas --no-cache-dir
```

### "OpenAI API key not found"

```bash
# Set environment variable
export OPENAI_API_KEY="sk-..."

# Or pass directly
python evaluate_financial_quality.py --openai-key sk-...
```

### "CUDA out of memory" (if using GPU)

```bash
# Force CPU-only inference
export CUDA_VISIBLE_DEVICES=""

# Then re-run
python evaluate_financial_quality.py --use-local-models ...
```

### "Evaluation is too slow"

- **GPT-4 calls**: API rate limits cause delays (normal)
- **Local NLI model**: First run loads model (~2GB), subsequent runs faster
- **Solution**: Run overnight or use `--skip-hallucination-detection` flag (if added)

### Experiment didn't export on mobile

1. Check app logs for errors
2. Verify storage permissions
3. Try exporting manually from app settings
4. Check `Documents/` folder on device

## Next Steps

After completing your first quality evaluation:

1. **Adjust RAG configurations** based on findings
2. **Add custom test queries** for your domain
3. **Create ground truth answers** for better evaluation
4. **Run ablation studies** (e.g., different retrieval strategies)
5. **Compare against baselines** (cloud APIs, other systems)

## Cost Estimates

### API Costs (GPT-4)

- **Per response**: ~$0.01-0.02 (depends on length)
- **120 responses**: ~$1.50-2.50
- **Full study** (multiple runs): ~$10-20

**Budget tip**: Test with 1-2 models first, then scale up.

### Compute Costs (Local Models)

- **First run**: ~15-20 min (model download)
- **Subsequent runs**: ~10-15 min
- **No monetary cost**: 100% free

## Timeline Summary

| Phase | Duration | Notes |
|-------|----------|-------|
| Setup (one-time) | 10-15 min | Python environment |
| Mobile experiments | 60-90 min | Hands-off |
| Data transfer | 2-5 min | Manual step |
| Python evaluation | 10-30 min | Depends on method |
| Analysis & reporting | 15-30 min | Manual review |
| **Total** | **~2-3 hours** | **First-time complete workflow** |

**Subsequent runs**: ~90 minutes (skip setup)

## Getting Help

1. **Check README.md** for detailed documentation
2. **Review example output** in `examples/` directory (if provided)
3. **Open GitHub issue** with error logs
4. **Contact authors** for paper-specific questions

## Citation

If using this evaluation pipeline, please cite:

```bibtex
@article{yourpaper2025,
  title={GoLLM: On-Device RAG for Financial Literacy Virtual Assistants},
  author={Your Name},
  year={2025}
}
```

---

**You're ready to go! Start with Step 1 above.**
