# Performance Experiment Refactoring Implementation Plan

**Document Version**: 1.0
**Created**: 2025-11-02
**Status**: Ready for execution
**Estimated Total Time**: 4-5 hours

---

## Executive Summary

**Goal**: Refactor performance experiments to match the clean architecture of quality experiments, and update naming conventions from "academic" to "session".

**Current Problem**:
- App.tsx contains ~500 lines of experiment orchestration logic that should be in PerformanceExperimentRunner
- Architectural inconsistency: Quality experiments use clean delegation, Performance experiments have scattered logic
- Naming inconsistency: Methods use "academic" terminology when "session" is clearer

**Target Solution**:
- Move all experiment logic from App.tsx to PerformanceExperimentRunner
- App.tsx reduced to ~40 lines (match quality experiments pattern)
- Rename "academic" methods to "session" for clarity
- Both experiment types follow identical architectural patterns

---

## Git Worktree Workflow

**IMPORTANT**: This refactor uses a git worktree to isolate work from your main development directory.

### Worktree Setup (COMPLETED)

✅ **The worktree has been created at**: `/Users/bbaa/Documents/GitHub/GoLLM-refactor-perf`
✅ **Branch created**: `refactor/performance-experiment-architecture`
✅ **Your main directory remains untouched** on the `main` branch

### Working in the Worktree

**ALL REFACTORING WORK MUST HAPPEN IN THE WORKTREE DIRECTORY:**

1. **Open Claude Code in the worktree directory**:
   ```bash
   cd /Users/bbaa/Documents/GitHub/GoLLM-refactor-perf
   # Open your IDE here (VS Code, etc.)
   # Open Claude Code from this directory
   ```

2. **Start the refactor**:
   - All file paths are relative to the worktree directory
   - All commands execute in the worktree
   - Your main directory at `/Users/bbaa/Documents/GitHub/GoLLM` stays clean

3. **Verify you're in the right place**:
   ```bash
   pwd  # Should show: /Users/bbaa/Documents/GitHub/GoLLM-refactor-perf
   git branch --show-current  # Should show: refactor/performance-experiment-architecture
   ```

**Worktree Benefits**:
- Main directory stays on `main` branch (can continue other work)
- Easy comparison: `diff` between directories to see all changes
- Isolated testing: Run tests in worktree without affecting main
- Safe rollback: Delete worktree directory if issues arise
- Clean working environment for Claude Code

**Base Branch**: `main` (all schema harmonization work already merged)

### When You're Done

After completing all 6 phases and verifying tests pass:

1. **Verify completion** (see Phase 6 Sign-Off Criteria)
2. **Create Pull Request** (see "Creating the Pull Request" section at end of this document)
3. **Request review** from the user
4. **Remove worktree** after PR is merged (see cleanup instructions at end)

**DO NOT merge to main directly** - Create a PR for review first.

---

## Current Architecture

### App.tsx (~2214 lines total, ~500 lines of experiment logic)
```
startAcademicExperiment() (line ~1270)
  ├── Validation
  ├── runSimplifiedExperiments() (lines 949-1267, ~300 lines)
  │   ├── Model/quantization/context loops
  │   ├── prepareExperimentMessages() (nested, RAG preparation)
  │   ├── runExperimentInference() (lines 872-941, ~70 lines)
  │   ├── Cooldown logic
  │   └── Export per RAG config
  ├── loadModelForExperiment() (lines 840-865)
  └── experimentCleanup() (lines 806-834)
```

### PerformanceExperimentRunner.js (event listener + lifecycle only)
```
startAcademicSession()      [session lifecycle]
stopAcademicSession()       [session lifecycle]
exportAcademicSession()     [export only]
formatAcademicExport()      [format only]
handleInferenceStarted()    [event listener]
handleInferenceCompleted()  [event listener]
```

### QualityExperimentRunner.js (complete delegation - TARGET PATTERN)
```
constructor(appContext)
runQualityExperiments()     [full orchestration]
  ├── Model/quantization loops
  ├── RAG preparation
  ├── runQualityInference()
  └── Export
```

---

## Target Architecture

### App.tsx (simplified to ~1750 lines, ~40 lines of experiment setup)
```typescript
startPerformanceExperiments() {
  // Create appContext
  const appContext = { loadModel, updateProgress, ... };

  // Delegate to runner
  const runner = new PerformanceExperimentRunner(appContext);
  const result = await runner.runPerformanceExperiments();

  // Show results
  Alert.alert('Complete!', result.message);
}
```

### PerformanceExperimentRunner.js (complete orchestration)
```javascript
constructor(appContext)                    [NEW: accept helpers from App]
runPerformanceExperiments()                [NEW: main orchestration]
  ├── validatePreconditions()              [NEW: moved from App]
  ├── startSession()                       [RENAMED: was startAcademicSession]
  ├── runModelExperiments()                [NEW: moved from App]
  │   ├── prepareRAGContext()              [NEW: moved from App]
  │   ├── runInference()                   [NEW: moved from App]
  │   ├── ensureColdStart()                [NEW: moved from App]
  │   └── exportPerRAGConfig()             [NEW: moved from App]
  ├── stopSession()                        [RENAMED: was stopAcademicSession]
  └── Export results

// Renamed methods (no logic changes)
startSession()              [was: startAcademicSession]
stopSession()               [was: stopAcademicSession]
exportSession()             [was: exportAcademicSession]
formatExport()              [was: formatAcademicExport]
resetSession()              [was: resetAcademicTracking]
getCurrentSession()         [was: getCurrentAcademicSession]

// Renamed internal state
this.isSessionActive        [was: this.isAcademicTracking]
this.currentSession         [was: this.currentAcademicSession]
```

---

## Phase 1: Rename Methods and Variables

**Objective**: Update naming from "academic" to "session" throughout the codebase

**Estimated Time**: 30 minutes

### 1.1 Rename Methods in PerformanceExperimentRunner.js

**File**: `src/services/PerformanceExperimentRunner.js`

**Method Renames** (search/replace with whole word matching):
```javascript
// Function names
startAcademicSession       → startSession
stopAcademicSession        → stopSession
exportAcademicSession      → exportSession
formatAcademicExport       → formatExport
resetAcademicTracking      → resetSession
getCurrentAcademicSession  → getCurrentSession
```

**Variable Renames**:
```javascript
// Instance variables (lines 32-39)
this.isAcademicTracking         → this.isSessionActive
this.currentAcademicSession     → this.currentSession

// Local variables throughout file
const session = this.currentAcademicSession  → const session = this.currentSession
if (!this.isAcademicTracking)                → if (!this.isSessionActive)
```

**Comment Updates**:
- Line 2: "Manages hardware metrics collection (power, thermal, latency) for academic research"
  → "Manages hardware metrics collection (power, thermal, latency) for performance experiments"
- Line 3: "Renamed from AcademicSessionManager for clarity"
  → Remove this line (no longer relevant)
- Line 38: "// Academic data collection..."
  → "// Performance experiment data collection..."
- Line 119: "Start an academic tracking session"
  → "Start a performance tracking session"

### 1.2 Update Call Sites in App.tsx

**File**: `App.tsx`

**Search for**: `PerformanceExperimentRunner.startAcademicSession`
- Line ~269 (initialization): Update to `startSession`
- Line ~1292 (experiment start): Update to `startSession`

**Search for**: `PerformanceExperimentRunner.stopAcademicSession`
- Line ~403 (cleanup): Update to `stopSession`

**Search for**: `PerformanceExperimentRunner.exportAcademicSession`
- Line ~1210 (export): Update to `exportSession`

### 1.3 Update Other Files

**File**: `src/services/PerfettoLLMTracer.js`

**Search for**: "academic" (case-insensitive)
- Update any references to academic sessions in comments

**File**: `src/services/SystemMetricsCollector.js`

**Search for**: "academic" (case-insensitive)
- Update any references in comments

### 1.4 Verification

Run these checks:
```bash
# Should find NO matches in src/ (except in comments explaining the rename)
grep -r "academicSession" src/
grep -r "AcademicSession" src/
grep -r "isAcademicTracking" src/

# Should find matches for new names
grep -r "startSession" src/services/PerformanceExperimentRunner.js
grep -r "isSessionActive" src/services/PerformanceExperimentRunner.js
```

**Success Criteria**:
- ✅ No remaining "academicSession" references in code
- ✅ All methods renamed to "session" pattern
- ✅ App.tsx still compiles (no broken references)
- ✅ Comments updated to reflect new naming

---

## Phase 2: Add appContext Pattern

**Objective**: Enable PerformanceExperimentRunner to call App.tsx helper functions

**Estimated Time**: 20 minutes

### 2.1 Update Constructor

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: Line ~25 (constructor)

**Replace**:
```javascript
class PerformanceExperimentRunner {
  constructor() {
    console.log('📊 Initializing PerformanceExperimentRunner');

    // Session state
    this.isSessionActive = false;
```

**With**:
```javascript
class PerformanceExperimentRunner {
  constructor(appContext = null) {
    console.log('📊 Initializing PerformanceExperimentRunner');

    // App context for calling helpers (optional for backward compatibility)
    this.appContext = appContext;

    // Validate appContext if provided
    if (appContext) {
      this.validateAppContext();
    }

    // Session state
    this.isSessionActive = false;
```

### 2.2 Add Validation Method

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: After constructor (line ~50)

**Add**:
```javascript
  /**
   * Validate that appContext provides required methods
   * @private
   */
  validateAppContext() {
    const required = [
      'loadModel',
      'loadModelForExperiment',
      'updateProgress',
      'checkCancelled',
      'getCooldownTime',
      'getCollectionFrequency'
    ];

    for (const method of required) {
      if (!this.appContext[method]) {
        throw new Error(`appContext must provide '${method}' method`);
      }
      if (typeof this.appContext[method] !== 'function') {
        throw new Error(`appContext.${method} must be a function`);
      }
    }

    // Optional: downloadedModels array
    if (this.appContext.downloadedModels && !Array.isArray(this.appContext.downloadedModels)) {
      throw new Error('appContext.downloadedModels must be an array');
    }
  }
```

### 2.3 Document appContext Interface

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: Top of file (after imports, before class)

**Add**:
```javascript
/**
 * AppContext Interface
 *
 * The runner expects an appContext object with these methods:
 *
 * @typedef {Object} PerformanceAppContext
 * @property {Function} loadModel - (modelName: string, silent: boolean) => Promise<{success, context, error}>
 * @property {Function} loadModelForExperiment - (modelFile: string) => Promise<{success, context, modelFile}>
 * @property {Function} updateProgress - (progress: ProgressData) => void
 * @property {Function} checkCancelled - () => boolean
 * @property {Function} getCooldownTime - (contextConfig, modelName) => number
 * @property {Function} getCollectionFrequency - (contextConfig, modelName) => number
 * @property {Array<string>} [downloadedModels] - Optional array of downloaded model filenames
 */
```

### 2.4 Update Singleton Instance Creation

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: Bottom of file (singleton export)

**No changes needed** - singleton remains for backward compatibility, appContext passed when calling methods

### 2.5 Verification

**Test that existing code still works**:
```javascript
// Old pattern (without appContext) should still work
PerformanceExperimentRunner.startSession('test_123');
PerformanceExperimentRunner.stopSession();

// New pattern (with appContext) should validate
const runner = new PerformanceExperimentRunner({
  loadModel: () => {},
  // ... missing required methods
}); // Should throw error
```

**Success Criteria**:
- ✅ Constructor accepts optional appContext parameter
- ✅ validateAppContext() checks for required methods
- ✅ Interface documented at top of file
- ✅ Existing code (without appContext) still works

---

## Phase 3: Move Experiment Logic to Runner

**Objective**: Move ~500 lines of orchestration logic from App.tsx to PerformanceExperimentRunner.js

**Estimated Time**: 2 hours

### 3.1 Create Main Orchestration Method

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: After validateAppContext() method (line ~75)

**Add**:
```javascript
  /**
   * Run complete performance experiment workflow
   *
   * Orchestrates all experiments: model loading, RAG preparation, inference execution, export
   * Matches the architecture of QualityExperimentRunner.runQualityExperiments()
   *
   * @param {Object} config - Experiment configuration (defaults to PERFORMANCE_EXPERIMENT_CONFIG)
   * @returns {Promise<{success: boolean, completedCount: number, exportedFiles: string[], error?: string}>}
   */
  async runPerformanceExperiments(config = PERFORMANCE_EXPERIMENT_CONFIG) {
    console.log('\n🔬 Starting performance experiment workflow...\n');

    if (!this.appContext) {
      throw new Error('runPerformanceExperiments requires appContext. Use: new PerformanceExperimentRunner(appContext)');
    }

    try {
      // 1. Validate preconditions
      console.log('1️⃣ Validating experiment preconditions...');
      const validation = this.validatePreconditions(config);
      if (!validation.valid) {
        return {
          success: false,
          error: `Validation failed:\n${validation.issues.join('\n')}`,
          completedCount: 0,
          exportedFiles: []
        };
      }
      console.log('   ✅ All preconditions met');

      // 2. Start session
      console.log('\n2️⃣ Starting performance tracking session...');
      const sessionId = `performance_experiment_${Date.now()}`;
      await this.startSession(sessionId, 'experiment');
      console.log(`   ✅ Session started: ${sessionId}`);

      // 3. Run all experiments
      console.log('\n3️⃣ Running experiments...\n');
      const results = {
        experiments: [],
        exportedFiles: [],
        completedCount: 0,
        totalCount: this.calculateTotalExperiments(config)
      };

      console.log(`   📊 Total experiments to run: ${results.totalCount}\n`);

      // Iterate through models and quantization levels
      for (const model of config.models) {
        for (const quantLevel of config.quantizationLevels) {
          const modelFile = `${model}-${quantLevel}`;

          // Check if model is available
          if (!this.isModelAvailable(modelFile)) {
            console.warn(`   ⚠️ Model ${modelFile} not available, skipping...`);
            const skipped = config.contextLengths.length *
                           config.testQueries.length *
                           config.repetitionsPerConfig;
            results.completedCount += skipped;
            continue;
          }

          console.log(`\n   🔄 Processing model: ${modelFile}`);

          // Run experiments for this model
          try {
            const modelResults = await this.runModelExperiments(
              model,
              quantLevel,
              config,
              results.completedCount,
              results.totalCount
            );

            results.experiments.push(...modelResults.experiments);
            results.exportedFiles.push(...modelResults.exportedFiles);
            results.completedCount = modelResults.completedCount;

            console.log(`   ✅ Completed ${model}-${quantLevel}: ${modelResults.exportedFiles.length} files exported`);

          } catch (error) {
            console.error(`   ❌ Model ${modelFile} failed:`, error.message);
            // Continue with next model instead of failing entire experiment
          }
        }
      }

      // 4. Stop session and cleanup
      console.log('\n4️⃣ Finalizing session...');
      await this.stopSession('completed');
      console.log('   ✅ Session stopped');

      console.log('\n🎉 Performance experiments complete!');
      console.log(`   📊 Completed: ${results.completedCount}/${results.totalCount} experiments`);
      console.log(`   📁 Exported: ${results.exportedFiles.length} files`);

      return {
        success: true,
        completedCount: results.completedCount,
        totalCount: results.totalCount,
        exportedFiles: results.exportedFiles,
        experiments: results.experiments
      };

    } catch (error) {
      console.error('\n❌ Performance experiments failed:', error);

      // Attempt cleanup
      try {
        await this.stopSession('failed');
      } catch (stopError) {
        console.error('Failed to stop session during error cleanup:', stopError);
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        completedCount: 0,
        exportedFiles: []
      };
    }
  }
```

### 3.2 Add runModelExperiments Method

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: After runPerformanceExperiments() method

**Source**: Move from App.tsx lines 949-1267 (runSimplifiedExperiments)

**Add**:
```javascript
  /**
   * Run experiments for a single model/quantization combination
   *
   * Moved from App.tsx runSimplifiedExperiments()
   * Iterates through context configs, queries, and repetitions
   *
   * @private
   */
  async runModelExperiments(model, quantLevel, config, startingCount, totalCount) {
    const experiments = [];
    let completedCount = startingCount;
    const modelFile = `${model}-${quantLevel}`;
    const exportedFiles = [];
    const sessionTimestamp = Date.now();

    // Load model using appContext helper
    console.log(`      Loading model: ${modelFile}`);
    const loadResult = await this.appContext.loadModelForExperiment(modelFile);
    if (!loadResult.success) {
      throw new Error(`Model load failed: ${modelFile} - ${loadResult.error}`);
    }

    let localContext = loadResult.context;
    console.log(`      ✅ Model loaded successfully`);

    try {
      // Iterate through RAG configurations (context lengths)
      for (const contextConfig of config.contextLengths) {
        console.log(`\n      📋 RAG Config: ${contextConfig.label} (${contextConfig.tokens} tokens)`);

        // Iterate through test queries
        for (const testQuery of config.testQueries) {
          console.log(`         Query: ${testQuery.id}`);

          // PRE-COMPUTE RAG once per (context, query) combination
          // This is critical for consistent measurements across repetitions
          const preparedData = await this.prepareRAGContext(
            localContext,
            contextConfig,
            testQuery,
            model
          );

          // Run repetitions with the SAME prepared RAG data
          for (let rep = 1; rep <= config.repetitionsPerConfig; rep++) {

            // Check if user cancelled
            if (this.appContext.checkCancelled()) {
              throw new Error('Experiment cancelled by user');
            }

            // Generate experiment ID
            const experimentId = this.generateExperimentId(
              model,
              quantLevel,
              contextConfig,
              testQuery.id,
              rep
            );

            completedCount++;

            // Update progress via appContext
            this.appContext.updateProgress({
              current: completedCount,
              total: totalCount,
              percentage: Math.round((completedCount / totalCount) * 100),
              currentModel: model,
              currentConfig: `${quantLevel} | ${contextConfig.label}`,
              currentQuery: testQuery.query.substring(0, 30) + '...',
              currentRepetition: rep
            });

            console.log(`            Rep ${rep}/${config.repetitionsPerConfig}: ${experimentId}`);

            // Ensure cold start (critical for valid measurements)
            if (config.clearKVCacheBetweenReps) {
              localContext = await this.ensureColdStart(
                localContext,
                modelFile,
                contextConfig,
                model
              );
            }

            // Run single inference
            try {
              const result = await this.runInference(
                localContext,
                preparedData,
                experimentId,
                model,
                contextConfig
              );

              experiments.push({
                experimentId,
                model,
                quantLevel,
                contextConfig: contextConfig.label,
                query: testQuery.id,
                repetition: rep,
                timestamp: Date.now(),
                success: true,
                result
              });

              console.log(`            ✅ Completed in ${result?.totalDuration || 'N/A'}ms`);

            } catch (error) {
              console.error(`            ❌ Inference failed:`, error.message);
              // Log failure but continue with next repetition
              experiments.push({
                experimentId,
                model,
                quantLevel,
                contextConfig: contextConfig.label,
                query: testQuery.id,
                repetition: rep,
                timestamp: Date.now(),
                success: false,
                error: error.message
              });
            }
          }
        }

        // Export after each RAG config (memory optimization)
        console.log(`\n      💾 Exporting ${contextConfig.label} results...`);
        try {
          const exportResult = await this.exportPerRAGConfig(
            modelFile,
            contextConfig,
            sessionTimestamp
          );
          exportedFiles.push(exportResult.filename);
          console.log(`      ✅ Exported: ${exportResult.filename}`);
        } catch (error) {
          console.error(`      ❌ Export failed:`, error.message);
        }
      }

    } finally {
      // Cleanup: release model context
      if (localContext) {
        try {
          console.log(`\n      🧹 Releasing model context...`);
          await localContext.release();
        } catch (error) {
          console.error('      ⚠️ Failed to release context:', error);
        }
      }
    }

    return {
      experiments,
      exportedFiles,
      completedCount
    };
  }
```

### 3.3 Add Helper Methods

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: After runModelExperiments() method

**Add all helper methods**:

```javascript
  /**
   * Prepare RAG context for a query (pre-compute once per query)
   *
   * Moved from App.tsx prepareExperimentMessages() (nested in runSimplifiedExperiments)
   *
   * @private
   */
  async prepareRAGContext(localContext, contextConfig, testQuery, model) {
    const systemPrompt = "You are a helpful financial assistant. Provide concise responses.";
    let userPrompt = testQuery.query;
    let ragDocuments = [];

    // Retrieve RAG documents if needed
    if (contextConfig.ragChunks > 0) {
      console.log(`            📚 Retrieving ${contextConfig.ragChunks} RAG chunks...`);

      try {
        const ragResult = await RAGService.querySimilarDocuments(
          testQuery.query,
          contextConfig.ragChunks,
          null // No stats update needed
        );

        if (ragResult && ragResult.documents && ragResult.documents.length > 0) {
          ragDocuments = ragResult.documents.slice(0, contextConfig.ragChunks);

          // Format documents for LLM
          const ragContext = ragDocuments
            .map((doc, i) => `[Document ${i+1}]\n${doc.text || doc.content || ''}`)
            .join('\n\n');

          // Augment user prompt with RAG context
          userPrompt = `Context information:\n${ragContext}\n\nQuestion: ${testQuery.query}\n\nPlease provide a comprehensive answer based on the context provided.`;

          console.log(`            ✅ Retrieved ${ragDocuments.length} documents`);
        } else {
          console.warn(`            ⚠️ RAG retrieval returned no documents`);
        }
      } catch (error) {
        console.error(`            ❌ RAG retrieval failed:`, error.message);
        // Continue without RAG
      }
    }

    // Build final messages
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    // Get token count for this prompt
    let prefillTokenCount = 0;
    try {
      const formattedChat = await localContext.getFormattedChat(messages);
      const tokens = await localContext.tokenize(formattedChat.prompt);
      prefillTokenCount = tokens.tokens.length;
    } catch (error) {
      console.warn(`            ⚠️ Token counting failed:`, error.message);
    }

    return {
      messages,
      ragDocuments,
      prefillTokenCount,
      systemPrompt,
      userPrompt
    };
  }

  /**
   * Run a single inference
   *
   * Moved from App.tsx runExperimentInference() (lines 872-941)
   *
   * @private
   */
  async runInference(localContext, preparedData, experimentId, model, contextConfig) {
    const startTime = Date.now();

    // Get collection frequency for this model/context
    const collectionFrequency = this.appContext.getCollectionFrequency(contextConfig, model);

    // Notify PerfettoLLMTracer of inference start
    PerfettoLLMTracer.notifyInferenceStarted({
      inferenceId: experimentId,
      modelName: model,
      contextLength: preparedData.prefillTokenCount,
      promptQuery: preparedData.messages,
      timestamp: startTime,
      metricsCollectionFrequency: collectionFrequency
    });

    // Run inference
    const completion = await localContext.completion({
      messages: preparedData.messages,
      max_tokens: PERFORMANCE_EXPERIMENT_CONFIG.maxTokensPerInference,
    });

    const endTime = Date.now();
    const totalDuration = endTime - startTime;

    // Get token count
    let tokenCount = 0;
    try {
      const tokens = await localContext.tokenize(completion.text);
      tokenCount = tokens.tokens.length;
    } catch (error) {
      console.warn('Token counting failed:', error);
    }

    // Notify PerfettoLLMTracer of completion
    PerfettoLLMTracer.notifyInferenceCompleted({
      inferenceId: experimentId,
      response: completion.text,
      timestamp: endTime
    });

    return {
      experimentId,
      model,
      response: completion.text,
      totalDuration,
      tokenCount,
      startTime,
      endTime
    };
  }

  /**
   * Ensure cold start by reloading model and applying cooldown
   *
   * Moved from App.tsx lines 1139-1166
   * Critical for valid performance measurements
   *
   * @private
   */
  async ensureColdStart(localContext, modelFile, contextConfig, model) {
    console.log('               🧹 Ensuring cold start...');

    // 1. Release current context
    try {
      await localContext.release();
    } catch (error) {
      console.warn('               ⚠️ Context release failed:', error.message);
    }

    // 2. Reload model
    const reloadResult = await this.appContext.loadModelForExperiment(modelFile);
    if (!reloadResult.success) {
      throw new Error(`Failed to reload model for cold start: ${reloadResult.error}`);
    }
    localContext = reloadResult.context;

    // 3. Apply cooldown to let device stabilize
    const cooldownTime = this.appContext.getCooldownTime(contextConfig, model);
    if (cooldownTime > 0) {
      console.log(`               ⏱️ Cooling down for ${Math.round(cooldownTime/1000)}s...`);
      await new Promise(resolve => setTimeout(resolve, cooldownTime));
    }

    console.log('               ✅ Cold start ready');
    return localContext;
  }

  /**
   * Export results for a single RAG configuration
   *
   * Moved from App.tsx lines 1210-1243
   * Memory optimization: export incrementally instead of holding all data
   *
   * @private
   */
  async exportPerRAGConfig(modelFile, contextConfig, sessionTimestamp) {
    console.log(`         💾 Exporting ${contextConfig.label}...`);

    // Clear EventBus history to reduce memory pressure
    EventBus.clearHistory(EventTypes.METRICS_COLLECTED);
    EventBus.clearHistory(EventTypes.INFERENCE_STARTED);
    EventBus.clearHistory(EventTypes.INFERENCE_COMPLETED);
    EventBus.clearHistory(EventTypes.PREFILL_COMPLETED);
    EventBus.clearHistory(EventTypes.DECODE_COMPLETED);
    EventBus.clearHistory(EventTypes.TOKEN_GENERATED);

    // Export with keepSessionActive=true (session continues for next RAG config)
    const suffix = `${modelFile}_${contextConfig.label}_${sessionTimestamp}`;
    const exportResult = await this.exportSession(suffix, true);

    // Clear completed inferences after export (memory optimization)
    await this.clearSessionData();

    // Brief cooldown before next RAG config
    await new Promise(resolve => setTimeout(resolve, 5000));

    return {
      filename: exportResult.filename,
      filepath: exportResult.filepath
    };
  }

  /**
   * Clear session data while keeping session active
   * Used between RAG config exports to reduce memory usage
   *
   * @private
   */
  async clearSessionData() {
    console.log('         🗑️ Clearing session data (keeping session active)...');

    // Clear completed inferences (already exported)
    this.completedInferences = [];

    // Clear current session's inference array (already exported)
    if (this.currentSession) {
      this.currentSession.inferences = [];
    }

    // Clear active inferences map
    this.activeInferences.clear();

    console.log('         ✅ Session data cleared');
  }

  /**
   * Check if a model is available for experiments
   *
   * @private
   */
  isModelAvailable(modelFile) {
    if (this.appContext.downloadedModels) {
      return this.appContext.downloadedModels.includes(modelFile);
    }
    // If downloadedModels not provided, assume available
    return true;
  }

  /**
   * Calculate total number of experiments that will be run
   *
   * @private
   */
  calculateTotalExperiments(config) {
    return config.models.length *
           config.quantizationLevels.length *
           config.contextLengths.length *
           config.testQueries.length *
           config.repetitionsPerConfig;
  }

  /**
   * Generate unique experiment ID
   *
   * Format: exp_{timestamp}_{model}_{quant}_{rag}_{query}_{rep}
   * Example: exp_1761940116397_Llama_Q8_0_no_rag_technical_explanation_1
   *
   * @private
   */
  generateExperimentId(model, quantLevel, contextConfig, queryId, repetition) {
    const timestamp = Date.now();
    const modelShort = model.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
    const quantShort = quantLevel.replace('.gguf', '').replace(/[^a-zA-Z0-9]/g, '_');
    const ragLabel = contextConfig.label;

    return `exp_${timestamp}_${modelShort}_${quantShort}_${ragLabel}_${queryId}_${repetition}`;
  }

  /**
   * Validate experiment preconditions
   *
   * Moved from App.tsx verifyExperimentPreconditions()
   *
   * @private
   */
  validatePreconditions(config) {
    const issues = [];

    // Check configuration
    if (!config.models || config.models.length === 0) {
      issues.push('No models configured');
    }
    if (!config.quantizationLevels || config.quantizationLevels.length === 0) {
      issues.push('No quantization levels configured');
    }
    if (!config.contextLengths || config.contextLengths.length === 0) {
      issues.push('No context lengths configured');
    }
    if (!config.testQueries || config.testQueries.length === 0) {
      issues.push('No test queries configured');
    }
    if (!config.repetitionsPerConfig || config.repetitionsPerConfig < 1) {
      issues.push('Invalid repetitions configuration');
    }

    // Check system readiness
    if (!CPUBaselineManager.isReady()) {
      issues.push('CPU baselines not established. Run baseline measurement first.');
    }

    // Check RAG system
    if (!RAGService.isInitialized()) {
      issues.push('RAG system not initialized');
    }

    // Check if any models are available
    if (this.appContext.downloadedModels && this.appContext.downloadedModels.length === 0) {
      issues.push('No models downloaded');
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }
```

### 3.4 Add Required Imports

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: Top of file (after existing imports)

**Add** (if not already present):
```javascript
import RAGService from './RAGService';
import CPUBaselineManager from './CPUBaselineManager';
import PerfettoLLMTracer from './PerfettoLLMTracer';
```

### 3.5 Verification After Phase 3

**Test the new methods**:
```javascript
// Create test appContext
const testContext = {
  loadModel: async (name, silent) => ({ success: true, context: mockContext }),
  loadModelForExperiment: async (file) => ({ success: true, context: mockContext }),
  updateProgress: (p) => console.log('Progress:', p),
  checkCancelled: () => false,
  getCooldownTime: () => 0,
  getCollectionFrequency: () => 100,
  downloadedModels: ['Llama-3.2-1B-Instruct-Q8_0.gguf']
};

// Test runner creation
const runner = new PerformanceExperimentRunner(testContext);

// Test validation
const validation = runner.validatePreconditions(PERFORMANCE_EXPERIMENT_CONFIG);
console.log('Validation:', validation);

// Test helper methods
const experimentId = runner.generateExperimentId('Llama', 'Q8_0', {label: 'no_rag'}, 'test', 1);
console.log('Generated ID:', experimentId);

const totalExperiments = runner.calculateTotalExperiments(PERFORMANCE_EXPERIMENT_CONFIG);
console.log('Total experiments:', totalExperiments);
```

**Success Criteria**:
- ✅ All new methods added to PerformanceExperimentRunner.js
- ✅ No compilation errors
- ✅ validatePreconditions() works
- ✅ Helper methods (generateExperimentId, calculateTotalExperiments) work
- ✅ Required imports added

**DO NOT proceed to Phase 4 until Phase 3 is verified**

---

## Phase 4: Simplify App.tsx

**Objective**: Replace ~500 lines of experiment logic with ~40 lines of clean delegation

**Estimated Time**: 30 minutes

### 4.1 Create New startPerformanceExperiments Function

**File**: `App.tsx`

**Location**: Replace existing `startAcademicExperiment` function (line ~1270)

**Replace entire function with**:
```typescript
  const startPerformanceExperiments = async () => {
    console.log('\n🔬 Starting performance experiments...\n');

    // Quick validation
    const validation = validateExperimentConfig();
    if (!validation.valid) {
      Alert.alert(
        'Configuration Error',
        validation.issues.join('\n'),
        [{ text: 'OK' }]
      );
      return;
    }

    // Set UI state
    setIsExperimentRunning(true);
    setExperimentCancelled(false);
    setExperimentProgress({
      current: 0,
      total: 0,
      percentage: 0,
      currentModel: 'Initializing...',
      currentConfig: '',
      currentQuery: ''
    });
    activateKeepAwake();

    try {
      // Create app context with helper functions
      const appContext = {
        // Model loading
        loadModel: loadModel,
        loadModelForExperiment: async (modelFile: string) => {
          const result = await loadModel(modelFile, true); // silent=true
          return {
            success: result.success,
            context: result.context || context,
            modelFile,
            error: result.error
          };
        },

        // Progress tracking
        updateProgress: (progress: any) => {
          setExperimentProgress(progress);
        },

        // Cancellation check
        checkCancelled: () => experimentCancelled,

        // Configuration helpers
        getCooldownTime: (contextConfig: any, modelName: string) => {
          return getCooldownTime(contextConfig, modelName);
        },
        getCollectionFrequency: (contextConfig: any, modelName: string) => {
          return getCollectionFrequency(contextConfig, modelName);
        },

        // Model availability
        downloadedModels: downloadedModels
      };

      // Create runner and delegate everything
      const runner = new PerformanceExperimentRunner(appContext);
      const result = await runner.runPerformanceExperiments();

      // Show results
      if (result.success) {
        Alert.alert(
          '🎓 Performance Experiments Complete!',
          `Completed: ${result.completedCount}/${result.totalCount} experiments\n` +
          `Exported: ${result.exportedFiles.length} files\n\n` +
          `Location: Documents/experiments/performance/\n\n` +
          `Files:\n${result.exportedFiles.slice(0, 3).join('\n')}` +
          (result.exportedFiles.length > 3 ? `\n... and ${result.exportedFiles.length - 3} more` : ''),
          [{ text: 'OK' }]
        );
      } else {
        throw new Error(result.error || 'Unknown error occurred');
      }

    } catch (error) {
      console.error('\n❌ Performance experiments failed:', error);
      Alert.alert(
        'Experiment Failed',
        `Error: ${error instanceof Error ? error.message : String(error)}\n\n` +
        `Check console for details.`,
        [{ text: 'OK' }]
      );
    } finally {
      // Cleanup UI state
      setIsExperimentRunning(false);
      setExperimentProgress(null);
      deactivateKeepAwake();
    }
  };
```

### 4.2 Update Function Name References

**File**: `App.tsx`

**Search for**: `startAcademicExperiment`

**Replace with**: `startPerformanceExperiments`

**Locations**:
- Button onPress handler (ModelSelectionPage or wherever experiment button is)
- Any other references to the old function name

### 4.3 Delete Obsolete Functions

**File**: `App.tsx`

**Delete these entire functions** (verify they're not used elsewhere first):

1. **runSimplifiedExperiments** (lines ~949-1267, ~300 lines)
   ```typescript
   const runSimplifiedExperiments = async (...) => {
     // ... 300 lines ...
   };
   ```

2. **runExperimentInference** (lines ~872-941, ~70 lines)
   ```typescript
   const runExperimentInference = async (...) => {
     // ... 70 lines ...
   };
   ```

3. **experimentCleanup** (lines ~806-834, ~30 lines)
   ```typescript
   const experimentCleanup = async (...) => {
     // ... 30 lines ...
   };
   ```

4. **loadModelForExperiment** (lines ~840-865, ~30 lines) - now in appContext
   ```typescript
   const loadModelForExperiment = async (...) => {
     // ... 30 lines ...
   };
   ```

**KEEP these functions** (used elsewhere):
- ✅ `loadModel` - used for regular model loading
- ✅ `forceMemoryCleanup` - used in loadModel
- ✅ `handleBackToModelSelection` - UI handler
- ✅ `validateExperimentConfig` - still used for quick validation
- ✅ `getCooldownTime` - passed to appContext
- ✅ `getCollectionFrequency` - passed to appContext

### 4.4 Update Comments

**File**: `App.tsx`

**Update section comments**:
- Remove "Simplified Experiment Flow" section comment (line ~945)
- Update "Performance Experiments" section comment to reflect new simplified approach

### 4.5 Verification After Phase 4

**Check line count**:
```bash
# Before refactor: ~2214 lines
# After refactor: should be ~1750 lines (reduction of ~460 lines)
wc -l App.tsx
```

**Check for references to deleted functions**:
```bash
grep -n "runSimplifiedExperiments" App.tsx  # Should find 0
grep -n "runExperimentInference" App.tsx    # Should find 0
grep -n "experimentCleanup" App.tsx         # Should find 0
```

**Test compilation**:
```bash
npm run build  # or tsc --noEmit
```

**Success Criteria**:
- ✅ App.tsx reduced by ~460 lines
- ✅ No references to deleted functions
- ✅ startPerformanceExperiments is ~40 lines
- ✅ Code compiles without errors

---

## Phase 5: Update Documentation

**Objective**: Update documentation to reflect new architecture

**Estimated Time**: 20 minutes

### 5.1 Update CLAUDE.md

**File**: `CLAUDE.md`

**Location**: Line ~45 (PerformanceExperimentRunner section)

**Replace**:
```markdown
**PerformanceExperimentRunner** ([src/services/PerformanceExperimentRunner.js](src/services/PerformanceExperimentRunner.js))
- Manages performance experiment lifecycle via EventBus
- Collects structured inference data (prefill/decode phases)
- Exports JSON datasets with schema v5.0.0
- Tracks system metrics per token/phase
- Listens to: INFERENCE_STARTED, INFERENCE_COMPLETED, PREFILL_COMPLETED, DECODE_COMPLETED, TOKEN_GENERATED, METRICS_COLLECTED
- Publishes: SESSION_STARTED, SESSION_STOPPED, SESSION_EXPORTED
```

**With**:
```markdown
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
```

### 5.2 Update Architecture Section

**File**: `CLAUDE.md`

**Location**: Line ~94 (Academic Experiment System)

**Replace**:
```markdown
### Academic Experiment System

**Token-Based RAG Control:**
...

**Experiment Workflow:**
1. User triggers experiment from [ModelSelectionPage.tsx](src/components/ModelSelectionPage.tsx)
2. [App.tsx](App.tsx) `startAcademicExperiment()` coordinates execution
3. For each model × quantization × context × query × repetition:
   - Validate preconditions (`verifyExperimentPreconditions`)
   - Load model silently (`loadModelForExperiment`)
   - Run inference with RAG (`runExperimentInference`)
   - Collect metrics via EventBus (automatic)
   - Cleanup between experiments (`experimentCleanup`)
4. Export results via PerformanceExperimentRunner
5. Save JSON to device Documents folder
```

**With**:
```markdown
### Performance Experiment System

**Token-Based RAG Control:**
...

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
- App.tsx only handles UI concerns (~40 lines vs ~500 lines)
```

### 5.3 Update File Comments

**File**: `src/services/PerformanceExperimentRunner.js`

**Location**: Top of file (lines 1-5)

**Replace**:
```javascript
// src/services/PerformanceExperimentRunner.js
// Performance Experiment Runner
//
// Manages hardware metrics collection (power, thermal, latency) for academic research
// Renamed from AcademicSessionManager for clarity (vs QualityExperimentRunner)
```

**With**:
```javascript
// src/services/PerformanceExperimentRunner.js
// Performance Experiment Orchestration Service
//
// Orchestrates complete performance experiment workflows including:
// - Model loading and RAG preparation
// - Inference execution with cold start guarantees
// - Hardware metrics collection (power, thermal, CPU/GPU frequency, latency)
// - Event-driven data collection via EventBus
// - Incremental export for memory optimization
//
// Architecture: Clean delegation pattern (matches QualityExperimentRunner)
// Usage: Pass appContext to constructor, call runPerformanceExperiments()
```

### 5.4 Add JSDoc to Main Methods

**File**: `src/services/PerformanceExperimentRunner.js`

Ensure these methods have proper JSDoc (should be added in Phase 3):
- `runPerformanceExperiments()` ✅
- `runModelExperiments()` ✅
- `prepareRAGContext()` ✅
- `runInference()` ✅
- `ensureColdStart()` ✅
- `exportPerRAGConfig()` ✅

### 5.5 Verification

**Check documentation**:
```bash
# CLAUDE.md should reference new architecture
grep -n "runPerformanceExperiments" CLAUDE.md  # Should find reference

# File should have updated header comment
head -20 src/services/PerformanceExperimentRunner.js
```

**Success Criteria**:
- ✅ CLAUDE.md updated with new workflow
- ✅ File header comments updated
- ✅ JSDoc added to all public methods
- ✅ Architecture benefits documented

---

## Phase 6: Testing & Validation

**Objective**: Verify refactored code works correctly

**Estimated Time**: 1 hour

### 6.1 Unit Testing (Manual)

**Test 1: Runner instantiation**
```javascript
// In App.tsx or test file
const testContext = {
  loadModel: async () => ({ success: true, context: {} }),
  loadModelForExperiment: async () => ({ success: true, context: {} }),
  updateProgress: () => {},
  checkCancelled: () => false,
  getCooldownTime: () => 0,
  getCollectionFrequency: () => 100,
  downloadedModels: []
};

const runner = new PerformanceExperimentRunner(testContext);
console.log('✅ Runner created successfully');
```

**Test 2: Validation**
```javascript
const validation = runner.validatePreconditions(PERFORMANCE_EXPERIMENT_CONFIG);
console.log('Validation result:', validation);
// Expected: { valid: true/false, issues: [...] }
```

**Test 3: Helper methods**
```javascript
const total = runner.calculateTotalExperiments(PERFORMANCE_EXPERIMENT_CONFIG);
console.log('Total experiments:', total);
// Expected: Number > 0

const id = runner.generateExperimentId('Llama', 'Q8_0', {label: 'no_rag'}, 'test', 1);
console.log('Generated ID:', id);
// Expected: exp_<timestamp>_Llama_Q8_0_no_rag_test_1
```

### 6.2 Integration Testing

**Test 4: Run full experiment (minimal config)**

Create minimal test config:
```javascript
// In App.tsx or test file
const TEST_CONFIG = {
  models: ['Llama-3.2-1B-Instruct'],
  quantizationLevels: ['Q8_0.gguf'],
  contextLengths: [
    { label: 'no_rag', tokens: 0, ragChunks: 0 }
  ],
  testQueries: [
    { id: 'test', query: 'What is AI?', category: 'test' }
  ],
  repetitionsPerConfig: 1,
  maxTokensPerInference: 10,
  cooldownStrategy: 'none',
  clearKVCacheBetweenReps: false
};

// Run test
const result = await runner.runPerformanceExperiments(TEST_CONFIG);
console.log('Test result:', result);
// Expected: { success: true, completedCount: 1, exportedFiles: [...] }
```

**Test 5: Verify export format**
```bash
# Check that exported file has correct schema
ls -la ~/Documents/experiments/performance/
cat ~/Documents/experiments/performance/Llama-3.2-1B-Instruct/Q8_0/performance_experiment_*.json | head -50
```

Expected structure:
```json
{
  "metadata": {
    "experimentType": "performance_evaluation",
    "schemaVersion": "5.0.0",
    "sessionId": "performance_experiment_...",
    ...
  },
  "inferences": [
    {
      "experimentId": "exp_...",
      "model": "Llama-3.2-1B-Instruct",
      ...
    }
  ]
}
```

**Test 6: Progress updates**
- Start experiment from UI
- Verify progress bar updates
- Verify current model/config/query displays
- Verify percentage calculation is correct

**Test 7: Cancellation**
- Start experiment
- Press cancel button
- Verify experiment stops cleanly
- Verify session is stopped
- Verify no zombie processes

**Test 8: Memory usage**
- Run full experiment with 4 RAG configs
- Monitor memory usage during execution
- Verify memory doesn't grow unbounded (incremental export should prevent this)
- Check that completed inferences are cleared after each export

### 6.3 Regression Testing

**Test 9: Quality experiments still work**
```javascript
// Run quality experiment to ensure no interference
const qualRunner = new QualityExperimentRunner(appContext);
const result = await qualRunner.runQualityExperiments();
console.log('Quality result:', result);
// Expected: Should work unchanged
```

**Test 10: Compare results to baseline**
- Run same experiment pre-refactor and post-refactor
- Compare exported JSON files
- Verify data structure is identical
- Verify inference results are similar (within noise)

### 6.4 Error Handling Testing

**Test 11: Invalid appContext**
```javascript
try {
  const runner = new PerformanceExperimentRunner({});
  await runner.runPerformanceExperiments();
} catch (error) {
  console.log('✅ Correctly threw error:', error.message);
}
// Expected: Should throw validation error
```

**Test 12: Model load failure**
```javascript
const badContext = {
  ...testContext,
  loadModelForExperiment: async () => ({ success: false, error: 'Model not found' })
};
const runner = new PerformanceExperimentRunner(badContext);
const result = await runner.runPerformanceExperiments();
console.log('Result:', result);
// Expected: { success: false, error: '...' }
```

**Test 13: RAG failure**
- Mock RAGService.querySimilarDocuments to fail
- Verify experiment continues without RAG
- Verify error is logged but doesn't crash

**Test 14: Export failure**
- Mock filesystem to reject writes
- Verify error is handled gracefully
- Verify session is still stopped cleanly

### 6.5 Performance Testing

**Test 15: Memory efficiency**
```bash
# Monitor memory during full experiment run
adb shell dumpsys meminfo com.smartva | grep TOTAL
# Run experiment
# Check memory again
# Verify no significant leak
```

**Test 16: Export timing**
- Run experiment with 4 RAG configs
- Time each export
- Verify incremental exports are faster than single large export
- Check file sizes are reasonable (~5-20MB each)

### 6.6 Validation Checklist

- [ ] **Code Quality**
  - [ ] No TypeScript/ESLint errors
  - [ ] All imports resolved
  - [ ] No unused variables/functions
  - [ ] Consistent code style

- [ ] **Functionality**
  - [ ] Full experiment completes successfully
  - [ ] Progress updates work
  - [ ] Cancellation works
  - [ ] Export format matches schema v5.0.0
  - [ ] Multiple RAG configs export correctly

- [ ] **Integration**
  - [ ] Quality experiments still work
  - [ ] No interference between experiment types
  - [ ] EventBus events published correctly
  - [ ] SystemMetricsCollector integration works

- [ ] **Error Handling**
  - [ ] Invalid inputs rejected gracefully
  - [ ] Model load failures handled
  - [ ] RAG failures don't crash
  - [ ] Export failures don't crash
  - [ ] Session cleanup happens on error

- [ ] **Performance**
  - [ ] Memory usage stable (no leaks)
  - [ ] Incremental export works
  - [ ] No significant slowdown vs baseline
  - [ ] Device doesn't overheat/throttle

- [ ] **Documentation**
  - [ ] CLAUDE.md updated
  - [ ] File comments updated
  - [ ] JSDoc on all public methods
  - [ ] README reflects new architecture (if applicable)

### 6.7 Sign-Off Criteria

**Before marking refactor complete, verify**:

✅ **All 6 phases completed**
✅ **All tests pass** (15+ test cases)
✅ **No regressions** (quality experiments work)
✅ **Documentation updated** (CLAUDE.md, comments)
✅ **Code reviewed** (clean, readable, no dead code)
✅ **Memory efficient** (incremental export working)
✅ **User-tested** (run experiment from UI successfully)

---

## Rollback Plan

If issues are discovered during testing:

### Emergency Rollback (Complete Worktree Removal)
```bash
# From main directory
cd /Users/bbaa/Documents/GitHub/GoLLM

# Remove the entire worktree
git worktree remove ../GoLLM-refactor-perf --force

# Delete the branch
git branch -D refactor/performance-experiment-architecture

# Start fresh if needed
git worktree add ../GoLLM-refactor-perf refactor/performance-experiment-architecture
```

### Partial Rollback (Within Worktree)

**If Phase 4 fails** (App.tsx issues):
```bash
# In worktree directory
cd ../GoLLM-refactor-perf

# Revert just App.tsx
git checkout <commit-before-phase-4> -- App.tsx
# Keep PerformanceExperimentRunner improvements from Phases 1-3
```

**If Phase 3 fails** (runner logic issues):
```bash
# In worktree directory
cd ../GoLLM-refactor-perf

# Revert PerformanceExperimentRunner
git checkout <commit-before-phase-3> -- src/services/PerformanceExperimentRunner.js
# Keep renaming from Phases 1-2
```

### Comparing Before/After (Worktree Advantage)
```bash
# Compare specific file between main and worktree
diff /Users/bbaa/Documents/GitHub/GoLLM/App.tsx ../GoLLM-refactor-perf/App.tsx

# Or use a diff tool
code --diff /Users/bbaa/Documents/GitHub/GoLLM/App.tsx ../GoLLM-refactor-perf/App.tsx
```

### Debug Strategy

**If experiments fail mysteriously**:
1. Check console logs for errors
2. Verify EventBus events are published
3. Check that appContext methods are called
4. Verify session start/stop lifecycle
5. Compare export format to baseline
6. Check for missing imports
7. Verify helper functions work in isolation

**Common issues**:
- Missing import statements
- Incorrect appContext method signatures
- EventBus event timing issues
- Context not released properly
- Export path issues

---

## Success Metrics

### Code Quality Metrics
- **App.tsx LOC**: 2214 → ~1750 (21% reduction)
- **PerformanceExperimentRunner LOC**: ~1000 → ~1500 (logic consolidation)
- **Cyclomatic complexity**: App.tsx complexity significantly reduced
- **Code duplication**: Eliminated between performance and quality experiments

### Architecture Metrics
- **Architectural consistency**: Both runners use identical delegation pattern ✅
- **Separation of concerns**: UI vs logic properly separated ✅
- **Testability**: Runner can be unit tested without UI framework ✅
- **Maintainability**: Changes to experiment flow in single location ✅

### Naming Metrics
- **Clarity**: "session" vs "academic" terminology ✅
- **Consistency**: Methods align with class purpose ✅
- **Conciseness**: Shorter, clearer method names ✅

---

## Appendix: Key File Locations

### Files Modified
- `src/services/PerformanceExperimentRunner.js` - Main refactor target
- `App.tsx` - Simplified to delegation pattern
- `CLAUDE.md` - Documentation updates

### Files Unchanged
- `src/services/QualityExperimentRunner.js` - Reference implementation
- `src/config/PerformanceExperimentConfig.js` - Configuration remains same
- `src/utils/ExperimentSchemaFormatter.js` - Export format unchanged
- `DATASET_DOCUMENTATION.md` - Schema documentation (already harmonized)

### Reference Examples

**Quality experiment pattern** (target architecture):
- File: `src/services/QualityExperimentRunner.js`
- Method: `runQualityExperiments()` (lines 95-240)
- Constructor with appContext: lines 24-41

**Performance experiment pattern** (after refactor):
- File: `src/services/PerformanceExperimentRunner.js`
- Method: `runPerformanceExperiments()` (new in Phase 3)
- Constructor with appContext: (new in Phase 2)

---

## Execution Commands

**PREREQUISITE**: You must open Claude Code from within the worktree directory:
```bash
cd /Users/bbaa/Documents/GitHub/GoLLM-refactor-perf
# Open your IDE and Claude Code from this directory
```

**Verify Claude Code is in the correct directory**:
- Check that the working directory shown is: `/Users/bbaa/Documents/GitHub/GoLLM-refactor-perf`
- All file paths will be relative to this directory
- The `REFACTOR_PERFORMANCE_EXPERIMENTS.md` file should be visible in the worktree

**To execute the refactor**, use these prompts in Claude Code:

```
Can you execute Phase 1 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
Can you execute Phase 2 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
Can you execute Phase 3 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
Can you execute Phase 4 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
Can you execute Phase 5 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
Can you execute Phase 6 of REFACTOR_PERFORMANCE_EXPERIMENTS.md?
```

Or execute all phases at once:
```
Can you execute the complete refactor described in REFACTOR_PERFORMANCE_EXPERIMENTS.md?
```

---

## Creating the Pull Request

After completing all 6 phases and verifying tests pass (Phase 6 Sign-Off Criteria), create a pull request for review.

### Pre-PR Verification Checklist

Before creating the PR, verify (from within the worktree directory):

```bash
# Navigate to worktree directory
cd ../GoLLM-refactor-perf

# 1. Confirm you're on the refactor branch
git branch --show-current
# Expected: refactor/performance-experiment-architecture

# 2. Check all changes are committed
git status
# Expected: working tree clean

# 3. Review all modified files
git diff main --name-only
# Expected: ~3-5 files modified

# 4. Verify no regressions (optional but recommended)
npm run lint  # or your lint command
npm test      # if tests exist

# 5. Check commit history is clean
git log --oneline main..HEAD
# Should show logical, well-structured commits

# 6. Optional: Compare directories visually
diff -qr . ../GoLLM | grep -v node_modules | grep -v ".git"
# Shows which files differ between worktree and main
```

### Create the Pull Request

**Using GitHub CLI** (recommended):
```bash
gh pr create \
  --base main \
  --head refactor/performance-experiment-architecture \
  --title "refactor: migrate performance experiments to clean delegation architecture" \
  --body "$(cat <<'EOF'
## Summary

Refactors performance experiments to match the clean delegation architecture of quality experiments, and updates naming conventions from "academic" to "session".

## Changes

### Architecture Refactoring
- ✅ Moved ~500 lines of experiment logic from App.tsx to PerformanceExperimentRunner
- ✅ App.tsx simplified to ~40 lines (matches quality experiment pattern)
- ✅ Both experiment types now use identical architectural patterns
- ✅ Improved separation of concerns (UI vs business logic)

### Naming Updates
- ✅ Renamed methods: `startAcademicSession` → `startSession`, etc.
- ✅ Renamed variables: `isAcademicTracking` → `isSessionActive`, etc.
- ✅ Updated all comments and documentation
- ✅ Consistent "session" terminology throughout

### Code Quality Improvements
- ✅ App.tsx: 2214 → ~1750 lines (21% reduction)
- ✅ PerformanceExperimentRunner: Consolidated all experiment logic
- ✅ Added appContext pattern for dependency injection
- ✅ Improved testability (runner can be unit tested independently)

## Testing

All Phase 6 tests completed:
- ✅ Unit tests (runner instantiation, validation, helpers)
- ✅ Integration tests (full experiment run)
- ✅ Regression tests (quality experiments still work)
- ✅ Error handling tests (invalid inputs, failures)
- ✅ Memory efficiency verified (incremental export works)

## Files Modified

### Core Changes
- `src/services/PerformanceExperimentRunner.js` - Main refactor (added ~500 lines of orchestration logic)
- `App.tsx` - Simplified to delegation pattern (removed ~460 lines)
- `src/utils/ForceStopMonitoring.js` - Updated naming references

### Documentation
- `CLAUDE.md` - Updated architecture documentation
- `src/services/PerformanceExperimentRunner.js` - Updated file header and JSDoc

## Verification

- [ ] Schema v5.0.0 still exports correctly
- [ ] Progress updates work in UI
- [ ] Experiment cancellation works
- [ ] Memory usage stable (no leaks)
- [ ] Quality experiments unaffected

## Migration Path

This refactor is **backward compatible** - existing code using the old method names will continue to work during the transition period.

## Next Steps

After merge:
1. Test on physical device with full experiment run
2. Verify export files match baseline
3. Update any external tools/scripts that reference the old method names

---

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
EOF
)"
```

**Manual PR Creation** (if gh CLI not available):
```bash
# Push the branch to remote
git push -u origin refactor/performance-experiment-architecture

# Then create PR manually on GitHub:
# 1. Go to https://github.com/bbaa/GoLLM/compare
# 2. Select: base: main <- compare: refactor/performance-experiment-architecture
# 3. Click "Create pull request"
# 4. Copy the PR description from the template above
```

### PR Review Checklist

Include this checklist in a PR comment for the reviewer:

**For Reviewer**:
- [ ] Architecture change makes sense (matches quality experiment pattern)
- [ ] No breaking changes to existing functionality
- [ ] Code is readable and well-documented
- [ ] Naming is consistent and clear
- [ ] Tests verify functionality
- [ ] Documentation updated (CLAUDE.md)
- [ ] Ready to merge

### After PR is Approved

**DO NOT merge yourself** - Let the user/reviewer merge when ready.

They may want to:
- Run additional device tests
- Verify with other team members
- Check CI/CD pipelines
- Schedule the merge for a specific time

### If Issues Are Found

If the reviewer finds issues:
1. Make fixes in the worktree directory (`cd ../GoLLM-refactor-perf`)
2. Push updates: `git push`
3. PR will update automatically
4. Request re-review when ready

### Cleaning Up After Merge

Once the PR is merged to main, clean up the worktree:

```bash
# Return to main directory
cd /Users/bbaa/Documents/GitHub/GoLLM

# List all worktrees to verify
git worktree list

# Remove the worktree
git worktree remove ../GoLLM-refactor-perf

# Or if the directory was already deleted manually:
git worktree prune

# Delete the remote branch (optional)
git push origin --delete refactor/performance-experiment-architecture

# Delete the local branch
git branch -d refactor/performance-experiment-architecture
```

**Note**: The worktree directory (`../GoLLM-refactor-perf`) will be completely removed. Make sure all changes are committed and pushed before removing the worktree.

---

**End of Implementation Plan**
