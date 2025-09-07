// src/config/ExperimentConfig.js
// Academic Experiment Configuration for Automated LLM Performance Testing

export const ACADEMIC_EXPERIMENT_CONFIG = {
  // Models to test across different parameter sizes (0.5B to 3.8B)
  // Only include models that are actually downloaded
  models: [
    "Qwen2.5-0.5B-Instruct",           // 0.5B parameters - smallest model (user has this)
    "Llama-3.2-1B-Instruct",           // 1B parameters - balanced performance (user has this)
  ],
  
  // Quantization levels to test performance vs quality trade-offs
  quantizationLevels: [
    // "Q4_K_M.gguf",  // 4-bit quantization (fastest inference, lowest memory)
    // "Q5_K_M.gguf",  // 5-bit quantization (balanced speed/quality)
    "Q8_0.gguf"     // 8-bit quantization (highest quality, slower inference)
  ],
  
  // Context lengths for prefill vs decode phase analysis
  // Based on ~234 tokens per chunk from character-based chunking
  contextLengths: [
    { tokens: 100,   ragChunks: 0, label: "no_rag" },      // Just base prompt
    { tokens: 700,   ragChunks: 3, label: "light_rag" },   // ~3 × 234 tokens  
    { tokens: 1200,  ragChunks: 5, label: "medium_rag" },  // ~5 × 234 tokens
    { tokens: 1900,  ragChunks: 8, label: "heavy_rag" }    // ~8 × 234 tokens
  ],
  
  // Standardized test queries for consistent academic comparison
  testQueries: [
    {
      id: "technical_explanation",
      query: "What is a cryptoasset?",
      expectedLength: "medium", // Expected response length for analysis
      category: "factual"
    },
    /*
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
    }
      */
  ],
  
  // Statistical parameters for academic rigor
  repetitionsPerConfig: 1,     // Number of repetitions for statistical significance
  maxInferenceTime: 60000,     // 60 seconds timeout per inference
  maxTokensPerInference: 50,   // Limit tokens for consistent comparison
  
  // Academic session configuration
  academicSession: {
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
  }
};

// Calculate total number of experiments
export const getTotalExperiments = () => {
  const config = ACADEMIC_EXPERIMENT_CONFIG;
  return config.models.length * 
         config.quantizationLevels.length * 
         config.contextLengths.length * 
         config.testQueries.length *
         config.repetitionsPerConfig;
};

// Get experiment configuration summary for display
export const getExperimentSummary = () => {
  const config = ACADEMIC_EXPERIMENT_CONFIG;
  return {
    totalExperiments: getTotalExperiments(),
    models: config.models.length,
    quantizationLevels: config.quantizationLevels.length,
    contextLengths: config.contextLengths.length,
    testQueries: config.testQueries.length,
    repetitionsPerConfig: config.repetitionsPerConfig,
    estimatedDuration: Math.ceil(getTotalExperiments() * 30 / 60) + " minutes" // Rough estimate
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
  const config = ACADEMIC_EXPERIMENT_CONFIG;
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

export default ACADEMIC_EXPERIMENT_CONFIG;