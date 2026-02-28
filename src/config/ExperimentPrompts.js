// src/config/ExperimentPrompts.js
// Shared prompts for quality and performance experiments
//
// IMPORTANT: Keep in sync with local_rag_common.py SYSTEM_PROMPT
// for comparable results between phone app and local experiments.

/**
 * System prompt for financial literacy experiments.
 * Used by both QualityExperimentRunner and PerformanceExperimentRunner.
 */
export const SYSTEM_PROMPT = `You are a UK financial literacy assistant.

Rules:
1. Use provided context as your primary source
2. Include all deadlines and steps mentioned in context
3. For calculations, explain concepts rather than computing
4. Note when topics need professional advice

Be clear, accurate, and helpful.`;

/**
 * Format user prompt with RAG context.
 * @param {string} query - The user's question
 * @param {string|null} ragContext - Retrieved context (null if no RAG)
 * @returns {string} Formatted user prompt
 */
export const formatUserPrompt = (query, ragContext) => {
  if (ragContext) {
    return `Context information:\n${ragContext}\n\nQuestion: ${query}\n\nPlease provide a comprehensive answer based on the context provided.`;
  }
  return query;
};

/**
 * Build complete messages array for LLM inference.
 * @param {string} query - The user's question
 * @param {string|null} ragContext - Retrieved context (null if no RAG)
 * @returns {Array} Messages array in chat format
 */
export const buildMessages = (query, ragContext) => {
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: formatUserPrompt(query, ragContext) }
  ];
};
