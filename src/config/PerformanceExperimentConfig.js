// src/config/PerformanceExperimentConfig.js
// Performance Experiment Configuration for System-Level Metrics Testing
//
// DESIGN: Latin Square Randomization with Battery-Driven Stopping
// This design addresses confounding issues in sequential RAG testing by:
// 1. Randomizing RAG order within each session (Latin Square pattern)
// 2. Allowing continuous thermal buildup (no cooldowns between sessions)
// 3. Running until battery depletes to 30% (common range across all models)
// 4. Pre-computing all RAG contexts before measurement phase
//
// MEASURES: CPU/GPU frequency, battery consumption, thermal behavior, latency,
//           throughput, memory usage, DVFS response, thermal throttling
//
// FRAMEWORK: PISA 2018 Financial Literacy Assessment (shared with QualityExperimentConfig)
// Questions are defined in BaseQuestions.js
//
// See PROPOSED_EXPERIMENT_SPEC.md for full design rationale

// Import shared questions and constants from BaseQuestions.js
import {
  ALL_QUESTIONS,
  PERFORMANCE_DEFAULT_QUESTION_IDS,
  PISA_LEVELS,
  PISA_CONTENT_AREAS,
  PISA_COGNITIVE_PROCESSES,
  QUESTION_CATEGORIES,
  getPerformanceDefaultQuestions,
  getAllQuestions,
  getQuestionsByIds,
  getQuestionsByCategory,
  getPISACoverageSummary,
  validateQuestion
} from './BaseQuestions';

// Re-export for convenience
export {
  PISA_LEVELS,
  PISA_CONTENT_AREAS,
  PISA_COGNITIVE_PROCESSES,
  QUESTION_CATEGORIES,
  getPISACoverageSummary,
  validateQuestion
};

// Token count constants - single source of truth for RAG token targets
const TOKEN_COUNTS = {
  noRAG: 35,        // Baseline (actual: 31-42 depending on query length)
  lightRAG: 700,    // Light RAG context
  mediumRAG: 1200,  // Medium RAG context
  heavyRAG: 2400    // Heavy RAG context
};

export const PERFORMANCE_EXPERIMENT_CONFIG = {
  // ============================================================================
  // MODEL CONFIGURATION
  // ============================================================================

  // Models to test (only include models that are downloaded)
  models: [
    "Gemma-3-270m-it",
    "Qwen2.5-0.5B-Instruct",
    "Llama-3.2-1B-Instruct",
  ],

  // Quantization levels (Q8_0 for highest quality baseline)
  quantizationLevels: [
    "Q8_0.gguf"
  ],

  // ============================================================================
  // RAG CONFIGURATION
  // ============================================================================

  // RAG context configurations for Latin Square randomization
  // Each session tests all 4 configs in randomized order
  contextLengths: [
    { tokens: TOKEN_COUNTS.noRAG,     label: "no_rag" },
    { tokens: TOKEN_COUNTS.lightRAG,  label: "light_rag" },
    { tokens: TOKEN_COUNTS.mediumRAG, label: "medium_rag" },
    { tokens: TOKEN_COUNTS.heavyRAG,  label: "heavy_rag" }
  ],

  // ============================================================================
  // TEST QUERIES
  // ============================================================================

  // Questions from BaseQuestions.js - default is 3 questions optimized for performance analysis
  // (varying output lengths across PISA levels 2, 3, 4)
  // Can be customized via setTestQueries() for UI-driven configuration
  testQueries: getPerformanceDefaultQuestions(),

  // ============================================================================
  // LATIN SQUARE DESIGN
  // ============================================================================

  /**
   * Latin Square randomization breaks confounding between RAG config and sequence position.
   * Each session rotates RAG order:
   *   Session 1: [no_rag, light_rag, medium_rag, heavy_rag]
   *   Session 2: [light_rag, medium_rag, heavy_rag, no_rag]
   *   Session 3: [medium_rag, heavy_rag, no_rag, light_rag]
   *   Session 4: [heavy_rag, no_rag, light_rag, medium_rag]
   *   Pattern repeats for sessions 5+
   */
  latinSquare: {
    enabled: true,
    // Base order - rotated by (sessionNumber - 1) % 4 positions
    baseOrder: [0, 1, 2, 3]  // Indices into contextLengths array
  },

  // ============================================================================
  // STOPPING CRITERIA
  // ============================================================================

  /**
   * Battery-driven stopping replaces fixed repetitions.
   * Provides common battery range (100% → 30%) across all models for valid comparison.
   */
  batteryStopThreshold: 30,  // Stop when battery < 30%

  /**
   * Thermal pause threshold for safety.
   * If temperature exceeds this, pause experiment and wait for cooldown.
   */
  thermalPauseThreshold: 50,     // Pause if > 50°C
  thermalPauseDuration: 180000,  // 3 minutes pause

  /**
   * Maximum inference timeout (safety net for hung inferences)
   */
  maxInferenceTime: 120000,  // 2 minutes

  // ============================================================================
  // EXPORT CONFIGURATION
  // ============================================================================

  /**
   * Batch export to prevent OOM errors and data loss.
   * Data exported every N inferences with immediate validation.
   */
  batchExportSize: 20,  // Export every 20 inferences

  /**
   * Export directory structure:
   * experiment_data/performance/v2/{model}_{quant}/
   *   session_{N}_inferences_{start}-{end}.json
   */
  exportSettings: {
    format: 'json',
    schemaVersion: '6.1.0',  // Bumped for Latin Square design
    dataSource: 'performance_experiment_runner_v3.0.0',
    includeRagContext: true,
    includeGroundTruth: true,  // Include for quality-performance correlation
    validateOnExport: true     // Fail-fast if export fails
  },

  // ============================================================================
  // SESSION CONFIGURATION
  // ============================================================================

  /**
   * Session structure:
   * 1. Battery check (stop if < threshold)
   * 2. Determine RAG order (Latin Square rotation)
   * 3. For each query:
   *    - For each RAG config (in randomized order):
   *      - Load pre-computed context
   *      - Run inference
   *      - Collect metrics
   *    - Reload model (clear KV cache)
   * 4. Export batch if threshold reached
   * 5. Continue to next session (no cooldown)
   */
  session: {
    trackEveryToken: true,           // Detailed token-level tracing
    includeSystemCorrelation: true,  // CPU/memory correlation
    bufferSizeMB: 100,               // Perfetto trace buffer
    experimentMode: true,

    // Inter-inference delay (metric collection only, not thermal recovery)
    interInferenceDelay: 5000,  // 5 seconds between inferences

    // Model reload between queries to clear KV cache
    reloadBetweenQueries: true,

    // NO cooldown between sessions (continuous thermal buildup)
    cooldownBetweenSessions: false
  },

  // ============================================================================
  // PRE-COMPUTATION CONFIGURATION
  // ============================================================================

  /**
   * Pre-compute all RAG contexts before measurement phase.
   * Eliminates retrieval overhead from inference metrics.
   * Total contexts = queries × RAG configs = 12 × 4 = 48
   */
  preComputation: {
    enabled: true,
    validateContexts: true,       // Verify all contexts exist before starting
    tokenTolerance: 0.10,         // Accept ±10% of target token count
    cacheInMemory: true           // Keep contexts in memory during experiment
  },

  // ============================================================================
  // METRICS COLLECTION
  // ============================================================================

  /**
   * Model-specific collection frequencies.
   * Larger models need slower sampling to avoid overlap warnings.
   */
  modelSpecificFrequencies: {
    "Gemma-3-270m-it": {
      no_rag: 30,
      light_rag: 60,
      medium_rag: 60,
      heavy_rag: 80
    },
    "Qwen2.5-0.5B-Instruct": {
      no_rag: 70,
      light_rag: 90,
      medium_rag: 90,
      heavy_rag: 110
    },
    "Llama-3.2-1B-Instruct": {
      no_rag: 100,
      light_rag: 120,
      medium_rag: 120,
      heavy_rag: 140
    },
    "Gemma-3n-E2B-it": {
      no_rag: 100,
      light_rag: 150,
      medium_rag: 150,
      heavy_rag: 180
    }
  },

  // Default frequency if model not in list
  defaultCollectionFrequency: 100,

  // ============================================================================
  // PROGRESS TRACKING
  // ============================================================================

  progress: {
    updateIntervalMs: 500,
    showDetailedStatus: true,
    estimateTimeRemaining: true,
    showBatteryStatus: true,
    showThermalStatus: true,
    showSessionProgress: true
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get the Latin Square RAG order for a given session number
 * @param {number} sessionNumber - 1-indexed session number
 * @returns {Array<number>} Indices into contextLengths array
 */
export const getLatinSquareOrder = (sessionNumber) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  if (!config.latinSquare.enabled) {
    return config.latinSquare.baseOrder;
  }

  const rotation = (sessionNumber - 1) % config.contextLengths.length;
  const order = [...config.latinSquare.baseOrder];

  // Rotate array by 'rotation' positions
  for (let i = 0; i < rotation; i++) {
    order.push(order.shift());
  }

  return order;
};

/**
 * Get RAG configs in Latin Square order for a session
 * @param {number} sessionNumber - 1-indexed session number
 * @returns {Array<Object>} contextLengths in randomized order
 */
export const getRAGConfigsForSession = (sessionNumber) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const order = getLatinSquareOrder(sessionNumber);
  return order.map(idx => config.contextLengths[idx]);
};

/**
 * Get collection frequency for a context/model combination
 * @param {Object} contextConfig - Context config with label
 * @param {string} modelName - Model name
 * @returns {number} Collection frequency in ms
 */
export const getCollectionFrequency = (contextConfig, modelName = null) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const contextLabel = contextConfig.label;

  if (modelName && config.modelSpecificFrequencies[modelName]) {
    const freq = config.modelSpecificFrequencies[modelName][contextLabel];
    if (freq) return freq;
  }

  return config.defaultCollectionFrequency;
};

/**
 * Calculate total pre-computed contexts needed
 * @returns {number} Total context count
 */
export const getTotalPreComputedContexts = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  return config.testQueries.length * config.contextLengths.length;
};

/**
 * Calculate inferences per session
 * @returns {number} Inferences per session
 */
export const getInferencesPerSession = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  return config.testQueries.length * config.contextLengths.length;
};

/**
 * Estimate total sessions for a model based on battery depletion
 * @param {string} modelName - Model name
 * @returns {Object} Estimated sessions and runtime
 */
export const estimateSessionsForModel = (modelName) => {
  // Empirical battery depletion rates (% per hour)
  const depletionRates = {
    "Gemma-3-270m-it": 8,      // ~12.5 hours to deplete 100%
    "Qwen2.5-0.5B-Instruct": 12,  // ~8.3 hours
    "Llama-3.2-1B-Instruct": 15,  // ~6.7 hours
    "Gemma-3n-E2B-it": 18         // ~5.5 hours
  };

  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const rate = depletionRates[modelName] || 12;
  const batteryRange = 100 - config.batteryStopThreshold;  // 70%
  const hoursToDeplete = batteryRange / rate;

  // Estimate session duration (queries × RAG configs × avg inference time + reloads)
  const inferencesPerSession = getInferencesPerSession();
  const avgInferenceSeconds = 30;  // Conservative average
  const reloadsPerSession = config.testQueries.length;
  const reloadSeconds = 2;
  const delaySeconds = config.session.interInferenceDelay / 1000;

  const sessionDurationMinutes = (
    (inferencesPerSession * avgInferenceSeconds) +
    (reloadsPerSession * reloadSeconds) +
    (inferencesPerSession * delaySeconds)
  ) / 60;

  const estimatedSessions = Math.floor((hoursToDeplete * 60) / sessionDurationMinutes);
  const estimatedInferences = estimatedSessions * inferencesPerSession;

  return {
    modelName,
    batteryRange: `100% → ${config.batteryStopThreshold}%`,
    estimatedHours: hoursToDeplete.toFixed(1),
    sessionDurationMinutes: sessionDurationMinutes.toFixed(1),
    estimatedSessions,
    estimatedInferences,
    inferencesPerSession
  };
};

/**
 * Get experiment summary for display
 * @returns {Object} Summary statistics
 */
export const getExperimentSummary = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;

  const modelEstimates = config.models.map(m => estimateSessionsForModel(m));
  const totalEstimatedInferences = modelEstimates.reduce((sum, e) => sum + e.estimatedInferences, 0);
  const totalEstimatedHours = modelEstimates.reduce((sum, e) => sum + parseFloat(e.estimatedHours), 0);

  return {
    design: 'Latin Square with Battery-Driven Stopping',
    models: config.models.length,
    quantizationLevels: config.quantizationLevels.length,
    ragConfigs: config.contextLengths.length,
    queries: config.testQueries.length,
    preComputedContexts: getTotalPreComputedContexts(),
    inferencesPerSession: getInferencesPerSession(),
    batteryRange: `100% → ${config.batteryStopThreshold}%`,
    thermalRange: `25°C → 45°C (pause at ${config.thermalPauseThreshold}°C)`,
    modelEstimates,
    totalEstimatedInferences,
    totalEstimatedHours: totalEstimatedHours.toFixed(1),
    pisaCoverage: getPISACoverageSummary(config.testQueries)
  };
};

/**
 * Validate experiment configuration
 * @returns {Object} { valid: boolean, issues: string[] }
 */
export const validateExperimentConfig = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const issues = [];

  if (config.models.length === 0) {
    issues.push("No models configured");
  }

  if (config.quantizationLevels.length === 0) {
    issues.push("No quantization levels configured");
  }

  if (config.testQueries.length === 0) {
    issues.push("No test queries configured");
  }

  if (config.contextLengths.length === 0) {
    issues.push("No RAG configurations defined");
  }

  // Up to 98% allowed for quick testing
  if (config.batteryStopThreshold < 20 || config.batteryStopThreshold > 98) {
    issues.push("Battery threshold should be between 20% and 98%");
  }

  if (config.thermalPauseThreshold < 40 || config.thermalPauseThreshold > 55) {
    issues.push("Thermal threshold should be between 40°C and 55°C");
  }

  // Validate queries have required fields
  const invalidQueries = config.testQueries.filter(q => !validateQuestion(q).valid);
  if (invalidQueries.length > 0) {
    issues.push(`${invalidQueries.length} queries have invalid format`);
  }

  return {
    valid: issues.length === 0,
    issues
  };
};

/**
 * Generate unique experiment ID
 */
export const generateExperimentId = (model, quantLevel, contextConfig, queryId, sessionNumber) => {
  const timestamp = Date.now();
  const contextLabel = contextConfig.label || contextConfig.tokens;
  return `perf_${timestamp}_${model.split('-')[0]}_${quantLevel.split('.')[0]}_${contextLabel}_${queryId}_s${sessionNumber}`;
};

/**
 * Update test queries at runtime (for UI configuration)
 * @param {Array} queries - New query set
 */
export const setTestQueries = (queries) => {
  const invalidQueries = queries.filter(q => !validateQuestion(q).valid);
  if (invalidQueries.length > 0) {
    console.warn(`${invalidQueries.length} invalid queries provided`);
  }
  PERFORMANCE_EXPERIMENT_CONFIG.testQueries = queries;
};

/**
 * Reset test queries to default set (3 performance-optimized questions)
 */
export const resetToDefaultQueries = () => {
  PERFORMANCE_EXPERIMENT_CONFIG.testQueries = getPerformanceDefaultQuestions();
};

/**
 * Get available questions for UI selection
 * @returns {Array} All questions with selection state
 */
export const getAvailableQuestionsForSelection = () => {
  const selectedIds = PERFORMANCE_EXPERIMENT_CONFIG.testQueries.map(q => q.id);
  return getAllQuestions().map(q => ({
    ...q,
    selected: selectedIds.includes(q.id)
  }));
};

/**
 * Format export data for a batch of inferences
 * @param {Array} inferences - Inference results
 * @param {Object} sessionInfo - Session metadata
 * @returns {Object} Formatted export object
 */
export const formatPerformanceExport = (inferences, sessionInfo = {}) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;

  return {
    schemaVersion: config.exportSettings.schemaVersion,
    dataSource: config.exportSettings.dataSource,
    exportTimestamp: new Date().toISOString(),

    sessionInfo: {
      sessionId: sessionInfo.sessionId,
      sessionNumber: sessionInfo.sessionNumber,
      model: sessionInfo.model,
      quantization: sessionInfo.quantization,
      latinSquareOrder: sessionInfo.latinSquareOrder,
      startBattery: sessionInfo.startBattery,
      endBattery: sessionInfo.endBattery,
      startTemp: sessionInfo.startTemp,
      endTemp: sessionInfo.endTemp,
      startTime: sessionInfo.startTime,
      endTime: sessionInfo.endTime
    },

    experimentConfig: {
      design: 'latin_square_battery_driven',
      batteryThreshold: config.batteryStopThreshold,
      thermalPauseThreshold: config.thermalPauseThreshold,
      ragConfigs: config.contextLengths.map(c => c.label),
      queryCount: config.testQueries.length
    },

    summary: {
      totalInferences: inferences.length
    },

    inferences: inferences
  };
};

// Export token counts for consistency with other modules
export { TOKEN_COUNTS };

export default PERFORMANCE_EXPERIMENT_CONFIG;
