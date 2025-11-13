// src/config/PerformanceExperimentConfig.js
// Performance Experiment Configuration for System-Level Metrics Testing
// Measures: CPU/GPU frequency, battery consumption, thermal behavior, latency

// Token count constants - single source of truth for experiment token targets
// Change these values to adjust token budgets across all experiments
const TOKEN_COUNTS = {
  noRAG: 35,        // Approximate baseline (actual: 31-42 depending on query length)
  lightRAG: 700,    // Maximum RAG context budget
  mediumRAG: 1200,  // Maximum RAG context budget
  heavyRAG: 2400    // Maximum RAG context budget (reduced from 3000 to prevent OOM)
};

export const PERFORMANCE_EXPERIMENT_CONFIG = {
  // Models to test across different parameter sizes (0.5B to 3.8B)
  // Only include models that are actually downloaded
  models: [
    //"Gemma-3-270m-it",
    //"Qwen2.5-0.5B-Instruct",           // 0.5B parameters - smallest model (user has this)
    //"Llama-3.2-1B-Instruct",           // 1B parameters - balanced performance (user has this)
    "Gemma-3n-E2B-it"
  ],

  // Quantization levels to test performance vs quality trade-offs
  quantizationLevels: [
    // "Q4_K_M.gguf",  // 4-bit quantization (fastest inference, lowest memory)
    // "Q5_K_M.gguf",  // 5-bit quantization (balanced speed/quality)
    "Q8_0.gguf"     // 8-bit quantization (highest quality, slower inference)
  ],

  // Context lengths for prefill vs decode phase analysis
  // freqCollection: Metrics collection frequency (ms) tuned per context to avoid overlap warnings
  // NOTE: These are BASE frequencies for 270M model - larger models use modelSpecificFrequencies below
  contextLengths: [
    { tokens: TOKEN_COUNTS.noRAG,     ragChunks: 0, freqCollection: 30, label: "no_rag" },      // Fast sampling for short prefill
    { tokens: TOKEN_COUNTS.lightRAG,  ragChunks: 3, freqCollection: 60, label: "light_rag" },   // Fast sampling
    { tokens: TOKEN_COUNTS.mediumRAG, ragChunks: 5, freqCollection: 60, label: "medium_rag" },  // Moderate sampling
    { tokens: TOKEN_COUNTS.heavyRAG,  ragChunks: 8, freqCollection: 80, label: "heavy_rag" }    // Slower sampling to avoid overlap
  ],

  // Model-specific collection frequency overrides
  // Larger models have longer inference times → need slower collection to avoid overlap warnings
  // Structure: { "model-name": { no_rag: ms, light_rag: ms, medium_rag: ms, heavy_rag: ms } }
  modelSpecificFrequencies: {
    "Gemma-3-270m-it": {
      no_rag: 30,      // 270M: Very fast, can sample every 30ms
      light_rag: 60,
      medium_rag: 60,
      heavy_rag: 80
    },
    "Qwen2.5-0.5B-Instruct": {
      no_rag: 70,      // 500M: Moderate speed
      light_rag: 90,
      medium_rag: 90,
      heavy_rag: 110
    },
    "Llama-3.2-1B-Instruct": {
      no_rag: 100,      // 1B: Slower, need more time per collection
      light_rag: 120,
      medium_rag: 120,
      heavy_rag: 140
    },
    "Gemma-3n-E2B-it": {
      no_rag: 100,      // 2B effective: Much slower inference
      light_rag: 150,
      medium_rag: 150,
      heavy_rag: 180
    }
  },
  
  // Standardized test queries for consistent academic comparison
  testQueries: [
    {
      id: "technical_explanation",
      query: "What is a cryptoasset?",
      expectedLength: "medium", // Expected response length for analysis
      category: "factual"
    },
    // /*
    {
      id: "educational_content", 
      query: "Explain how compound interest works.",
      expectedLength: "long",
      category: "explanatory"
    },
    {
      id: "technical_detail",
      query: "How do trusts work?",
      expectedLength: "long", 
      category: "technical"
    },
    //New questions
    {
      id: 'ombudsman_service',
      query: 'What is the Financial Ombudsman Service and when should I use it?',
      expectedLength: "medium",
      category: "consumer_rights"
    },
    {
      id: "regulatory_framework",
      query: "What is the Consumer Duty and how does it protect consumers?",
      expectedLength: "long",
      category: "regulatory"
    }
    // */
  ],
  
  // Statistical parameters for academic rigor
  //Made it 10 reps
  repetitionsPerConfig: 10,     // Number of repetitions for statistical significance
  // Made this 2mins instead of 1min
  maxInferenceTime: 120000,     // 120 seconds timeout per inference
  maxTokensPerInference: 50,   // Limit tokens for consistent comparison

  // KV-Cache Management (CRITICAL for measurement validity)
  // The experiment runner clears KV-cache between repetitions to force cold starts.
  // Without this, the first run processes full RAG context (10-30s prefill) while
  // subsequent runs reuse cached attention states (90ms prefill), creating invalid
  // measurements where 9/10 samples measure cache hits instead of real inference.
  clearKVCacheBetweenReps: true,  // Force cold start for each repetition
  
  // Performance session configuration
  session: {
    trackEveryToken: true,           // Detailed token-level tracing
    includeSystemCorrelation: true, // CPU/memory correlation analysis
    bufferSizeMB: 100,              // Perfetto trace buffer size
    experimentMode: true,           // Enable experiment-specific tracking
    exportFormats: ['json', 'csv'] // Data export formats for analysis
  },
  
  // Progress tracking configuration
  progress: {
    updateIntervalMs: 500,      // Progress update frequency
    showDetailedStatus: true,   // Show current model/config in progress
    estimateTimeRemaining: true // Calculate estimated completion time
  },

  // ========== Thermal Management & Cooldown Configuration ==========

  /**
   * Cooldown strategy between experiments for thermal stability
   * 'dynamic': Adjusts based on RAG intensity (recommended for academic experiments)
   * 'fixed': Uses single cooldown time for all experiments
   * 'none': No cooldown (NOT recommended - causes thermal drift)
   */
  cooldownStrategy: 'dynamic',

  /**
   * Dynamic cooldown times by context length (in milliseconds)
   * Based on thermal analysis: Heavy RAG raises temp by 3.6°C (29.4→33.0°C)
   * Natural cooling takes ~27s to baseline, rounded to safe margins
   *
   * Rationale (for 270M baseline model):
   * - No RAG (35 tok): ~0.1s inference, minimal heat → 10s cooldown
   * - Light RAG (700 tok): ~3.5s inference, moderate heat → 20s cooldown
   * - Medium RAG (1200 tok): ~6s inference, significant heat → 30s cooldown
   * - Heavy RAG (3000 tok): ~17s inference, 3.6°C temp rise → 35s cooldown
   *
   * NOTE: These are BASE cooldowns for 270M model - larger models use modelSpecificCooldowns below
   */
  cooldownByContext: {
    [TOKEN_COUNTS.noRAG]: 10000,     // 10 seconds - CPU freq recovery only
    [TOKEN_COUNTS.lightRAG]: 20000,   // 20 seconds - moderate thermal recovery
    [TOKEN_COUNTS.mediumRAG]: 30000,  // 30 seconds - significant thermal recovery
    [TOKEN_COUNTS.heavyRAG]: 35000    // 35 seconds - full thermal recovery to baseline
  },

  /**
   * Model-specific cooldown overrides
   * Larger models generate more heat and need longer recovery times
   * Structure: { "model-name": { no_rag: ms, light_rag: ms, medium_rag: ms, heavy_rag: ms } }
   */
  modelSpecificCooldowns: {
    "Gemma-3-270m-it": {
      [TOKEN_COUNTS.noRAG]: 10000,
      [TOKEN_COUNTS.lightRAG]: 20000,
      [TOKEN_COUNTS.mediumRAG]: 30000,
      [TOKEN_COUNTS.heavyRAG]: 35000
    },
    "Qwen2.5-0.5B-Instruct": {
      [TOKEN_COUNTS.noRAG]: 12000,     // 500M generates ~1.5x heat
      [TOKEN_COUNTS.lightRAG]: 25000,
      [TOKEN_COUNTS.mediumRAG]: 35000,
      [TOKEN_COUNTS.heavyRAG]: 40000
    },
    "Llama-3.2-1B-Instruct": {
      [TOKEN_COUNTS.noRAG]: 15000,     // 1B generates ~2x heat
      [TOKEN_COUNTS.lightRAG]: 30000,
      [TOKEN_COUNTS.mediumRAG]: 40000,
      [TOKEN_COUNTS.heavyRAG]: 50000
    },
    "Gemma-3n-E2B-it": {
      [TOKEN_COUNTS.noRAG]: 20000,     // 2B generates ~3x heat
      [TOKEN_COUNTS.lightRAG]: 40000,
      [TOKEN_COUNTS.mediumRAG]: 50000,
      [TOKEN_COUNTS.heavyRAG]: 60000
    }
  },

  /**
   * Fixed cooldown time (used when cooldownStrategy = 'fixed')
   * Conservative 30s provides baseline recovery for most experiments
   */
  fixedCooldown: 30000,  // 30 seconds

  /**
   * Thermal safety thresholds (optional - requires battery temp monitoring)
   * If device exceeds these temps, experiments may skip or extend cooldown
   */
  thermalSafety: {
    enabled: false,  // Set to true to enable temp-based cooldown extension
    normalTemp: 30,  // <30°C: Normal cooldown
    warmTemp: 32,    // 30-32°C: Add 10s extra cooldown
    hotTemp: 34,     // >34°C: Add 30s extra or skip experiment
    extendedCooldown: 60000  // 60 seconds if device is hot
  }
};

/**
 * Calculate cooldown time for a given context configuration and model
 * @param {Object} contextConfig - Context configuration object with tokens field
 * @param {string} modelName - Model name (e.g., "Llama-3.2-1B-Instruct")
 * @param {number} currentTemp - Optional current battery temperature for thermal safety
 * @returns {number} Cooldown time in milliseconds
 */
export const getCooldownTime = (contextConfig, modelName = null, currentTemp = null) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;

  // If cooldown is disabled, return 0
  if (config.cooldownStrategy === 'none') {
    return 0;
  }

  // If using fixed strategy, return fixed cooldown
  if (config.cooldownStrategy === 'fixed') {
    return config.fixedCooldown;
  }

  // Dynamic strategy: Use model-specific cooldown if available, otherwise use base cooldown
  const contextTokens = contextConfig.tokens || contextConfig;
  let cooldownTime;

  if (modelName && config.modelSpecificCooldowns && config.modelSpecificCooldowns[modelName]) {
    // Use model-specific cooldown
    cooldownTime = config.modelSpecificCooldowns[modelName][contextTokens] || config.fixedCooldown;
    console.log(`⏱️ Using model-specific cooldown for ${modelName}: ${cooldownTime}ms`);
  } else {
    // Fall back to base context-specific cooldown
    cooldownTime = config.cooldownByContext[contextTokens] || config.fixedCooldown;
  }

  // Apply thermal safety if enabled and temp is provided
  if (config.thermalSafety.enabled && currentTemp !== null) {
    if (currentTemp >= config.thermalSafety.hotTemp) {
      console.warn(`🔥 Device hot (${currentTemp}°C) - extending cooldown`);
      cooldownTime = config.thermalSafety.extendedCooldown;
    } else if (currentTemp >= config.thermalSafety.warmTemp) {
      console.warn(`🌡️ Device warm (${currentTemp}°C) - adding 10s cooldown`);
      cooldownTime += 10000;
    }
  }

  return cooldownTime;
};

/**
 * Get collection frequency for a given context configuration and model
 * @param {Object} contextConfig - Context configuration object with label field
 * @param {string} modelName - Model name (e.g., "Llama-3.2-1B-Instruct")
 * @returns {number} Collection frequency in milliseconds
 */
export const getCollectionFrequency = (contextConfig, modelName = null) => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const contextLabel = contextConfig.label;

  // If model-specific frequencies exist, use them
  if (modelName && config.modelSpecificFrequencies && config.modelSpecificFrequencies[modelName]) {
    const freq = config.modelSpecificFrequencies[modelName][contextLabel];
    if (freq) {
      console.log(`📊 Using model-specific collection frequency for ${modelName} (${contextLabel}): ${freq}ms`);
      return freq;
    }
  }

  // Fall back to base freqCollection from contextConfig
  return contextConfig.freqCollection || 50;
};

// Calculate total number of experiments
export const getTotalExperiments = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  return config.models.length *
         config.quantizationLevels.length *
         config.contextLengths.length *
         config.testQueries.length *
         config.repetitionsPerConfig;
};

// Get experiment configuration summary for display
export const getExperimentSummary = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;

  // Calculate more accurate time estimate with cooldown AND model reload overhead
  const experimentsPerContext = config.models.length *
    config.quantizationLevels.length *
    config.testQueries.length *
    config.repetitionsPerConfig;

  let totalTimeSeconds = 0;
  config.contextLengths.forEach(contextConfig => {
    // Average inference time by context (empirical - now with KV-cache clearing, all runs are cold starts)
    const avgInferenceTime = {
      [TOKEN_COUNTS.noRAG]: 5,       // 5 seconds for no RAG
      [TOKEN_COUNTS.lightRAG]: 15,   // 15 seconds for light RAG (cold start with full context processing)
      [TOKEN_COUNTS.mediumRAG]: 25,  // 25 seconds for medium RAG (cold start)
      [TOKEN_COUNTS.heavyRAG]: 50    // 50 seconds for heavy RAG (cold start)
    }[contextConfig.tokens] || 26;  // Default to 26s average

    const cooldownTime = getCooldownTime(contextConfig) / 1000;  // Convert to seconds

    // Add model reload overhead (context release + reload) between repetitions
    // Only applies between reps, not after last rep of each query×context combo
    const modelReloadOverhead = config.clearKVCacheBetweenReps ? 3 : 0;  // ~3 seconds per reload
    const reloadsPerContext = (config.repetitionsPerConfig - 1);  // N-1 reloads for N reps

    const totalPerExperiment = avgInferenceTime + cooldownTime + modelReloadOverhead;
    const totalPerQuery = (avgInferenceTime * config.repetitionsPerConfig) +
                          (cooldownTime * config.repetitionsPerConfig) +
                          (modelReloadOverhead * reloadsPerContext);

    totalTimeSeconds += (config.models.length * config.quantizationLevels.length * config.testQueries.length * totalPerQuery);
  });

  const totalMinutes = Math.ceil(totalTimeSeconds / 60);

  return {
    totalExperiments: getTotalExperiments(),
    models: config.models.length,
    quantizationLevels: config.quantizationLevels.length,
    contextLengths: config.contextLengths.length,
    testQueries: config.testQueries.length,
    repetitionsPerConfig: config.repetitionsPerConfig,
    estimatedDuration: totalMinutes + " minutes",
    estimatedDurationWithBreakdown: {
      totalMinutes,
      hours: Math.floor(totalMinutes / 60),
      minutes: totalMinutes % 60
    }
  };
};

// Generate unique experiment ID
export const generateExperimentId = (model, quantLevel, contextConfig, queryId, repetition) => {
  const timestamp = Date.now();
  const contextLabel = contextConfig.label || contextConfig.tokens || contextConfig;
  return `exp_${timestamp}_${model.split('-')[0]}_${quantLevel.split('.')[0]}_${contextLabel}_${queryId}_${repetition}`;
};

// Validate experiment configuration
export const validateExperimentConfig = () => {
  const config = PERFORMANCE_EXPERIMENT_CONFIG;
  const issues = [];
  
  if (config.models.length === 0) {
    issues.push("No models configured for testing");
  }
  
  if (config.quantizationLevels.length === 0) {
    issues.push("No quantization levels configured");
  }
  
  if (config.testQueries.length === 0) {
    issues.push("No test queries configured");
  }
  
  if (config.repetitionsPerConfig < 1) {
    issues.push("Repetitions per configuration must be at least 1");
  }
  
  return {
    valid: issues.length === 0,
    issues
  };
};

// Export token counts and helper functions for use in other modules
export { TOKEN_COUNTS };

export default PERFORMANCE_EXPERIMENT_CONFIG;