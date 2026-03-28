# CLAUDE.md

This file provides **technical implementation guidance** for Claude Code (claude.ai/code) when working with code in this repository.

> **For project overview and getting started**: See [README.md](README.md)
> **For dataset schema**: See [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md)
> **For quality evaluation**: See [analysis/quality/README.md](analysis/quality/README.md)

---

## ⚠️ CRITICAL: DO NOT MODIFY MODEL NAMES

**NEVER change model names/IDs in any config file unless EXPLICITLY asked to do so.**

Model names must stay consistent across ALL of these files:
- `src/config/ModelConfig.js` (MODEL_CONFIGS, HF_TO_GGUF, MODEL_FORMATS)
- `src/config/QualityExperimentConfig.js`
- `src/config/PerformanceExperimentConfig.js`
- `src/services/ExperimentConfigService.js` (AVAILABLE_MODELS)
- `src/screens/OnboardingScreen.tsx`

Changing model names causes:
1. Downloaded models to appear as "not downloaded"
2. Experiments to fail silently
3. Hard-to-debug issues that surface much later

**If you think a model name needs changing, ASK THE USER FIRST.**

---

## Project Summary

PocketLit is a React Native mobile application (iOS/Android) for on-device LLM inference with Retrieval-Augmented Generation (RAG). The app enables mobile AI research by running quantized language models entirely offline with integrated RAG, performance monitoring, and performance experiment capabilities.

**Experimental Hardware:**
- **Device:** Samsung Galaxy A35 5G (Model: SM-A356E/DS)
- **SoC:** Samsung Exynos 1380 (5nm process)
- **CPU:** Octa-core (4×2.4 GHz Cortex-A78 + 4×2.0 GHz Cortex-A55)
- **GPU:** Mali-G68 MP5
- **RAM:** 8GB LPDDR4X
- **Storage:** 128GB UFS 2.2
- **Thermal Design:** Passive cooling (no vapor chamber or active cooling)
- **Android Version:** 15 (One UI 7.0)

*All experiments (Cycle 1 pilot + Cycle 2 Latin squares) conducted on this single device. Device-specific thermal/DVFS characteristics may affect generalizability to other Android devices (Snapdragon, MediaTek, Google Tensor SoCs).*

**Repository Organization:**
- `experiment_data/` - All experimental datasets (system-level and quality)
- `analysis/` - Python analysis scripts and outputs (graphs, tables)
- `research_paper/` - LaTeX paper source
- See [README.md](README.md) for complete directory structure

**Key Capabilities:**
- On-device LLM inference using llama.rn with GGUF models
- Native RAG implementation with HNSW vector search (Rust)
- ONNX Runtime embedding generation
- Dual experiment systems (performance + quality evaluation)
- Performance tracking with Perfetto integration
- Token-based RAG retrieval for precise experiments
- System metrics collection (CPU, memory, battery, thermal, DVFS)

## Development Commands

### Build & Run
```bash
# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS (requires CocoaPods setup first)
bundle install                    # First time only
bundle exec pod install          # After native dependency changes
npm run ios
```

### Testing & Quality
```bash
# Run tests
npm test

# Run linter
npm lint
```

### Python Analysis Scripts
```bash
# IMPORTANT: All Python analysis scripts use the 'pocketlit' conda environment
# Activate before running any scripts in analysis/ directory

source /opt/miniconda3/etc/profile.d/conda.sh
conda activate pocketlit

# Run analysis scripts (performance)
python analysis/performance/latin_squares_analysis.py
python analysis/performance/latin_squares_visualizations.py
python analysis/performance/time_series_analysis.py

# Environment includes: pandas, numpy, matplotlib, seaborn, scipy, statsmodels, scikit-learn
```

## Architecture Overview

### Event-Driven System Initialization
The app uses an **event-driven architecture** via EventBus for coordinated startup:

1. **JSI_READY** → Native JSI bridge available
2. **PERFETTO_READY** → Perfetto tracing initialized
3. **RAG_READY** → RAG system loaded (ONNX + HNSW)
4. **RAG_TEST_COMPLETE** → RAG system validated
5. **CPU_BASELINE_READY** → DVFS baselines established
6. **SYSTEM_COLLECTOR_READY** → SystemMetricsCollector online
7. **SYSTEM_FULLY_READY** → All systems operational

See [App.tsx:249-404](App.tsx#L249-L404) for initialization chain implementation.

### Core Services (Event-Driven)

**PerformanceExperimentRunner** ([src/services/PerformanceExperimentRunner.js](src/services/PerformanceExperimentRunner.js))
- Orchestrates complete performance experiment workflow
- Main method: `runPerformanceExperiments()` - handles model loading, RAG prep, inference, export
- Session lifecycle: `startSession()`, `stopSession()`, `exportSession()`
- Collects structured inference data (prefill/decode phases)
- Exports JSON datasets incrementally per RAG config (schema v6.0.0+)
- Tracks system metrics per token/phase via EventBus
- Architecture matches QualityExperimentRunner (clean delegation pattern)
- Listens to: INFERENCE_STARTED, INFERENCE_COMPLETED, PREFILL_COMPLETED, DECODE_COMPLETED, TOKEN_GENERATED, METRICS_COLLECTED
- Publishes: SESSION_STARTED, SESSION_STOPPED, SESSION_EXPORTED

**PerfettoLLMTracer** ([src/services/PerfettoLLMTracer.js](src/services/PerfettoLLMTracer.js))
- Native performance tracing integration
- Publishes INFERENCE_STARTED, PREFILL_COMPLETED, DECODE_COMPLETED events
- Requires JSI_READY before initialization
- Manages prefill/decode phase boundaries

**SystemMetricsCollector** ([src/services/SystemMetricsCollector.js](src/services/SystemMetricsCollector.js))
- Collects system metrics at configurable intervals
- Publishes METRICS_COLLECTED events
- Provides battery, thermal, memory, and DVFS data
- Uses CPUBaselineManager for normalized CPU metrics

**CPUBaselineManager** ([src/services/CPUBaselineManager.js](src/services/CPUBaselineManager.js))
- Establishes idle CPU baselines via warm-up period
- Required before performance sessions start
- Validates system is stable before experiments
- Publishes CPU_BASELINE_READY or CPU_BASELINE_FAILED

**RAGService** ([src/services/RAGService.js](src/services/RAGService.js))
- Coordinates document retrieval pipeline
- Token-based retrieval: `querySimilarDocumentsByTokens(query, targetTokens, maxChunks)`
- Chunk-based retrieval: `querySimilarDocuments(query, topK)`
- ONNX embedding + Rust HNSW search + LRU caching
- Publishes RAG_READY after initialization

**EventBus** ([src/services/EventBus.js](src/services/EventBus.js))
- Central event coordination system
- Subscribe/publish pattern for loose coupling
- Event types defined in [src/types/events.js](src/types/events.js)
- Prevents circular dependencies between services

### RAG Pipeline Architecture

The RAG system uses a **hybrid JavaScript/Native architecture**:

1. **Tokenization** (JS): Local BERT tokenizer or bundled fallback
2. **Embedding** (ONNX): Quantized MiniLM-L6-v2 via ONNX Runtime
3. **Vector Search** (Rust Native): HNSW index with cross-platform bindings
4. **Document Loading** (JS): LRU cache with chunked metadata files
5. **Ranking** (JS): BM25-style relevance scoring

**Cross-Platform Native Bridge:**
- iOS: Objective-C → C headers → Static Rust lib (.a)
- Android: Java → JNI → Native lib (.so) → Static Rust core
- Unified interface via React Native TurboModules

See `diagrams/` directory for architecture diagrams.

### Performance Experiment System

**Token-Based RAG Control:**
The experiment system uses **token-based retrieval** for precise context control:
- Configuration: `contextLengths` in [PerformanceExperimentConfig.js](src/config/PerformanceExperimentConfig.js)
- Each config specifies target token budgets (35, 700, 1200, 2400)
- RAG retrieves documents to fit within budget (actual context varies by document sizes)
- Enables consistent comparison across different RAG intensities
- Note: `contextLength` in exports reflects actual tokens used per inference

**Experiment Workflow (Clean Delegation Pattern):**
1. User triggers experiment from [ModelSelectionPage.tsx](src/components/ModelSelectionPage.tsx)
2. [App.tsx](App.tsx) `startPerformanceExperiments()` creates appContext and delegates to runner
3. [PerformanceExperimentRunner.js](src/services/PerformanceExperimentRunner.js) orchestrates:
   - Validate preconditions
   - Start session
   - For each model × quantization × context × query × repetition:
     - Load model (via appContext.loadModelForExperiment)
     - Prepare RAG context (pre-computed per query)
     - Run inference with cold start guarantee
     - Collect metrics via EventBus (automatic)
     - Export incrementally per RAG config (memory optimization)
   - Stop session
4. Runner returns results to App.tsx for UI display
5. JSON files saved to device Documents folder (organized by model/quantization)

**Architecture Benefits:**
- Matches QualityExperimentRunner delegation pattern
- All experiment logic in runner service (testable, reusable)
- App.tsx only handles UI concerns (~100 lines vs ~500 lines)

**Data Collection Strategy:**
- **Prefill phase**: High-frequency sampling (50ms) to capture power ramp-up
- **Decode phase**: Per-token metrics for generation analysis
- **System metrics**: Battery, thermal, memory, DVFS at each sample
- **Dataset output**: Structured JSON exports

See [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md) for schema details, or [experiment_data/performance/README.md](experiment_data/performance/README.md) for dataset generations and differences.

## Important Patterns & Constraints

### State Management
- **Global context**: LLM context managed in [App.tsx](App.tsx) state
- **Local context**: Experiments use local context variables to avoid race conditions
- **Event-driven**: Services communicate via EventBus, not direct calls
- **Session tracking**: Use PerformanceExperimentRunner, not direct PerfettoLLMTracer access

### Memory Management
- RAG caches persist across experiments (don't clear ONNX model)
- LLM contexts must be released between model switches
- Use `forceMemoryCleanup()` before loading new models
- Document cache: LRU with 8-chunk limit (~40MB)

### Performance Experiments
- **Session types**: 'experiment' (protected) vs 'auto' (auto-killed)
- **Precondition checks**: Always validate before experiments (fast-fail)
- **Context handling**: Use local context consistently within experiments
- **Cleanup strategy**: Light cleanup between experiments, preserve monitoring
- **Export before cleanup**: CRITICAL - export session before any cleanup

### Native Integration
- **JSI initialization**: Wait for `__JSI_READY__` flag before Perfetto
- **HNSW search**: Native Rust via platform-specific bindings
- **ONNX Runtime**: JavaScript bindings, native execution
- **Perfetto tracing**: Native C++ with JS coordination

### Performance Optimizations

#### Hot Path Optimizations
The metrics collection pipeline has been heavily optimized for minimal overhead:

**C++ Layer (perfetto_dvfs_controller.cpp):**
- `getCpuFrequencies()`: Cached core count, pre-allocated vectors, removed all logging (~5-8ms → ~2ms)
- `getDVFSMetrics()`: Removed validation from hot path, direct data return (~8-10ms → ~2ms)
- `getProcessCpuUsage()`: Cached system constants, no validation/logging (~1-2ms → ~0.2ms)
- **Total C++ savings: ~1.5 seconds per experiment (100+ calls)**

**JavaScript Layer:**
- **Flattened EventBus data**: Metrics published as flat objects instead of nested (30-40% less overhead)
- **JSI for battery/thermal**: Direct C++→JNI calls instead of React Native bridge (~10-25ms → ~0.5ms per cycle)
- **Removed validation**: ~227 lines of unused validation code removed from hot path

**Architecture:**
- Data stored flat during collection (fast)
- Re-nested only during JSON export (once per experiment)
- No fallbacks - fail-fast approach per user requirements
- Only process CPU collected (system CPU requires permissions we don't have)

**Expected performance gain: ~2-5 seconds per experiment** with significantly reduced "slow collection" warnings.

### Configuration Files
- **PerformanceExperimentConfig.js**: Performance experiment parameters
- **QualityExperimentConfig.js**: Quality experiment parameters
- **ModelConfig.js**: Model context windows and RAG chunk recommendations
- Model downloads from HuggingFace via `HF_TO_GGUF` mapping

## Experiment Data Organization

**Performance datasets**: See [experiment_data/performance/README.md](experiment_data/performance/README.md) for:
- Latin squares dataset (primary, Cycle 2): 88 sessions, 1,056 inferences, schema v6.1.0
- Legacy raw exports (Cycle 1): schema v5.0.0/v6.0.0, kept for reference
- File organization, naming conventions, and transfer commands

**Quality datasets**: Organized in `experiment_data/quality/` — one file per model (4 files, 144 inferences each, 576 total).

**Combined analysis**: See [analysis/Combined_Recommendations.md](analysis/Combined_Recommendations.md) for unified deployment guidance synthesising both reports.

## Project Structure

```
PocketLit/
├── App.tsx                           # Main app & experiment orchestration
├── src/
│   ├── components/                   # React Native UI components
│   │   ├── ConversationPage.tsx     # Chat interface
│   │   ├── ModelSelectionPage.tsx   # Model picker & experiment trigger
│   │   └── RAGComponents.js         # RAG debug panel
│   ├── services/                     # Core business logic (event-driven)
│   │   ├── EventBus.js              # Central event coordination
│   │   ├── PerformanceExperimentRunner.js # Experiment data collection
│   │   ├── PerfettoLLMTracer.js     # Performance tracing
│   │   ├── SystemMetricsCollector.js # System metrics sampling
│   │   ├── CPUBaselineManager.js    # Baseline establishment
│   │   └── RAGService.js            # RAG pipeline coordination
│   ├── config/
│   │   ├── PerformanceExperimentConfig.js  # Performance experiment settings
│   │   ├── QualityExperimentConfig.js      # Quality experiment settings
│   │   └── ModelConfig.js                  # Model metadata & HF mappings
│   ├── types/
│   │   └── events.js                # EventBus event type definitions
│   └── utils/
│       ├── RAGUtils.js              # RAG helpers (ranking, formatting)
│       ├── DocumentProcessor.js     # Document chunking
│       └── BundledTokenizer.js      # BERT tokenizer
├── scripts/
│   ├── download_corpus.py           # Download & deploy RAG assets from corpus server
│   ├── local_rag/                   # Local RAG experiment tools (dev only)
├── android/                          # Android native code
│   └── app/src/main/java/uk/co/uogs/pocketlit/
│       ├── HNSWModule.java          # Native HNSW bridge
│       └── PerfettoLLMModule.java   # Perfetto native interface
├── ios/                              # iOS native code
│   └── PocketLit/
│       └── AppDelegate.swift        # iOS app initialization
└── diagrams/                         # Architecture diagrams (SVG/EPS)
```

## Working with Performance Experiments

### Adding New Experiment Configurations
1. Edit [src/config/PerformanceExperimentConfig.js](src/config/PerformanceExperimentConfig.js)
2. Modify `contextLengths` array for RAG variations
3. Add queries to `testQueries` for new test cases
4. Adjust `repetitionsPerConfig` for statistical significance

### Modifying Data Collection
1. **Phase metrics**: Edit PerformanceExperimentRunner event handlers
2. **Sampling frequency**: Update SystemMetricsCollector intervals
3. **Export schema**: Update `formatExport()` and increment schema version
4. **Document changes**: Update [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md)

### Debugging Experiments
- Check EventBus events in console (e.g., "📊 Performance experiment tracking...")
- Verify CPU baselines established before session start
- Monitor active/completed inference counts via `getSessionInfo()`
- Review null value incidents via `getNullValueIncidentStats()`

## Native Development

### Rebuilding Native Modules

**HNSW Search (Rust):**
```bash
# Rebuild Rust library for iOS/Android
cd native/hnsw_lib
cargo build --release --target aarch64-apple-ios      # iOS
cargo build --release --target aarch64-linux-android  # Android
```

**Perfetto Integration:**
- Native code in android/ios folders
- Requires Android NDK / Xcode
- Rebuild after changes: `npm run android` or `npm run ios`

### Adding Native Metrics
1. Update PerfettoNativeInterface method signatures
2. Implement in Android: [PerfettoLLMModule.java](android/app/src/main/java/uk/co/uogs/pocketlit/PerfettoLLMModule.java)
3. Implement in iOS: Objective-C bindings (if needed)
4. Expose via [PerfettoLLMTracer.js](src/services/PerfettoLLMTracer.js)
5. Update [SystemMetricsCollector.js](src/services/SystemMetricsCollector.js) to use new metrics

## RAG Knowledge Base

### Corpus Pipeline
The RAG corpus is built by the [corpus-sync-server](https://github.com/bcss-uog/corpus-sync-server) (Modal cloud):
- Scrapes UK financial literacy sources
- Semantic extraction via Gemma 3 12B (self-contained knowledge chunks)
- Embedding: MiniLM-L6-v2 (384-dim) via ONNX
- Index: HNSW (M=16, ef_construction=200, Rust)

### Updating Knowledge Base
1. Update sources and redeploy the corpus-sync-server
2. Run `python scripts/download_corpus.py <BASE_URL>` (downloads and deploys to android/ios/local_rag)
3. Rebuild app to bundle new assets

## Model Management

### Supported Models
- Gemma-3-270m-it
- Qwen2.5-0.5B-Instruct
- LFM2-700M
- Llama-3.2-1B-Instruct
- Gemma-3n-E2B-it
- LFM2.5-1.2B-Instruct

### Quantization Levels
- Q4_K_M: Fastest, lowest quality
- Q5_K_M: Balanced
- Q8_0: Highest quality (used in experiments)

### Adding New Models
1. Add to [ModelConfig.js](src/config/ModelConfig.js) `MODEL_CONFIGS` with context window
2. Add HuggingFace repo to `HF_TO_GGUF` mapping
3. Test with experiment system before production use
   - Note: RAG retrieval is now token-based (see `RETRIEVAL_TO_TOKENS` in QualityMapping.ts)

## Key Implementation Notes

### Why Event-Driven Architecture?
- Prevents circular dependencies (e.g., PerformanceExperimentRunner ↔ PerfettoLLMTracer)
- Enables loose coupling between services
- Simplifies experiment coordination across multiple services
- Allows late initialization (wait for native modules)

### Why Token-Based RAG for Experiments?
- Precise control over context length for fair comparison
- Character-based chunking produces variable token counts
- Experimental rigor requires consistent token budgets
- Enables analysis of prefill scaling with context size

### Why Separate CPU Baseline Manager?
- Normalize CPU metrics against idle baseline
- Detect thermal throttling and unstable system state
- Prevent experiments from starting on loaded system
- Performance experiments require stable initial conditions

### Why Chunked Metadata Files?
- Mobile memory constraints (avoid loading 5000+ docs at once)
- Fast O(1) lookup: `floor(docID/1000)` to find chunk file
- Prefetching: Load initial chunks on startup
- High cache hit rate (85%) with LRU strategy
