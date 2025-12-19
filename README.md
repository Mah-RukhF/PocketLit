# GoLLM: On-Device LLM with RAG for Mobile Research

A React Native mobile application for on-device Large Language Model (LLM) inference with integrated Retrieval-Augmented Generation (RAG). Built for academic research on mobile AI performance, energy efficiency, and output quality.

## 📚 Quick Navigation

### 🔬 Experiment Design & Methodology
- **[Proposed Experiment Specification](PROPOSED_EXPERIMENT_SPEC.md)** - Next-generation experiment design with enhanced controls and measurements
- **[Research Workflow](RESEARCH_WORKFLOW.md)** - 2-phase, 2-cycle methodology (exploration → analysis)
- **[Dataset Documentation](DATASET_DOCUMENTATION.md)** - Complete schema reference for all experiment outputs

### 📊 Analysis Reports

#### Single-Model Performance Analysis (Cycle 1)
Statistical analysis of system-level performance metrics per model:
- **[Gemma-3-270m Analysis](analysis/performance/gemma3_270m/outputs/ANALYSIS_REPORT.md)**
- **[Qwen2.5-0.5B Analysis](analysis/performance/qwen/outputs/ANALYSIS_REPORT.md)**
- **[Llama-3.2-1B Analysis](analysis/performance/llama/outputs/ANALYSIS_REPORT.md)**

#### Comparative Performance Exploration
- **[Multi-Model Exploratory Findings](exploration/performance/comparative/outputs/COMPARATIVE_EXPLORATION_FINDINGS.md)** - Cross-model patterns, hypothesis generation for Cycle 2

## 🎯 Project Purpose

**Academic Research**: Investigating the performance-quality tradeoffs of on-device LLM inference with RAG on resource-constrained mobile devices.

**Experimental Hardware (Cycle 1)**:
- **Test Device:** Samsung Galaxy A35 5G (Exynos 1380, 8GB RAM, Android 15)
- **Note:** All Cycle 1 experiments conducted on this single device. Results may be device-specific and may not generalize to other SoCs (Snapdragon, MediaTek, Google Tensor) or thermal designs.

**Research Methodology**: This project follows a rigorous **2-phase, 2-cycle approach** for reproducible research:
1. **Exploration** (Tier 1): Discover unexpected patterns, generate hypotheses
2. **Analysis** (Tier 2): Test hypotheses with statistical rigor
3. **Single-Model** first, then **Multi-Model** comparison

See [RESEARCH_WORKFLOW.md](RESEARCH_WORKFLOW.md) for methodology details.


## 🏗️ Architecture Overview

### Core Technologies
- **LLM Inference**: llama.rn (llama.cpp bindings for React Native)
- **RAG Pipeline**:
  - Embedding: ONNX Runtime (MiniLM-L6-v2, quantized)
  - Vector Search: HNSW (Rust native library)
  - Document Management: LRU-cached chunked metadata
- **Performance Monitoring**: Perfetto native tracing + EventBus coordination
- **Metrics Collection**: Battery, thermal, CPU frequency (DVFS), memory

### Recent Performance Optimizations

The metrics collection pipeline has been heavily optimized for minimal overhead:
- **C++ hot path**: Cached values, removed validation/logging (~75% faster, ~1.5s/experiment saved)
- **JSI for battery/thermal**: Direct native calls instead of React Native bridge (~20x faster)
- **Flattened EventBus data**: Reduced object allocation overhead (~30-40% improvement)
- **Removed dead code**: ~278 lines of unused validation removed

**Result**: ~2-5 seconds saved per experiment with significantly reduced "slow collection" warnings.

### Dual Experiment Systems

**1. Performance Experiments** (src/services/PerformanceExperimentRunner.js)
- **Goal**: Measure hardware metrics (power, thermal, latency)
- **Token limit**: 50 tokens (consistent measurement)
- **Repetitions**: 10 per configuration
- **Cooldowns**: Dynamic (10-60s based on thermal state)
- **Metrics**: Battery drain, CPU/GPU frequency, temperature, memory, per-token latency
- **Export**: `performance_experiment_*.json` (see [experiment_data/performance/README.md](experiment_data/performance/README.md) for schema details)

**2. Quality Evaluation Experiments** (src/services/QualityExperimentRunner.js)
- **Goal**: Measure output quality (factual accuracy, hallucination)
- **Token limit**: 500 tokens (full natural responses)
- **Repetitions**: 2-3 per configuration
- **Cooldowns**: Moderate (15s for thermal stability)
- **Metrics**: TTFT, TPS, retrieval time (for UX analysis)
- **Export**: `quality_responses_*.json` (evaluated offline with RAGAS, GPT-4-as-judge)

## 📁 Repository Structure

```
GoLLM/
├── App.tsx                              # Main application, experiment orchestration
│
├── src/
│   ├── api/
│   │   └── model.ts                    # Model API interfaces
│   │
│   ├── components/                      # React Native UI components
│   │   ├── ConversationPage.tsx        # Chat interface with message list
│   │   ├── KnowledgeBaseDrawer.tsx     # RAG document management drawer
│   │   ├── LoadingOverlay.tsx          # Full-screen loading indicator
│   │   ├── ModelPicker.tsx             # Model selection bottom sheet
│   │   ├── ModelSelectionPage.tsx      # Model picker & experiment launcher
│   │   ├── ModelSwitchModal.tsx        # Model switching confirmation modal
│   │   ├── ProgressBar.tsx             # Download/loading progress indicator
│   │   ├── QualitySlider.tsx           # Model quality selector (speed vs quality)
│   │   └── RAGComponents.js            # RAG debug panel
│   │
│   ├── screens/                         # Top-level screen components
│   │   ├── ChatScreen.tsx              # Main chat screen with navigation
│   │   ├── OnboardingScreen.tsx        # First-time user onboarding
│   │   └── SettingsScreen.tsx          # App settings screen
│   │
│   ├── services/                        # Event-driven business logic
│   │   ├── EventBus.js                 # Central event coordination
│   │   ├── PerformanceExperimentRunner.js   # System-level experiment runner
│   │   ├── QualityExperimentRunner.js  # Quality experiment runner
│   │   ├── PerfettoLLMTracer.js        # Performance tracing
│   │   ├── PerfettoNativeInterface.js  # Native Perfetto bridge
│   │   ├── SystemMetricsCollector.js   # Hardware metrics sampling
│   │   ├── CPUBaselineManager.js       # Idle baseline establishment
│   │   └── RAGService.js               # RAG pipeline coordination
│   │
│   ├── config/
│   │   ├── PerformanceExperimentConfig.js  # Performance experiment settings
│   │   ├── QualityExperimentConfig.js      # Quality experiment settings
│   │   └── ModelConfig.js                  # Model metadata & HuggingFace mappings
│   │
│   ├── types/
│   │   └── events.js                   # EventBus event type definitions
│   │
│   └── utils/                           # Helper functions
│       ├── RAGUtils.js                 # Document ranking, formatting
│       ├── DocumentProcessor.js        # Text chunking
│       ├── BundledTokenizer.js         # BERT tokenizer (bundled fallback)
│       ├── LocalTokenizer.js           # Local tokenizer implementation
│       ├── ExportPathManager.js        # Experiment data export paths
│       ├── ExperimentSchemaFormatter.js # Experiment JSON formatting
│       ├── Haptics.ts                  # Haptic feedback utilities
│       ├── Theme.ts                    # App theming (light/dark mode)
│       └── QualityMapping.ts           # Quality level mappings
│
├── experiment_data/                     # Raw experimental datasets
│   ├── performance/                    # Performance datasets
│   │   ├── README.md                   # Dataset documentation
│   │   ├── raw_exports/                # Phone exports (by model)
│   │   └── merged/                     # Merged datasets (all RAG configs)
│   └── quality/                        # Quality datasets
│
├── exploration/                         # Phase 1: Hypothesis Generation
│   ├── performance/
│   │   ├── llama/                      # Single-model exploration
│   │   │   ├── tier1_exploration.py
│   │   │   └── outputs/
│   │   └── comparative/                # Multi-model exploration
│   └── quality/
│       ├── llama/
│       └── comparative/
│
├── analysis/                            # Phase 2: Hypothesis Testing
│   ├── performance/
│   │   ├── metrics_utils.py            # Shared research utilities
│   │   ├── llama/                      # Single-model analysis
│   │   │   ├── tier2_analysis.py
│   │   │   └── outputs/
│   │   └── comparative/                # Multi-model analysis
│   └── quality/
│       ├── llama/
│       └── comparative/
│
├── research_paper/                      # LaTeX paper drafts
│   ├── 2_Introduction.tex
│   ├── 4_GoLLM_Architecture.tex
│   ├── 5_Evaluation.tex
│   └── figs/                           # Paper figures
│
├── quality_evaluation/                  # Quality experiment documentation
│   ├── README.md                       # Quality evaluation guide
│   ├── QUICKSTART.md                   # Quick start for running experiments
│   ├── PHASE2_IMPLEMENTATION_PLAN.md   # Future enhancements
│   └── requirements.txt                # Python dependencies
│
├── rag_builder/                         # Offline RAG data pipeline (Python)
│   ├── embed_docs.py                   # Character-based chunking (legacy)
│   ├── embed_docs_token_based.py       # Token-based chunking (experiments)
│   ├── docs/                           # Source documents (PDFs, Excel, text)
│   └── hnsw_rag/                       # Generated index & metadata
│       ├── documents_hnsw_rs.hnsw.*    # HNSW vector index
│       ├── metadata_index.json         # Document metadata index
│       └── metadata_chunks/            # Chunked metadata (1000 docs/file)
│
├── rust/                                # Native Rust libraries
│   ├── hnsw_lib/                       # HNSW search (mobile bindings)
│   └── hnsw_builder/                   # HNSW index builder (offline)
│
├── android/                             # Android native code
│   └── app/src/main/
│       ├── java/com/gollm/
│       │   ├── HNSWModule.java         # HNSW JNI bridge
│       │   └── PerfettoLLMModule.java  # Perfetto tracing bridge
│       └── assets/                     # Bundled assets (ONNX model, HNSW index)
│
├── ios/                                 # iOS native code
│   ├── GoLLM/
│   │   └── AppDelegate.swift           # iOS initialization
│   └── lib/                            # Rust static library (.a)
│
├── diagrams/                            # Architecture diagrams
├── scripts/                             # Utility scripts
│
└── Documentation:
    ├── CLAUDE.md                        # AI assistant guidance (THIS FILE)
    ├── DATASET_DOCUMENTATION.md         # Export schema documentation
    ├── EXPERIMENT_METHODOLOGY.md        # KeepAwake justification
    ├── COOLDOWN_IMPLEMENTATION.md       # Thermal management rationale
    └── system_architecture.md           # Detailed architecture docs
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- React Native development environment
- Android Studio / Xcode
- Python 3.8+ (for analysis)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd GoLLM

# Install JavaScript dependencies
npm install

# iOS: Install CocoaPods dependencies
cd ios && pod install && cd ..
```
>[!NOTE]
>After initial installation, if major changes are made to code may need to run the following...
>```bash
># Remove old build
>rm -rf ios/build
>
># Re-install CocoaPods dependencies
>cd ios && pod install && cd ..
>```

>[!TIP]
>**Android:** If code changes aren't taking effect in the app, clean the Gradle build cache:
>```bash
>cd android && ./gradlew clean && cd ..
>```

### Running the App

```bash
# Start Metro bundler
npm start -- --reset-cache

# Run on terminal in Android Studio
npx react-native run-android

# Open iOS project file in Xcode and push play
sudo open ios/GoLLM.xcworkspace
```


### Running Experiments

**Performance Experiments:**
1. Open app → Model Selection
2. Tap "Start Performance Experiment" (purple button)
3. Confirm experiment parameters
4. Wait for completion (~60-90 min per model)
5. Export: `/data/user/0/com.gollm/files/experiments/performance/<model>/<quant>/performance_experiment_*.json`

**Quality Evaluation:**
1. Open app → Model Selection
2. Tap "Start Quality Experiments" (green button)
3. Confirm experiment parameters
4. Wait for completion (~60-90 min per model)
5. Export: `/data/user/0/com.gollm/files/experiments/quality/<model>/<quant>/quality_responses_*.json`

**Transfer files from phone:**
- Android: See [experiment_data/performance/README.md](experiment_data/performance/README.md) for transfer commands
- iOS: iTunes File Sharing or Xcode Devices

### Research Analysis

Follow the **2-phase research workflow**:

**Phase 1: Exploration (Hypothesis Generation)**
```bash
# Performance exploration
cd exploration/performance/llama/
python tier1_exploration.py
# → Generates outputs/EXPLORATION_FINDINGS.md with research questions

# Quality exploration
cd exploration/quality/llama/
python tier1_exploration.py
```

**Phase 2: Analysis (Hypothesis Testing)**
```bash
# Performance analysis
cd analysis/performance/llama/
python tier2_analysis.py
# → Generates outputs/ANALYSIS_REPORT.md with validated findings

# Quality analysis
cd analysis/quality/llama/
python tier2_analysis.py
```

**See [RESEARCH_WORKFLOW.md](RESEARCH_WORKFLOW.md) for complete methodology.**

## 📊 Key Features

### Token-Based RAG Control
- Precise context length control (35, 700, 1200, 2400 tokens)
- Consistent comparison across RAG intensities
- Enables prefill scaling analysis

### Event-Driven Architecture
- Loose coupling via EventBus
- Prevents circular dependencies
- Coordinated multi-service experiments

### Academic Rigor
- Cold-start measurements (model reload between reps)
- RAG cache clearing (fresh retrieval each time)
- CPU baseline establishment (detect unstable state)
- Dynamic thermal management (prevent throttling artifacts)
- KeepAwake enforcement (consistent screen-on state)

### Native Performance
- Rust HNSW search (~400ms for 10 documents)
- ONNX quantized embeddings (~300ms per query)
- Cross-platform native bindings (iOS/Android)

## 🔧 Configuration

### Experiment Parameters
- **Performance**: Edit `src/config/PerformanceExperimentConfig.js`
- **Quality**: Edit `src/config/QualityExperimentConfig.js`

### RAG Knowledge Base
1. Add documents to `rag_builder/docs/`
2. Run embeddings: `cd rag_builder && python embed_docs_token_based.py`
3. Rebuild app to bundle new assets

### Models
- Add to `src/config/ModelConfig.js`
- Download GGUF models from HuggingFace
- Place in device storage: `/sdcard/models/` (Android) or Files app (iOS)

## 📖 Documentation

**Core Documentation** (lean approach):
- **[RESEARCH_WORKFLOW.md](RESEARCH_WORKFLOW.md)**: Research methodology (2-phase, 2-cycle)
- **[DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md)**: Dataset schema reference
- **[CLAUDE.md](CLAUDE.md)**: Technical implementation guide for AI assistants
- **Script docstrings**: Usage details in `tier1_exploration.py` and `tier2_analysis.py`

**Additional References**:
- **[experiment_data/performance/README.md](experiment_data/performance/README.md)**: Dataset structure
- **[system_architecture.md](system_architecture.md)**: Technical architecture
- **[quality_evaluation/README.md](quality_evaluation/README.md)**: Quality evaluation pipeline

## 🧪 Research Output

This repository supports academic research on mobile LLM inference. Key outputs:

1. **Performance datasets**: Power, thermal, latency metrics across RAG intensities
2. **Quality datasets**: Factual accuracy, hallucination rates, RAG effectiveness
3. **Analysis scripts**: Statistical analysis, visualization, LaTeX table generation
4. **Research paper**: LaTeX source in `research_paper/`

## 📝 Citation

If you use this codebase in your research, please cite:

```
[Paper citation to be added upon publication]
```

## 🤝 Contributing

This is an academic research project. For inquiries, please contact the repository owner.

## 📄 License

[License to be determined]

## 🙏 Acknowledgments

- llama.cpp team for mobile LLM inference
- ONNX Runtime team for efficient embeddings
- React Native community
- Perfetto tracing framework
