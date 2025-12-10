/**
 * QualityMapping.ts
 * Maps user-friendly quality/retrieval settings to technical values
 */

export type QualityLevel = 'speed' | 'balanced' | 'quality';
export type RetrievalAmount = 'light' | 'medium' | 'heavy';

/**
 * Maps user-friendly quality levels to GGUF quantization suffixes
 */
export const QUALITY_TO_QUANTIZATION: Record<QualityLevel, string> = {
  speed: 'Q4_K_M',
  balanced: 'Q5_K_M',
  quality: 'Q8_0',
};

/**
 * Maps retrieval amount to target token budgets for RAG
 */
export const RETRIEVAL_TO_TOKENS: Record<RetrievalAmount, number> = {
  light: 700,
  medium: 1200,
  heavy: 2400,
};

/**
 * Maps retrieval amount to recommended document counts
 */
export const RETRIEVAL_TO_DOC_COUNT: Record<RetrievalAmount, number> = {
  light: 3,
  medium: 5,
  heavy: 8,
};

/**
 * User-friendly labels for quality levels
 */
export const QUALITY_LABELS: Record<QualityLevel, string> = {
  speed: 'Speed',
  balanced: 'Balanced',
  quality: 'Quality',
};

/**
 * User-friendly labels for retrieval amounts
 */
export const RETRIEVAL_LABELS: Record<RetrievalAmount, string> = {
  light: 'Light',
  medium: 'Medium',
  heavy: 'Heavy',
};

/**
 * Descriptions for retrieval amounts (for settings UI)
 */
export const RETRIEVAL_DESCRIPTIONS: Record<RetrievalAmount, string> = {
  light: 'Quick answers, lower latency',
  medium: 'Balanced depth and speed',
  heavy: 'Comprehensive, uses more context',
};

/**
 * Get quantization suffix from quality level
 */
export function getQuantizationFromQuality(quality: QualityLevel): string {
  return QUALITY_TO_QUANTIZATION[quality];
}

/**
 * Get quality level from quantization suffix
 */
export function getQualityFromQuantization(quantization: string): QualityLevel {
  const normalized = quantization.toUpperCase();
  if (normalized.includes('Q4_K_M')) return 'speed';
  if (normalized.includes('Q5_K_M')) return 'balanced';
  if (normalized.includes('Q8_0')) return 'quality';
  return 'quality'; // Default to quality
}

/**
 * Get document count from retrieval amount
 */
export function getDocCountFromRetrieval(amount: RetrievalAmount): number {
  return RETRIEVAL_TO_DOC_COUNT[amount];
}

/**
 * Get token budget from retrieval amount
 */
export function getTokenBudgetFromRetrieval(amount: RetrievalAmount): number {
  return RETRIEVAL_TO_TOKENS[amount];
}

/**
 * Build full GGUF filename from model name and quality
 * @param modelBaseName - Base model name (e.g., "Llama-3.2-1B-Instruct")
 * @param quality - Quality level
 * @returns Full GGUF filename (e.g., "Llama-3.2-1B-Instruct-Q8_0.gguf")
 */
export function buildGGUFFilename(modelBaseName: string, quality: QualityLevel): string {
  const quantSuffix = QUALITY_TO_QUANTIZATION[quality];
  // Remove any existing quantization suffix if present
  const cleanBase = modelBaseName.replace(/-Q[0-9].*\.gguf$/i, '').replace(/\.gguf$/i, '');
  return `${cleanBase}-${quantSuffix}.gguf`;
}

/**
 * Extract model base name from GGUF filename
 * @param ggufFilename - Full GGUF filename
 * @returns Base model name without quantization suffix
 */
export function extractModelBaseName(ggufFilename: string): string {
  return ggufFilename
    .replace(/-Q[0-9].*\.gguf$/i, '')
    .replace(/\.gguf$/i, '');
}

/**
 * Check if a specific quality level is downloaded for a model
 * @param modelBaseName - Base model name
 * @param quality - Quality level to check
 * @param downloadedModels - List of downloaded model filenames
 * @returns True if the quality level is downloaded
 */
export function isQualityDownloaded(
  modelBaseName: string,
  quality: QualityLevel,
  downloadedModels: string[]
): boolean {
  const targetFilename = buildGGUFFilename(modelBaseName, quality);
  return downloadedModels.some(
    (model) => model.toLowerCase() === targetFilename.toLowerCase()
  );
}

/**
 * Get all downloaded quality levels for a model
 * @param modelBaseName - Base model name
 * @param downloadedModels - List of downloaded model filenames
 * @returns Array of downloaded quality levels
 */
export function getDownloadedQualities(
  modelBaseName: string,
  downloadedModels: string[]
): QualityLevel[] {
  const qualities: QualityLevel[] = ['speed', 'balanced', 'quality'];
  return qualities.filter((quality) =>
    isQualityDownloaded(modelBaseName, quality, downloadedModels)
  );
}
