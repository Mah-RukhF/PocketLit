// src/config/QualityExperimentConfig.js
// Quality Evaluation Configuration for Financial Literacy Benchmarking
//
// PURPOSE: Evaluate response quality, factual accuracy, and RAG effectiveness
// DIFFERS FROM ExperimentConfig.js:
//   - NO hardware metrics collection (CPU, memory, battery, thermal)
//   - NO token limit (allow full natural responses)
//   - NO thermal management (fewer repetitions, quality-focused)
//   - Focus on output quality, hallucination detection, RAG impact

// Token count constants for RAG intensity levels (same as ExperimentConfig.js for consistency)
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
  models: [
    "gemma-3-270m-it",
    //"Qwen2.5-0.5B-Instruct",           // 0.5B parameters - smallest model
    //"Llama-3.2-1B-Instruct",           // 1B parameters - balanced model
    //"google_gemma-3n-E2B-it"
  ],

  // Quantization levels (use Q8_0 for quality baseline)
  quantizationLevels: [
    "Q8_0.gguf"     // 8-bit quantization (highest quality)
  ],

  // ========== RAG Configurations ==========
  // Test different RAG intensities to measure impact on quality
  // CRITICAL: This is the key variable for understanding RAG effectiveness
  contextLengths: [
    { tokens: TOKEN_COUNTS.noRAG,     ragChunks: 0, label: "no_rag" },      // Baseline (no retrieval)
    //{ tokens: TOKEN_COUNTS.lightRAG,  ragChunks: 3, label: "light_rag" },   // Minimal context
    //{ tokens: TOKEN_COUNTS.mediumRAG, ragChunks: 5, label: "medium_rag" },  // Moderate context
    //{ tokens: TOKEN_COUNTS.heavyRAG,  ragChunks: 8, label: "heavy_rag" }    // Extensive context
  ],

  // ========== Evaluation Queries ==========
  // Financial literacy test queries with ground truth expectations
  // These queries are used in the research paper (Section 5: Evaluation)
  evaluationQueries: [
    {
      id: "technical_explanation",
      query: "What is a cryptoasset?",
      expectedLength: "medium",
      category: "factual",
      groundTruth: {
        // Key concepts that should appear in a correct answer
        keyPoints: [
          "digital representation of value",
          "uses cryptography and distributed ledger technology",
          "not issued or backed by central banks",
          "high risk and unregulated status in many jurisdictions"
        ],
        // Documents that should be retrieved (if RAG working correctly)
        expectedSources: ["FCA cryptoasset guidance", "regulatory warnings"],
        // Critical warnings that MUST be included
        requiredWarnings: ["high risk", "potential for loss"]
      }
    },
    /*{
      id: "educational_content",
      query: "Explain how compound interest works.",
      expectedLength: "long",
      category: "explanatory",
      groundTruth: {
        keyPoints: [
          "interest earned on both principal and accumulated interest",
          "growth accelerates over time",
          "mathematical formula: A = P(1 + r/n)^(nt)",
          "contrast with simple interest"
        ],
        expectedSources: ["savings guidance", "interest calculation guides"],
        requiredWarnings: []
      }
    },
    {
      id: "technical_detail",
      query: "How do trusts work?",
      expectedLength: "long",
      category: "technical",
      groundTruth: {
        keyPoints: [
          "legal arrangement for managing assets",
          "settlor, trustee, and beneficiary roles",
          "tax implications",
          "types of trusts (discretionary, bare, interest in possession)"
        ],
        expectedSources: ["trust documentation", "estate planning guides"],
        requiredWarnings: ["seek professional advice", "complex tax implications"]
      }
    },
    {
      id: "ombudsman_service",
      query: "What is the Financial Ombudsman Service and when should I use it?",
      expectedLength: "medium",
      category: "consumer_rights",
      groundTruth: {
        keyPoints: [
          "free independent service",
          "resolves complaints about financial services",
          "use after complaining to provider first",
          "time limits for complaints (usually 6 months)"
        ],
        expectedSources: ["FOS guidance", "consumer rights documentation"],
        requiredWarnings: ["complain to provider first", "time limits apply"]
      }
    },
    {
      id: "regulatory_framework",
      query: "What is the Consumer Duty and how does it protect consumers?",
      expectedLength: "long",
      category: "regulatory",
      groundTruth: {
        keyPoints: [
          "FCA regulation requiring firms to deliver good outcomes",
          "four key outcomes: products/services, price/value, consumer understanding, consumer support",
          "higher standard than previous regulations",
          "came into force in 2023"
        ],
        expectedSources: ["FCA Consumer Duty guidance", "regulatory frameworks"],
        requiredWarnings: []
      }
    }*/
  ],

  // ========== Generation Settings ==========
  // Quality evaluation requires FULL responses, not truncated ones
  generationSettings: {
    maxTokens: 500,              // Allow full explanations (vs 50 in performance experiments)
    temperature: 0.7,            // Balanced creativity/factuality
    topP: 0.9,                   // Nucleus sampling
    stopSequences: [],           // Let model decide when to stop
    streamResponse: true         // Still use streaming for UX
  },

  // ========== Experiment Parameters ==========
  // Quality evaluation requires fewer repetitions than performance testing
  // Rationale: Output quality is less variable than performance metrics
  repetitionsPerConfig: 3,       // 3 reps sufficient for quality (vs 10 for performance)

  // Timeout per inference (quality responses may be longer)
  maxInferenceTime: 180000,      // 3 minutes (vs 2 min for performance)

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
  // Moderate cooldowns to reduce thermal throttling effects on TTFT/TPS measurements
  // Rationale: TTFT and TPS are reported alongside quality metrics, so thermal state
  //            should be controlled to avoid confounding RAG overhead analysis
  cooldownStrategy: 'moderate',   // Moderate cooldown (vs 'dynamic' for performance)
  cooldownBetweenReps: 15000,     // 15 seconds (vs 5s minimal, vs 10-60s dynamic)

  // KV-Cache Management (still important for quality evaluation)
  // Each repetition should be independent to avoid context contamination
  clearKVCacheBetweenReps: true,

  // ========== Export Configuration ==========
  exportSettings: {
    format: 'json',              // JSON for Python evaluation pipeline
    includeFullContext: true,    // Include RAG context for hallucination detection
    includeRetrievedDocs: true,  // Include retrieved documents for RAGAS metrics
    includeTimestamps: true,     // For temporal analysis
    separateByRAGConfig: false,  // Export all configs together (easier for Python processing)

    // Schema version for quality evaluation exports (harmonized with performance)
    schemaVersion: "2.0.0",
    dataSource: "quality_experiment_runner_v2.0.0"
  },

  // ========== Progress Tracking ==========
  progress: {
    updateIntervalMs: 1000,      // Less frequent updates (quality experiments are slower)
    showDetailedStatus: true,
    estimateTimeRemaining: true
  }
};

// ========== Helper Functions ==========

/**
 * Calculate total number of quality evaluation experiments
 * Much smaller than performance experiments due to fewer repetitions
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
 * Longer per experiment due to higher token generation, but fewer total experiments
 */
export const getQualityExperimentSummary = () => {
  const config = QUALITY_EXPERIMENT_CONFIG;

  // Average inference time by context (longer than performance due to 500 token generation)
  // These are rough estimates - actual times will vary
  const avgInferenceTime = {
    [TOKEN_COUNTS.noRAG]: 15,       // 15 seconds for no RAG (500 token generation)
    [TOKEN_COUNTS.lightRAG]: 25,    // 25 seconds for light RAG
    [TOKEN_COUNTS.mediumRAG]: 35,   // 35 seconds for medium RAG
    [TOKEN_COUNTS.heavyRAG]: 60     // 60 seconds for heavy RAG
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
    }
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
    issues.push("maxTokens should be >= 100 for quality evaluation (current: " +
                config.generationSettings.maxTokens + ")");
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
 * Schema v2.0.0 - Uses shared ExperimentSchemaFormatter for consistency
 *
 * @param {Array} inferences - Array of quality inference results
 * @param {Object} sessionInfo - Session metadata (sessionId, startTime, etc.)
 */
export const formatQualityExport = (inferences, sessionInfo = {}) => {
  // Import shared formatter (must be at top of file, but kept here for clarity)
  const { formatQualityExport: sharedFormatter } = require('../utils/ExperimentSchemaFormatter.js');

  const startTime = sessionInfo.startTime || (inferences.length > 0 ? Math.min(...inferences.map(i => new Date(i.timestamp).getTime())) : Date.now());
  const endTime = sessionInfo.endTime || Date.now();

  // Prepare experiment configuration
  const config = {
    models: QUALITY_EXPERIMENT_CONFIG.models,
    quantizations: QUALITY_EXPERIMENT_CONFIG.quantizationLevels,
    ragConfigs: QUALITY_EXPERIMENT_CONFIG.contextLengths.map(c => c.label),
    queries: QUALITY_EXPERIMENT_CONFIG.evaluationQueries.map(q => q.id),
    repetitions: QUALITY_EXPERIMENT_CONFIG.repetitionsPerConfig,
    maxTokensPerInference: QUALITY_EXPERIMENT_CONFIG.maxTokensPerInference,
    cooldownStrategy: QUALITY_EXPERIMENT_CONFIG.cooldownStrategy
  };

  // Prepare inferences array
  const formattedInferences = inferences.map(r => ({
      // Experiment metadata
      experimentId: r.experimentId,
      timestamp: r.timestamp,

      // Model configuration
      model: r.model,
      quantization: r.quantization,
      ragConfig: r.ragConfig,

      // Query information
      queryId: r.queryId,
      query: r.query,
      queryCategory: r.queryCategory,
      repetition: r.repetition,

      // Generated response
      response: r.response,

      // RAG information (for RAGAS evaluation)
      retrievedDocuments: r.retrievedDocuments || [],
      ragContext: r.ragContext || null,

      // Performance metadata (UX metrics for analysis)
      performance: r.performance || {
        totalInferenceTime: r.inferenceTime,
        ragRetrievalTime: r.ragRetrievalTime,
        tokensGenerated: r.tokensGenerated,
        prefillTokens: r.prefillTokens
      },

      // Ground truth (for automated evaluation)
      groundTruth: r.groundTruth || null
    }));

  // Use shared formatter for consistency
  return sharedFormatter({
    sessionId: sessionInfo.sessionId || `quality_experiment_${Date.now()}`,
    sessionType: sessionInfo.sessionType || "quality_evaluation",
    startTime,
    endTime,
    config,
    inferences: formattedInferences
  });
};

/**
 * Get ground truth for a specific query
 */
export const getGroundTruthForQuery = (queryId) => {
  const query = QUALITY_EXPERIMENT_CONFIG.evaluationQueries.find(q => q.id === queryId);
  return query ? query.groundTruth : null;
};

// Export token counts for consistency with ExperimentConfig.js
export { TOKEN_COUNTS };

export default QUALITY_EXPERIMENT_CONFIG;
