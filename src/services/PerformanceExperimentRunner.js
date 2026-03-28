// PerformanceExperimentRunner - System-level performance experiment lifecycle manager
// Manages hardware metrics collection (power, thermal, latency) for performance experiments
//
// ARCHITECTURE (Clean Delegation Pattern):
// This runner orchestrates the complete performance experiment workflow:
// - Main method: runPerformanceExperiments() - coordinates model loading, RAG prep, inference, export
// - Uses appContext dependency injection for UI integration (progress updates, cancellation checks)
// - Matches QualityExperimentRunner architecture (App.tsx delegates to runner, not vice versa)
// - Session lifecycle: startSession() → collect metrics → stopSession() → exportSession()
// - Incremental export per RAG config to optimize memory usage
//
// SESSION TYPES:
// - 'experiment': Protected session for performance experiments (prevents auto-stop)
// - 'auto': Auto-killed session for normal conversations (can be stopped by new sessions)
//
// POWER & THERMAL DATA COLLECTION SYSTEM:
// This runner collects power and thermal metrics from systemMetrics structure:
//
// Battery Data Structure:
// - level: Battery percentage (0-100)
// - currentDraw: Current in microamps (μA) - raw value, no conversion
// - voltage: Voltage in microvolts (μV) - raw value, no conversion
// - charge: Charge in microamp-hours (μAh) - raw value, no conversion
// - temperature: Battery temperature in Celsius (°C)
// - status: Battery status string ('Charging', 'Discharging')
// - powerConsumption: Power in watts (W) - calculated value
//
// Thermal Data Structure:
// - deviceStatus: Android thermal status enum (e.g., 'THERMAL_STATUS_MODERATE')
// - throttlingActive: Boolean indicating if thermal throttling is active
// - timestamp: Thermal measurement timestamp
// - valid: Boolean indicating if thermal data is valid

import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import CPUBaselineManager from './CPUBaselineManager.js';
import ExportPathManager from '../utils/ExportPathManager.js';
import PERFORMANCE_EXPERIMENT_CONFIG, {
  getLatinSquareOrder,
  getRAGConfigsForSession,
  getCollectionFrequency,
  formatPerformanceExport as formatConfigExport
} from '../config/PerformanceExperimentConfig.js';
import { SYSTEM_PROMPT, formatUserPrompt } from '../config/ExperimentPrompts.js';
import { formatPerformanceExport } from '../utils/ExperimentSchemaFormatter.js';
import RAGService from './RAGService.js';
import PerfettoLLMTracer from './PerfettoLLMTracer.js';
import SystemMetricsCollector from './SystemMetricsCollector.js';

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
    this.currentSessionId = null;
    this.sessionType = null; // 'experiment' | 'auto'
    this.sessionStartTime = null;
    this.sessionMetadata = null;

    // Performance experiment data collection - Clean research dataset structure
    this.currentSession = null;

    // Inference tracking
    this.activeInferences = new Map(); // inferenceId -> inference data
    this.completedInferences = [];

    // Latin Square experiment state
    this.preComputedContexts = new Map(); // key: `${queryId}_${ragLabel}` -> preparedData
    this.currentSessionNumber = 0;
    this.experimentCancelled = false;
    this.batchInferences = []; // Buffer for batch exports

    // Event subscriptions
    this.setupEventListeners();
  }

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

  /**
   * Run complete performance experiment workflow with Latin Square design
   *
   * DESIGN: One Model Per Charge Cycle
   * - User selects ONE model + quantization per experiment run
   * - Sessions run until battery depletes to threshold (default 30%)
   * - Each session tests all RAG configs in Latin Square rotated order
   * - No cooldowns between sessions (continuous thermal buildup)
   * - Pre-computes all RAG contexts before measurement phase
   * - Recharge device and run again for next model
   *
   * @param {string} modelId - Model identifier (e.g., 'Llama-3.2-1B-Instruct')
   * @param {string} quantization - Quantization level (e.g., 'Q8_0')
   * @param {Object} config - Experiment configuration (defaults to PERFORMANCE_EXPERIMENT_CONFIG)
   * @returns {Promise<{success: boolean, completedCount: number, exportedFiles: string[], error?: string}>}
   */
  async runPerformanceExperiments(modelId, quantization, config = PERFORMANCE_EXPERIMENT_CONFIG) {
    console.log('\n🔬 Starting Latin Square performance experiment workflow...\n');
    console.log(`   📱 Model: ${modelId}`);
    console.log(`   📊 Quantization: ${quantization}`);

    if (!this.appContext) {
      throw new Error('runPerformanceExperiments requires appContext. Use: new PerformanceExperimentRunner(appContext)');
    }

    // Validate model and quantization parameters
    if (!modelId || typeof modelId !== 'string') {
      return {
        success: false,
        error: 'Model ID is required. Select a model before starting the experiment.',
        completedCount: 0,
        exportedFiles: []
      };
    }
    if (!quantization || typeof quantization !== 'string') {
      return {
        success: false,
        error: 'Quantization level is required. Select a quantization before starting the experiment.',
        completedCount: 0,
        exportedFiles: []
      };
    }

    const modelFile = `${modelId}-${quantization}`;

    // Check if model is available
    if (!this.isModelAvailable(modelFile)) {
      return {
        success: false,
        error: `Model ${modelFile} is not downloaded. Please download the model first.`,
        completedCount: 0,
        exportedFiles: []
      };
    }

    // Reset experiment state
    this.experimentCancelled = false;
    this.currentSessionNumber = 0;
    this.batchInferences = [];

    try {
      // 1. Validate preconditions
      console.log('\n1️⃣ Validating experiment preconditions...');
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

      // 2. Check initial battery level
      // For high thresholds (testing), cap minimum at 100%
      console.log('\n2️⃣ Checking battery level...');
      const initialBattery = await this.getBatteryLevel();
      const minimumBattery = Math.min(config.batteryStopThreshold + 10, 100);
      if (initialBattery < minimumBattery) {
        return {
          success: false,
          error: `Battery too low (${initialBattery}%). Need at least ${minimumBattery}% to start.`,
          completedCount: 0,
          exportedFiles: []
        };
      }
      console.log(`   ✅ Battery at ${initialBattery}% (will stop at ${config.batteryStopThreshold}%)`);

      // 3. Start master session
      console.log('\n3️⃣ Starting performance tracking session...');
      const masterSessionId = `latin_square_${modelId}_${quantization}_${Date.now()}`;
      await this.startSession(masterSessionId, 'experiment');
      console.log(`   ✅ Session started: ${masterSessionId}`);

      const results = {
        experiments: [],
        exportedFiles: [],
        completedCount: 0,
        sessionsCompleted: 0,
        initialBattery,
        finalBattery: initialBattery
      };

      console.log(`\n📱 ===== MODEL: ${modelFile} =====\n`);

      // 4. Pre-compute all RAG contexts for this model
      console.log('4️⃣ Pre-computing RAG contexts...');
      await this.preComputeAllRAGContexts(modelId, quantization, config);
      console.log(`   ✅ Pre-computed ${this.preComputedContexts.size} contexts`);

      // 5. Run sessions until battery depletes
      console.log('\n5️⃣ Running Latin Square sessions...\n');
      const modelResults = await this.runLatinSquareSessions(
        modelId,
        quantization,
        config
      );

      results.experiments.push(...modelResults.experiments);
      results.exportedFiles.push(...modelResults.exportedFiles);
      results.completedCount += modelResults.completedCount;
      results.sessionsCompleted += modelResults.sessionsCompleted;
      results.finalBattery = modelResults.finalBattery;

      console.log(`\n   ✅ Model ${modelFile} complete:`);
      console.log(`      Sessions: ${modelResults.sessionsCompleted}`);
      console.log(`      Inferences: ${modelResults.completedCount}`);
      console.log(`      Battery: ${modelResults.finalBattery}%`);

      // Clear pre-computed contexts
      this.preComputedContexts.clear();

      // 6. Final export of any remaining data
      if (this.batchInferences.length > 0) {
        console.log('\n6️⃣ Exporting remaining data...');
        const finalExport = await this.exportBatch(config);
        if (finalExport) {
          results.exportedFiles.push(finalExport.filename);
        }
      }

      // 7. Stop session and cleanup
      console.log('\n7️⃣ Finalizing session...');
      const wasCancelled = this.appContext.checkCancelled() || this.experimentCancelled;
      await this.stopSession(wasCancelled ? 'cancelled' : 'completed');
      console.log('   ✅ Session stopped');

      if (wasCancelled) {
        console.log('\n🛑 Latin Square experiments cancelled by user');
      } else {
        console.log('\n🎉 Latin Square experiments complete!');
      }
      console.log(`   📊 Sessions completed: ${results.sessionsCompleted}`);
      console.log(`   📊 Inferences completed: ${results.completedCount}`);
      console.log(`   🔋 Battery: ${results.initialBattery}% → ${results.finalBattery}%`);
      console.log(`   📁 Exported: ${results.exportedFiles.length} files`);
      console.log('\n📂 Files saved to Downloads/PocketLit/experiments/performance/');
      console.log('💡 Access via: Files app → Downloads → PocketLit → experiments');

      return {
        success: true,
        cancelled: wasCancelled,
        completedCount: results.completedCount,
        sessionsCompleted: results.sessionsCompleted,
        exportedFiles: results.exportedFiles,
        experiments: results.experiments,
        model: modelId,
        quantization,
        batteryRange: {
          start: results.initialBattery,
          end: results.finalBattery
        }
      };

    } catch (error) {
      console.error('\n❌ Performance experiments failed:', error);

      // Export any collected data before cleanup
      if (this.batchInferences.length > 0) {
        try {
          console.log('📤 Attempting to export collected data before cleanup...');
          await this.exportBatch(config);
        } catch (exportError) {
          console.error('Failed to export data during error cleanup:', exportError);
        }
      }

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

  /**
   * Pre-compute all RAG contexts before measurement phase
   * Creates 48 contexts (12 queries × 4 RAG configs) for consistent measurements
   *
   * @private
   */
  async preComputeAllRAGContexts(model, quantLevel, config) {
    const modelFile = `${model}-${quantLevel}`;

    // Load model temporarily for tokenization
    console.log(`      Loading model for context pre-computation...`);
    const loadResult = await this.appContext.loadModelForExperiment(modelFile);
    if (!loadResult.success) {
      throw new Error(`Failed to load model for pre-computation: ${loadResult.error}`);
    }

    const localContext = loadResult.context;

    try {
      let computed = 0;
      const total = config.testQueries.length * config.contextLengths.length;

      for (const testQuery of config.testQueries) {
        for (const contextConfig of config.contextLengths) {
          const key = `${testQuery.id}_${contextConfig.label}`;

          // Pre-compute RAG context
          const preparedData = await this.prepareRAGContext(
            localContext,
            contextConfig,
            testQuery,
            model
          );

          // Validate RAG token count if enabled (compare actual RAG tokens vs target, not full prefill)
          if (config.preComputation.validateContexts) {
            const tolerance = config.preComputation.tokenTolerance || 0.10;
            const expectedTokens = contextConfig.tokens;
            const actualTokens = preparedData.actualRAGTokens || 0;

            // Only warn for RAG configs where we expect tokens
            if (contextConfig.label !== 'no_rag' && expectedTokens > 50) {
              const deviation = expectedTokens > 0 ? Math.abs(actualTokens - expectedTokens) / expectedTokens : 0;
              if (deviation > tolerance) {
                console.warn(`      ⚠️ RAG token deviation for ${key}: expected ~${expectedTokens}, got ${actualTokens}`);
              }
            }
          }

          this.preComputedContexts.set(key, preparedData);
          computed++;

          // Progress update every 10 contexts
          if (computed % 10 === 0) {
            console.log(`      Pre-computed ${computed}/${total} contexts...`);
          }
        }
      }

      console.log(`      ✅ All ${total} contexts pre-computed`);

    } finally {
      // Release model context and notify App.tsx to clear its state
      try {
        await localContext.release();
        // Clear App.tsx context state to prevent "Context not found" errors
        if (this.appContext.clearContext) {
          this.appContext.clearContext();
        }
      } catch (error) {
        console.warn('⚠️ Failed to release context after pre-computation:', error.message);
      }
    }
  }

  /**
   * Run Latin Square sessions until battery depletes
   *
   * Each session:
   * 1. Check battery (stop if < threshold)
   * 2. Check thermal at session start (pause if > threshold)
   * 3. Determine RAG order (Latin Square rotation)
   * 4. For each query × RAG config:
   *    a. Check thermal before inference (pause if > threshold)
   *    b. Run inference
   * 5. Export batch if threshold reached
   *
   * @private
   */
  async runLatinSquareSessions(model, quantLevel, config) {
    const modelFile = `${model}-${quantLevel}`;
    const results = {
      experiments: [],
      exportedFiles: [],
      completedCount: 0,
      sessionsCompleted: 0,
      finalBattery: 100
    };

    const sessionTimestamp = Date.now();

    // Load model for inference
    console.log(`   Loading model for inference...`);
    let loadResult = await this.appContext.loadModelForExperiment(modelFile);
    if (!loadResult.success) {
      throw new Error(`Failed to load model: ${loadResult.error}`);
    }
    let localContext = loadResult.context;

    try {
      // Session loop - continue until battery depletes
      while (true) {
        this.currentSessionNumber++;
        const sessionNumber = this.currentSessionNumber;

        // Check cancellation
        if (this.appContext.checkCancelled() || this.experimentCancelled) {
          console.log('   🛑 Experiment cancelled by user');
          break;
        }

        // Check battery
        const currentBattery = await this.getBatteryLevel();
        results.finalBattery = currentBattery;

        if (currentBattery < config.batteryStopThreshold) {
          console.log(`   🔋 Battery at ${currentBattery}% (< ${config.batteryStopThreshold}%). Stopping.`);
          break;
        }

        // Check thermal
        const currentTemp = await this.getThermalTemperature();
        if (currentTemp > config.thermalPauseThreshold) {
          console.log(`   🌡️ Temperature at ${currentTemp}°C (> ${config.thermalPauseThreshold}°C). Pausing...`);
          await new Promise(resolve => setTimeout(resolve, config.thermalPauseDuration));
          console.log(`   ✅ Thermal pause complete. Resuming.`);
        }

        // Get Latin Square RAG order for this session
        const ragOrder = getRAGConfigsForSession(sessionNumber);
        const ragLabels = ragOrder.map(r => r.label);

        console.log(`\n   📋 Session ${sessionNumber} | Battery: ${currentBattery}% | RAG order: [${ragLabels.join(', ')}]`);

        // Track session start state
        const sessionStartBattery = currentBattery;
        const sessionStartTemp = currentTemp;
        const sessionStartTime = Date.now();

        // Run inferences for this session
        for (const testQuery of config.testQueries) {
          // Iterate through RAG configs in Latin Square order
          for (const contextConfig of ragOrder) {
            // Check cancellation
            if (this.appContext.checkCancelled() || this.experimentCancelled) {
              break;
            }

            // Get fresh battery/temp from last inference for display (no native call needed)
            // Note: Battery threshold check still only happens at session boundaries
            const lastMetrics = this.getLastReadingMetrics();
            const displayBattery = lastMetrics.batteryLevel ?? currentBattery;
            let inferenceTemp = lastMetrics.temperature ?? currentTemp;

            // Check thermal before each inference (prevents throttled data)
            if (inferenceTemp > config.thermalPauseThreshold) {
              console.log(`      🌡️ Pre-inference thermal check: ${inferenceTemp}°C (> ${config.thermalPauseThreshold}°C). Pausing...`);
              await new Promise(resolve => setTimeout(resolve, config.thermalPauseDuration));
              // Force fresh native call - no new readings collected during pause
              inferenceTemp = await this.getThermalTemperature(true);
              console.log(`      ✅ Thermal pause complete. Now at ${inferenceTemp}°C. Resuming.`);
            }

            // Get pre-computed context
            const contextKey = `${testQuery.id}_${contextConfig.label}`;
            const preparedData = this.preComputedContexts.get(contextKey);

            if (!preparedData) {
              console.error(`   ❌ Missing pre-computed context: ${contextKey}`);
              continue;
            }

            // Generate experiment ID
            const experimentId = this.generateExperimentId(
              model,
              quantLevel,
              contextConfig,
              testQuery.id,
              sessionNumber
            );

            // Update progress (use fresh battery and temp from last inference reading)
            this.appContext.updateProgress({
              current: results.completedCount + 1,
              total: null, // Unknown total with battery-driven stopping
              percentage: null,
              currentModel: model,
              currentConfig: `${quantLevel} | ${contextConfig.label}`,
              currentQuery: testQuery.query.substring(0, 30) + '...',
              currentSession: sessionNumber,
              battery: displayBattery,
              temperature: inferenceTemp
            });

            // Ensure cold start (reload model to clear KV cache)
            if (config.session.reloadBetweenQueries) {
              localContext = await this.ensureColdStart(
                localContext,
                modelFile,
                contextConfig,
                model,
                false // No cooldown - continuous thermal buildup
              );
            }

            // Get collection frequency
            const collectionFreq = getCollectionFrequency(contextConfig, model);

            // Run inference
            try {
              const result = await this.runInference(
                localContext,
                preparedData,
                experimentId,
                model,
                contextConfig,
                collectionFreq
              );

              // Wait briefly for event handlers to process the inference completion
              // This ensures hardware readings are available in completedInferences
              await new Promise(resolve => setTimeout(resolve, 100));

              // Get the full inference record with hardware data from completedInferences
              // The event handlers (handleInferenceStarted, handleSystemMetrics, etc.)
              // populate this with phases.prefill.readings and phases.decode.readings
              const fullInferenceData = this.completedInferences.find(
                inf => inf.experimentId === experimentId
              );

              // Debug: verify hardware data is being captured
              if (fullInferenceData?.phases) {
                const prefillReadings = fullInferenceData.phases.prefill?.readings?.length || 0;
                const decodeReadings = fullInferenceData.phases.decode?.readings?.length || 0;
                console.log(`      📊 Hardware readings: prefill=${prefillReadings}, decode=${decodeReadings}`);
              } else {
                console.warn(`      ⚠️ No hardware data found for ${experimentId}`);
              }

              // Nest the readings for export (stored flat for performance, nested for export)
              let nestedPhases = null;
              if (fullInferenceData?.phases) {
                nestedPhases = {
                  prefill: {
                    duration: fullInferenceData.phases.prefill?.duration,
                    tokenCount: fullInferenceData.phases.prefill?.tokenCount,
                    tokensPerSecond: fullInferenceData.phases.prefill?.tokensPerSecond,
                    readings: (fullInferenceData.phases.prefill?.readings || []).map(
                      r => this.nestReadingForExport(r)
                    )
                  },
                  decode: {
                    duration: fullInferenceData.phases.decode?.duration,
                    tokenCount: fullInferenceData.phases.decode?.tokenCount,
                    tokensPerSecond: fullInferenceData.phases.decode?.tokensPerSecond,
                    readings: (fullInferenceData.phases.decode?.readings || []).map(
                      r => this.nestReadingForExport(r)
                    )
                  }
                };
              }

              const inferenceRecord = {
                experimentId,
                model,
                quantLevel,
                contextConfig: contextConfig.label,
                queryId: testQuery.id,
                query: testQuery.query,
                pisaLevel: testQuery.pisaLevel,
                category: testQuery.category,
                sessionNumber,
                latinSquarePosition: ragOrder.indexOf(contextConfig),
                timestamp: Date.now(),
                // Timing and content fields before phases (preferred order)
                prompt: fullInferenceData?.prompt || preparedData.userPrompt,
                response: fullInferenceData?.response || result.text,
                startTime: fullInferenceData?.startTime,
                endTime: fullInferenceData?.endTime,
                totalDuration: fullInferenceData?.totalDuration || result.duration,
                // Hardware readings (nested format for export)
                phases: nestedPhases
              };

              results.experiments.push(inferenceRecord);
              this.batchInferences.push(inferenceRecord);
              results.completedCount++;

            } catch (error) {
              // If cancelled, exit immediately instead of continuing
              if (error.message === 'CANCELLED' || this.appContext.checkCancelled() || this.experimentCancelled) {
                console.log('🛑 Exiting experiment loops due to cancellation');
                // Don't record cancelled inference as failed
                break;
              }

              console.error(`      ❌ Inference failed: ${error.message}`);

              results.experiments.push({
                experimentId,
                model,
                quantLevel,
                contextConfig: contextConfig.label,
                queryId: testQuery.id,
                sessionNumber,
                timestamp: Date.now(),
                success: false,
                error: error.message
              });
            }

            // Inter-inference delay (metrics collection only, not thermal recovery)
            await new Promise(resolve => setTimeout(resolve, config.session.interInferenceDelay));
          }

          // Check if should break query loop
          if (this.appContext.checkCancelled() || this.experimentCancelled) {
            break;
          }
        }

        // Session complete
        results.sessionsCompleted++;

        const sessionEndBattery = await this.getBatteryLevel();
        const sessionEndTemp = await this.getThermalTemperature();
        const sessionDuration = Date.now() - sessionStartTime;

        console.log(`   ✅ Session ${sessionNumber} complete:`);
        console.log(`      Duration: ${Math.round(sessionDuration / 1000)}s`);
        console.log(`      Battery: ${sessionStartBattery}% → ${sessionEndBattery}%`);
        console.log(`      Thermal: ${sessionStartTemp}°C → ${sessionEndTemp}°C`);
        console.log(`      Inferences: ${config.testQueries.length * config.contextLengths.length}`);

        // Export after each session (prevents data loss, clears memory)
        if (this.batchInferences.length > 0) {
          console.log(`   📤 Exporting session ${sessionNumber} (${this.batchInferences.length} inferences)...`);
          const exportResult = await this.exportBatch(config, {
            model,
            quantLevel,
            sessionTimestamp,
            sessionNumber,
            sessionStartBattery,
            sessionEndBattery
          });
          if (exportResult) {
            results.exportedFiles.push(exportResult.filename);
          }
        }

        // No cooldown between sessions (continuous thermal buildup per design)
      }

    } finally {
      // Release model context and notify App.tsx
      if (localContext) {
        try {
          await localContext.release();
          if (this.appContext.clearContext) {
            this.appContext.clearContext();
          }
        } catch (error) {
          console.warn('⚠️ Failed to release context:', error.message);
        }
      }
    }

    return results;
  }

  /**
   * Export a batch of inferences
   * @private
   */
  async exportBatch(config, metadata = {}) {
    if (this.batchInferences.length === 0) {
      return null;
    }

    const exportData = formatConfigExport(this.batchInferences, {
      sessionId: this.currentSessionId,
      sessionNumber: metadata.sessionNumber || this.currentSessionNumber,
      model: metadata.model,
      quantization: metadata.quantLevel,
      latinSquareOrder: getLatinSquareOrder(metadata.sessionNumber || this.currentSessionNumber),
      startBattery: metadata.sessionStartBattery ?? await this.getBatteryLevel(),
      endBattery: metadata.sessionEndBattery ?? await this.getBatteryLevel(),
      startTime: this.batchInferences[0]?.timestamp,
      endTime: this.batchInferences[this.batchInferences.length - 1]?.timestamp,
      batchNumber: Math.floor(this.completedInferences.length / config.batchExportSize) + 1,
      inferenceStart: this.completedInferences.length + 1,
      inferenceEnd: this.completedInferences.length + this.batchInferences.length
    });

    // Generate filename with session number to prevent overwriting
    const timestamp = metadata.sessionTimestamp || Date.now();
    const model = metadata.model || 'unknown';
    const quant = (metadata.quantLevel || 'Q8_0').replace('.gguf', '');
    const sessionNum = String(metadata.sessionNumber || this.currentSessionNumber || 1).padStart(3, '0');
    const filename = `perf_${model}_${quant}_session${sessionNum}_${timestamp}.json`;

    // Get export path - include session number in ragConfig to ensure unique path
    const ragConfigLabel = `latin_square_s${sessionNum}`;
    const filepath = await ExportPathManager.getSystemLevelFilePath(
      model,
      metadata.quantLevel || 'Q8_0.gguf',
      ragConfigLabel,
      timestamp
    );

    try {
      const RNFS = require('react-native-fs');
      await RNFS.writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf8');
      console.log(`   ✅ Exported: ${filename}`);

      // Clear batch buffer
      this.batchInferences = [];

      return { filename, filepath, recordCount: exportData.inferences?.length || 0 };

    } catch (error) {
      console.error(`   ❌ Export failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get battery level and temperature from the last completed inference's final reading
   * This reuses data we've already collected instead of making redundant native calls
   * @private
   * @returns {{ batteryLevel: number|null, temperature: number|null }}
   */
  getLastReadingMetrics() {
    if (this.completedInferences.length === 0) {
      return { batteryLevel: null, temperature: null };
    }

    // Get the most recent completed inference
    const lastInference = this.completedInferences[this.completedInferences.length - 1];

    // Try to get the last reading from decode phase (most recent), then prefill
    const decodeReadings = lastInference?.phases?.decode?.readings || [];
    const prefillReadings = lastInference?.phases?.prefill?.readings || [];

    // Get the final reading (last in decode, or last in prefill if no decode)
    const lastReading = decodeReadings.length > 0
      ? decodeReadings[decodeReadings.length - 1]
      : (prefillReadings.length > 0 ? prefillReadings[prefillReadings.length - 1] : null);

    if (!lastReading) {
      return { batteryLevel: null, temperature: null };
    }

    // Extract battery metrics from the reading
    // Readings can be flat (battery_level) or nested (battery.level)
    const batteryLevel = lastReading.battery_level ?? lastReading.battery?.level ?? null;
    const temperature = lastReading.battery_temperature ?? lastReading.battery?.temperature ?? null;

    return { batteryLevel, temperature };
  }

  /**
   * Get current battery level
   * Prefers reusing last inference reading, falls back to fresh native call
   * @private
   */
  async getBatteryLevel() {
    // First try to reuse the last inference's reading (no native call needed)
    const { batteryLevel } = this.getLastReadingMetrics();
    if (batteryLevel !== null) {
      return batteryLevel;
    }

    // Fallback to fresh native call (only needed for first check before any inference)
    try {
      const nativeTracer = PerfettoLLMTracer.nativeInterface?.nativeTracer;
      if (!nativeTracer?.getBatteryMetricsSync) {
        console.warn('⚠️ getBatteryMetricsSync not available');
        return 100;
      }
      const batteryData = nativeTracer.getBatteryMetricsSync();
      if (!batteryData?.valid) {
        console.warn('⚠️ Battery data not valid');
        return 100;
      }
      return batteryData.capacity ?? 100;
    } catch (error) {
      console.warn('⚠️ Failed to get battery level:', error.message);
      return 100;
    }
  }

  /**
   * Get current thermal temperature
   * Prefers reusing last inference reading, falls back to fresh native call
   * @param {boolean} forceFresh - Skip cached reading, always use native call (e.g., after thermal pause)
   * @private
   */
  async getThermalTemperature(forceFresh = false) {
    // Try to reuse the last inference's reading (unless forceFresh)
    if (!forceFresh) {
      const { temperature } = this.getLastReadingMetrics();
      if (temperature !== null) {
        return temperature;
      }
    }

    // Fresh native call (needed for first check, or after thermal pause when no new readings exist)
    try {
      const nativeTracer = PerfettoLLMTracer.nativeInterface?.nativeTracer;
      if (!nativeTracer?.getBatteryMetricsSync) {
        console.warn('⚠️ getBatteryMetricsSync not available for temperature');
        return 25;
      }
      const batteryData = nativeTracer.getBatteryMetricsSync();
      if (!batteryData?.valid) {
        console.warn('⚠️ Battery data not valid for temperature');
        return 25;
      }
      return batteryData.temperature ?? 25;
    } catch (error) {
      console.warn('⚠️ Failed to get thermal temperature:', error.message);
      return 25;
    }
  }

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

          // PRE-COMPUTE collection frequency (model-specific, depends only on contextConfig + model)
          // Computing once here instead of per-repetition reduces overhead during measurement
          const collectionFreq = this.appContext.getCollectionFrequency(contextConfig, model);

          // Run repetitions with the SAME prepared RAG data and collection frequency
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

            // Ensure cold start (critical for valid measurements)
            if (config.clearKVCacheBetweenReps) {
              localContext = await this.ensureColdStart(
                localContext,
                modelFile,
                contextConfig,
                model
              );
            }

            // Run single inference (minimal logging to reduce overhead)
            try {
              const result = await this.runInference(
                localContext,
                preparedData,
                experimentId,
                model,
                contextConfig,
                collectionFreq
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

            } catch (error) {
              // If cancelled, exit immediately instead of continuing
              if (error.message === 'CANCELLED' || this.appContext.checkCancelled()) {
                console.log('🛑 Exiting experiment loops due to cancellation');
                throw new Error('Experiment cancelled by user');
              }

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
        try {
          const exportResult = await this.exportPerRAGConfig(
            model,
            quantLevel,
            contextConfig,
            sessionTimestamp
          );
          exportedFiles.push(exportResult.filename);
          //console.log(`      ✅ Exported: ${exportResult.filename}`);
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

  /**
   * Prepare RAG context for a query using token-based retrieval
   *
   * Uses querySimilarDocumentsByTokens for precise token budget control
   * Critical for Latin Square design where consistent context sizes are needed
   *
   * @private
   */
  async prepareRAGContext(localContext, contextConfig, testQuery, model) {
    // Use shared prompt from ExperimentPrompts.js (aligned with QualityExperimentRunner)
    let ragContext = null;
    let ragDocuments = [];

    // Retrieve RAG documents using token-based retrieval
    // contextConfig.tokens specifies the target token count (e.g., 35, 700, 1200, 2400)
    const targetTokens = contextConfig.tokens || 0;
    const isNoRAG = contextConfig.label === 'no_rag' || targetTokens <= 50;
    let actualRAGTokens = 0;

    if (!isNoRAG) {
      try {
        // Use token-based retrieval for precise control
        const ragResult = await RAGService.querySimilarDocumentsByTokens(
          testQuery.query,
          targetTokens,
          20, // Max chunks to consider (will be filtered by token count)
          null // No callback needed
        );

        if (ragResult && ragResult.documents && ragResult.documents.length > 0) {
          ragDocuments = ragResult.documents;
          actualRAGTokens = ragResult.actualTokens || 0;

          // Format documents for LLM
          ragContext = ragDocuments
            .map((doc, i) => `[Document ${i+1}]\n${doc.text || doc.content || ''}`)
            .join('\n\n');
        } else {
          console.warn(`⚠️ RAG retrieval returned no documents for ${contextConfig.label}`);
        }
      } catch (error) {
        console.error(`❌ RAG retrieval failed:`, error.message);
        // Continue without RAG - will be recorded in data
      }
    }

    // Build user prompt using shared formatter
    const userPrompt = formatUserPrompt(testQuery.query, ragContext);

    // Build final messages
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt }
    ];

    // Get actual token count for this prompt
    let prefillTokenCount = 0;
    try {
      const formattedChat = await localContext.getFormattedChat(messages);
      const tokens = await localContext.tokenize(formattedChat.prompt);
      prefillTokenCount = tokens.tokens.length;
    } catch (error) {
      console.warn(`⚠️ Token counting failed:`, error.message);
    }

    return {
      messages,
      ragDocuments,
      prefillTokenCount,
      actualRAGTokens,
      targetTokens,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt
    };
  }

  /**
   * Run a single inference
   *
   * Moved from App.tsx runExperimentInference() (lines 872-941)
   *
   * @param {number} collectionFreq - Pre-computed collection frequency (avoids overhead during measurement)
   * @private
   */
  async runInference(localContext, preparedData, experimentId, model, contextConfig, collectionFreq) {
    try {
      // Use pre-computed messages and token count
      const testMessages = preparedData.messages;
      const actualPrefillTokens = preparedData.prefillTokenCount;

      // Start comprehensive tracing
      PerfettoLLMTracer.traceInferenceStart(model, contextConfig.tokens, experimentId, testMessages);

      // Use pre-computed collection frequency (passed from runModelExperiments)
      PerfettoLLMTracer.tracePrefillStart(actualPrefillTokens, collectionFreq);

      const inferenceStartTime = Date.now();
      let firstToken = true;
      let currentAssistantMessage = "";
      let stopRequested = false;
      let wasCancelled = false;

      // Run inference with token-level streaming for performance tracking
      const inference = await localContext.completion({
        messages: testMessages,
        n_predict: PERFORMANCE_EXPERIMENT_CONFIG.maxTokensPerInference,
        temperature: 0.1
      }, async (tokenData) => {
        // On first token, end prefill and start decode phase
        if (firstToken) {
          firstToken = false; // Set IMMEDIATELY to prevent race condition with fast token generation

          // CRITICAL: Stop prefill metrics FIRST and WAIT for completion to prevent overlaps
          await SystemMetricsCollector.stopMetricsCollection();

          // Now end prefill and start decode (tracePrefillEnd calls traceDecodeStart internally)
          await PerfettoLLMTracer.tracePrefillEnd();
        }

        // Check for cancellation during generation - call stopCompletion to abort
        if (!stopRequested && (this.appContext.checkCancelled() || this.experimentCancelled)) {
          stopRequested = true;
          wasCancelled = true;
          console.log('🛑 Calling stopCompletion to abort inference');
          // Call stopCompletion on the context - this actually stops llama.rn
          localContext.stopCompletion().catch(err => {
            console.warn('stopCompletion error:', err);
          });
        }

        // Token callback for real-time tracing during decode phase
        await PerfettoLLMTracer.traceTokenGenerated(tokenData.token || '', -1);
        currentAssistantMessage += tokenData.token;
      });

      // End decode phase after completion
      await PerfettoLLMTracer.traceDecodeEnd();

      const inferenceEndTime = Date.now();
      const inferenceDuration = inferenceEndTime - inferenceStartTime;

      // End inference tracing with native timings (more accurate than manual timestamps)
      PerfettoLLMTracer.traceInferenceEnd(currentAssistantMessage, inference.timings);

      // If cancelled during inference, throw to trigger early exit
      if (wasCancelled) {
        throw new Error('CANCELLED');
      }

      return {
        text: inference.text || currentAssistantMessage,
        tokens: inference.timings?.predicted_n || 0,
        timings: inference.timings || {},
        duration: inferenceDuration
      };

    } catch (error) {
      // Don't log CANCELLED as an error - it's expected when user cancels
      if (error.message !== 'CANCELLED') {
        console.error(`❌ Inference failed:`, error);
      }
      throw error;
    }
  }

  /**
   * Ensure cold start by reloading model and optionally applying cooldown
   *
   * Critical for valid performance measurements - clears KV cache
   *
   * @param {Object} localContext - Current model context
   * @param {string} modelFile - Model filename
   * @param {Object} contextConfig - RAG config
   * @param {string} model - Model name
   * @param {boolean} applyCooldown - Whether to apply cooldown (false for Latin Square continuous thermal)
   * @private
   */
  async ensureColdStart(localContext, modelFile, contextConfig, model, applyCooldown = true) {
    // 1. Release current context and clear App.tsx state
    try {
      await localContext.release();
      // Clear App.tsx context state BEFORE reloading to prevent "Context not found" errors
      if (this.appContext.clearContext) {
        this.appContext.clearContext();
      }
    } catch (error) {
      console.warn('⚠️ Context release failed:', error.message);
    }

    // 2. Reload model
    const reloadResult = await this.appContext.loadModelForExperiment(modelFile);
    if (!reloadResult.success) {
      throw new Error(`Failed to reload model for cold start: ${reloadResult.error}`);
    }
    localContext = reloadResult.context;

    // 3. Apply cooldown only if requested (Latin Square design disables this)
    if (applyCooldown) {
      const cooldownTime = this.appContext.getCooldownTime(contextConfig, model);
      if (cooldownTime > 0) {
        await new Promise(resolve => setTimeout(resolve, cooldownTime));
      }
    }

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
  async exportPerRAGConfig(model, quantLevel, contextConfig, sessionTimestamp) {
    // Clear EventBus history to reduce memory pressure
    EventBus.clearHistory(EventTypes.METRICS_COLLECTED);
    EventBus.clearHistory(EventTypes.INFERENCE_STARTED);
    EventBus.clearHistory(EventTypes.INFERENCE_COMPLETED);
    EventBus.clearHistory(EventTypes.PREFILL_COMPLETED);
    EventBus.clearHistory(EventTypes.DECODE_COMPLETED);
    EventBus.clearHistory(EventTypes.TOKEN_GENERATED);

    // Export with keepSessionActive=true (session continues for next RAG config)
    // Pass metadata with structured info for export (avoids suffix parsing issues)
    const exportMetadata = {
      model,
      quantLevel,
      ragConfig: contextConfig.label,
      sessionTimestamp
    };
    const exportResult = await this.exportSession(exportMetadata, true);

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
   * Validate experiment preconditions for Latin Square design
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

    // Latin Square requires exactly 4 RAG configs for proper rotation
    if (config.latinSquare?.enabled && config.contextLengths.length !== 4) {
      issues.push(`Latin Square requires exactly 4 RAG configs, got ${config.contextLengths.length}`);
    }

    // Battery-driven stopping config (up to 98% allowed for testing)
    if (config.batteryStopThreshold < 20 || config.batteryStopThreshold > 98) {
      issues.push('Battery stop threshold should be between 20% and 98%');
    }
    if (config.thermalPauseThreshold < 40 || config.thermalPauseThreshold > 55) {
      issues.push('Thermal pause threshold should be between 40°C and 55°C');
    }

    // Check system readiness
    if (!CPUBaselineManager.isReady()) {
      issues.push('CPU baselines not established. Run baseline measurement first.');
    }

    // Check RAG system (isInitialized is a property, not a function)
    if (!RAGService.isInitialized) {
      issues.push('RAG system not initialized');
    }

    // Check if any models are available
    if (this.appContext.downloadedModels && this.appContext.downloadedModels.length === 0) {
      issues.push('No models downloaded');
    }

    // Check pre-computation config
    if (config.preComputation?.enabled && !config.preComputation.cacheInMemory) {
      issues.push('Pre-computation requires cacheInMemory to be enabled');
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  /**
   * Get first timestamp from phase data
   * @param {object} phaseData - Phase data object
   * @returns {number|null} First timestamp
   * @private
   */
  _getFirstTimestamp(phaseData) {
    const allTimestamps = [];
    
    Object.values(phaseData).forEach(metricArray => {
      if (Array.isArray(metricArray) && metricArray.length > 0) {
        allTimestamps.push(metricArray[0].timestamp);
      }
    });
    
    return allTimestamps.length > 0 ? Math.min(...allTimestamps) : null;
  }
  
  /**
   * Get last timestamp from phase data
   * @param {object} phaseData - Phase data object
   * @returns {number|null} Last timestamp
   * @private
   */
  _getLastTimestamp(phaseData) {
    const allTimestamps = [];
    
    Object.values(phaseData).forEach(metricArray => {
      if (Array.isArray(metricArray) && metricArray.length > 0) {
        allTimestamps.push(metricArray[metricArray.length - 1].timestamp);
      }
    });
    
    return allTimestamps.length > 0 ? Math.max(...allTimestamps) : null;
  }

  setupEventListeners() {
    // Listen for inference events to correlate data
    EventBus.subscribe(EventTypes.INFERENCE_STARTED, (data) => {
      this.handleInferenceStarted(data);
    });

    EventBus.subscribe(EventTypes.INFERENCE_COMPLETED, (data) => {
      this.handleInferenceCompleted(data);
    });

    // PREFILL_COMPLETED and DECODE_COMPLETED subscriptions REMOVED
    // Phase metrics now included directly in INFERENCE_COMPLETED event

    EventBus.subscribe(EventTypes.TOKEN_GENERATED, (data) => {
      this.handleTokenGenerated(data);
    });

    EventBus.subscribe(EventTypes.METRICS_COLLECTED, (data) => {
      this.handleSystemMetrics(data);
    });
  }
  
  /**
   * Start a performance tracking session with CPU baseline warmup
   * @param {string} sessionId - Unique session identifier
   * @param {string} sessionType - 'experiment' or 'auto'
   * @param {object} metadata - Optional session metadata
   */
  async startSession(sessionId, sessionType = 'experiment', metadata = {}) {
    // Handle session conflicts
    if (this.isSessionActive && this.sessionType === 'experiment') {
      throw new Error('Performance experiment in progress - cannot start new session');
    }

    // Auto-kill previous auto session, but protect experiment sessions
    if (this.isSessionActive && this.sessionType === 'auto') {
      console.log('🔄 Auto-killing previous auto session to start new one');
      await this.stopSession('auto_replaced');
      
      // Wait for cleanup
      console.log('⏳ Waiting for session cleanup...');
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`📊 Starting performance session: ${sessionId} (${sessionType})`);

    // SIMPLIFIED: Validate that global CPU baselines are available
    console.log('📊 Validating global CPU baseline availability...');
    
    try {
      if (!CPUBaselineManager.isReady()) {
        console.warn('⚠️ Global CPU baselines not established - performance monitoring may be unreliable');
        console.warn('⚠️ Baseline status:', CPUBaselineManager.getBaselineValues());
        
        // Publish warning event
        EventBus.publish(EventTypes.SYSTEM_ERROR, {
          type: 'baseline_not_ready',
          service: 'PerformanceExperimentRunner',
          sessionId,
          message: 'Global CPU baselines not established before session start',
          impact: 'Performance monitoring may be unreliable for this session',
          timestamp: Date.now()
        });
      } else {
        console.log('✅ Global CPU baselines are ready for session');
        const baselineInfo = CPUBaselineManager.getBaselineValues();
        console.log(`📊 Using baseline - Process CPU: ${baselineInfo.averageProcessCpu}%, Measurements: ${baselineInfo.measurementCount}`);
        
        // Publish success event
        EventBus.publish(EventTypes.SYSTEM_INITIALIZED, {
          type: 'baseline_validated',
          service: 'PerformanceExperimentRunner',
          sessionId,
          baselineInfo: {
            processCpuBaseline: baselineInfo.averageProcessCpu,
            measurementCount: baselineInfo.measurementCount,
            isEstablished: baselineInfo.isEstablished
          },
          timestamp: Date.now()
        });
      }
      
      console.log('📊 CPU baseline validation completed - proceeding with session');

    } catch (error) {
      console.error('❌ Error during CPU baseline validation:', error);

      // Publish error event but continue with session
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'baseline_validation_error',
        service: 'PerformanceExperimentRunner',
        sessionId,
        message: 'Error during CPU baseline validation',
        error: error.message,
        impact: 'Session will continue but performance monitoring may be affected',
        timestamp: Date.now()
      });
    }

    // Initialize session state
    this.isSessionActive = true;
    this.currentSessionId = sessionId;
    this.sessionType = sessionType;
    this.sessionStartTime = Date.now();
    this.sessionMetadata = metadata;

    // Initialize session data with unified structure
    this.currentSession = {
      sessionId,
      sessionType,
      startTime: this.sessionStartTime,
      endTime: null,
      metadata,
      inferences: []
    };
    
    // Clear previous data
    this.activeInferences.clear();
    this.completedInferences = [];
    
    // Publish session started event
    EventBus.publish(EventTypes.SESSION_STARTED, {
      sessionId,
      sessionType,
      timestamp: this.sessionStartTime,
      metadata
    });
    
    console.log(`✅ Performance session started: ${sessionId} (${sessionType})`);
    return { sessionId, timestamp: this.sessionStartTime, sessionType };
  }

  /**
   * Stop the current session
   * @param {string} reason - Reason for stopping
   */
  async stopSession(reason = 'manual') {
    if (!this.isSessionActive) {
      console.warn('⚠️ No active session to stop');
      return null;
    }

    console.log(`🛑 Stopping session: ${this.currentSessionId} (${reason})`);
    
    const sessionId = this.currentSessionId;
    const endTime = Date.now();
    const duration = endTime - this.sessionStartTime;
    
    // CRITICAL: Stop all continuous monitoring and metrics collection
    console.log('🛑 Stopping continuous metrics collection...');
    try {
      // Use dynamic imports to avoid circular dependencies
      const { default: SystemMetricsCollector } = await import('./SystemMetricsCollector.js');
      await SystemMetricsCollector.stopMetricsCollection();
      
      // Stop PerfettoLLMTracer monitoring
      const { default: PerfettoLLMTracer } = await import('./PerfettoLLMTracer.js');
      if (PerfettoLLMTracer.nativeInterface && PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring) {
        PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring();
      }
      
      console.log('✅ Continuous metrics collection stopped');
    } catch (error) {
      console.error('❌ Error stopping metrics collection:', error);
    }

    // Finalize current session
    if (this.currentSession) {
      this.currentSession.endTime = endTime;
      this.currentSession.duration = duration;
      this.currentSession.reason = reason;
    }
    
    // Publish session stopped event
    EventBus.publish(EventTypes.SESSION_STOPPED, {
      sessionId,
      timestamp: endTime,
      duration,
      reason,
      metadata: this.sessionMetadata
    });
    
    // Reset state
    this.isSessionActive = false;
    this.sessionType = null;
    this.currentSessionId = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;

    console.log(`✅ Session stopped: ${sessionId}`);
    return { sessionId, endTime, duration, reason };
  }

  /**
   * Export session data to JSON file
   * @param {object} exportInfo - REQUIRED export metadata object {model, quantLevel, ragConfig, sessionTimestamp}
   * @param {boolean} keepSessionActive - If true, don't stop session after export (for incremental exports)
   * @returns {Promise<object>} Export metadata
   */
  async exportSession(exportInfo, keepSessionActive = false) {
    if (!this.isSessionActive || !this.currentSession) {
      throw new Error('No active session to export');
    }

    // FAIL-FAST: Require structured metadata object
    if (!exportInfo || typeof exportInfo !== 'object') {
      throw new Error('exportSession requires structured exportInfo object with {model, quantLevel, ragConfig, sessionTimestamp}');
    }

    const { model, quantLevel, ragConfig, sessionTimestamp } = exportInfo;

    // Validate required fields
    if (!model || !quantLevel || !ragConfig || !sessionTimestamp) {
      throw new Error(`exportSession missing required fields. Got: ${JSON.stringify(exportInfo)}`);
    }

    console.log('📤 Exporting session:', this.currentSessionId, `(${model}/${quantLevel}/${ragConfig})`);

    try {
      // Prepare export data with current RAG config
      const exportData = await this.formatExport(ragConfig);

      // Use ExportPathManager for organized structure
      const filepath = await ExportPathManager.getSystemLevelFilePath(
        model,
        quantLevel,
        ragConfig,
        sessionTimestamp
      );

      // Construct filename
      const cleanModel = model.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-_.]/g, '');
      const cleanQuant = quantLevel.replace('.gguf', '');
      const filename = `performance_experiment_${cleanModel}_${cleanQuant}_${ragConfig}_${sessionTimestamp}.json`;

      try {
        await require('react-native-fs').writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf8');
      } catch (writeError) {
        console.error('❌ Failed to save file:', writeError);
        throw writeError; // FAIL-FAST: Don't continue if file write fails
      }

      // Publish export event
      EventBus.publish(EventTypes.SESSION_EXPORTED, {
        sessionId: this.currentSessionId,
        exportPath: filepath,
        filename,
        timestamp: Date.now(),
        metadata: { recordCount: this.completedInferences.length }
      });

      // Only stop session if this is a final export (not incremental)
      if (!keepSessionActive) {
        await this.stopSession('exported');
        console.log('✅ Session exported and stopped');
      } else {
        console.log('✅ Session exported (session remains active for incremental export)');
      }

      return {
        ...exportData,
        filename,
        path: filepath
      };

    } catch (error) {
      console.error('❌ Failed to export session:', error);

      // Publish error event
      EventBus.publish(EventTypes.SESSION_ERROR, {
        sessionId: this.currentSessionId,
        error: error.message,
        timestamp: Date.now(),
        operation: 'export'
      });

      throw error;
    }
  }

  /**
   * Transform flat reading to nested structure for JSON export
   * @param {object} flatReading - Flat metrics reading
   * @returns {object} Nested reading structure
   */
  nestReadingForExport(flatReading) {
    return {
      ...(flatReading.tokenId !== undefined && { tokenId: flatReading.tokenId }),
      timestamp: flatReading.timestamp,
      cpu: {
        // IMPORTANT: Only process-level CPU available due to Android permission constraints
        // System-level CPU requires READ_PROC_STAT permission (unavailable in user builds)
        // Process CPU = this app's CPU usage percentage (not device-wide)
        process: flatReading.processCpu
      },
      memory: {
        system: flatReading.systemMemory,
        process: flatReading.processMemory
      },
      dvfs: {
        frequenciesKhz: flatReading.dvfs_frequenciesKhz,
        timestamp: flatReading.dvfs_timestamp
      },
      battery: {
        level: flatReading.battery_level,
        currentDraw: flatReading.battery_currentDraw,
        charge: flatReading.battery_charge,
        voltage: flatReading.battery_voltage,
        temperature: flatReading.battery_temperature,
        status: flatReading.battery_status
      },
      thermal: {
        deviceStatus: flatReading.thermal_deviceStatus,
        throttlingActive: flatReading.thermal_throttlingActive,
        timestamp: flatReading.thermal_timestamp
      }
    };
  }

  /**
   * Format clean research dataset for export - v5.0.0 schema (unified with quality)
   * Uses shared ExperimentSchemaFormatter for consistency
   *
   * @param {string|null} currentRagConfig - Current RAG config label (for incremental exports)
   */
  async formatExport(currentRagConfig = null) {
    const session = this.currentSession;
    const endTime = Date.now();

    // Find the contextConfig for this RAG config to get target tokens and cooldown
    const contextConfig = currentRagConfig
      ? PERFORMANCE_EXPERIMENT_CONFIG.contextLengths.find(c => c.label === currentRagConfig)
      : null;

    // Build ragConfiguration object (singular - only this export's config)
    let ragConfiguration = null;
    if (currentRagConfig && contextConfig) {
      const cooldownMs = this.appContext.getCooldownTime(
        contextConfig,
        PERFORMANCE_EXPERIMENT_CONFIG.models[0]
      );

      ragConfiguration = {
        [currentRagConfig]: {
          targetTokens: contextConfig.tokens,
          cooldownMs: cooldownMs
        }
      };
    }

    // Prepare experiment configuration
    const config = {
      models: PERFORMANCE_EXPERIMENT_CONFIG.models,
      quantizations: PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels,
      ragConfiguration: ragConfiguration,  // Singular - only this export's config
      queries: PERFORMANCE_EXPERIMENT_CONFIG.testQueries.map(q => q.id),
      repetitions: PERFORMANCE_EXPERIMENT_CONFIG.repetitionsPerConfig,
      maxTokensPerInference: PERFORMANCE_EXPERIMENT_CONFIG.maxTokensPerInference,
      cooldownStrategy: PERFORMANCE_EXPERIMENT_CONFIG.cooldownStrategy,
      clearKVCacheBetweenReps: PERFORMANCE_EXPERIMENT_CONFIG.clearKVCacheBetweenReps
    };

    // Prepare inferences with nested phases for export
    // Transform flat readings back to nested structure for JSON
    // NOTE: Removed contextLength field - use phases.prefill.tokenCount for actual context
    const inferences = this.completedInferences.map(inference => ({
      experimentId: inference.experimentId,
      model: inference.model,
      // contextLength removed - redundant with ragTargetTokens in metadata
      prompt: inference.prompt,
      response: inference.response,
      startTime: inference.startTime,
      endTime: inference.endTime,
      totalDuration: inference.totalDuration,
      phases: {
        prefill: {
          ...inference.phases.prefill,
          readings: inference.phases.prefill.readings.map(r => this.nestReadingForExport(r))
        },
        decode: {
          ...inference.phases.decode,
          readings: inference.phases.decode.readings.map(r => this.nestReadingForExport(r))
        }
      }
    }));

    // Prepare custom metadata (if any)
    const exportMetadata = session.metadata ? { customMetadata: session.metadata } : {};

    // Note: RAG config info now in config.ragConfiguration, no need for separate fields

    // Use shared formatter for consistency
    return formatPerformanceExport({
      sessionId: session.sessionId,
      sessionType: session.sessionType,
      startTime: session.startTime,
      endTime: endTime,
      config,
      inferences,
      customMetadata: exportMetadata
    });
  }

  // Event handlers
  handleInferenceStarted(data) {
    if (!this.isSessionActive) return;

    // Use harmonized field names (matches quality experiment schema)
    const inferenceData = {
      experimentId: data.inferenceId,  // Renamed from inferenceId
      model: data.modelName,            // Renamed from modelName
      contextLength: data.contextLength,
      prompt: data.promptQuery,
      response: null,
      startTime: data.timestamp,
      endTime: null,
      totalDuration: null,
      phases: {
        prefill: {
          duration: null,
          tokenCount: null,
          tokensPerSecond: null,
          readings: [] // Will be populated during prefill phase
        },
        decode: {
          duration: null,
          tokenCount: null,
          tokensPerSecond: null,
          readings: []
        }
      }
    };

    this.activeInferences.set(data.inferenceId, inferenceData);
    console.log(`🔬 Session tracking inference: ${data.inferenceId}`);
  }

  handleInferenceCompleted(data) {
    if (!this.isSessionActive) return;

    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {

      // Top-level coordination data (no performance metrics)
      inferenceData.response = data.response;
      inferenceData.endTime = data.timestamp;
      inferenceData.totalDuration = data.duration;

      // Populate prefill/decode metrics from event data (event-driven pattern)
      // PerfettoLLMTracer includes phaseMetrics in INFERENCE_COMPLETED event
      // ALL performance data (tokens, durations, TPS) lives in phases
      if (data.phaseMetrics) {
        if (data.phaseMetrics.prefill) {
          inferenceData.phases.prefill.duration = data.phaseMetrics.prefill.duration;
          inferenceData.phases.prefill.tokenCount = data.phaseMetrics.prefill.tokenCount;
          inferenceData.phases.prefill.tokensPerSecond = data.phaseMetrics.prefill.tokensPerSecond;
        }

        if (data.phaseMetrics.decode) {
          inferenceData.phases.decode.duration = data.phaseMetrics.decode.duration;
          inferenceData.phases.decode.tokenCount = data.phaseMetrics.decode.tokenCount;
          inferenceData.phases.decode.tokensPerSecond = data.phaseMetrics.decode.tokensPerSecond;
        }
      }

      // Create inference data with performanceSummary instead of systemMetrics
      const inferenceRecord = {
        ...inferenceData,
        recordedAt: Date.now(),
        success: true
      };

      // Move to completed
      this.completedInferences.push(inferenceRecord);
      this.activeInferences.delete(data.inferenceId);

      // Add to current session
      if (this.currentSession) {
        this.currentSession.inferences.push(inferenceRecord);
      }

      console.log(`✅ Completed tracking inference: ${data.inferenceId} (${this.completedInferences.length} total)`);
    }
  }

  // handlePrefillCompleted() and handleDecodeCompleted() REMOVED
  // Phase metrics are now included directly in INFERENCE_COMPLETED event
  // No separate PREFILL_COMPLETED or DECODE_COMPLETED events are published

  handleTokenGenerated(data) {
    if (!this.isSessionActive) return;

    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      // Store ONLY in decode readings - single source of truth
      // Data stored FLAT for performance, re-nested during export
      const sm = data.systemMetrics; // Shorthand for readability
      inferenceData.phases.decode.readings.push({
        tokenId: data.tokenId,
        timestamp: data.timestamp,
        processCpu: sm.processCpu,
        systemMemory: sm.systemMemory,
        processMemory: sm.processMemory,
        dvfs_frequenciesKhz: sm.dvfs_frequenciesKhz,
        dvfs_timestamp: sm.dvfs_timestamp,
        dvfs_valid: sm.dvfs_valid,
        battery_level: sm.battery_level,
        battery_currentDraw: sm.battery_currentDraw,
        battery_charge: sm.battery_charge,
        battery_voltage: sm.battery_voltage,
        battery_temperature: sm.battery_temperature,
        battery_status: sm.battery_status,
        thermal_deviceStatus: sm.thermal_deviceStatus,
        thermal_throttlingActive: sm.thermal_throttlingActive,
        thermal_timestamp: sm.thermal_timestamp,
        thermal_valid: sm.thermal_valid
      });
    }
  }

  handleSystemMetrics(data) {
    if (!this.isSessionActive) {
      // Silently ignore metrics after session stops (expected due to async event delivery)
      return;
    }

    // ENHANCED: Accumulate metrics for active inferences during prefill phase
    // Data is now stored FLAT for performance, re-nested during export only
    if (data.purpose === 'prefill' && this.activeInferences.size > 0) {
      // Add flat metrics reading to all active inferences during prefill
      for (const inferenceData of this.activeInferences.values()) {
        if (inferenceData.phases.prefill && inferenceData.phases.prefill.readings) {
          // Store flat structure directly (30-40% less overhead)
          const reading = {
            timestamp: data.timestamp,
            processCpu: data.processCpu,
            systemMemory: data.systemMemory,
            processMemory: data.processMemory,
            dvfs_frequenciesKhz: data.dvfs_frequenciesKhz,
            dvfs_timestamp: data.dvfs_timestamp,
            dvfs_valid: data.dvfs_valid,
            battery_level: data.battery_level,
            battery_currentDraw: data.battery_currentDraw,
            battery_charge: data.battery_charge,
            battery_voltage: data.battery_voltage,
            battery_temperature: data.battery_temperature,
            battery_status: data.battery_status,
            thermal_deviceStatus: data.thermal_deviceStatus,
            thermal_throttlingActive: data.thermal_throttlingActive,
            thermal_timestamp: data.thermal_timestamp,
            thermal_valid: data.thermal_valid
          };

          inferenceData.phases.prefill.readings.push(reading);
        }
      }
    }

    // NOTE: Quality validation removed to minimize overhead during collection
    // Data quality checks now done during analysis (see analyze_data_quality() in metrics_utils.py)
  }

  // Public API
  getSessionInfo() {
    return {
      isActive: this.isSessionActive,
      sessionId: this.currentSessionId,
      sessionType: this.sessionType,
      startTime: this.sessionStartTime,
      duration: this.sessionStartTime ? Date.now() - this.sessionStartTime : 0,
      activeInferences: this.activeInferences.size,
      completedInferences: this.completedInferences.length
    };
  }

  getCurrentSession() {
    return this.currentSession;
  }

  /**
   * Clear session data after export to free memory
   * Preserves session state but clears completed inferences and event history
   * Used for incremental exports during long experiments
   */
  async clearSessionData() {
    // Clear completed inferences (already exported)
    const clearedCount = this.completedInferences.length;
    this.completedInferences = [];

    // Clear active inferences (should be empty after inference completes)
    this.activeInferences.clear();

    // Clear EventBus history for experiment-related events to free memory
    // Note: METRICS_COLLECTED is already cleared before export in App.tsx (to reduce stringification peak)
    // This is a safety cleanup for any remaining event history (already cleared pre-export)
    EventBus.clearHistory(EventTypes.INFERENCE_STARTED);
    EventBus.clearHistory(EventTypes.INFERENCE_COMPLETED);
    EventBus.clearHistory(EventTypes.PREFILL_COMPLETED);
    EventBus.clearHistory(EventTypes.DECODE_COMPLETED);
    EventBus.clearHistory(EventTypes.TOKEN_GENERATED);
    EventBus.clearHistory(EventTypes.METRICS_COLLECTED);

    // Note: Keep session state (isSessionActive, currentSessionId, etc.)
    // so we can continue collecting data for next RAG config
    // Note: Keep EventBus listeners active so next RAG config can collect data

    console.log(`✅ Cleared ${clearedCount} completed inferences and EventBus history`);

    // Force garbage collection hint (not guaranteed in JS)
    if (global.gc) {
      global.gc();
      console.log('🗑️ Garbage collection requested');
    }
  }

  resetSession() {
    console.log('🔄 Force resetting session state');

    const sessionId = this.currentSessionId;

    // Publish stop event if there was an active session
    if (this.isSessionActive && sessionId) {
      EventBus.publish(EventTypes.SESSION_STOPPED, {
        sessionId,
        timestamp: Date.now(),
        reason: 'reset',
        metadata: this.sessionMetadata
      });
    }

    // Reset state
    this.isSessionActive = false;
    this.sessionType = null;
    this.currentSessionId = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;
    this.currentSession = null;

    // Clear data
    this.activeInferences.clear();
    this.completedInferences = [];

    console.log('✅ Session state reset complete');
  }

  /**
   * Hard reset all state for experiment cleanup (Phase 1)
   * Force resets all session state without graceful cleanup
   * Does NOT publish events to avoid state pollution
   */
  async hardReset() {
    console.log('🔥 PerformanceExperimentRunner: Performing hard reset for experiment cleanup');

    // CRITICAL FIX: Stop all continuous monitoring and metrics collection
    console.log('🛑 PerformanceExperimentRunner: Stopping continuous metrics collection...');
    try {
      // Use dynamic imports to avoid circular dependencies
      const { default: SystemMetricsCollector } = await import('./SystemMetricsCollector.js');
      SystemMetricsCollector.stopContinuousCollection();

      // Stop PerfettoLLMTracer monitoring
      const { default: PerfettoLLMTracer } = await import('./PerfettoLLMTracer.js');
      if (PerfettoLLMTracer.nativeInterface && PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring) {
        PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring();
      }

      console.log('✅ PerformanceExperimentRunner: Continuous metrics collection stopped during hard reset');
    } catch (error) {
      console.error('❌ PerformanceExperimentRunner: Error stopping metrics collection during hard reset:', error);
    }

    // Force reset all session state without graceful cleanup
    this.isSessionActive = false;
    this.currentSessionId = null;
    this.sessionType = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;

    // Clear session data collection
    this.currentSession = null;

    // Clear inference tracking - force clear without events
    this.activeInferences.clear();
    this.completedInferences = [];

    // Clear Latin Square experiment state
    this.preComputedContexts.clear();
    this.currentSessionNumber = 0;
    this.experimentCancelled = false;
    this.batchInferences = [];

    // Clear null value tracking if exists
    if (this.nullValueIncidents) {
      this.nullValueIncidents = [];
    }

    console.log('✅ PerformanceExperimentRunner: Hard reset completed - all state cleared');
  }

  /**
   * Cancel the current experiment
   * Sets flag that will be checked at next opportunity
   */
  cancelExperiment() {
    console.log('🛑 PerformanceExperimentRunner: Cancel requested');
    this.experimentCancelled = true;
  }

  /**
   * Verify clean state for pre-experiment validation (Phase 1)
   * Returns boolean indicating if manager is in clean state
   * Fast operation - no async dependencies
   */
  verifyCleanState() {
    const isClean =
      !this.isSessionActive &&
      this.currentSessionId === null &&
      this.sessionType === null &&
      this.sessionStartTime === null &&
      this.sessionMetadata === null &&
      this.currentSession === null &&
      this.activeInferences.size === 0 &&
      this.completedInferences.length === 0 &&
      this.preComputedContexts.size === 0 &&
      this.currentSessionNumber === 0 &&
      !this.experimentCancelled &&
      this.batchInferences.length === 0;

    if (!isClean) {
      console.warn('⚠️ PerformanceExperimentRunner: State not clean:', {
        isSessionActive: this.isSessionActive,
        hasSessionId: !!this.currentSessionId,
        hasSessionType: !!this.sessionType,
        hasCurrentSession: !!this.currentSession,
        activeInferences: this.activeInferences.size,
        completedInferences: this.completedInferences.length,
        preComputedContexts: this.preComputedContexts.size,
        currentSessionNumber: this.currentSessionNumber,
        experimentCancelled: this.experimentCancelled,
        batchInferences: this.batchInferences.length
      });
    }

    return isClean;
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 PerformanceExperimentRunner destroying...');

    // Stop active session
    if (this.isSessionActive) {
      this.stopSession('destroyed');
    }

    // Clear all data
    this.activeInferences.clear();
    this.completedInferences = [];
    this.currentSession = null;

    console.log('✅ PerformanceExperimentRunner destroyed');
  }
}

// Export only the class - no singleton for fast-fail behavior
export default PerformanceExperimentRunner;