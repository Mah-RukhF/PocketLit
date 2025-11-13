# Research Workflow

This project follows a rigorous **2-phase, 2-cycle methodology** for reproducible mobile LLM research.

---

## Methodology Overview

### Two Phases
1. **Exploration (Tier 1)**: Discover unexpected patterns, generate hypotheses
2. **Analysis (Tier 2)**: Test hypotheses with statistical rigor

### Two Cycles
1. **Single-Model**: Deep characterization of one model (e.g., Llama-3.2-1B)
2. **Multi-Model**: Comparative analysis across models (e.g., Llama vs Qwen vs Gemma)

### Two Evaluation Types (Parallel Tracks)
- **Performance**: Hardware metrics (DVFS, thermal, power, latency, memory)
- **Quality**: Output quality (hallucinations, factual accuracy, coherence)

**Rationale**: Separate hypothesis generation from testing to prevent p-hacking and ensure scientific rigor. Single-model baseline before comparison avoids meaningless cross-model analysis.

---

## Directory Structure

```
GoLLM/
├── experiment_data/
│   ├── performance/             # Performance datasets
│   │   ├── merged/
│   │   └── raw_exports/
│   └── quality/                 # Quality datasets
│
├── exploration/                 # Phase 1: Hypothesis Generation
│   ├── performance/
│   │   ├── llama/              # Single-model exploration
│   │   │   ├── tier1_exploration.py
│   │   │   └── outputs/
│   │   └── comparative/        # Multi-model exploration
│   └── quality/
│       ├── llama/
│       └── comparative/
│
├── analysis/                    # Phase 2: Hypothesis Testing
│   ├── performance/
│   │   ├── metrics_utils.py    # Shared utilities
│   │   ├── llama/              # Single-model analysis
│   │   │   ├── tier2_analysis.py
│   │   │   └── outputs/
│   │   └── comparative/        # Multi-model analysis
│   └── quality/
│       ├── llama/
│       └── comparative/
│
└── research_paper/              # Publication materials
```

---

## Quick Start

### Cycle 1, Phase 1: Performance Exploration (Llama)
```bash
cd exploration/performance/llama/
python tier1_exploration.py
```

**Output**: `outputs/EXPLORATION_FINDINGS.md` with 8 research questions

### Cycle 1, Phase 2: Performance Analysis (Llama)
```bash
cd analysis/performance/llama/
python tier2_analysis.py
```

**Output**: `outputs/ANALYSIS_REPORT.md` with hypothesis test results

### Cycle 2: Multi-Model Comparison
After completing Cycle 1 for all models:
```bash
cd exploration/performance/comparative/
python tier1_comparative_exploration.py

cd ../../analysis/performance/comparative/
python tier2_comparative_analysis.py
```

---

## Research Question Workflow

```
exploration/performance/llama/
    ↓ generates 8 research questions

analysis/performance/llama/
    ↓ tests those questions

exploration/performance/comparative/
    ↓ discovers cross-model patterns (using Cycle 1 baseline)

analysis/performance/comparative/
    ↓ tests comparative hypotheses
```

**Key Principle**: Never test hypotheses in the same phase you generated them.

---

## Current Status

### Completed
- ✅ **Cycle 1, Phase 1a**: Llama-3.2-1B performance exploration
  - Location: `exploration/performance/llama/outputs/EXPLORATION_FINDINGS.md`
  - Results: 5 major unexpected patterns, 8 research questions

### In Progress
- 🔄 **Cycle 1, Phase 2a**: Llama-3.2-1B performance analysis
  - Priority: RQ3 (session thermal management - 12x degradation)
  - Priority: RQ1 (DVFS optimization - 10-20% potential gains)

### Planned
- ⏳ Cycle 1, Phase 1b: Llama quality exploration
- ⏳ Cycle 1, Phase 2b: Llama quality analysis
- ⏳ Cycle 2: Multi-model comparison (both tracks)

---

## Key Research Questions (from Exploration)

**HIGH PRIORITY:**
1. **RQ1**: Can custom DVFS governors improve performance 10-20%?
2. **RQ3**: What batching strategy maintains <2x degradation over 200 inferences?
3. **RQ4**: Why does frequency *decrease* during decode phase?

**MEDIUM PRIORITY:**
4. **RQ2**: What is the prefill vs decode computational bottleneck?
5. **RQ5**: What is the context length scaling law?

**FOR COMPARATIVE (CYCLE 2):**
6. **RQ6**: Is power-temperature relationship model-specific?
7. **RQ7**: Is heavy_rag 71% context retrieval a general limitation?
8. **RQ8**: Is memory-temperature coupling architecture-dependent?

---

## Adding New Models

```bash
# 1. Collect data
# See experiment_data/{performance,quality}/README.md

# 2. Performance exploration
cd exploration/performance/<model>/
cp ../llama/tier1_exploration.py .
# Update DATA_FILE path
python tier1_exploration.py

# 3. Performance analysis
cd ../../../analysis/performance/<model>/
python tier2_analysis.py

# 4. Quality exploration
cd ../../../exploration/quality/<model>/
python tier1_exploration.py

# 5. Quality analysis
cd ../../../analysis/quality/<model>/
python tier2_analysis.py

# 6. Update comparative analyses (after all single-model work complete)
```

---

## Documentation References

- **Dataset Schema**: See `DATASET_DOCUMENTATION.md`
- **Script Usage**: See inline docstrings in Python files
- **Project Overview**: See main `README.md`

---

**Version**: 2.0 (2025-01-06) - Streamlined for clarity
