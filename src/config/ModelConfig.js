// src/config/ModelConfig.js

// Model context window configurations
// Note: RAG retrieval is now token-based (see QualityMapping.ts RETRIEVAL_TO_TOKENS)
export const MODEL_CONFIGS = {
  "LFM2.5-1.2B-Instruct": {
    contextWindow: 32768,
    description: "Liquid AI hybrid model, on-device optimized"
  },
  "LFM2-700M": {
    contextWindow: 32768,
    description: "Liquid AI 700M, edge-optimized"
  },
  "Llama-3.2-1B-Instruct": {
    contextWindow: 128000,
    description: "Large context, excellent for RAG"
  },
  "DeepSeek-R1-Distill-Qwen-1.5B": {
    contextWindow: 131072,
    description: "Large context, reasoning focused"
  },
  "Qwen2.5-0.5B-Instruct": {
    contextWindow: 32768,
    description: "Large context, efficient"
  },
  "Qwen3-0.6B": {
    contextWindow: 32768,
    description: "Medium context, compact"
  },
  "SmolLM2-1.7B-Instruct": {
    contextWindow: 8192,
    description: "Small context, fast inference"
  },
  "Phi-2": {
    contextWindow: 2048,
    description: "Very small context, basic RAG"
  },
  "Phi-3.5-mini-instruct": {
    contextWindow: 131072,
    description: "Large context, balanced performance"
  },
  "Phi-4-mini-instruct": {
    contextWindow: 131072,
    description: "Large context, latest model"
  },
  "Gemma-3n-E2B-it": {
    contextWindow: 32768,
    description: "Efficient small model"
  },
  "Gemma-3-270m-it": {
    contextWindow: 32768,
    description: "Ultra-compact model"
  },
};

// HuggingFace to GGUF mapping
// Each entry has: repo (HuggingFace repo path) and filenamePattern (how files are named in that repo)
// Use {Q} as placeholder for quantization suffix (e.g., Q4_K_M, Q5_K_M, Q8_0)
export const HF_TO_GGUF = {
  "Llama-3.2-1B-Instruct": {
    repo: "medmekk/Llama-3.2-1B-Instruct.GGUF",
    filenamePattern: "Llama-3.2-1B-Instruct-{Q}.gguf"
  },
  "DeepSeek-R1-Distill-Qwen-1.5B": {
    repo: "medmekk/DeepSeek-R1-Distill-Qwen-1.5B.GGUF",
    filenamePattern: "DeepSeek-R1-Distill-Qwen-1.5B-{Q}.gguf"
  },
  "Qwen2.5-0.5B-Instruct": {
    repo: "Qwen/Qwen2.5-0.5B-Instruct-GGUF",
    filenamePattern: "qwen2.5-0.5b-instruct-{q}.gguf"  // lowercase quantization
  },
  "Qwen3-0.6B": {
    repo: "unsloth/Qwen3-0.6B-GGUF",
    filenamePattern: "Qwen3-0.6B-{Q}.gguf"
  },
  "SmolLM2-1.7B-Instruct": {
    repo: "medmekk/SmolLM2-1.7B-Instruct.GGUF",
    filenamePattern: "SmolLM2-1.7B-Instruct-{Q}.gguf"
  },
  "Phi-2": {
    repo: "TheBloke/phi-2-GGUF",
    filenamePattern: "phi-2.{Q}.gguf"  // uses dot separator
  },
  "Phi-3.5-mini-instruct": {
    repo: "bartowski/Phi-3.5-mini-instruct-GGUF",
    filenamePattern: "Phi-3.5-mini-instruct-{Q}.gguf"
  },
  "Phi-4-mini-instruct": {
    repo: "bartowski/microsoft_Phi-4-mini-instruct-GGUF",
    filenamePattern: "microsoft_Phi-4-mini-instruct-{Q}.gguf"
  },
  "Gemma-3n-E2B-it": {
    repo: "bartowski/google_gemma-3n-E2B-it-GGUF",
    filenamePattern: "google_gemma-3n-E2B-it-{Q}.gguf"
  },
  "Gemma-3-270m-it": {
    repo: "unsloth/gemma-3-270m-it-GGUF",
    filenamePattern: "gemma-3-270m-it-{Q}.gguf"
  },
  "LFM2.5-1.2B-Instruct": {
    repo: "LiquidAI/LFM2.5-1.2B-Instruct-GGUF",
    filenamePattern: "LFM2.5-1.2B-Instruct-{Q}.gguf"
  },
  "LFM2-700M": {
    repo: "LiquidAI/LFM2-700M-GGUF",
    filenamePattern: "LFM2-700M-{Q}.gguf"
  },
};

// Model formats for selection
// Labels must match keys in MODEL_CONFIGS and HF_TO_GGUF
export const MODEL_FORMATS = [
  {
    label: "LFM2.5-1.2B-Instruct",
    recommended: true,
    description: "Liquid AI 1.2B hybrid"
  },
  {
    label: "LFM2-700M",
    recommended: false,
    description: "Liquid AI 700M edge"
  },
  {
    label: "Llama-3.2-1B-Instruct",
    recommended: true,
    description: "Best overall balance"
  },
  {
    label: "Qwen2.5-0.5B-Instruct",
    recommended: false,
    description: "Fast and efficient"
  },
  {
    label: "Qwen3-0.6B",
    recommended: false,
    description: "Compact 600M model"
  },
  {
    label: "SmolLM2-1.7B-Instruct",
    recommended: false,
    description: "Good for low-memory devices"
  },
  {
    label: "Phi-2",
    recommended: false,
    description: "Basic 2.8B model"
  },
  {
    label: "Phi-3.5-mini-instruct",
    recommended: false,
    description: "3.8B latest generation"
  },
  {
    label: "Phi-4-mini-instruct",
    recommended: false,
    description: "3.8B most advanced"
  },
  {
    label: "Gemma-3n-E2B-it",
    recommended: false,
    description: "5B model, effective 2B"
  },
  {
    label: "Gemma-3-270m-it",
    recommended: true,
    description: "Ultra-compact 270M"
  },
];

/**
 * Build download URL and local filename for a model with specific quantization
 * @param {string} modelBaseName - Base model name (e.g., "Llama-3.2-1B-Instruct")
 * @param {string} quantization - Quantization suffix (e.g., "Q4_K_M", "Q5_K_M", "Q8_0")
 * @returns {{ downloadUrl: string, localFilename: string } | null}
 */
export const getModelDownloadInfo = (modelBaseName, quantization) => {
  const modelConfig = HF_TO_GGUF[modelBaseName];
  if (!modelConfig) {
    return null;
  }

  const { repo, filenamePattern } = modelConfig;

  // Replace {Q} with uppercase quantization, {q} with lowercase
  let remoteFilename = filenamePattern
    .replace('{Q}', quantization)
    .replace('{q}', quantization.toLowerCase());

  const downloadUrl = `https://huggingface.co/${repo}/resolve/main/${remoteFilename}`;

  // Local filename is always standardized: ModelName-Quantization.gguf
  const localFilename = `${modelBaseName}-${quantization}.gguf`;

  return { downloadUrl, localFilename, remoteFilename };
};

// Get model info by name
export const getModelInfo = (modelName) => {
  const baseModelName = Object.keys(MODEL_CONFIGS).find(name =>
    modelName?.includes(name.split('-')[0])
  );

  if (baseModelName) {
    return {
      ...MODEL_CONFIGS[baseModelName],
      name: baseModelName,
      ggufRepo: HF_TO_GGUF[baseModelName]
    };
  }

  return {
    contextWindow: 8192,
    description: "Unknown model",
    name: modelName || "Unknown",
    ggufRepo: null
  };
};

// Validate model compatibility for RAG
// Now uses token budget directly instead of chunk count
export const validateModelForRAG = (modelName, ragTokenBudget = 700) => {
  const modelInfo = getModelInfo(modelName);
  const systemTokens = 100;
  const userTokens = 50;
  const responseTokens = 500;
  const historyTokens = 200;

  const totalUsed = ragTokenBudget + systemTokens + userTokens + responseTokens + historyTokens;
  const available = modelInfo.contextWindow;
  const utilization = (totalUsed / available) * 100;

  return {
    compatible: utilization < 90,
    utilization: Math.round(utilization),
    ragTokens: ragTokenBudget,
    availableTokens: available - totalUsed,
    recommendation: utilization > 90 ?
      'Reduce RAG retrieval level' :
      'Optimal configuration'
  };
};

export default {
  MODEL_CONFIGS,
  HF_TO_GGUF,
  MODEL_FORMATS,
  getModelDownloadInfo,
  getModelInfo,
  validateModelForRAG
};