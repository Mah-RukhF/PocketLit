// src/services/ExperimentConfigService.js
// Runtime configuration management for Performance and Quality experiments
//
// PURPOSE: Provide unified API for experiment configuration with persistence
// - Loads default configs from PerformanceExperimentConfig.js and QualityExperimentConfig.js
// - Merges with user preferences from AsyncStorage
// - Enables UI-driven configuration changes
// - Supports named presets for experiment configurations
//
// ARCHITECTURE:
// - Default configs are immutable references from config files
// - User preferences stored as deltas/overrides in AsyncStorage
// - Runtime config = defaults merged with user preferences
// - Changes are validated before applying

import AsyncStorage from '@react-native-async-storage/async-storage';
import { PERFORMANCE_EXPERIMENT_CONFIG } from '../config/PerformanceExperimentConfig';
import { QUALITY_EXPERIMENT_CONFIG } from '../config/QualityExperimentConfig';
import { MODEL_CONFIGS } from '../config/ModelConfig';
import {
  getAllQuestions,
  getQualityDefaultQuestions,
  getPerformanceDefaultQuestions,
  getQuestionsByIds,
  validateQuestion,
  QUALITY_DEFAULT_QUESTION_IDS,
  PERFORMANCE_DEFAULT_QUESTION_IDS,
  getPISACoverageSummary
} from '../config/BaseQuestions';

// AsyncStorage keys
const STORAGE_KEYS = {
  PERFORMANCE_PREFS: '@experiment_config/performance_preferences',
  QUALITY_PREFS: '@experiment_config/quality_preferences',
  PRESETS: '@experiment_config/presets',
  LAST_USED_PRESET: '@experiment_config/last_used_preset'
};

// Helper to extract params from model name (e.g., "1B", "0.5B", "270M")
const extractParams = (modelId) => {
  // Special cases for models without size in name
  const specialCases = {
    'Phi-2': '2.7B',
    'Phi-3.5-mini-instruct': '3.8B',
    'Phi-4-mini-instruct': '3.8B',
  };

  if (specialCases[modelId]) {
    return specialCases[modelId];
  }

  // Match patterns like "1B", "0.5B", "1.7B", "270M", "270m", "E2B"
  const match = modelId.match(/(\d+\.?\d*[BMbm]|E\d+B)/i);
  if (match) {
    return match[1].toUpperCase();
  }
  return 'N/A';
};

// Helper to format model name for display
const formatModelName = (modelId) => {
  // Convert hyphenated names to readable format
  // e.g., "Llama-3.2-1B-Instruct" -> "Llama 3.2 1B"
  return modelId
    .replace(/-Instruct$/, '')
    .replace(/-it$/, '')
    .replace(/-/g, ' ');
};

// Available models - derived from MODEL_CONFIGS (single source of truth)
const AVAILABLE_MODELS = Object.keys(MODEL_CONFIGS).map(modelId => ({
  id: modelId,
  name: formatModelName(modelId),
  params: extractParams(modelId),
  contextWindow: MODEL_CONFIGS[modelId].contextWindow,
  downloaded: false  // Will be checked at runtime against downloadedModels
}));

// Available quantization levels
const AVAILABLE_QUANTIZATIONS = [
  { id: 'Q4_K_M.gguf', name: 'Q4_K_M', description: 'Fastest, lowest quality' },
  { id: 'Q5_K_M.gguf', name: 'Q5_K_M', description: 'Balanced speed/quality' },
  { id: 'Q8_0.gguf', name: 'Q8_0', description: 'Highest quality (recommended)' }
];

// RAG configuration presets (token-based for precise context control)
const RAG_CONFIGS = [
  { tokens: 35, label: 'no_rag', description: 'No RAG context' },
  { tokens: 700, label: 'light_rag', description: '~700 tokens of context' },
  { tokens: 1200, label: 'medium_rag', description: '~1200 tokens of context' },
  { tokens: 2400, label: 'heavy_rag', description: '~2400 tokens of context' },
  // Non-semantic (BM25/lexical) retrieval baseline for the 25-question quality
  // benchmark, addressing the reviewer's non-LLM/alternative-retrieval-methodology
  // concern. Quality experiments only — QualityExperimentRunner has the loading
  // logic (see BM25PrecomputedContexts.js); PerformanceExperimentRunner does not
  // recognise this label and should not be run with it selected.
  { tokens: 700, label: 'bm25_light_rag', description: '~700 tokens, BM25 lexical retrieval (quality experiments only)' }
];

class ExperimentConfigService {
  constructor() {
    this._initialized = false;
    this._performancePrefs = null;
    this._qualityPrefs = null;
    this._presets = {};
    this._listeners = new Set();
  }

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  /**
   * Initialize service and load saved preferences
   * Call this on app startup before accessing configs
   */
  async initialize() {
    if (this._initialized) return;

    try {
      // Load saved preferences
      const [perfPrefs, qualPrefs, presets] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.PERFORMANCE_PREFS),
        AsyncStorage.getItem(STORAGE_KEYS.QUALITY_PREFS),
        AsyncStorage.getItem(STORAGE_KEYS.PRESETS)
      ]);

      this._performancePrefs = perfPrefs ? JSON.parse(perfPrefs) : {};
      this._qualityPrefs = qualPrefs ? JSON.parse(qualPrefs) : {};
      this._presets = presets ? JSON.parse(presets) : {};

      // Apply saved preferences to config objects
      this._applyPerformancePrefs();
      this._applyQualityPrefs();

      this._initialized = true;
      console.log('[ExperimentConfigService] Initialized with saved preferences');
    } catch (error) {
      console.error('[ExperimentConfigService] Failed to load preferences:', error);
      this._performancePrefs = {};
      this._qualityPrefs = {};
      this._presets = {};
      this._initialized = true;
    }
  }

  /**
   * Reset all preferences to defaults
   */
  async resetToDefaults() {
    this._performancePrefs = {};
    this._qualityPrefs = {};

    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.PERFORMANCE_PREFS),
      AsyncStorage.removeItem(STORAGE_KEYS.QUALITY_PREFS)
    ]);

    // Reset config objects
    this._resetPerformanceConfig();
    this._resetQualityConfig();

    this._notifyListeners('reset');
    console.log('[ExperimentConfigService] Reset to defaults');
  }

  // ============================================================================
  // PERFORMANCE EXPERIMENT CONFIGURATION
  // ============================================================================

  /**
   * Get current performance experiment configuration
   */
  getPerformanceConfig() {
    return {
      models: [...PERFORMANCE_EXPERIMENT_CONFIG.models],
      quantizationLevels: [...PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels],
      contextLengths: [...PERFORMANCE_EXPERIMENT_CONFIG.contextLengths],
      testQueries: [...PERFORMANCE_EXPERIMENT_CONFIG.testQueries],
      batteryStopThreshold: PERFORMANCE_EXPERIMENT_CONFIG.batteryStopThreshold,
      thermalPauseThreshold: PERFORMANCE_EXPERIMENT_CONFIG.thermalPauseThreshold,
      thermalPauseDuration: PERFORMANCE_EXPERIMENT_CONFIG.thermalPauseDuration,
      latinSquareEnabled: PERFORMANCE_EXPERIMENT_CONFIG.latinSquare.enabled,
      batchExportSize: PERFORMANCE_EXPERIMENT_CONFIG.batchExportSize,
      interInferenceDelay: PERFORMANCE_EXPERIMENT_CONFIG.session.interInferenceDelay,
      reloadBetweenQueries: PERFORMANCE_EXPERIMENT_CONFIG.session.reloadBetweenQueries
    };
  }

  /**
   * Get the single selected model for performance experiments
   * (One model per charge cycle design)
   * @returns {string|null} Model ID or null if none selected
   */
  getSelectedPerformanceModel() {
    const models = PERFORMANCE_EXPERIMENT_CONFIG.models;
    return models.length > 0 ? models[0] : null;
  }

  /**
   * Get the single selected quantization for performance experiments
   * (One model per charge cycle design)
   * @returns {string|null} Quantization ID or null if none selected
   */
  getSelectedPerformanceQuantization() {
    const quants = PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels;
    return quants.length > 0 ? quants[0] : null;
  }

  /**
   * Set models for performance experiments
   * @param {string[]} modelIds - Array of model IDs
   */
  async setPerformanceModels(modelIds) {
    const validModels = modelIds.filter(id =>
      AVAILABLE_MODELS.some(m => m.id === id)
    );

    if (validModels.length === 0) {
      throw new Error('At least one valid model must be selected');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.models = validModels;
    this._performancePrefs.models = validModels;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'models');
  }

  /**
   * Set quantization levels for performance experiments
   * @param {string[]} quantIds - Array of quantization IDs
   */
  async setPerformanceQuantizations(quantIds) {
    const validQuants = quantIds.filter(id =>
      AVAILABLE_QUANTIZATIONS.some(q => q.id === id)
    );

    if (validQuants.length === 0) {
      throw new Error('At least one valid quantization must be selected');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels = validQuants;
    this._performancePrefs.quantizationLevels = validQuants;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'quantizations');
  }

  /**
   * Set test queries for performance experiments
   * @param {string[]} queryIds - Array of question IDs
   */
  async setPerformanceQueries(queryIds) {
    const questions = getQuestionsByIds(queryIds);
    if (questions.length === 0) {
      throw new Error('At least one valid query must be selected');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.testQueries = questions;
    this._performancePrefs.queryIds = queryIds;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'queries');
  }

  /**
   * Set RAG configurations for performance experiments
   * @param {string[]} ragLabels - Array of RAG config labels
   */
  async setPerformanceRAGConfigs(ragLabels) {
    const validConfigs = RAG_CONFIGS.filter(c => ragLabels.includes(c.label));

    if (validConfigs.length === 0) {
      throw new Error('At least one RAG configuration must be selected');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.contextLengths = validConfigs;
    this._performancePrefs.ragConfigs = ragLabels;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'ragConfigs');
  }

  /**
   * Set battery stop threshold
   * @param {number} threshold - Battery percentage (20-98, higher values for quick testing)
   */
  async setBatteryStopThreshold(threshold) {
    if (threshold < 20 || threshold > 98) {
      throw new Error('Battery threshold must be between 20% and 98%');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.batteryStopThreshold = threshold;
    this._performancePrefs.batteryStopThreshold = threshold;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'batteryThreshold');
  }

  /**
   * Set thermal pause threshold
   * @param {number} threshold - Temperature in Celsius (40-55)
   */
  async setThermalPauseThreshold(threshold) {
    if (threshold < 40 || threshold > 55) {
      throw new Error('Thermal threshold must be between 40°C and 55°C');
    }

    PERFORMANCE_EXPERIMENT_CONFIG.thermalPauseThreshold = threshold;
    this._performancePrefs.thermalPauseThreshold = threshold;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'thermalThreshold');
  }

  /**
   * Enable/disable Latin Square design
   * @param {boolean} enabled
   */
  async setLatinSquareEnabled(enabled) {
    PERFORMANCE_EXPERIMENT_CONFIG.latinSquare.enabled = enabled;
    this._performancePrefs.latinSquareEnabled = enabled;
    await this._savePerformancePrefs();
    this._notifyListeners('performance', 'latinSquare');
  }

  // ============================================================================
  // QUALITY EXPERIMENT CONFIGURATION
  // ============================================================================

  /**
   * Get current quality experiment configuration
   */
  getQualityConfig() {
    return {
      models: [...QUALITY_EXPERIMENT_CONFIG.models],
      quantizationLevels: [...QUALITY_EXPERIMENT_CONFIG.quantizationLevels],
      contextLengths: [...QUALITY_EXPERIMENT_CONFIG.contextLengths],
      evaluationQueries: [...QUALITY_EXPERIMENT_CONFIG.evaluationQueries],
      repetitionsPerConfig: QUALITY_EXPERIMENT_CONFIG.repetitionsPerConfig,
      maxTokens: QUALITY_EXPERIMENT_CONFIG.generationSettings.maxTokens,
      temperature: QUALITY_EXPERIMENT_CONFIG.generationSettings.temperature
    };
  }

  /**
   * Set models for quality experiments
   * @param {string[]} modelIds - Array of model IDs
   */
  async setQualityModels(modelIds) {
    const validModels = modelIds.filter(id =>
      AVAILABLE_MODELS.some(m => m.id === id)
    );

    if (validModels.length === 0) {
      throw new Error('At least one valid model must be selected');
    }

    QUALITY_EXPERIMENT_CONFIG.models = validModels;
    this._qualityPrefs.models = validModels;
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'models');
  }

  /**
   * Set quantization levels for quality experiments
   * @param {string[]} quantIds - Array of quantization IDs
   */
  async setQualityQuantizations(quantIds) {
    const validQuants = quantIds.filter(id =>
      AVAILABLE_QUANTIZATIONS.some(q => q.id === id)
    );

    if (validQuants.length === 0) {
      throw new Error('At least one valid quantization must be selected');
    }

    QUALITY_EXPERIMENT_CONFIG.quantizationLevels = validQuants;
    this._qualityPrefs.quantizationLevels = validQuants;
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'quantizations');
  }

  /**
   * Set evaluation queries for quality experiments
   * @param {string[]} queryIds - Array of question IDs
   */
  async setQualityQueries(queryIds) {
    const questions = getQuestionsByIds(queryIds);
    if (questions.length === 0) {
      throw new Error('At least one valid query must be selected');
    }

    QUALITY_EXPERIMENT_CONFIG.evaluationQueries = questions;
    this._qualityPrefs.queryIds = queryIds;
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'queries');
  }

  /**
   * Set RAG configurations for quality experiments
   * @param {string[]} ragLabels - Array of RAG config labels
   */
  async setQualityRAGConfigs(ragLabels) {
    const validConfigs = RAG_CONFIGS.filter(c => ragLabels.includes(c.label));

    if (validConfigs.length === 0) {
      throw new Error('At least one RAG configuration must be selected');
    }

    QUALITY_EXPERIMENT_CONFIG.contextLengths = validConfigs;
    this._qualityPrefs.ragConfigs = ragLabels;
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'ragConfigs');
  }

  /**
   * Set repetitions per configuration
   * @param {number} reps - Number of repetitions (1-10)
   */
  async setQualityRepetitions(reps) {
    if (reps < 1 || reps > 10) {
      throw new Error('Repetitions must be between 1 and 10');
    }

    QUALITY_EXPERIMENT_CONFIG.repetitionsPerConfig = reps;
    this._qualityPrefs.repetitionsPerConfig = reps;
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'repetitions');
  }

  /**
   * Set generation settings for quality experiments
   * @param {Object} settings - { maxTokens, temperature }
   */
  async setQualityGenerationSettings(settings) {
    if (settings.maxTokens !== undefined) {
      if (settings.maxTokens < 50 || settings.maxTokens > 8192) {
        throw new Error('Max tokens must be between 50 and 8192');
      }
      QUALITY_EXPERIMENT_CONFIG.generationSettings.maxTokens = settings.maxTokens;
    }

    if (settings.temperature !== undefined) {
      if (settings.temperature < 0 || settings.temperature > 2) {
        throw new Error('Temperature must be between 0 and 2');
      }
      QUALITY_EXPERIMENT_CONFIG.generationSettings.temperature = settings.temperature;
    }

    this._qualityPrefs.generationSettings = {
      ...this._qualityPrefs.generationSettings,
      ...settings
    };
    await this._saveQualityPrefs();
    this._notifyListeners('quality', 'generationSettings');
  }

  // ============================================================================
  // QUESTIONS MANAGEMENT
  // ============================================================================

  /**
   * Get all available questions with selection state for both experiment types
   */
  getQuestionsForSelection(experimentType = 'performance') {
    const allQuestions = getAllQuestions();
    const selectedIds = experimentType === 'performance'
      ? PERFORMANCE_EXPERIMENT_CONFIG.testQueries.map(q => q.id)
      : QUALITY_EXPERIMENT_CONFIG.evaluationQueries.map(q => q.id);

    // Use the correct default set based on experiment type
    const defaultIds = experimentType === 'performance'
      ? PERFORMANCE_DEFAULT_QUESTION_IDS
      : QUALITY_DEFAULT_QUESTION_IDS;

    return allQuestions.map(q => ({
      ...q,
      selected: selectedIds.includes(q.id),
      // Override inDefaultSet based on experiment type
      inDefaultSet: defaultIds.includes(q.id)
    }));
  }

  /**
   * Get PISA coverage summary for current selection
   */
  getPISACoverage(experimentType = 'performance') {
    const queries = experimentType === 'performance'
      ? PERFORMANCE_EXPERIMENT_CONFIG.testQueries
      : QUALITY_EXPERIMENT_CONFIG.evaluationQueries;

    return getPISACoverageSummary(queries);
  }

  /**
   * Add a custom question (for advanced users)
   * Custom questions are stored separately and merged with base questions
   * @param {Object} question - Question object with required fields
   */
  async addCustomQuestion(question) {
    // Validate question structure
    const validation = validateQuestion(question);
    if (!validation.valid) {
      throw new Error(`Invalid question: ${validation.issues.join(', ')}`);
    }

    // Ensure unique ID with custom prefix
    if (!question.id.startsWith('CUSTOM-')) {
      question.id = `CUSTOM-${question.id}`;
    }

    // Store in preferences
    if (!this._performancePrefs.customQuestions) {
      this._performancePrefs.customQuestions = [];
    }
    if (!this._qualityPrefs.customQuestions) {
      this._qualityPrefs.customQuestions = [];
    }

    // Add to both preference sets (can be selected for either experiment type)
    const existingIndex = this._performancePrefs.customQuestions.findIndex(
      q => q.id === question.id
    );
    if (existingIndex >= 0) {
      this._performancePrefs.customQuestions[existingIndex] = question;
      this._qualityPrefs.customQuestions[existingIndex] = question;
    } else {
      this._performancePrefs.customQuestions.push(question);
      this._qualityPrefs.customQuestions.push(question);
    }

    await Promise.all([
      this._savePerformancePrefs(),
      this._saveQualityPrefs()
    ]);

    this._notifyListeners('questions', 'customAdded');
    return question;
  }

  /**
   * Get all questions including custom ones
   */
  getAllQuestionsIncludingCustom() {
    const baseQuestions = getAllQuestions();
    const customQuestions = this._performancePrefs.customQuestions || [];
    return [...baseQuestions, ...customQuestions];
  }

  /**
   * Remove a custom question
   * @param {string} questionId - Custom question ID
   */
  async removeCustomQuestion(questionId) {
    if (!questionId.startsWith('CUSTOM-')) {
      throw new Error('Can only remove custom questions');
    }

    if (this._performancePrefs.customQuestions) {
      this._performancePrefs.customQuestions = this._performancePrefs.customQuestions
        .filter(q => q.id !== questionId);
    }
    if (this._qualityPrefs.customQuestions) {
      this._qualityPrefs.customQuestions = this._qualityPrefs.customQuestions
        .filter(q => q.id !== questionId);
    }

    await Promise.all([
      this._savePerformancePrefs(),
      this._saveQualityPrefs()
    ]);

    this._notifyListeners('questions', 'customRemoved');
  }

  // ============================================================================
  // PRESETS MANAGEMENT
  // ============================================================================

  /**
   * Get all saved presets
   */
  getPresets() {
    return { ...this._presets };
  }

  /**
   * Save current configuration as a named preset
   * @param {string} name - Preset name
   * @param {string} experimentType - 'performance' or 'quality'
   */
  async savePreset(name, experimentType = 'performance') {
    const config = experimentType === 'performance'
      ? this.getPerformanceConfig()
      : this.getQualityConfig();

    const preset = {
      name,
      experimentType,
      createdAt: new Date().toISOString(),
      config: {
        models: config.models,
        quantizationLevels: config.quantizationLevels,
        ragConfigs: config.contextLengths.map(c => c.label),
        queryIds: experimentType === 'performance'
          ? config.testQueries.map(q => q.id)
          : config.evaluationQueries.map(q => q.id),
        ...(experimentType === 'performance' ? {
          batteryStopThreshold: config.batteryStopThreshold,
          thermalPauseThreshold: config.thermalPauseThreshold,
          latinSquareEnabled: config.latinSquareEnabled
        } : {
          repetitionsPerConfig: config.repetitionsPerConfig,
          maxTokens: config.maxTokens,
          temperature: config.temperature
        })
      }
    };

    const presetKey = `${experimentType}_${name.toLowerCase().replace(/\s+/g, '_')}`;
    this._presets[presetKey] = preset;

    await AsyncStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(this._presets));
    this._notifyListeners('presets', 'saved');

    return presetKey;
  }

  /**
   * Load a saved preset
   * @param {string} presetKey - Preset key
   */
  async loadPreset(presetKey) {
    const preset = this._presets[presetKey];
    if (!preset) {
      throw new Error(`Preset not found: ${presetKey}`);
    }

    const { experimentType, config } = preset;

    if (experimentType === 'performance') {
      await this.setPerformanceModels(config.models);
      await this.setPerformanceQuantizations(config.quantizationLevels);
      await this.setPerformanceRAGConfigs(config.ragConfigs);
      await this.setPerformanceQueries(config.queryIds);
      if (config.batteryStopThreshold) {
        await this.setBatteryStopThreshold(config.batteryStopThreshold);
      }
      if (config.thermalPauseThreshold) {
        await this.setThermalPauseThreshold(config.thermalPauseThreshold);
      }
      if (config.latinSquareEnabled !== undefined) {
        await this.setLatinSquareEnabled(config.latinSquareEnabled);
      }
    } else {
      await this.setQualityModels(config.models);
      await this.setQualityQuantizations(config.quantizationLevels);
      await this.setQualityRAGConfigs(config.ragConfigs);
      await this.setQualityQueries(config.queryIds);
      if (config.repetitionsPerConfig) {
        await this.setQualityRepetitions(config.repetitionsPerConfig);
      }
      if (config.maxTokens || config.temperature) {
        await this.setQualityGenerationSettings({
          maxTokens: config.maxTokens,
          temperature: config.temperature
        });
      }
    }

    await AsyncStorage.setItem(STORAGE_KEYS.LAST_USED_PRESET, presetKey);
    this._notifyListeners('presets', 'loaded');
  }

  /**
   * Delete a saved preset
   * @param {string} presetKey - Preset key
   */
  async deletePreset(presetKey) {
    if (!this._presets[presetKey]) {
      throw new Error(`Preset not found: ${presetKey}`);
    }

    delete this._presets[presetKey];
    await AsyncStorage.setItem(STORAGE_KEYS.PRESETS, JSON.stringify(this._presets));
    this._notifyListeners('presets', 'deleted');
  }

  // ============================================================================
  // AVAILABLE OPTIONS (for UI dropdowns)
  // ============================================================================

  /**
   * Get available models for selection
   * @param {Function} downloadedChecker - Optional function to check if model is downloaded
   */
  getAvailableModels(downloadedChecker = null) {
    return AVAILABLE_MODELS.map(m => ({
      ...m,
      downloaded: downloadedChecker ? downloadedChecker(m.id) : m.downloaded
    }));
  }

  /**
   * Get available quantization levels
   */
  getAvailableQuantizations() {
    return [...AVAILABLE_QUANTIZATIONS];
  }

  /**
   * Get available RAG configurations
   */
  getAvailableRAGConfigs() {
    return [...RAG_CONFIGS];
  }

  // ============================================================================
  // EXPERIMENT SUMMARY
  // ============================================================================

  /**
   * Get summary of current performance experiment configuration
   */
  getPerformanceExperimentSummary() {
    const config = this.getPerformanceConfig();

    // Estimate based on battery depletion
    const avgSessionMinutes = 30;
    const batteryRange = 100 - config.batteryStopThreshold;
    const avgDepletionRate = 12; // % per hour
    const estimatedHours = batteryRange / avgDepletionRate;
    const estimatedSessions = Math.floor((estimatedHours * 60) / avgSessionMinutes);

    return {
      design: config.latinSquareEnabled ? 'Latin Square with Battery-Driven Stopping' : 'Sequential',
      models: config.models,
      quantizations: config.quantizationLevels,
      ragConfigs: config.contextLengths.map(c => c.label),
      queryCount: config.testQueries.length,
      inferencesPerSession: config.testQueries.length * config.contextLengths.length,
      batteryRange: `100% → ${config.batteryStopThreshold}%`,
      thermalPauseAt: `${config.thermalPauseThreshold}°C`,
      estimatedSessions: estimatedSessions * config.models.length,
      estimatedHours: (estimatedHours * config.models.length).toFixed(1),
      pisaCoverage: this.getPISACoverage('performance')
    };
  }

  /**
   * Get summary of current quality experiment configuration
   */
  getQualityExperimentSummary() {
    const config = this.getQualityConfig();

    const totalInferences = config.models.length *
      config.quantizationLevels.length *
      config.contextLengths.length *
      config.evaluationQueries.length *
      config.repetitionsPerConfig;

    // Rough time estimate
    const avgInferenceSeconds = 30;
    const cooldownSeconds = 15;
    const totalSeconds = totalInferences * (avgInferenceSeconds + cooldownSeconds);
    const totalMinutes = Math.ceil(totalSeconds / 60);

    return {
      models: config.models,
      quantizations: config.quantizationLevels,
      ragConfigs: config.contextLengths.map(c => c.label),
      queryCount: config.evaluationQueries.length,
      repetitions: config.repetitionsPerConfig,
      totalInferences,
      estimatedMinutes: totalMinutes,
      estimatedHours: (totalMinutes / 60).toFixed(1),
      generationSettings: {
        maxTokens: config.maxTokens,
        temperature: config.temperature
      },
      pisaCoverage: this.getPISACoverage('quality')
    };
  }

  // ============================================================================
  // CHANGE LISTENERS
  // ============================================================================

  /**
   * Subscribe to configuration changes
   * @param {Function} listener - Callback(experimentType, changedField)
   * @returns {Function} Unsubscribe function
   */
  addChangeListener(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  _notifyListeners(experimentType, changedField) {
    this._listeners.forEach(listener => {
      try {
        listener(experimentType, changedField);
      } catch (error) {
        console.error('[ExperimentConfigService] Listener error:', error);
      }
    });
  }

  async _savePerformancePrefs() {
    await AsyncStorage.setItem(
      STORAGE_KEYS.PERFORMANCE_PREFS,
      JSON.stringify(this._performancePrefs)
    );
  }

  async _saveQualityPrefs() {
    await AsyncStorage.setItem(
      STORAGE_KEYS.QUALITY_PREFS,
      JSON.stringify(this._qualityPrefs)
    );
  }

  _applyPerformancePrefs() {
    const prefs = this._performancePrefs;
    if (!prefs || Object.keys(prefs).length === 0) return;

    if (prefs.models) {
      PERFORMANCE_EXPERIMENT_CONFIG.models = prefs.models;
    }
    if (prefs.quantizationLevels) {
      PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels = prefs.quantizationLevels;
    }
    if (prefs.queryIds) {
      const questions = getQuestionsByIds(prefs.queryIds);
      if (questions.length > 0) {
        PERFORMANCE_EXPERIMENT_CONFIG.testQueries = questions;
      }
    }
    if (prefs.ragConfigs) {
      const configs = RAG_CONFIGS.filter(c => prefs.ragConfigs.includes(c.label));
      if (configs.length > 0) {
        PERFORMANCE_EXPERIMENT_CONFIG.contextLengths = configs;
      }
    }
    if (prefs.batteryStopThreshold !== undefined) {
      PERFORMANCE_EXPERIMENT_CONFIG.batteryStopThreshold = prefs.batteryStopThreshold;
    }
    if (prefs.thermalPauseThreshold !== undefined) {
      PERFORMANCE_EXPERIMENT_CONFIG.thermalPauseThreshold = prefs.thermalPauseThreshold;
    }
    if (prefs.latinSquareEnabled !== undefined) {
      PERFORMANCE_EXPERIMENT_CONFIG.latinSquare.enabled = prefs.latinSquareEnabled;
    }
  }

  _applyQualityPrefs() {
    const prefs = this._qualityPrefs;
    if (!prefs || Object.keys(prefs).length === 0) return;

    if (prefs.models) {
      QUALITY_EXPERIMENT_CONFIG.models = prefs.models;
    }
    if (prefs.quantizationLevels) {
      QUALITY_EXPERIMENT_CONFIG.quantizationLevels = prefs.quantizationLevels;
    }
    if (prefs.queryIds) {
      const questions = getQuestionsByIds(prefs.queryIds);
      if (questions.length > 0) {
        QUALITY_EXPERIMENT_CONFIG.evaluationQueries = questions;
      }
    }
    if (prefs.ragConfigs) {
      const configs = RAG_CONFIGS.filter(c => prefs.ragConfigs.includes(c.label));
      if (configs.length > 0) {
        QUALITY_EXPERIMENT_CONFIG.contextLengths = configs;
      }
    }
    if (prefs.repetitionsPerConfig !== undefined) {
      QUALITY_EXPERIMENT_CONFIG.repetitionsPerConfig = prefs.repetitionsPerConfig;
    }
    if (prefs.generationSettings) {
      if (prefs.generationSettings.maxTokens) {
        QUALITY_EXPERIMENT_CONFIG.generationSettings.maxTokens = prefs.generationSettings.maxTokens;
      }
      if (prefs.generationSettings.temperature) {
        QUALITY_EXPERIMENT_CONFIG.generationSettings.temperature = prefs.generationSettings.temperature;
      }
    }
  }

  _resetPerformanceConfig() {
    // Reset to defaults from BaseQuestions
    PERFORMANCE_EXPERIMENT_CONFIG.models = [
      "Gemma-3-270m-it",
      "Qwen2.5-0.5B-Instruct",
      "Llama-3.2-1B-Instruct"
    ];
    PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels = ["Q8_0.gguf"];
    PERFORMANCE_EXPERIMENT_CONFIG.testQueries = getPerformanceDefaultQuestions();
    PERFORMANCE_EXPERIMENT_CONFIG.contextLengths = [...RAG_CONFIGS];
    PERFORMANCE_EXPERIMENT_CONFIG.batteryStopThreshold = 30;
    PERFORMANCE_EXPERIMENT_CONFIG.thermalPauseThreshold = 50;
    PERFORMANCE_EXPERIMENT_CONFIG.latinSquare.enabled = true;
  }

  _resetQualityConfig() {
    // Reset to defaults from BaseQuestions
    QUALITY_EXPERIMENT_CONFIG.models = ["gemma-3-270m-it"];
    QUALITY_EXPERIMENT_CONFIG.quantizationLevels = ["Q8_0.gguf"];
    QUALITY_EXPERIMENT_CONFIG.evaluationQueries = getQualityDefaultQuestions();
    QUALITY_EXPERIMENT_CONFIG.contextLengths = [...RAG_CONFIGS];
    QUALITY_EXPERIMENT_CONFIG.repetitionsPerConfig = 3;
    QUALITY_EXPERIMENT_CONFIG.generationSettings.maxTokens = 4096;
    QUALITY_EXPERIMENT_CONFIG.generationSettings.temperature = 0.7;
  }

  /**
   * Reset just the queries to defaults for a specific experiment type
   * Used when entering config screen or switching tabs to start fresh
   */
  resetQueriesToDefaults(experimentType) {
    if (experimentType === 'performance') {
      PERFORMANCE_EXPERIMENT_CONFIG.testQueries = getPerformanceDefaultQuestions();
      console.log('[ExperimentConfigService] Reset performance queries to 3 defaults');
    } else {
      QUALITY_EXPERIMENT_CONFIG.evaluationQueries = getQualityDefaultQuestions();
      console.log('[ExperimentConfigService] Reset quality queries to 12 defaults');
    }
  }
}

// Export singleton instance
export const experimentConfigService = new ExperimentConfigService();

// Export class for testing
export { ExperimentConfigService };

// Export constants for use in UI
export { AVAILABLE_MODELS, AVAILABLE_QUANTIZATIONS, RAG_CONFIGS };
