# CLAUDE.md

This file provides **technical implementation guidance** for Claude Code (claude.ai/code) when working with code in this repository.

> **For project overview and getting started**: See [README.md](README.md)
> **For dataset schema**: See [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md)
> **For quality evaluation**: See [quality_evaluation/README.md](quality_evaluation/README.md)

## Project Summary

GoLLM is a React Native mobile application (iOS/Android) for on-device LLM inference with Retrieval-Augmented Generation (RAG). The app enables mobile AI research by running quantized language models entirely offline with integrated RAG, performance monitoring, and performance experiment capabilities.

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

### RAG Data Pipeline (Python)
```bash
# Build RAG knowledge base from documents (offline)
cd rag_builder
python embed_docs.py              # Character-based chunking (legacy)
python embed_docs_token_based.py  # Token-based chunking (performance experiments)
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
- Exports JSON datasets with schema v5.0.0 incrementally per RAG config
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

See [system_architecture.md](system_architecture.md) for detailed diagrams.

### Performance Experiment System

**Token-Based RAG Control:**
The experiment system uses **token-based retrieval** for precise context control:
- Configuration: `contextLengths` in [PerformanceExperimentConfig.js](src/config/PerformanceExperimentConfig.js)
- Each config specifies target tokens (100, 700, 1200, 1900)
- RAG retrieves documents to match target token count exactly
- Enables consistent comparison across different RAG intensities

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
- **Dataset output**: Structured JSON with schema v5.0.0

See [DATASET_DOCUMENTATION.md](DATASET_DOCUMENTATION.md) for export schema details.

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

### On-Device Export Paths
Experiments auto-organize exports into subdirectories on the phone:

**Performance:**
```
/data/user/0/com.smartva/files/experiments/performance/<model_name>/<quantization>/
  ├── performance_experiment_<model>_<quant>_no_rag_<timestamp>.json
  ├── performance_experiment_<model>_<quant>_light_rag_<timestamp>.json
  ├── performance_experiment_<model>_<quant>_medium_rag_<timestamp>.json
  └── performance_experiment_<model>_<quant>_heavy_rag_<timestamp>.json
```

**Quality:**
```
/data/user/0/com.smartva/files/experiments/quality/<model_name>/<quantization>/
  └── quality_responses_<model>_<quant>_<timestamp>.json
```

### Desktop Organization (After Transfer)
Manually organize transferred files in repo:

```
experiment_data/
├── performance/
│   ├── raw_exports/           # Direct transfers from phone
│   │   ├── <model>/<quant>/   # Organized by model/quant
│   │   └── ...
│   └── merged/                # Python-merged files (all RAG configs)
└── quality/
    └── quality_responses_*.json  # All quality experiments
```

### Transfer Commands
```bash
# Transfer performance experiments for specific model
adb pull /data/user/0/com.smartva/files/experiments/performance/Qwen2.5-0.5B-Instruct/ \
  ./experiment_data/performance/raw_exports/Qwen2.5-0.5B-Instruct/

# Transfer all quality experiments
adb pull /data/user/0/com.smartva/files/experiments/quality/ \
  ./experiment_data/quality/
```

## Project Structure

```
GoLLM/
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
├── rag_builder/                      # Offline RAG data pipeline (Python)
│   ├── embed_docs.py                # Character-based chunking
│   └── embed_docs_token_based.py    # Token-based chunking
├── android/                          # Android native code
│   └── app/src/main/java/com/smartva/
│       ├── HNSWModule.java          # Native HNSW bridge
│       └── PerfettoLLMModule.java   # Perfetto native interface
├── ios/                              # iOS native code
│   └── GoLLM/
│       └── AppDelegate.swift        # iOS app initialization
└── system_architecture.md            # Detailed architecture docs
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
2. Implement in Android: [PerfettoLLMModule.java](android/app/src/main/java/com/smartva/PerfettoLLMModule.java)
3. Implement in iOS: Objective-C bindings (if needed)
4. Expose via [PerfettoLLMTracer.js](src/services/PerfettoLLMTracer.js)
5. Update [SystemMetricsCollector.js](src/services/SystemMetricsCollector.js) to use new metrics

## RAG Knowledge Base

### Document Processing
- Input: PDFs, Excel, text files in `rag_builder/docs/`
- Chunking: 1000 chars with 200-char overlap (sentence-aware)
- Embedding: MiniLM-L6-v2 (384-dim) via ONNX
- Index: HNSW (M=16, ef_construction=200)
- Output: Chunked metadata + memory-mapped index files

### Deployment
Generated assets are copied to:
- `android/app/src/main/assets/`
- `ios/assets/`

### Updating Knowledge Base
1. Add documents to `rag_builder/docs/`
2. Run `python embed_docs.py` or `embed_docs_token_based.py`
3. Rebuild app to bundle new assets
4. Metadata structure: Chunked files (1000 docs per 5MB file)

## Model Management

### Supported Models
- Llama-3.2-1B-Instruct (recommended)
- Qwen2.5-0.5B-Instruct
- DeepSeek-R1-Distill-Qwen-1.5B
- Phi-3.5/4-mini-instruct-3.8B
- SmolLM2-1.7B-Instruct

### Quantization Levels
- Q4_K_M: Fastest, lowest quality
- Q5_K_M: Balanced
- Q8_0: Highest quality (used in experiments)

### Adding New Models
1. Add to [ModelConfig.js](src/config/ModelConfig.js) `MODEL_CONFIGS`
2. Add HuggingFace repo to `HF_TO_GGUF` mapping
3. Update `getOptimalChunkCount()` for recommended RAG chunks
4. Test with experiment system before production use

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
