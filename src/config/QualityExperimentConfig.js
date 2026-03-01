// src/config/QualityExperimentConfig.js
// Quality Evaluation Configuration for Financial Literacy Benchmarking
//
// PURPOSE: Evaluate response quality, factual accuracy, and RAG effectiveness
// DIFFERS FROM PerformanceExperimentConfig.js:
//   - NO hardware metrics collection (CPU, memory, battery, thermal)
//   - NO token limit (allow full natural responses)
//   - NO thermal management (fewer repetitions, quality-focused)
//   - Focus on output quality, hallucination detection, RAG impact
//
// FRAMEWORK: PISA 2018 Financial Literacy Assessment (OECD, 2019)
// Questions are defined in BaseQuestions.js and shared with PerformanceExperimentConfig.js
//
// References:
// - OECD (2019). PISA 2018 Assessment and Analytical Framework. OECD Publishing.
// - OECD (2020). PISA 2018 Results (Volume IV): Are Students Smart about Money?

// Import shared questions and constants from BaseQuestions.js
import {
  ALL_QUESTIONS,
  QUALITY_DEFAULT_QUESTION_IDS,
  PISA_LEVELS,
  PISA_CONTENT_AREAS,
  PISA_COGNITIVE_PROCESSES,
  QUESTION_CATEGORIES,
  getQualityDefaultQuestions,
  getAllQuestions,
  getQuestionsByIds,
  getQuestionsByPISALevel,
  getQuestionsByContentArea,
  getQuestionsByCategory,
  getCalculationQueries,
  getConsumerSafetyQueries,
  getGroundTruthForQuery,
  getPISACoverageSummary,
  validateQuestion
} from './BaseQuestions';

// Re-export constants for backward compatibility
export {
  PISA_LEVELS,
  PISA_CONTENT_AREAS,
  PISA_COGNITIVE_PROCESSES,
  QUESTION_CATEGORIES,
  getQuestionsByPISALevel,
  getQuestionsByContentArea,
  getQuestionsByCategory,
  getCalculationQueries,
  getConsumerSafetyQueries,
  getGroundTruthForQuery,
  getPISACoverageSummary,
  validateQuestion
};

// Token count constants for RAG intensity levels
const TOKEN_COUNTS = {
  noRAG: 35,
  lightRAG: 700,
  mediumRAG: 1200,
  heavyRAG: 2400
};

export const QUALITY_EXPERIMENT_CONFIG = {
  // ========== Model Selection ==========
  // Models to evaluate for output quality
  // Use same models as performance experiments for direct comparison
  // NOTE: Model names MUST match keys in ModelConfig.js HF_TO_GGUF (case-sensitive!)
  models: [
    "Gemma-3-270m-it",
    "Qwen2.5-0.5B-Instruct",           // 0.5B parameters - smallest model
    "Llama-3.2-1B-Instruct",           // 1B parameters - balanced model
    "Gemma-3n-E2B-it"
  ],

  // Quantization levels (use Q8_0 for quality baseline)
  quantizationLevels: [
    "Q8_0.gguf"     // 8-bit quantization (highest quality)
  ],

  // ========== RAG Configurations ==========
  // Token-based context sizes for precise experimental control
  // (document count varies based on chunk sizes to fill token budget)
  contextLengths: [
    { tokens: TOKEN_COUNTS.noRAG,     label: "no_rag" },      // Baseline (no retrieval)
    { tokens: TOKEN_COUNTS.lightRAG,  label: "light_rag" },   // ~700 tokens of context
    { tokens: TOKEN_COUNTS.mediumRAG, label: "medium_rag" },  // ~1200 tokens of context
    { tokens: TOKEN_COUNTS.heavyRAG,  label: "heavy_rag" }    // ~2400 tokens of context
  ],

  // ========== Evaluation Queries ==========
  // Questions are defined in BaseQuestions.js
  // Default: 12-query Minimum Viable Test Set
  // Full set: 22 queries available via getAllQuestions()
  //
  // To customize, use getQuestionsByIds(['L2-01', 'L3-01', ...])
  // or filter with getQuestionsByPISALevel(4), getQuestionsByCategory('calculation'), etc.
  evaluationQueries: getQualityDefaultQuestions(),

  // ========== Generation Settings ==========
  // Quality evaluation requires FULL responses, not truncated ones
  generationSettings: {
    maxTokens: 4096,             // High limit - let model naturally stop (EOS)
    temperature: 0.7,            // Balanced creativity/factuality
    topP: 0.9,                   // Nucleus sampling
    stopSequences: [],           // Let model decide when to stop
    streamResponse: true         // Still use streaming for UX
  },

  // ========== Experiment Parameters ==========
  repetitionsPerConfig: 3,       // 3 reps sufficient for quality variance
  maxInferenceTime: 180000,      // 3 minutes timeout

  // ========== Data Collection Settings ==========
  // NO hardware metrics collection for quality experiments
  collectHardwareMetrics: false,
  collectSystemMetrics: false,
  enablePerfettoTracing: false,

  // Still track basic metadata for analysis
  collectMetadata: {
    inferenceTime: true,         // Total time taken
    tokenCount: true,            // Actual tokens generated
    ragRetrievalTime: true,      // Time to retrieve documents
    retrievedDocuments: true,    // Full document metadata
    ragContext: true             // Actual context sent to LLM
  },

  // ========== Thermal Management ==========
  cooldownStrategy: 'moderate',
  cooldownBetweenReps: 15000,    // 15 seconds

  // KV-Cache Management
  clearKVCacheBetweenReps: true,

  // ========== Export Configuration ==========
  exportSettings: {
    format: 'json',
    includeFullContext: true,
    includeRetrievedDocs: true,
    includeTimestamps: true,
    includeGroundTruth: true,    // Include groundTruth in export for offline evaluation
    separateByRAGConfig: false,
    schemaVersion: "2.2.0",      // Unified schema with PISA metadata per inference
    dataSource: "quality_experiment_runner_v2.2.0"
  },

  // ========== Progress Tracking ==========
  progress: {
    updateIntervalMs: 1000,
    showDetailedStatus: true,
    estimateTimeRemaining: true
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate total number of quality evaluation experiments
 */
export const getTotalQualityExperiments = () => {
  const config = QUALITY_EXPERIMENT_CONFIG;
  return config.models.length *
         config.quantizationLevels.length *
         config.contextLengths.length *
         config.evaluationQueries.length *
         config.repetitionsPerConfig;
};

/**
 * Get estimated duration for quality experiments
 */
export const getQualityExperimentSummary = () => {
  const config = QUALITY_EXPERIMENT_CONFIG;

  const avgInferenceTime = {
    [TOKEN_COUNTS.noRAG]: 15,
    [TOKEN_COUNTS.lightRAG]: 25,
    [TOKEN_COUNTS.mediumRAG]: 35,
    [TOKEN_COUNTS.heavyRAG]: 60
  };

  let totalTimeSeconds = 0;
  config.contextLengths.forEach(contextConfig => {
    const avgTime = avgInferenceTime[contextConfig.tokens] || 35;
    const cooldown = config.cooldownBetweenReps / 1000;
    const modelReload = config.clearKVCacheBetweenReps ? 3 : 0;

    const totalPerQuery = (avgTime * config.repetitionsPerConfig) +
                          (cooldown * config.repetitionsPerConfig) +
                          (modelReload * (config.repetitionsPerConfig - 1));

    totalTimeSeconds += (config.models.length *
                        config.quantizationLevels.length *
                        config.evaluationQueries.length *
                        totalPerQuery);
  });

  const totalMinutes = Math.ceil(totalTimeSeconds / 60);

  return {
    totalExperiments: getTotalQualityExperiments(),
    models: config.models.length,
    quantizationLevels: config.quantizationLevels.length,
    contextLengths: config.contextLengths.length,
    evaluationQueries: config.evaluationQueries.length,
    repetitionsPerConfig: config.repetitionsPerConfig,
    estimatedDuration: totalMinutes + " minutes",
    estimatedDurationWithBreakdown: {
      totalMinutes,
      hours: Math.floor(totalMinutes / 60),
      minutes: totalMinutes % 60
    },
    // Include PISA coverage in summary
    pisaCoverage: getPISACoverageSummary(config.evaluationQueries)
  };
};

/**
 * Generate unique experiment ID for quality evaluation
 */
export const generateQualityExperimentId = (model, quantLevel, contextConfig, queryId, repetition) => {
  const timestamp = Date.now();
  const contextLabel = contextConfig.label || contextConfig.tokens || contextConfig;
  return `quality_${timestamp}_${model.split('-')[0]}_${quantLevel.split('.')[0]}_${contextLabel}_${queryId}_rep${repetition}`;
};

/**
 * Validate quality experiment configuration
 */
export const validateQualityConfig = () => {
  const config = QUALITY_EXPERIMENT_CONFIG;
  const issues = [];

  if (config.models.length === 0) {
    issues.push("No models configured for quality evaluation");
  }

  if (config.quantizationLevels.length === 0) {
    issues.push("No quantization levels configured");
  }

  if (config.evaluationQueries.length === 0) {
    issues.push("No evaluation queries configured");
  }

  if (config.repetitionsPerConfig < 1) {
    issues.push("Repetitions must be at least 1");
  }

  if (config.generationSettings.maxTokens < 100) {
    issues.push("maxTokens should be >= 100 for quality evaluation");
  }

  // Check that each query has ground truth
  const queriesWithoutGroundTruth = config.evaluationQueries.filter(
    q => !q.groundTruth || !q.groundTruth.keyPoints
  );
  if (queriesWithoutGroundTruth.length > 0) {
    issues.push(`${queriesWithoutGroundTruth.length} queries missing ground truth definitions`);
  }

  return {
    valid: issues.length === 0,
    issues
  };
};

/**
 * Format quality experiment results for export to Python evaluation pipeline
 * Schema v2.2.0 - Aligned with DATASET_DOCUMENTATION.md
 * Includes groundTruth for offline evaluation and PISA metadata per inference
 */
export const formatQualityExport = (inferences, sessionInfo = {}) => {
  const config = QUALITY_EXPERIMENT_CONFIG;

  // Use Unix milliseconds for startTime/endTime (per DATASET_DOCUMENTATION.md)
  const startTime = sessionInfo.startTime ||
    (inferences.length > 0 ? Math.min(...inferences.map(i => new Date(i.timestamp).getTime())) : Date.now());
  const endTime = sessionInfo.endTime || Date.now();

  // Derive models and quantizations from actual inferences (for per-model exports)
  const uniqueModels = [...new Set(inferences.map(i => i.model).filter(Boolean))];
  const uniqueQuantizations = [...new Set(inferences.map(i => i.quantization).filter(Boolean))];
  const uniqueRagConfigs = [...new Set(inferences.map(i => i.ragConfig).filter(Boolean))];
  const uniqueQueryIds = [...new Set(inferences.map(i => i.queryId).filter(Boolean))];

  // Build ragConfigurations object (matches performance schema)
  const ragConfigurations = {};
  config.contextLengths.forEach(c => {
    ragConfigurations[c.label] = { targetTokens: c.tokens };
  });

  return {
    // Metadata wrapper - aligned with DATASET_DOCUMENTATION.md
    metadata: {
      experimentType: "quality_evaluation",
      dataSource: config.exportSettings.dataSource,
      schemaVersion: config.exportSettings.schemaVersion,
      sessionId: sessionInfo.sessionId || `quality_experiment_${Date.now()}`,
      sessionType: sessionInfo.sessionType || "quality_evaluation",
      startTime: startTime,  // Unix ms (not ISO string)
      endTime: endTime,      // Unix ms (not ISO string)
      duration: endTime - startTime,  // Renamed from durationMs
      exportTimestamp: new Date().toISOString(),
      totalInferences: inferences.length,
      config: {  // Renamed from experimentConfig
        models: uniqueModels.length > 0 ? uniqueModels : config.models,
        quantizations: uniqueQuantizations.length > 0 ? uniqueQuantizations : config.quantizationLevels,
        ragConfigurations: ragConfigurations,
        queries: uniqueQueryIds.length > 0 ? uniqueQueryIds : config.evaluationQueries.map(q => q.id),  // Renamed from queryIds
        repetitions: config.repetitionsPerConfig,
        generationSettings: config.generationSettings
      },
      pisaCoverage: getPISACoverageSummary(config.evaluationQueries)
    },

    // All questions with groundTruth (for offline evaluation)
    questions: config.evaluationQueries.map(q => ({
      id: q.id,
      query: q.query,
      pisaLevel: q.pisaLevel,
      contentArea: q.contentArea,
      cognitiveProcess: q.cognitiveProcess,
      category: q.category,
      ukSpecific: q.ukSpecific || false,
      groundTruth: q.groundTruth
    })),

    // Inference results with PISA metadata and token tracking
    inferences: inferences.map(r => ({
      experimentId: r.experimentId,
      timestamp: r.timestamp,
      model: r.model,
      quantization: r.quantization,
      ragConfig: r.ragConfig,
      targetTokenBudget: r.targetTokenBudget || 0,
      actualContextTokens: r.actualContextTokens || 0,
      queryId: r.queryId,
      query: r.query,
      queryCategory: r.queryCategory || r.category || null,
      pisaLevel: r.pisaLevel || null,
      contentArea: r.contentArea || null,
      cognitiveProcess: r.cognitiveProcess || null,
      ukSpecific: r.ukSpecific || false,
      repetition: r.repetition,
      response: r.response,
      retrievedDocuments: r.retrievedDocuments || [],
      ragContext: r.ragContext || null,
      performance: {
        totalInferenceTime: r.inferenceTime || r.performance?.totalInferenceTime,
        generationTime: r.generationTime || r.performance?.generationTime,
        ragRetrievalTime: r.ragRetrievalTime || r.performance?.ragRetrievalTime,
        tokensGenerated: r.tokensGenerated || r.performance?.tokensGenerated,
        prefillTokens: r.prefillTokens || r.performance?.prefillTokens,
        // UX metrics
        ttft: r.ttft || r.performance?.ttft,
        tps: r.tps || r.performance?.tps,
        // Breakdown for analysis
        ttftIncludesRAG: r.ttftIncludesRAG ?? r.performance?.ttftIncludesRAG,
        effectiveTTFT: r.effectiveTTFT || r.performance?.effectiveTTFT,
        ragOverhead: r.ragOverhead || r.performance?.ragOverhead,
        // Token-based context tracking
        targetContextTokens: r.targetContextTokens || r.performance?.targetContextTokens,
        actualContextTokens: r.actualContextTokens || r.performance?.actualContextTokens,
        documentsRetrieved: r.documentsRetrieved || r.performance?.documentsRetrieved
      },
      groundTruth: r.groundTruth || null
    })),

    // Summary statistics
    summary: {
      totalInferences: inferences.length,
      uniqueModels: [...new Set(inferences.map(i => i.model))],
      uniqueRagConfigs: [...new Set(inferences.map(i => i.ragConfig))],
      uniqueQueries: [...new Set(inferences.map(i => i.queryId))]
    }
  };
};

/**
 * Update the evaluation queries at runtime
 * Useful for UI-driven experiment configuration
 * @param {Array} queries - New query set (from getQuestionsByIds, etc.)
 */
export const setEvaluationQueries = (queries) => {
  // Validate all queries
  const invalidQueries = queries.filter(q => !validateQuestion(q).valid);
  if (invalidQueries.length > 0) {
    console.warn(`${invalidQueries.length} invalid queries provided`);
  }
  QUALITY_EXPERIMENT_CONFIG.evaluationQueries = queries;
};

/**
 * Reset evaluation queries to default set
 */
export const resetToDefaultQueries = () => {
  QUALITY_EXPERIMENT_CONFIG.evaluationQueries = getQualityDefaultQuestions();
};

/**
 * Get available questions for UI selection
 * Returns all questions with selection state
 */
export const getAvailableQuestionsForSelection = () => {
  const selectedIds = QUALITY_EXPERIMENT_CONFIG.evaluationQueries.map(q => q.id);
  return getAllQuestions().map(q => ({
    ...q,
    selected: selectedIds.includes(q.id)
  }));
};

// Export token counts for consistency
export { TOKEN_COUNTS };

export default QUALITY_EXPERIMENT_CONFIG;
