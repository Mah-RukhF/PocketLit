// src/utils/ExperimentSchemaFormatter.js
// Unified schema formatter for both Performance and Quality experiments
// Ensures consistent export structure across experiment types

/**
 * Unified Experiment Schema v6.1.0 (Performance) / v2.0.0 (Quality)
 *
 * Top-level structure:
 * {
 *   metadata: {
 *     experimentType: "performance_evaluation" | "quality_evaluation",
 *     dataSource: "<runner>_v<version>",
 *     schemaVersion: "6.1.0" | "2.0.0",
 *     sessionId, sessionType, startTime, endTime, duration,
 *     exportTimestamp, totalInferences,
 *     config: { ... }
 *   },
 *   inferences: [ ... ]
 * }
 *
 * CHANGELOG v6.1.0:
 * - CPU field changed from scalar to object: cpu: { process: <value> }
 * - Clarifies that CPU metrics are process-level (app-specific), not system-level
 * - System CPU unavailable due to Android permission constraints
 */

/**
 * Format experiment data with unified schema
 *
 * @param {Object} params - Formatting parameters
 * @param {string} params.experimentType - "performance_evaluation" or "quality_evaluation"
 * @param {string} params.dataSource - Source system with version (e.g., "performance_experiment_runner_v6.0.0")
 * @param {string} params.schemaVersion - Schema version (e.g., "6.0.0")
 * @param {string} params.sessionId - Unique session identifier
 * @param {string} params.sessionType - Session type classification
 * @param {number} params.startTime - Session start timestamp (Unix milliseconds)
 * @param {number} params.endTime - Session end timestamp (Unix milliseconds)
 * @param {Object} params.config - Experiment configuration object
 * @param {Array} params.inferences - Array of inference results
 * @param {Object} params.customMetadata - Optional custom metadata fields
 * @returns {Object} Formatted export data
 */
export const formatExperimentExport = ({
  experimentType,
  dataSource,
  schemaVersion,
  sessionId,
  sessionType,
  startTime,
  endTime,
  config,
  inferences,
  customMetadata = {}
}) => {
  // Validate required fields
  if (!experimentType) throw new Error('experimentType is required');
  if (!dataSource) throw new Error('dataSource is required');
  if (!schemaVersion) throw new Error('schemaVersion is required');
  if (!sessionId) throw new Error('sessionId is required');
  if (!Array.isArray(inferences)) throw new Error('inferences must be an array');

  return {
    metadata: {
      // Experiment identification
      experimentType,
      dataSource,
      schemaVersion,

      // Session information
      sessionId,
      sessionType: sessionType || experimentType,
      startTime: startTime || Date.now(),
      endTime: endTime || Date.now(),
      duration: (endTime || Date.now()) - (startTime || Date.now()),

      // Export metadata
      exportTimestamp: new Date().toISOString(),
      totalInferences: inferences.length,

      // Experiment configuration (explicit documentation)
      config: config || {},

      // Custom metadata (optional)
      ...customMetadata
    },

    inferences
  };
};

/**
 * Format performance experiment export
 * Convenience wrapper for performance experiments
 *
 * @param {Object} params - Performance experiment parameters
 * @returns {Object} Formatted export data
 */
export const formatPerformanceExport = ({
  sessionId,
  sessionType,
  startTime,
  endTime,
  config,
  inferences,
  customMetadata = {}
}) => {
  return formatExperimentExport({
    experimentType: 'performance_evaluation',
    dataSource: 'performance_experiment_runner_v6.1.0',
    schemaVersion: '6.1.0',
    sessionId,
    sessionType: sessionType || 'performance_evaluation',
    startTime,
    endTime,
    config,
    inferences,
    customMetadata
  });
};

/**
 * Format quality experiment export
 * Convenience wrapper for quality experiments
 *
 * @param {Object} params - Quality experiment parameters
 * @returns {Object} Formatted export data
 */
export const formatQualityExport = ({
  sessionId,
  sessionType,
  startTime,
  endTime,
  config,
  inferences,
  customMetadata = {}
}) => {
  return formatExperimentExport({
    experimentType: 'quality_evaluation',
    dataSource: 'quality_experiment_runner_v2.0.0',
    schemaVersion: '2.0.0',
    sessionId,
    sessionType: sessionType || 'quality_evaluation',
    startTime,
    endTime,
    config,
    inferences,
    customMetadata
  });
};

/**
 * Validate experiment export schema
 * Checks for required fields and structure
 *
 * @param {Object} exportData - Export data to validate
 * @returns {Object} { valid: boolean, issues: string[] }
 */
export const validateExportSchema = (exportData) => {
  const issues = [];

  // Check top-level structure
  if (!exportData.metadata) {
    issues.push('Missing metadata object');
  }
  if (!exportData.inferences) {
    issues.push('Missing inferences array');
  }

  // Check metadata fields
  if (exportData.metadata) {
    const required = [
      'experimentType',
      'dataSource',
      'schemaVersion',
      'sessionId',
      'sessionType',
      'startTime',
      'endTime',
      'duration',
      'exportTimestamp',
      'totalInferences',
      'config'
    ];

    for (const field of required) {
      if (!(field in exportData.metadata)) {
        issues.push(`Missing metadata.${field}`);
      }
    }
  }

  // Check inferences array
  if (exportData.inferences && !Array.isArray(exportData.inferences)) {
    issues.push('inferences must be an array');
  }

  return {
    valid: issues.length === 0,
    issues
  };
};

export default {
  formatExperimentExport,
  formatPerformanceExport,
  formatQualityExport,
  validateExportSchema
};
