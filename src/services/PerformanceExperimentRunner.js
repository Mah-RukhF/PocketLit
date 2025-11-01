// PerformanceExperimentRunner - System-level performance experiment lifecycle manager
// Manages hardware metrics collection (power, thermal, latency) for academic research
// Renamed from AcademicSessionManager for clarity (vs QualityExperimentRunner)
//
// POWER & THERMAL DATA COLLECTION SYSTEM:
// This runner collects power and thermal metrics from systemMetrics structure:
//
// Battery Data Structure:
// - level: Battery percentage (0-100)
// - currentDraw: Current in microamps (μA) - raw value, no conversion
// - voltage: Voltage in microvolts (μV) - raw value, no conversion  
// - charge: Charge in microamp-hours (μAh) - raw value, no conversion
// - temperature: Battery temperature in Celsius (°C)
// - status: Battery status string ('Charging', 'Discharging')
// - powerConsumption: Power in watts (W) - calculated value
//
// Thermal Data Structure:
// - deviceStatus: Android thermal status enum (e.g., 'THERMAL_STATUS_MODERATE')
// - throttlingActive: Boolean indicating if thermal throttling is active
// - timestamp: Thermal measurement timestamp
// - valid: Boolean indicating if thermal data is valid

import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import CPUBaselineManager from './CPUBaselineManager.js';
import ExportPathManager from '../utils/ExportPathManager.js';
import PERFORMANCE_EXPERIMENT_CONFIG from '../config/PerformanceExperimentConfig.js';
import { formatPerformanceExport } from '../utils/ExperimentSchemaFormatter.js';

class PerformanceExperimentRunner {
  constructor() {
    this.isAcademicTracking = false;
    this.currentSessionId = null;
    this.sessionType = null; // 'experiment' | 'auto'
    this.sessionStartTime = null;
    this.sessionMetadata = null;

    // Academic data collection - Clean research dataset structure
    this.currentAcademicSession = null;

    // Inference tracking
    this.activeInferences = new Map(); // inferenceId -> inference data
    this.completedInferences = [];

    // Event subscriptions
    this.setupEventListeners();

    console.log('⚡ PerformanceExperimentRunner initialized');
  }


  
  
  
  /**
   * Get first timestamp from phase data
   * @param {object} phaseData - Phase data object
   * @returns {number|null} First timestamp
   * @private
   */
  _getFirstTimestamp(phaseData) {
    const allTimestamps = [];
    
    Object.values(phaseData).forEach(metricArray => {
      if (Array.isArray(metricArray) && metricArray.length > 0) {
        allTimestamps.push(metricArray[0].timestamp);
      }
    });
    
    return allTimestamps.length > 0 ? Math.min(...allTimestamps) : null;
  }
  
  /**
   * Get last timestamp from phase data
   * @param {object} phaseData - Phase data object
   * @returns {number|null} Last timestamp
   * @private
   */
  _getLastTimestamp(phaseData) {
    const allTimestamps = [];
    
    Object.values(phaseData).forEach(metricArray => {
      if (Array.isArray(metricArray) && metricArray.length > 0) {
        allTimestamps.push(metricArray[metricArray.length - 1].timestamp);
      }
    });
    
    return allTimestamps.length > 0 ? Math.max(...allTimestamps) : null;
  }

  setupEventListeners() {
    // Listen for inference events to correlate data
    EventBus.subscribe(EventTypes.INFERENCE_STARTED, (data) => {
      this.handleInferenceStarted(data);
    });

    EventBus.subscribe(EventTypes.INFERENCE_COMPLETED, (data) => {
      this.handleInferenceCompleted(data);
    });

    EventBus.subscribe(EventTypes.PREFILL_COMPLETED, (data) => {
      this.handlePrefillCompleted(data);
    });

    EventBus.subscribe(EventTypes.DECODE_COMPLETED, (data) => {
      this.handleDecodeCompleted(data);
    });

    EventBus.subscribe(EventTypes.TOKEN_GENERATED, (data) => {
      this.handleTokenGenerated(data);
    });

    EventBus.subscribe(EventTypes.METRICS_COLLECTED, (data) => {
      this.handleSystemMetrics(data);
    });
  }
  
  /**
   * Start an academic tracking session with CPU baseline warmup
   * @param {string} sessionId - Unique session identifier
   * @param {string} sessionType - 'experiment' or 'auto'
   * @param {object} metadata - Optional session metadata
   */
  async startAcademicSession(sessionId, sessionType = 'experiment', metadata = {}) {
    // Handle session conflicts
    if (this.isAcademicTracking && this.sessionType === 'experiment') {
      throw new Error('Academic experiment in progress - cannot start new session');
    }
    
    // Auto-kill previous auto session, but protect experiment sessions
    if (this.isAcademicTracking && this.sessionType === 'auto') {
      console.log('🔄 Auto-killing previous auto session to start new one');
      await this.stopAcademicSession('auto_replaced');
      
      // Wait for cleanup
      console.log('⏳ Waiting for session cleanup...');
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`📊 Starting academic session: ${sessionId} (${sessionType})`);
    
    // SIMPLIFIED: Validate that global CPU baselines are available
    console.log('📊 Validating global CPU baseline availability...');
    
    try {
      if (!CPUBaselineManager.isReady()) {
        console.warn('⚠️ Global CPU baselines not established - performance monitoring may be unreliable');
        console.warn('⚠️ Baseline status:', CPUBaselineManager.getBaselineValues());
        
        // Publish warning event
        EventBus.publish(EventTypes.SYSTEM_ERROR, {
          type: 'baseline_not_ready',
          service: 'PerformanceExperimentRunner',
          sessionId,
          message: 'Global CPU baselines not established before academic session start',
          impact: 'Performance monitoring may be unreliable for this session',
          timestamp: Date.now()
        });
      } else {
        console.log('✅ Global CPU baselines are ready for academic session');
        const baselineInfo = CPUBaselineManager.getBaselineValues();
        console.log(`📊 Using baseline - Process CPU: ${baselineInfo.averageProcessCpu}%, Measurements: ${baselineInfo.measurementCount}`);
        
        // Publish success event
        EventBus.publish(EventTypes.SYSTEM_INITIALIZED, {
          type: 'baseline_validated',
          service: 'PerformanceExperimentRunner',
          sessionId,
          baselineInfo: {
            processCpuBaseline: baselineInfo.averageProcessCpu,
            measurementCount: baselineInfo.measurementCount,
            isEstablished: baselineInfo.isEstablished
          },
          timestamp: Date.now()
        });
      }
      
      console.log('📊 CPU baseline validation completed - proceeding with academic session');
      
    } catch (error) {
      console.error('❌ Error during CPU baseline validation:', error);
      
      // Publish error event but continue with session
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'baseline_validation_error',
        service: 'PerformanceExperimentRunner',
        sessionId,
        message: 'Error during CPU baseline validation',
        error: error.message,
        impact: 'Session will continue but performance monitoring may be affected',
        timestamp: Date.now()
      });
    }
    
    // Initialize session state
    this.isAcademicTracking = true;
    this.currentSessionId = sessionId;
    this.sessionType = sessionType;
    this.sessionStartTime = Date.now();
    this.sessionMetadata = metadata;
    
    // Initialize academic session data with new unified structure
    this.currentAcademicSession = {
      sessionId,
      sessionType,
      startTime: this.sessionStartTime,
      endTime: null,
      metadata,
      inferences: []
    };
    
    // Clear previous data
    this.activeInferences.clear();
    this.completedInferences = [];
    
    // Publish session started event
    EventBus.publish(EventTypes.SESSION_STARTED, {
      sessionId,
      sessionType,
      timestamp: this.sessionStartTime,
      metadata
    });
    
    console.log(`✅ Academic session started: ${sessionId} (${sessionType})`);
    return { sessionId, timestamp: this.sessionStartTime, sessionType };
  }

  /**
   * Stop the current academic session
   * @param {string} reason - Reason for stopping
   */
  async stopAcademicSession(reason = 'manual') {
    if (!this.isAcademicTracking) {
      console.warn('⚠️ No active academic session to stop');
      return null;
    }

    console.log(`🛑 Stopping academic session: ${this.currentSessionId} (${reason})`);
    
    const sessionId = this.currentSessionId;
    const endTime = Date.now();
    const duration = endTime - this.sessionStartTime;
    
    // CRITICAL: Stop all continuous monitoring and metrics collection
    console.log('🛑 Stopping continuous metrics collection...');
    try {
      // Use dynamic imports to avoid circular dependencies
      const { default: SystemMetricsCollector } = await import('./SystemMetricsCollector.js');
      SystemMetricsCollector.stopMetricsCollection();
      
      // Stop PerfettoLLMTracer monitoring
      const { default: PerfettoLLMTracer } = await import('./PerfettoLLMTracer.js');
      if (PerfettoLLMTracer.nativeInterface && PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring) {
        PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring();
      }
      
      console.log('✅ Continuous metrics collection stopped');
    } catch (error) {
      console.error('❌ Error stopping metrics collection:', error);
    }
    
    // Finalize current academic session
    if (this.currentAcademicSession) {
      this.currentAcademicSession.endTime = endTime;
      this.currentAcademicSession.duration = duration;
      this.currentAcademicSession.reason = reason;
    }
    
    // Publish session stopped event
    EventBus.publish(EventTypes.SESSION_STOPPED, {
      sessionId,
      timestamp: endTime,
      duration,
      reason,
      metadata: this.sessionMetadata
    });
    
    // Reset state
    this.isAcademicTracking = false;
    this.sessionType = null;
    this.currentSessionId = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;
    
    console.log(`✅ Academic session stopped: ${sessionId}`);
    return { sessionId, endTime, duration, reason };
  }

  /**
   * Export academic session data
   */
  /**
   * Export academic session data to JSON file
   * @param {string} suffix - Optional filename suffix (for incremental exports)
   * @param {boolean} keepSessionActive - If true, don't stop session after export (for incremental exports)
   * @returns {Promise<object>} Export metadata
   */
  async exportAcademicSession(suffix = null, keepSessionActive = false) {
    if (!this.isAcademicTracking || !this.currentAcademicSession) {
      throw new Error('No active academic tracking session to export');
    }

    console.log('📤 Exporting academic session:', this.currentSessionId, suffix ? `(${suffix})` : '');

    try {
      // Prepare export data
      const exportData = await this.formatAcademicExport();

      // Parse suffix to organize exports: "Model_Q8_0.gguf_no_rag_123456"
      let filepath;
      let filename;

      if (suffix) {
        // Extract model, quantization, RAG config from suffix
        // Format: "Model-Name_Quant_ragconfig_timestamp"
        const parts = suffix.split('_');

        if (parts.length >= 3) {
          // Last part is timestamp, second-to-last is RAG config
          const timestamp = parts[parts.length - 1];
          const ragConfig = parts[parts.length - 2];

          // Find where quantization starts (usually Q4, Q5, Q8)
          let quantStartIdx = -1;
          for (let i = 0; i < parts.length - 2; i++) {
            if (parts[i].startsWith('Q') && /^Q\d/.test(parts[i])) {
              quantStartIdx = i;
              break;
            }
          }

          if (quantStartIdx > 0) {
            // Model parts before quantization
            const model = parts.slice(0, quantStartIdx).join('_');
            // Quantization (may be split across parts like Q8_0.gguf)
            const quant = parts.slice(quantStartIdx, parts.length - 2).join('_');

            // Use ExportPathManager for organized structure
            filepath = await ExportPathManager.getSystemLevelFilePath(
              model,
              quant,
              ragConfig,
              parseInt(timestamp)
            );

            filename = `performance_experiment_${suffix}.json`;
          } else {
            // Fallback: couldn't parse, use old behavior
            filename = `performance_experiment_${suffix}.json`;
            filepath = `${require('react-native-fs').DocumentDirectoryPath}/${filename}`;
          }
        } else {
          // Fallback: invalid format
          filename = `performance_experiment_${suffix}.json`;
          filepath = `${require('react-native-fs').DocumentDirectoryPath}/${filename}`;
        }
      } else {
        // No suffix - use old behavior (backward compatibility)
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        filename = `performance_experiment_${this.currentSessionId}_${timestamp}.json`;
        filepath = `${require('react-native-fs').DocumentDirectoryPath}/${filename}`;
      }

      try {
        console.log('📁 Attempting to write file to:', filepath);
        await require('react-native-fs').writeFile(filepath, JSON.stringify(exportData, null, 2), 'utf8');
        console.log('📁 Academic data saved successfully to:', filepath);

        // Verify file was created
        const exists = await require('react-native-fs').exists(filepath);
        console.log('📁 File exists after write:', exists);
      } catch (writeError) {
        console.error('❌ Failed to save file:', writeError);
        console.warn('⚠️ Failed to save file, but data exported successfully:', writeError);
      }

      // Publish export event
      EventBus.publish(EventTypes.SESSION_EXPORTED, {
        sessionId: this.currentSessionId,
        exportPath: filepath,
        filename,
        timestamp: Date.now(),
        metadata: { recordCount: this.completedInferences.length }
      });

      // Only stop session if this is a final export (not incremental)
      if (!keepSessionActive) {
        await this.stopAcademicSession('exported');
        console.log('✅ Academic session exported and stopped');
      } else {
        console.log('✅ Academic session exported (session remains active for incremental export)');
      }

      return {
        ...exportData,
        filename,
        path: filepath
      };

    } catch (error) {
      console.error('❌ Failed to export academic session:', error);

      // Publish error event
      EventBus.publish(EventTypes.SESSION_ERROR, {
        sessionId: this.currentSessionId,
        error: error.message,
        timestamp: Date.now(),
        operation: 'export'
      });

      throw error;
    }
  }

  /**
   * Format clean research dataset for export - v5.0.0 schema (unified with quality)
   * Uses shared ExperimentSchemaFormatter for consistency
   */
  async formatAcademicExport() {
    const session = this.currentAcademicSession;
    const endTime = Date.now();

    // Prepare experiment configuration
    const config = {
      models: PERFORMANCE_EXPERIMENT_CONFIG.models,
      quantizations: PERFORMANCE_EXPERIMENT_CONFIG.quantizationLevels,
      ragConfigs: PERFORMANCE_EXPERIMENT_CONFIG.contextLengths.map(c => c.label),
      queries: PERFORMANCE_EXPERIMENT_CONFIG.testQueries.map(q => q.id),
      repetitions: PERFORMANCE_EXPERIMENT_CONFIG.repetitionsPerConfig,
      maxTokensPerInference: PERFORMANCE_EXPERIMENT_CONFIG.maxTokensPerInference,
      cooldownStrategy: PERFORMANCE_EXPERIMENT_CONFIG.cooldownStrategy,
      clearKVCacheBetweenReps: PERFORMANCE_EXPERIMENT_CONFIG.clearKVCacheBetweenReps
    };

    // Prepare inferences with harmonized field names (matches quality experiment schema)
    const inferences = this.completedInferences.map(inference => ({
      experimentId: inference.experimentId,
      model: inference.model,
      contextLength: inference.contextLength,
      prompt: inference.prompt,
      response: inference.response,
      startTime: inference.startTime,
      endTime: inference.endTime,
      totalDuration: inference.totalDuration,
      tokenCount: inference.tokenCount,
      phases: inference.phases
    }));

    // Use shared formatter for consistency
    return formatPerformanceExport({
      sessionId: session.sessionId,
      sessionType: session.sessionType,
      startTime: session.startTime,
      endTime: endTime,
      config,
      inferences,
      customMetadata: session.metadata ? { customMetadata: session.metadata } : {}
    });
  }

  // Event handlers
  handleInferenceStarted(data) {
    if (!this.isAcademicTracking) return;

    // Use harmonized field names (matches quality experiment schema)
    const inferenceData = {
      experimentId: data.inferenceId,  // Renamed from inferenceId
      model: data.modelName,            // Renamed from modelName
      contextLength: data.contextLength,
      prompt: data.promptQuery,
      response: null,
      startTime: data.timestamp,
      endTime: null,
      totalDuration: null,
      tokenCount: null,
      phases: {
        prefill: {
          duration: null,
          tokenCount: null,
          tokensPerSecond: null,
          readings: [] // Will be populated during prefill phase
        },
        decode: {
          duration: null,
          tokenCount: null,
          tokensPerSecond: null,
          readings: []
        }
      }
    };

    this.activeInferences.set(data.inferenceId, inferenceData);
    console.log(`🔬 Academic session tracking inference: ${data.inferenceId}`);
  }
  
  handleInferenceCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {

      inferenceData.response = data.response;
      inferenceData.endTime = data.timestamp;
      inferenceData.totalDuration = data.duration;
      inferenceData.tokenCount = data.tokenCount;


      // Create academic inference data with performanceSummary instead of systemMetrics
      const academicInferenceData = {
        ...inferenceData,
        recordedAt: Date.now(),
        success: true
      };
      
      // Move to completed
      this.completedInferences.push(academicInferenceData);
      this.activeInferences.delete(data.inferenceId);
      
      // Add to current session
      if (this.currentAcademicSession) {
        this.currentAcademicSession.inferences.push(academicInferenceData);
      }
      
      console.log(`✅ Completed tracking inference: ${data.inferenceId} (${this.completedInferences.length} total)`);
    }
  }

  handlePrefillCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      // ENHANCED: Update prefill metrics but preserve accumulated readings
      inferenceData.phases.prefill.duration = data.duration;
      inferenceData.phases.prefill.tokenCount = data.tokenCount;
      inferenceData.phases.prefill.tokensPerSecond = data.tokensPerSecond;
      
      // Add final reading from prefill end
      const finalReading = {
        memory: {
          system: data.systemMetrics.systemMemory,
          process: data.systemMetrics.processMemory
        },
        dvfs: data.systemMetrics.dvfs,
        battery: data.systemMetrics.battery,
        thermal: data.systemMetrics.thermal,
        timestamp: data.timestamp
      };
      
      inferenceData.phases.prefill.readings.push(finalReading);
      
      const readingCount = inferenceData.phases.prefill.readings.length;
      console.log(`📊 Prefill completed: ${data.tokenCount} tokens in ${data.duration}ms (${data.tokensPerSecond.toFixed(2)} t/s) - ${readingCount} readings collected`);
    }
  }

  handleDecodeCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      inferenceData.phases.decode.duration = data.duration;
      inferenceData.phases.decode.tokenCount = data.tokenCount;
      inferenceData.phases.decode.tokensPerSecond = data.tokensPerSecond;
    }
    
    console.log(`📊 Decode completed: ${data.tokenCount} tokens in ${data.duration}ms (${data.tokensPerSecond.toFixed(2)} t/s)`);
  }

  handleTokenGenerated(data) {
    if (!this.isAcademicTracking) return;

    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      // Store ONLY in decode readings - single source of truth
      inferenceData.phases.decode.readings.push({
        tokenId: data.tokenId,
        // cpu: data.systemMetrics.processCpu,
        memory: {
          system: data.systemMetrics.systemMemory,
          process: data.systemMetrics.processMemory
        },
        dvfs: data.systemMetrics.dvfs,
        battery: data.systemMetrics.battery,
        thermal: data.systemMetrics.thermal,
        timestamp: data.timestamp
      });
    }
  }

  handleSystemMetrics(data) {
    if (!this.isAcademicTracking) {
      // If not tracking, warn about unexpected metrics
      console.warn('⚠️ PerformanceExperimentRunner: Received metrics but no active session - this indicates a cleanup issue');
      return;
    }
    
    // ENHANCED: Accumulate metrics for active inferences during prefill phase
    if (data.purpose === 'prefill' && this.activeInferences.size > 0) {
      // Add metrics reading to all active inferences during prefill
      for (const [inferenceId, inferenceData] of this.activeInferences.entries()) {
        if (inferenceData.phases.prefill && inferenceData.phases.prefill.readings) {
          const reading = {
            memory: {
              system: data.metrics.systemMemory,
              process: data.metrics.processMemory
            },
            dvfs: data.metrics.dvfs,
            battery: data.metrics.battery,
            thermal: data.metrics.thermal,
            timestamp: data.timestamp
          };
          
          inferenceData.phases.prefill.readings.push(reading);
          // console.log(`📊 Prefill metrics: Added reading #${inferenceData.phases.prefill.readings.length} for inference ${inferenceId}`);
        }
      }
    }
    
    // NULL/NaN VALUE REPORTING: Check metrics quality
    if (data.metrics) {
      const qualityReport = this.analyzeMetricsQuality(data.metrics);
      
      if (qualityReport.hasNullValues || qualityReport.hasNaNValues) {
        console.warn('⚠️ Academic session received metrics with null/NaN values:', qualityReport);
        
        // Log detailed null/NaN report for debugging
        this.logNullValueReport(qualityReport, data);
      } else if (data.purpose !== 'prefill') { // Reduce log spam during prefill
        console.log('📊 Academic session collecting valid metrics for correlation');
      }
      
    } else {
      console.log('📊 Academic session collecting metrics for correlation (no metrics data)');
    }
  }

  /**
   * Analyze metrics quality to detect null/NaN values
   * @param {object} metrics - Metrics data to analyze
   * @returns {object} Quality analysis report
   */
  analyzeMetricsQuality(metrics) {
    const report = {
      hasNullValues: false,
      hasNaNValues: false,
      nullFields: [],
      nanFields: [],
      validFields: [],
      totalFields: 0,
      validPercentage: 0,
      powerDataQuality: {
        hasPowerData: false,
        batteryFieldsValid: 0,
        batteryFieldsTotal: 0,
        missingBatteryFields: [],
        powerCalculationValid: false
      }
    };

    const checkField = (value, fieldName) => {
      report.totalFields++;
      
      if (value === null || value === undefined) {
        report.hasNullValues = true;
        report.nullFields.push(fieldName);
      } else if (typeof value === 'number' && isNaN(value)) {
        report.hasNaNValues = true;
        report.nanFields.push(fieldName);
      } else {
        report.validFields.push(fieldName);
      }
    };

    /*
    // Check CPU field
    if (metrics.processCpu !== undefined) checkField(metrics.processCpu, 'processCpu');
    */

    // Check memory fields
    if (metrics.systemMemory !== undefined) checkField(metrics.systemMemory, 'systemMemory');
    if (metrics.processMemory !== undefined) checkField(metrics.processMemory, 'processMemory');
    
    // Check DVFS fields
    if (metrics.dvfs) {
      checkField(metrics.dvfs.coreCount, 'dvfs.coreCount');
      checkField(metrics.dvfs.frequenciesKhz, 'dvfs.frequenciesKhz');
      checkField(metrics.dvfs.avgFrequencyKhz, 'dvfs.avgFrequencyKhz');
      checkField(metrics.dvfs.activeCores, 'dvfs.activeCores');
      checkField(metrics.dvfs.coresOnline, 'dvfs.coresOnline');
      checkField(metrics.dvfs.timestamp, 'dvfs.timestamp');
      checkField(metrics.dvfs.valid, 'dvfs.valid');
      checkField(metrics.dvfs.frequencyVariance, 'dvfs.frequencyVariance');
      checkField(metrics.dvfs.coreUtilization, 'dvfs.coreUtilization');
      checkField(metrics.dvfs.scalingActivity, 'dvfs.scalingActivity');
    }
      
    if (metrics.battery) {
      report.powerDataQuality.hasPowerData = true;
      
      // Check all battery fields
      const batteryFields = [
        'level', 'currentDraw', 'voltage', 'charge', 'temperature', 'status', 'powerConsumption'
      ];
      
      batteryFields.forEach(field => {
        const value = metrics.battery[field];
        report.powerDataQuality.batteryFieldsTotal++;
        
        if (value === null || value === undefined) {
          report.powerDataQuality.missingBatteryFields.push(field);
        } else if (typeof value === 'number' && !isNaN(value)) {
          report.powerDataQuality.batteryFieldsValid++;
        } else if (typeof value === 'string' && value.length > 0) {
          report.powerDataQuality.batteryFieldsValid++;
        }
        
        checkField(value, `battery.${field}`);
      });
      
      // STRICT: Validate power calculation components - require powerConsumption
      const powerConsumption = metrics.battery.powerConsumption;
        
      // Power calculation is only valid if we have valid powerConsumption field
      report.powerDataQuality.powerCalculationValid = 
        powerConsumption && typeof powerConsumption === 'number' && !isNaN(powerConsumption) && powerConsumption > 0;
    }
    
    // Check thermal fields
    if (metrics.thermal) {
      checkField(metrics.thermal.deviceStatus, 'thermal.deviceStatus');
      checkField(metrics.thermal.throttlingActive, 'thermal.throttlingActive');
      checkField(metrics.thermal.timestamp, 'thermal.timestamp');
      checkField(metrics.thermal.valid, 'thermal.valid');
    }

    // Calculate validity percentage
    report.validPercentage = report.totalFields > 0 ? 
      Math.round((report.validFields.length / report.totalFields) * 100) : 100;

    return report;
  }

  /**
   * Log detailed null/NaN value report for debugging
   * @param {object} qualityReport - Quality analysis report
   * @param {object} originalData - Original metrics data
   */
  logNullValueReport(qualityReport, originalData) {
    const nullReport = {
      timestamp: Date.now(),
      sessionId: this.currentSessionId,
      sessionType: this.sessionType,
      qualityReport,
      debugInfo: {
        source: originalData.source || 'unknown',
        metricsTimestamp: originalData.timestamp,
        hasDebugData: !!(originalData.metrics && originalData.metrics.debug)
      }
    };

    console.warn('⚠️ NULL/NaN VALUE REPORT:', JSON.stringify(nullReport, null, 2));

    // Track null value incidents for pattern analysis
    if (!this.nullValueIncidents) {
      this.nullValueIncidents = [];
    }
    
    this.nullValueIncidents.push(nullReport);
    
    // Keep only last 100 incidents to prevent memory leaks
    if (this.nullValueIncidents.length > 100) {
      this.nullValueIncidents = this.nullValueIncidents.slice(-100);
    }

    // Publish null value incident event
    EventBus.publish(EventTypes.SYSTEM_ERROR, {
      type: 'null_value_incident',
      service: 'PerformanceExperimentRunner',
      data: nullReport,
      timestamp: Date.now()
    });
  }

  // Public API
  getSessionInfo() {
    return {
      isActive: this.isAcademicTracking,
      sessionId: this.currentSessionId,
      sessionType: this.sessionType,
      startTime: this.sessionStartTime,
      duration: this.sessionStartTime ? Date.now() - this.sessionStartTime : 0,
      activeInferences: this.activeInferences.size,
      completedInferences: this.completedInferences.length
    };
  }

  getCurrentAcademicSession() {
    return this.currentAcademicSession;
  }

  /**
   * Get null value incident statistics for debugging
   */
  getNullValueIncidentStats() {
    if (!this.nullValueIncidents || this.nullValueIncidents.length === 0) {
      return {
        totalIncidents: 0,
        recentIncidents: [],
        fieldFrequency: {},
        sessionBreakdown: {}
      };
    }

    const totalIncidents = this.nullValueIncidents.length;
    const recentIncidents = this.nullValueIncidents.slice(-10); // Last 10 incidents

    // Analyze field frequency (which fields are null most often)
    const fieldFrequency = {};
    const sessionBreakdown = {};

    this.nullValueIncidents.forEach(incident => {
      // Count null fields
      incident.qualityReport.nullFields.forEach(field => {
        fieldFrequency[field] = (fieldFrequency[field] || 0) + 1;
      });

      // Count NaN fields
      incident.qualityReport.nanFields.forEach(field => {
        const key = `${field}_NaN`;
        fieldFrequency[key] = (fieldFrequency[key] || 0) + 1;
      });

      // Session breakdown
      const sessionKey = `${incident.sessionId}_${incident.sessionType}`;
      sessionBreakdown[sessionKey] = (sessionBreakdown[sessionKey] || 0) + 1;
    });

    return {
      totalIncidents,
      recentIncidents,
      fieldFrequency,
      sessionBreakdown,
      lastIncidentTimestamp: this.nullValueIncidents.length > 0 ? 
        this.nullValueIncidents[this.nullValueIncidents.length - 1].timestamp : null
    };
  }

  /**
   * Clear null value incident history
   */
  clearNullValueIncidents() {
    this.nullValueIncidents = [];
    console.log('🧹 PerformanceExperimentRunner: Null value incident history cleared');
  }

  /**
   * Reset academic tracking state (synchronous)
   */
  /**
   * Clear session data after export to free memory
   * Preserves session state but clears completed inferences and event history
   * Used for incremental exports during long experiments
   */
  async clearSessionData() {
    console.log('🧹 Clearing session data to free memory...');

    // Clear completed inferences (already exported)
    const clearedCount = this.completedInferences.length;
    this.completedInferences = [];

    // Clear active inferences (should be empty after inference completes)
    this.activeInferences.clear();

    // Clear EventBus history for experiment-related events to free memory
    // Note: METRICS_COLLECTED is already cleared before export in App.tsx (to reduce stringification peak)
    // This is a safety cleanup for any remaining event history (already cleared pre-export)
    console.log('🧹 Clearing EventBus experiment event history...');
    EventBus.clearHistory(EventTypes.INFERENCE_STARTED);
    EventBus.clearHistory(EventTypes.INFERENCE_COMPLETED);
    EventBus.clearHistory(EventTypes.PREFILL_COMPLETED);
    EventBus.clearHistory(EventTypes.DECODE_COMPLETED);
    EventBus.clearHistory(EventTypes.TOKEN_GENERATED);
    EventBus.clearHistory(EventTypes.METRICS_COLLECTED);

    // Note: Keep session state (isAcademicTracking, currentSessionId, etc.)
    // so we can continue collecting data for next RAG config
    // Note: Keep EventBus listeners active so next RAG config can collect data

    console.log(`✅ Cleared ${clearedCount} completed inferences and EventBus history`);

    // Force garbage collection hint (not guaranteed in JS)
    if (global.gc) {
      global.gc();
      console.log('🗑️ Garbage collection requested');
    }
  }

  resetAcademicTracking() {
    console.log('🔄 Force resetting academic tracking state');

    const sessionId = this.currentSessionId;

    // Publish stop event if there was an active session
    if (this.isAcademicTracking && sessionId) {
      EventBus.publish(EventTypes.SESSION_STOPPED, {
        sessionId,
        timestamp: Date.now(),
        reason: 'reset',
        metadata: this.sessionMetadata
      });
    }

    // Reset state
    this.isAcademicTracking = false;
    this.sessionType = null;
    this.currentSessionId = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;
    this.currentAcademicSession = null;

    // Clear data
    this.activeInferences.clear();
    this.completedInferences = [];

    console.log('✅ Academic tracking state reset complete');
  }

  /**
   * Hard reset all state for experiment cleanup (Phase 1)
   * Force resets all session state without graceful cleanup
   * Does NOT publish events to avoid state pollution
   */
  async hardReset() {
    console.log('🔥 PerformanceExperimentRunner: Performing hard reset for experiment cleanup');
    
    // CRITICAL FIX: Stop all continuous monitoring and metrics collection
    console.log('🛑 PerformanceExperimentRunner: Stopping continuous metrics collection...');
    try {
      // Use dynamic imports to avoid circular dependencies
      const { default: SystemMetricsCollector } = await import('./SystemMetricsCollector.js');
      SystemMetricsCollector.stopContinuousCollection();
      
      // Stop PerfettoLLMTracer monitoring
      const { default: PerfettoLLMTracer } = await import('./PerfettoLLMTracer.js');
      if (PerfettoLLMTracer.nativeInterface && PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring) {
        PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring();
      }
      
      console.log('✅ PerformanceExperimentRunner: Continuous metrics collection stopped during hard reset');
    } catch (error) {
      console.error('❌ PerformanceExperimentRunner: Error stopping metrics collection during hard reset:', error);
    }
    
    // Force reset all session state without graceful cleanup
    this.isAcademicTracking = false;
    this.currentSessionId = null;
    this.sessionType = null;
    this.sessionStartTime = null;
    this.sessionMetadata = null;
    
    // Clear academic data collection
    this.currentAcademicSession = null;
    
    // Clear inference tracking - force clear without events
    this.activeInferences.clear();
    this.completedInferences = [];
    
    // Clear null value tracking if exists
    if (this.nullValueIncidents) {
      this.nullValueIncidents = [];
    }
    
    console.log('✅ PerformanceExperimentRunner: Hard reset completed - all state cleared');
  }

  /**
   * Verify clean state for pre-experiment validation (Phase 1)
   * Returns boolean indicating if manager is in clean state
   * Fast operation - no async dependencies
   */
  verifyCleanState() {
    const isClean = 
      !this.isAcademicTracking &&
      this.currentSessionId === null &&
      this.sessionType === null &&
      this.sessionStartTime === null &&
      this.sessionMetadata === null &&
      this.currentAcademicSession === null &&
      this.activeInferences.size === 0 &&
      this.completedInferences.length === 0;
    
    if (!isClean) {
      console.warn('⚠️ PerformanceExperimentRunner: State not clean:', {
        isAcademicTracking: this.isAcademicTracking,
        hasSessionId: !!this.currentSessionId,
        hasSessionType: !!this.sessionType,
        hasCurrentSession: !!this.currentAcademicSession,
        activeInferences: this.activeInferences.size,
        completedInferences: this.completedInferences.length
      });
    }
    
    return isClean;
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 PerformanceExperimentRunner destroying...');

    // Stop active session
    if (this.isAcademicTracking) {
      this.stopAcademicSession('destroyed');
    }

    // Clear all data
    this.activeInferences.clear();
    this.completedInferences = [];
    this.currentAcademicSession = null;

    console.log('✅ PerformanceExperimentRunner destroyed');
  }
}

// Export singleton instance
const performanceExperimentRunner = new PerformanceExperimentRunner();
export default performanceExperimentRunner;