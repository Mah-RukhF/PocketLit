# PocketLit: On-Device LLM with RAG for Mobile Research

A React Native mobile application for on-device Large Language Model (LLM) inference with integrated Retrieval-Augmented Generation (RAG). Built for academic research on mobile AI performance, energy efficiency, and output quality.

## Quick Navigation

### Experiment Reports
- **[Combined Deployment Recommendations](analysis/Combined_Recommendations.md)** - Unified guidance synthesising performance and quality findings
- **[Performance Experiments Report](analysis/performance/Performance_Experiments_Report.md)** - Mixed-effects analysis of throughput, energy, prefill scaling, and session consistency (1,056 inferences)
- **[Quality Experiments Report](analysis/quality/Quality_Experiments_Report.md)** - LLM-judge evaluation of response quality, safety, faithfulness, and calculation accuracy (576 responses)

### Reference Documentation
- **[Dataset Documentation](DATASET_DOCUMENTATION.md)** - Complete schema reference for all experiment outputs
- **[Performance Dataset README](experiment_data/performance/README.md)** - Dataset organisation, file formats, and transfer commands
- **[CLAUDE.md](CLAUDE.md)** - Technical implementation guide for AI assistants

## Project Purpose

**Academic Research**: Investigating the performance-quality tradeoffs of on-device LLM inference with RAG on resource-constrained mobile devices.

**Experimental Hardware**:
- **Test Device:** Samsung Galaxy A35 5G (Exynos 1380, 8GB RAM, Android 15)
- **Note:** All experiments (Cycle 1 pilot + Cycle 2 Latin squares) conducted on this single device. Results may be device-specific and may not generalise to other SoCs (Snapdragon, MediaTek, Google Tensor) or thermal designs.

**Experimental Design**: Performance experiments use a **4x4 Latin squares** design (4 models x 4 RAG configs) counterbalanced for position and order effects. Quality experiments use a fully-crossed design (4 models x 4 RAG configs x 12 PISA-aligned queries x 3 repetitions).

**Supported Models**:
- Gemma-3-270m-it (270M params)
- Qwen2.5-0.5B-Instruct (500M params)
- LFM2-700M (700M params)
- Llama-3.2-1B-Instruct (1B params)

All experiments use Q8_0 quantization.

## Architecture Overview

### Core Technologies
- **LLM Inference**: llama.rn (llama.cpp bindings for React Native)
- **RAG Pipeline**:
  - Embedding: ONNX Runtime (MiniLM-L6-v2, quantized)
  - Vector Search: HNSW (Rust native library)
  - Document Management: LRU-cached chunked metadata
- **Performance Monitoring**: Perfetto native tracing + EventBus coordination
- **Metrics Collection**: Battery, thermal, CPU frequency (DVFS), memory

### Dual Experiment Systems

**1. Performance Experiments** (src/services/PerformanceExperimentRunner.js)
- **Design**: 4x4 Latin squares with battery-driven session management
- **Token limit**: 50 tokens (consistent measurement)
- **Sessions**: 88 total (12 inferences each: 3 queries x 4 RAG configs)
- **Metrics**: Battery drain, CPU frequency, temperature, memory, per-token latency
- **Export**: `performance_experiment_*_latin_square_*.json` (see [experiment_data/performance/README.md](experiment_data/performance/README.md))

**2. Quality Evaluation Experiments** (src/services/QualityExperimentRunner.js)
- **Design**: Fully-crossed (4 models x 4 RAG configs x 12 queries x 3 reps)
- **Token limit**: 500 tokens (full natural responses)
- **Queries**: 12 PISA-aligned financial literacy questions (levels 2-5)
- **Export**: `quality_responses_{model}_{quantization}_{timestamp}.json` (evaluated offline with LLM-judge)

## Repository Structure

```
PocketLit/
├── App.tsx                              # Main application, experiment orchestration
│
├── src/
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
│   │   ├── PerformanceExperimentRunner.js   # Performance experiment runner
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
│   ├── performance/
│   │   ├── README.md                   # Dataset documentation
│   │   ├── latin_squares/              # Primary dataset (Cycle 2, schema v6.1.0)
│   │   │   ├── gemma/                  #   41 sessions — Gemma-3-270m-it
│   │   │   ├── qwen/                   #   16 sessions — Qwen2.5-0.5B-Instruct
│   │   │   ├── liquid/                 #   19 sessions — LFM2-700M
│   │   │   └── llama/                  #   12 sessions — Llama-3.2-1B-Instruct
│   │   └── raw_exports/                # Legacy dataset (Cycle 1)
│   └── quality/                        # Quality datasets (one file per model)
│
├── analysis/                            # Analysis scripts and reports
│   ├── Combined_Recommendations.md     # Unified deployment recommendations
│   ├── visualization_config.py         # Shared plot styling
│   ├── performance/
│   │   ├── Performance_Experiments_Report.md  # Full performance report
│   │   ├── latin_squares_analysis.py          # Main analysis pipeline
│   │   ├── latin_squares_visualizations.py    # Figure generation
│   │   ├── time_series_analysis.py            # Per-token time-series
│   │   ├── metrics_utils.py                   # Shared research utilities
│   │   └── results/                           # Output CSVs and figures
│   └── quality/
│       ├── Quality_Experiments_Report.md       # Full quality report
│       ├── generate_quality_report.py          # Report generation pipeline
│       ├── evaluate_financial_quality.py       # Financial quality scoring
│       ├── run_openai_evaluation.py            # LLM-judge evaluation
│       └── results/                            # Output CSVs and figures
│
├── research_paper/                      # LaTeX paper source
│   ├── MainPage.tex                    # Main document
│   ├── 2_Introduction.tex
│   ├── 3_RelatedWork.tex
│   ├── 4_PocketLit_Architecture.tex
│   ├── 5_Evaluation.tex
│   ├── 6_Discussion.tex
│   ├── 7_Conclusion.tex
│   └── figs/                           # Paper figures
│
├── rust/                                # Native Rust libraries
│   └── hnsw_lib/                       # HNSW search (mobile runtime bindings)
│
├── android/                             # Android native code
│   └── app/src/main/
│       ├── java/uk/co/uogs/pocketlit/
│       │   ├── HNSWModule.java         # HNSW JNI bridge
│       │   └── PerfettoLLMModule.java  # Perfetto tracing bridge
│       └── assets/                     # Bundled assets (ONNX model, HNSW index)
│
├── ios/                                 # iOS native code
│   ├── PocketLit/
│   │   └── AppDelegate.swift           # iOS initialization
│   └── lib/                            # Rust static library (.a)
│
├── diagrams/                            # Architecture diagrams (SVG/EPS)
├── scripts/                             # Utility scripts
│   ├── download_corpus.py              # Download & deploy RAG assets from corpus server
│   └── local_rag/                      # Local RAG experiment tools (dev only)
│
└── Documentation:
    ├── CLAUDE.md                        # AI assistant guidance
    └── DATASET_DOCUMENTATION.md         # Export schema documentation
```

## Quick Start

### Prerequisites
- Node.js 18+
- React Native development environment
- Android Studio / Xcode
- Python 3.8+ (for analysis)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd PocketLit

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
sudo open ios/PocketLit.xcworkspace
```


### Running Experiments

**Performance Experiments:**
1. Open app → Model Selection
2. Tap "Start Performance Experiment" (purple button)
3. Confirm experiment parameters
4. Wait for completion (~60-90 min per model)
5. Export: `/data/user/0/uk.co.uogs.pocketlit/files/experiments/performance/<model>/<quant>/performance_experiment_*.json`

**Quality Evaluation:**
1. Open app → Model Selection
2. Tap "Start Quality Experiments" (green button)
3. Confirm experiment parameters
4. Wait for completion (~60-90 min per model)
5. Export: `/data/user/0/uk.co.uogs.pocketlit/files/experiments/quality/<model>/<quant>/quality_responses_*.json`

**Transfer files from phone:**
- Android: See [experiment_data/performance/README.md](experiment_data/performance/README.md) for transfer commands
- iOS: iTunes File Sharing or Xcode Devices
  

### Running Analysis

```bash
# IMPORTANT: All Python analysis scripts use the 'pocketlit' conda environment
source /opt/miniconda3/etc/profile.d/conda.sh
conda activate pocketlit

# Performance analysis (Latin squares data)
python analysis/performance/latin_squares_analysis.py
python analysis/performance/latin_squares_visualizations.py
python analysis/performance/time_series_analysis.py

# Quality analysis
python analysis/quality/generate_quality_report.py
```

## Key Features

### Token-Based RAG Control
- Precise context length control (35, 700, 1200, 2400 tokens)
- Consistent comparison across RAG intensities
- Enables prefill scaling analysis

### Event-Driven Architecture
- Loose coupling via EventBus
- Prevents circular dependencies
- Coordinated multi-service experiments

### Academic Rigor
- Latin squares counterbalancing (position effect d = 0.03, p = 0.988)
- Cold-start measurements (model reload between inferences)
- CPU baseline establishment (detect unstable state)
- Battery-driven session management with thermal pause thresholds
- KeepAwake enforcement (consistent screen-on state)

### Native Performance
- Rust HNSW search (~400ms for 10 documents)
- ONNX quantized embeddings (~300ms per query)
- Cross-platform native bindings (iOS/Android)

## Configuration

### Experiment Parameters
- **Performance**: Edit `src/config/PerformanceExperimentConfig.js`
- **Quality**: Edit `src/config/QualityExperimentConfig.js`

### RAG Knowledge Base
1. Update sources and redeploy the corpus-sync-server (Modal cloud)
2. Run `python scripts/download_corpus.py <BASE_URL>` (downloads and deploys to android/ios)
3. Rebuild app to bundle new assets

### Models
- Add to `src/config/ModelConfig.js`
- Download GGUF models from HuggingFace
- Place in device storage: `/sdcard/models/` (Android) or Files app (iOS)

## Documentation

- **[Combined Recommendations](analysis/Combined_Recommendations.md)**: Deployment guidance from both reports
- **[Performance Report](analysis/performance/Performance_Experiments_Report.md)**: Full performance analysis
- **[Quality Report](analysis/quality/Quality_Experiments_Report.md)**: Full quality analysis
- **[DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md)**: Dataset schema reference
- **[CLAUDE.md](CLAUDE.md)**: Technical implementation guide for AI assistants
- **[experiment_data/performance/README.md](experiment_data/performance/README.md)**: Dataset structure and transfer

## Research Output

This repository supports academic research on mobile LLM inference. Key outputs:

1. **Performance datasets**: 1,056 inferences with power, thermal, latency, and DVFS metrics across 4 models and 4 RAG intensities ([experiment_data/performance/](experiment_data/performance/))
2. **Quality datasets**: 576 LLM-judged responses evaluated for quality, safety, faithfulness, and calculation accuracy ([experiment_data/quality/](experiment_data/quality/))
3. **Analysis reports**: Statistical analysis with mixed-effects modelling, effect sizes, and deployment recommendations ([analysis/](analysis/))
4. **Research paper**: LaTeX source in `research_paper/`
5. ** Android app**: Given upon request
6. ** iOS app**: Given upon request

## Citation

If you use this codebase in your research, please cite:

```
[Paper citation to be added upon publication]
```

## Contributing

This is an academic research project. For inquiries, please contact the repository owner.

## License

[License to be determined]

## Acknowledgments

- llama.cpp team for mobile LLM inference
- ONNX Runtime team for efficient embeddings
- React Native community
- Perfetto tracing framework
