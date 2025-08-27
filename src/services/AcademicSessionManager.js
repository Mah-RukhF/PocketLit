// AcademicSessionManager - Dedicated service for academic experiment lifecycle
// Extracted from PerformanceMonitor to eliminate circular dependencies
//
// POWER DATA COLLECTION SYSTEM:
// This manager collects power metrics from systemMetrics.battery structure
// with automatic unit conversions for academic analysis:
//
// Battery Data Structure:
// - level: Battery percentage (0-100)
// - currentDraw: Current in microamps (uA) → converted to milliamps (mA) ÷1000
// - voltage: Voltage in microvolts (uV) → converted to millivolts (mV) ÷1000  
// - charge: Charge in microamp-hours (uAh) → converted to milliamp-hours (mAh) ÷1000
// - status: Battery status string ('charging', 'discharging', etc.)
// - powerConsumption: Power in watts (W) → converted to milliwatts (mW) ×1000
// - timestamp: Measurement timestamp
//
// Power calculations: powerMw = (currentMa × voltageMv) ÷ 1000
// Or uses existing powerConsumption field if available: powerMw = powerConsumption × 1000

import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import CPUBaselineManager from './CPUBaselineManager.js';

class AcademicSessionManager {
  constructor() {
    this.isAcademicTracking = false;
    this.currentSessionId = null;
    this.sessionType = null; // 'experiment' | 'auto'
    this.sessionStartTime = null;
    this.sessionMetadata = null;
    
    // Academic data collection - New unified three-tier structure
    this.currentAcademicSession = null;
    this.academicMetrics = this._initializeAcademicMetricsStructure();
    
    // Inference tracking
    this.activeInferences = new Map(); // inferenceId -> inference data
    this.completedInferences = [];
    
    // Event subscriptions
    this.setupEventListeners();
    
    console.log('🎓 AcademicSessionManager initialized');
  }

  /**
   * Initialize the new three-tier academic metrics structure
   * Replaces scattered dvfsAnalysis and powerAnalysis objects
   * @returns {object} Initialized academic metrics structure
   */
  _initializeAcademicMetricsStructure() {
    return {
      // Raw measurements organized by phase
      byPhase: {
        prefill: {
          cpu: [],
          memory: [],
          dvfs: [],
          power: [],
          thermal: []
        },
        decode: {
          cpu: [],
          memory: [],
          dvfs: [],
          power: [],
          thermal: []
        }
      },
      
      // Timeline data for transition analysis
      timelines: {
        frequencyChanges: [],
        batteryDrain: [],
        thermalEvents: [],
        scalingPatterns: []
      },
      
      // Computed aggregates
      summary: {
        peakMetrics: {
          prefill: { cpu: 0, memory: 0, power: 0, frequency: 0 },
          decode: { cpu: 0, memory: 0, power: 0, frequency: 0 }
        },
        averageMetrics: {
          prefill: { cpu: 0, memory: 0, power: 0, frequency: 0 },
          decode: { cpu: 0, memory: 0, power: 0, frequency: 0 }
        },
        totalEnergyConsumed: 0,
        inferenceCount: 0
      }
    };
  }

  /**
   * Helper function to add metrics to the correct phase bucket
   * @param {string} phase - 'prefill' or 'decode'
   * @param {string} metricType - 'cpu', 'memory', 'dvfs', 'power', or 'thermal'
   * @param {object} dataPoint - The data point to add
   */
  _addPhaseMetric(phase, metricType, dataPoint) {
    if (!['prefill', 'decode'].includes(phase)) {
      console.warn(`⚠️ Invalid phase: ${phase}. Must be 'prefill' or 'decode'`);
      return;
    }
    
    if (!['cpu', 'memory', 'dvfs', 'power', 'thermal'].includes(metricType)) {
      console.warn(`⚠️ Invalid metric type: ${metricType}`);
      return;
    }
    
    if (!this.academicMetrics.byPhase[phase][metricType]) {
      this.academicMetrics.byPhase[phase][metricType] = [];
    }
    
    this.academicMetrics.byPhase[phase][metricType].push({
      ...dataPoint,
      timestamp: dataPoint.timestamp || Date.now()
    });
  }
  
  /**
   * Helper function to add timeline events with chronological ordering
   * @param {string} eventType - 'frequencyChanges', 'batteryDrain', 'thermalEvents', or 'scalingPatterns'
   * @param {object} data - The event data to add
   */
  _addTimelineEvent(eventType, data) {
    if (!['frequencyChanges', 'batteryDrain', 'thermalEvents', 'scalingPatterns'].includes(eventType)) {
      console.warn(`⚠️ Invalid timeline event type: ${eventType}`);
      return;
    }
    
    const timeline = this.academicMetrics.timelines[eventType];
    const eventWithTimestamp = {
      ...data,
      timestamp: data.timestamp || Date.now()
    };
    
    // Insert in chronological order
    let insertIndex = timeline.length;
    for (let i = timeline.length - 1; i >= 0; i--) {
      if (timeline[i].timestamp <= eventWithTimestamp.timestamp) {
        insertIndex = i + 1;
        break;
      }
    }
    
    timeline.splice(insertIndex, 0, eventWithTimestamp);
  }
  
  /**
   * Helper function to update phase summary metrics
   * @param {string} phase - 'prefill' or 'decode'
   * @param {object} newMetrics - New metrics to incorporate into summary
   */
  _updatePhaseSummary(phase, newMetrics) {
    if (!['prefill', 'decode'].includes(phase)) {
      console.warn(`⚠️ Invalid phase for summary update: ${phase}`);
      return;
    }
    
    const phaseData = this.academicMetrics.byPhase[phase];
    const summary = this.academicMetrics.summary;
    
    // Update peak metrics
    if (newMetrics.cpu !== undefined && newMetrics.cpu > summary.peakMetrics[phase].cpu) {
      summary.peakMetrics[phase].cpu = newMetrics.cpu;
    }
    if (newMetrics.memory !== undefined && newMetrics.memory > summary.peakMetrics[phase].memory) {
      summary.peakMetrics[phase].memory = newMetrics.memory;
    }
    if (newMetrics.power !== undefined && newMetrics.power > summary.peakMetrics[phase].power) {
      summary.peakMetrics[phase].power = newMetrics.power;
    }
    if (newMetrics.frequency !== undefined && newMetrics.frequency > summary.peakMetrics[phase].frequency) {
      summary.peakMetrics[phase].frequency = newMetrics.frequency;
    }
    
    // Recalculate averages from all phase data
    this._recalculateAverages(phase);
  }
  
  /**
   * Recalculate average metrics for a phase from all collected data
   * @param {string} phase - 'prefill' or 'decode'
   * @private
   */
  _recalculateAverages(phase) {
    const phaseData = this.academicMetrics.byPhase[phase];
    const averages = this.academicMetrics.summary.averageMetrics[phase];
    
    // Calculate CPU average
    if (phaseData.cpu.length > 0) {
      averages.cpu = phaseData.cpu.reduce((sum, item) => sum + (item.value || item.cpu || 0), 0) / phaseData.cpu.length;
    }
    
    // Calculate memory average
    if (phaseData.memory.length > 0) {
      averages.memory = phaseData.memory.reduce((sum, item) => sum + (item.value || item.memory || 0), 0) / phaseData.memory.length;
    }
    
    // Calculate power average
    if (phaseData.power.length > 0) {
      averages.power = phaseData.power.reduce((sum, item) => sum + (item.powerMw || item.power || 0), 0) / phaseData.power.length;
      
      // Update total energy consumption
      this._updateTotalEnergyConsumption(phase);
    }
    
    // Calculate frequency average from DVFS data
    if (phaseData.dvfs.length > 0) {
      averages.frequency = phaseData.dvfs.reduce((sum, item) => sum + (item.avgFrequencyKhz || item.frequency || 0), 0) / phaseData.dvfs.length;
    }
  }
  
  /**
   * Update total energy consumption from power data
   * @param {string} phase - Phase that was updated
   * @private
   */
  _updateTotalEnergyConsumption(phase) {
    const phaseData = this.academicMetrics.byPhase[phase];
    
    if (phaseData.power.length < 2) return;
    
    // Calculate energy consumption for this phase by integrating power over time
    let phaseEnergy = 0;
    for (let i = 1; i < phaseData.power.length; i++) {
      const prevPoint = phaseData.power[i - 1];
      const currPoint = phaseData.power[i];
      const timeDelta = (currPoint.timestamp - prevPoint.timestamp) / 1000; // Convert to seconds
      const avgPower = (prevPoint.powerMw + currPoint.powerMw) / 2;
      phaseEnergy += avgPower * timeDelta; // mW * s = mJ
    }
    
    // Update summary (replace previous calculation for this phase)
    const otherPhases = ['prefill', 'decode'].filter(p => p !== phase);
    let otherPhasesEnergy = 0;
    
    for (const otherPhase of otherPhases) {
      const otherData = this.academicMetrics.byPhase[otherPhase];
      if (otherData.power.length >= 2) {
        let otherEnergy = 0;
        for (let i = 1; i < otherData.power.length; i++) {
          const prevPoint = otherData.power[i - 1];
          const currPoint = otherData.power[i];
          const timeDelta = (currPoint.timestamp - prevPoint.timestamp) / 1000;
          const avgPower = (prevPoint.powerMw + currPoint.powerMw) / 2;
          otherEnergy += avgPower * timeDelta;
        }
        otherPhasesEnergy += otherEnergy;
      }
    }
    
    this.academicMetrics.summary.totalEnergyConsumed = phaseEnergy + otherPhasesEnergy;
  }
  
  /**
   * Summarize metrics for a specific phase
   * @param {string} phase - 'prefill' or 'decode'
   * @returns {object} Phase summary
   * @private
   */
  _summarizePhaseMetrics(phase) {
    const phaseData = this.academicMetrics.byPhase[phase];
    const summary = this.academicMetrics.summary;
    
    return {
      dataPoints: {
        cpu: phaseData.cpu.length,
        memory: phaseData.memory.length,
        dvfs: phaseData.dvfs.length,
        power: phaseData.power.length,
        thermal: phaseData.thermal.length
      },
      averages: summary.averageMetrics[phase],
      peaks: summary.peakMetrics[phase],
      timeline: {
        firstTimestamp: this._getFirstTimestamp(phaseData),
        lastTimestamp: this._getLastTimestamp(phaseData)
      }
    };
  }
  
  /**
   * Calculate energy per token from total energy and inference count
   * @returns {number} Energy per token in mJ
   * @private
   */
  _calculateEnergyPerToken() {
    const totalTokens = this.completedInferences.reduce((sum, inf) => sum + (inf.tokenCount || 0), 0);
    if (totalTokens === 0) return 0;
    return this.academicMetrics.summary.totalEnergyConsumed / totalTokens;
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
   * Helper function to determine current inference phase
   * @returns {string|null} Current phase ('prefill' or 'decode') or null
   * @private
   */
  _getCurrentInferencePhase() {
    // Look through active inferences to find current phase
    for (const [inferenceId, inference] of this.activeInferences) {
      if (inference.currentPhase) {
        return inference.currentPhase;
      }
      // Fallback: determine phase based on timing
      if (inference.phases.prefill && !inference.phases.decode) {
        return 'decode'; // Prefill done, in decode phase
      } else if (!inference.phases.prefill) {
        return 'prefill'; // Still in prefill phase
      }
    }
    return null;
  }
  
  /**
   * Store metrics for the current inference phase
   * @param {string} phase - Current phase
   * @param {object} metrics - Metrics to store
   * @param {number} timestamp - Timestamp
   * @private
   */
  _storePhaseMetrics(phase, metrics, timestamp) {
    // Store CPU metrics
    if (metrics.processCpu !== undefined && !isNaN(metrics.processCpu)) {
      this._addPhaseMetric(phase, 'cpu', {
        value: metrics.processCpu,
        timestamp
      });
    }
    
    // Store memory metrics
    if (metrics.systemMemory !== undefined && !isNaN(metrics.systemMemory)) {
      this._addPhaseMetric(phase, 'memory', {
        type: 'system',
        value: metrics.systemMemory,
        timestamp
      });
    }
    if (metrics.processMemory !== undefined && !isNaN(metrics.processMemory)) {
      this._addPhaseMetric(phase, 'memory', {
        type: 'process',
        value: metrics.processMemory,
        timestamp
      });
    }
    
    // Store DVFS metrics
    if (metrics.dvfs && metrics.dvfs.valid) {
      this._addPhaseMetric(phase, 'dvfs', {
        ...metrics.dvfs,
        timestamp
      });
      
      // Add to frequency timeline
      this._addTimelineEvent('frequencyChanges', {
        avgFrequency: metrics.dvfs.avgFrequencyKhz,
        activeCores: metrics.dvfs.activeCores,
        phase,
        timestamp
      });
    }
    
    // Store power metrics
    if (metrics.battery) {
      const battery = metrics.battery;
      if (battery.currentDraw !== null && battery.voltage !== null) {
        const powerMw = (Math.abs(battery.currentDraw) * battery.voltage) / 1000000000; // uA * uV to mW
        
        this._addPhaseMetric(phase, 'power', {
          level: battery.level,
          currentMa: battery.currentDraw / 1000, // uA to mA
          voltageMv: battery.voltage / 1000, // uV to mV
          powerMw,
          status: battery.status,
          timestamp
        });
        
        // Add to battery timeline
        this._addTimelineEvent('batteryDrain', {
          level: battery.level,
          powerMw,
          phase,
          timestamp
        });
      }
    }
    
    /*
    // Store thermal metrics
    if (metrics.enhanced && metrics.enhanced.thermal && metrics.enhanced.thermal.temperature !== null) {
      this._addPhaseMetric(phase, 'thermal', {
        temperature: metrics.enhanced.thermal.temperature,
        zone: metrics.enhanced.thermal.zone,
        state: metrics.enhanced.thermal.state,
        timestamp
      });
      
      // Add thermal events for significant temperature changes
      const lastThermal = this.academicMetrics.timelines.thermalEvents[this.academicMetrics.timelines.thermalEvents.length - 1];
      if (!lastThermal || Math.abs(metrics.enhanced.thermal.temperature - lastThermal.temperature) > 5) {
        this._addTimelineEvent('thermalEvents', {
          temperature: metrics.enhanced.thermal.temperature,
          zone: metrics.enhanced.thermal.zone,
          phase,
          timestamp
        });
      }
    }
    */
  }
  
  /**
   * Store metrics as timeline data when no active phase
   * @param {object} metrics - Metrics to store
   * @param {number} timestamp - Timestamp
   * @private
   */
  _storeTimelineMetrics(metrics, timestamp) {
    // Store DVFS timeline data
    if (metrics.dvfs && metrics.dvfs.valid) {
      this._addTimelineEvent('frequencyChanges', {
        avgFrequency: metrics.dvfs.avgFrequencyKhz,
        activeCores: metrics.dvfs.activeCores,
        phase: 'idle',
        timestamp
      });
    }
    
    // Store battery timeline data
    if (metrics.battery) {
      const battery = metrics.battery;
      if (battery.level !== null) {
        this._addTimelineEvent('batteryDrain', {
          level: battery.level,
          phase: 'idle',
          timestamp
        });
      }
    }
  }
  
  /**
   * Extract summary metrics from raw metrics for peak/average calculation
   * @param {object} metrics - Raw metrics
   * @returns {object|null} Summary metrics or null
   * @private
   */
  _extractSummaryMetrics(metrics) {
    const summary = {};
    
    if (metrics.processCpu !== undefined && !isNaN(metrics.processCpu)) {
      summary.cpu = metrics.processCpu;
    }
    
    if (metrics.processMemory !== undefined && !isNaN(metrics.processMemory)) {
      summary.memory = metrics.processMemory;
    }
    
    if (metrics.battery && metrics.battery.currentDraw !== null && metrics.battery.voltage !== null) {
      summary.power = (Math.abs(metrics.battery.currentDraw) * metrics.battery.voltage) / 1000000000; // mW
    }
    
    if (metrics.dvfs && metrics.dvfs.valid && metrics.dvfs.avgFrequencyKhz) {
      summary.frequency = metrics.dvfs.avgFrequencyKhz;
    }
    
    return Object.keys(summary).length > 0 ? summary : null;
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
          service: 'AcademicSessionManager',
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
          service: 'AcademicSessionManager',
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
        service: 'AcademicSessionManager',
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
      inferences: [],
      // Reference to the new unified academic metrics structure
      academicMetrics: this.academicMetrics
    };
    
    // Reset metrics with new structure
    this.academicMetrics = this._initializeAcademicMetricsStructure();
    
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
      SystemMetricsCollector.stopContinuousCollection();
      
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
  async exportAcademicSession() {
    if (!this.isAcademicTracking || !this.currentAcademicSession) {
      throw new Error('No active academic tracking session to export');
    }

    console.log('📤 Exporting academic session:', this.currentSessionId);
    
    try {
      // Prepare export data
      const exportData = await this.formatAcademicExport();
      
      // Save to file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `academic_session_${this.currentSessionId}_${timestamp}.json`;
      const filepath = `${require('react-native-fs').DocumentDirectoryPath}/${filename}`;
      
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
      
      // Stop session after export
      await this.stopAcademicSession('exported');
      
      console.log('✅ Academic session exported successfully');
      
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
   * Format academic data for export using new unified structure
   */
  async formatAcademicExport() {
    const session = this.currentAcademicSession;
    const endTime = Date.now();
    
    return {
      sessionInfo: {
        sessionId: session.sessionId,
        sessionType: session.sessionType,
        startTime: session.startTime,
        endTime: endTime,
        duration: endTime - session.startTime,
        dataSource: 'academic_session_manager_v2',
        schemaVersion: '2.0.0',
        metadata: session.metadata || {}
      },
      
      inferences: this.completedInferences.map(inference => ({
        ...inference,
        // Ensure consistent data format
        systemMetrics: inference.systemMetrics || {},
        phases: inference.phases || { prefill: {}, decode: {} }
      })),
      
      // NEW: Export the organized academic metrics structure
      academicMetrics: {
        // Raw measurements organized by phase
        byPhase: this.academicMetrics.byPhase,
        
        // Timeline data for transition analysis
        timelines: this.academicMetrics.timelines,
        
        // Computed aggregates
        summary: this.academicMetrics.summary,
        
        // Analysis derived from new structure
        analysis: {
          sessionSummary: this._generateSessionSummary(),
          dataQuality: this._assessDataQuality()
        }
      },
      
      // Derived analysis from new structure
      analysisResults: {
        powerAnalysis: {
          phaseComparison: {
            prefill: this._summarizePhaseMetrics('prefill'),
            decode: this._summarizePhaseMetrics('decode')
          },
          energyEfficiency: {
            totalEnergyConsumed: this.academicMetrics.summary.totalEnergyConsumed,
            energyPerToken: this._calculateEnergyPerToken(),
            peakPowerByPhase: {
              prefill: this.academicMetrics.summary.peakMetrics.prefill.power,
              decode: this.academicMetrics.summary.peakMetrics.decode.power
            }
          },
          timeline: this.academicMetrics.timelines.batteryDrain
        },
        
        dvfsAnalysis: {
          frequencyPatterns: this.academicMetrics.timelines.frequencyChanges,
          thermalEvents: this.academicMetrics.timelines.thermalEvents,
          scalingPatterns: this.academicMetrics.timelines.scalingPatterns,
          phaseComparison: {
            prefill: {
              averageFrequency: this.academicMetrics.summary.averageMetrics.prefill.frequency,
              peakFrequency: this.academicMetrics.summary.peakMetrics.prefill.frequency
            },
            decode: {
              averageFrequency: this.academicMetrics.summary.averageMetrics.decode.frequency,
              peakFrequency: this.academicMetrics.summary.peakMetrics.decode.frequency
            }
          }
        },
        
        performanceCorrelation: {
          cpuByPhase: {
            prefill: this.academicMetrics.byPhase.prefill.cpu,
            decode: this.academicMetrics.byPhase.decode.cpu
          },
          memoryByPhase: {
            prefill: this.academicMetrics.byPhase.prefill.memory,
            decode: this.academicMetrics.byPhase.decode.memory
          }
        }
      },
      
      exportMetadata: {
        exportedAt: new Date().toISOString(),
        exportedBy: 'AcademicSessionManager',
        version: '1.0.0',
        dataQuality: {
          totalInferences: this.completedInferences.length,
          successfulInferences: this.completedInferences.filter(i => i.success !== false).length,
          systemCorrelationPoints: this.getTotalCorrelationPoints(),
          powerDataQuality: this._assessPowerDataQualityFromNewStructure(),
          nullValueIncidents: this.nullValueIncidents ? this.nullValueIncidents.length : 0
        }
      }
    };
  }

  /**
   * Get data quality assessment from new structure
   * @private
   */
  _assessDataQuality() {
    const byPhase = this.academicMetrics.byPhase;
    
    return {
      totalDataPoints: this.getTotalCorrelationPoints(),
      phaseDataPoints: {
        prefill: {
          cpu: byPhase.prefill.cpu.length,
          memory: byPhase.prefill.memory.length,
          dvfs: byPhase.prefill.dvfs.length,
          power: byPhase.prefill.power.length,
          thermal: byPhase.prefill.thermal.length
        },
        decode: {
          cpu: byPhase.decode.cpu.length,
          memory: byPhase.decode.memory.length,
          dvfs: byPhase.decode.dvfs.length,
          power: byPhase.decode.power.length,
          thermal: byPhase.decode.thermal.length
        }
      },
      timelineEvents: {
        frequencyChanges: this.academicMetrics.timelines.frequencyChanges.length,
        batteryDrain: this.academicMetrics.timelines.batteryDrain.length,
        thermalEvents: this.academicMetrics.timelines.thermalEvents.length,
        scalingPatterns: this.academicMetrics.timelines.scalingPatterns.length
      },
      completenessScore: this._calculateCompletenessScore()
    };
  }

  /**
   * Calculate completeness score based on data availability
   * @returns {number} Score from 0-100
   * @private
   */
  _calculateCompletenessScore() {
    const byPhase = this.academicMetrics.byPhase;
    const expectedMetrics = ['cpu', 'memory', 'dvfs', 'power', 'thermal'];
    const phases = ['prefill', 'decode'];
    
    let totalExpected = expectedMetrics.length * phases.length;
    let totalPresent = 0;
    
    phases.forEach(phase => {
      expectedMetrics.forEach(metric => {
        if (byPhase[phase][metric].length > 0) {
          totalPresent++;
        }
      });
    });
    
    return Math.round((totalPresent / totalExpected) * 100);
  }
  
  /**
   * Assess power data quality from new structure
   * @private
   */
  _assessPowerDataQualityFromNewStructure() {
    const prefillPower = this.academicMetrics.byPhase.prefill.power;
    const decodePower = this.academicMetrics.byPhase.decode.power;
    const batteryTimeline = this.academicMetrics.timelines.batteryDrain;
    
    const totalDataPoints = prefillPower.length + decodePower.length;
    const validPowerReadings = prefillPower.filter(p => p.powerMw > 0).length + 
                              decodePower.filter(p => p.powerMw > 0).length;
    
    return {
      totalDataPoints,
      validPowerReadings,
      dataQualityScore: totalDataPoints > 0 ? Math.round((validPowerReadings / totalDataPoints) * 100) : 0,
      batteryTimelineEvents: batteryTimeline.length,
      phaseBreakdown: {
        prefillDataPoints: prefillPower.length,
        decodeDataPoints: decodePower.length
      }
    };
  }

  /**
   * Generate session summary using new structure
   */
  _generateSessionSummary() {
    const totalTokens = this.completedInferences.reduce((sum, inf) => sum + (inf.tokenCount || 0), 0);
    const totalDuration = this.completedInferences.reduce((sum, inf) => sum + (inf.duration || 0), 0);
    
    return {
      totalInferences: this.academicMetrics.summary.inferenceCount,
      totalTokensProcessed: totalTokens,
      averageInferenceDuration: this.completedInferences.length > 0 ? totalDuration / this.completedInferences.length : 0,
      totalDataPoints: this.getTotalCorrelationPoints(),
      sessionDuration: Date.now() - this.sessionStartTime,
      energyMetrics: {
        totalEnergyConsumed: this.academicMetrics.summary.totalEnergyConsumed,
        energyPerToken: totalTokens > 0 ? this.academicMetrics.summary.totalEnergyConsumed / totalTokens : 0
      },
      performanceMetrics: {
        averageCpuUsage: {
          prefill: this.academicMetrics.summary.averageMetrics.prefill.cpu,
          decode: this.academicMetrics.summary.averageMetrics.decode.cpu
        },
        peakCpuUsage: {
          prefill: this.academicMetrics.summary.peakMetrics.prefill.cpu,
          decode: this.academicMetrics.summary.peakMetrics.decode.cpu
        }
      }
    };
  }

  /**
   * Get total correlation data points using new structure
   */
  getTotalCorrelationPoints() {
    const byPhase = this.academicMetrics.byPhase;
    
    return (
      byPhase.prefill.cpu.length + byPhase.decode.cpu.length +
      byPhase.prefill.memory.length + byPhase.decode.memory.length +
      byPhase.prefill.dvfs.length + byPhase.decode.dvfs.length +
      byPhase.prefill.power.length + byPhase.decode.power.length +
      byPhase.prefill.thermal.length + byPhase.decode.thermal.length
    );
  }

  /**
   * Analyze DVFS patterns using new structure
   * @returns {Object} DVFS analysis from new structure
   */
  _analyzeDVFSFromNewStructure() {
    const frequencyTimeline = this.academicMetrics.timelines.frequencyChanges;
    const thermalEvents = this.academicMetrics.timelines.thermalEvents;
    const summary = this.academicMetrics.summary;
    
    if (frequencyTimeline.length === 0) {
      return {
        frequencyAnalysis: { trend: 'no_data', dataPoints: 0 },
        thermalAnalysis: { throttlingDetected: false, thermalEvents: 0 },
        phaseComparison: {
          prefillFrequency: 0,
          decodeFrequency: 0,
          frequencyDifference: 0
        }
      };
    }
    
    // Simple frequency analysis
    const frequencies = frequencyTimeline.map(f => f.avgFrequency);
    const avgFreq = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;
    const peakFreq = Math.max(...frequencies);
    
    return {
      frequencyAnalysis: {
        trend: frequencies.length > 1 ? 'variable' : 'static',
        averageFrequency: Math.round(avgFreq),
        peakFrequency: Math.round(peakFreq),
        dataPoints: frequencyTimeline.length
      },
      thermalAnalysis: {
        throttlingDetected: thermalEvents.length > 0,
        thermalEvents: thermalEvents.length,
        thermalDataPoints: this.academicMetrics.byPhase.prefill.thermal.length + this.academicMetrics.byPhase.decode.thermal.length
      },
      phaseComparison: {
        prefillFrequency: summary.averageMetrics.prefill.frequency,
        decodeFrequency: summary.averageMetrics.decode.frequency,
        frequencyDifference: summary.averageMetrics.decode.frequency - summary.averageMetrics.prefill.frequency
      }
    };
  }
  
  /**
   * Find thermal threshold temperature
   * @private
   */
  _findThermalThreshold(sortedData) {
    if (sortedData.length < 5) return 0;
    
    // Look for significant power increase (>20%) as temperature rises
    for (let i = 2; i < sortedData.length - 2; i++) {
      const beforePower = sortedData.slice(0, i).reduce((sum, d) => sum + d.powerConsumptionMw, 0) / i;
      const afterPower = sortedData.slice(i).reduce((sum, d) => sum + d.powerConsumptionMw, 0) / (sortedData.length - i);
      
      if (afterPower > beforePower * 1.2) {
        return sortedData[i].temperature;
      }
    }
    
    return 0; // No clear threshold found
  }
  
  /**
   * Calculate power increase rate per degree Celsius
   * @private
   */
  _calculatePowerIncreaseRate(sortedData) {
    if (sortedData.length < 2) return 0;
    
    const tempRange = sortedData[sortedData.length - 1].temperature - sortedData[0].temperature;
    const powerRange = sortedData[sortedData.length - 1].powerConsumptionMw - sortedData[0].powerConsumptionMw;
    
    return tempRange > 0 ? powerRange / tempRange : 0;
  }
  
  /**
   * Generate power-specific academic insights using new structure
   * @private
   */
  _generatePowerAcademicInsights() {
    const insights = [];
    const summary = this.academicMetrics.summary;
    const batteryTimeline = this.academicMetrics.timelines.batteryDrain;
    
    // Insight 1: Power consumption patterns
    const prefillPower = summary.averageMetrics.prefill.power;
    const decodePower = summary.averageMetrics.decode.power;
    const prefillPeak = summary.peakMetrics.prefill.power;
    const decodePeak = summary.peakMetrics.decode.power;
    
    if (prefillPower > 0 || decodePower > 0) {
      const avgPower = (prefillPower + decodePower) / 2;
      const peakPower = Math.max(prefillPeak, decodePeak);
      
      if (peakPower > avgPower * 2) {
        insights.push(`High power variability detected - peak draw (${peakPower.toFixed(1)}mW) is ${(peakPower / avgPower).toFixed(1)}x average`);
      } else {
        insights.push(`Stable power consumption - peak draw only ${((peakPower / avgPower - 1) * 100).toFixed(1)}% above average`);
      }
    }
    
    // Insight 2: Phase-specific behavior
    if (prefillPower > 0 && decodePower > 0) {
      const powerRatio = decodePower / prefillPower;
      if (powerRatio > 1.2) {
        insights.push(`Decode phase consumes ${((powerRatio - 1) * 100).toFixed(1)}% more power than prefill - likely due to higher computational intensity`);
      } else if (powerRatio < 0.8) {
        insights.push(`Prefill phase consumes ${((1 / powerRatio - 1) * 100).toFixed(1)}% more power than decode - possibly due to memory-intensive operations`);
      }
    }
    
    // Insight 3: Total energy consumption
    if (summary.totalEnergyConsumed > 1000) {
      insights.push(`Significant battery impact - ${summary.totalEnergyConsumed.toFixed(1)}mJ consumed during session`);
    }
    
    // Insight 4: Battery timeline activity
    if (batteryTimeline.length > 0) {
      insights.push(`Battery monitoring captured ${batteryTimeline.length} data points across inference phases`);
    }
    
    return insights;
  }
  
  /**
   * Calculate correlation coefficient between two arrays
   * @private
   */
  _calculateCorrelationCoefficient(x, y) {
    if (x.length !== y.length || x.length === 0) return 0;
    
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  }
  
  /**
   * Extract power metrics from battery system metrics data
   * 
   * Performs unit conversions and validates data quality:
   * - currentDraw (uA) ÷ 1000 = currentMa (mA)
   * - voltage (uV) ÷ 1000 = voltageMv (mV)
   * - powerConsumption (W) × 1000 = powerConsumptionMw (mW)
   * - charge (uAh) ÷ 1000 = chargeMah (mAh)
   * 
   * Expected battery structure:
   * {
   *   level: number,           // Battery percentage (0-100)
   *   currentDraw: number,     // Current in microamps (uA)
   *   voltage: number,         // Voltage in microvolts (uV)
   *   charge: number,          // Charge in microamp-hours (uAh)
   *   status: string,          // Battery status ('charging', 'discharging', etc.)
   *   powerConsumption: number, // Power in watts (W) - already calculated
   *   timestamp: number        // Measurement timestamp
   * }
   * 
   * @param {Object} powerData - Battery metrics from battery
   * @param {Object} [thermalData] - Thermal metrics from enhanced.thermal
   * @param {number} [thermalData.temperature] - Temperature in Celsius
   * @param {number} timestamp - Timestamp of the metrics
   * @private
   */
  _extractPowerMetrics(powerData, thermalData = {}, timestamp) {
    if (!powerData) return;
    
    // STRICT: Validate all required battery metrics for fast-fail debugging
    const requiredFields = ['level', 'currentDraw', 'voltage', 'charge', 'status', 'powerConsumption'];
    const missingFields = requiredFields.filter(field => powerData[field] === undefined || powerData[field] === null);
    
    if (missingFields.length > 0) {
      console.error('❌ MISSING BATTERY FIELDS:', missingFields);
      console.error('❌ Raw powerData:', powerData);
      return; // Fast fail on missing required fields
    }
    
    // STRICT: Require valid powerConsumption for fast-fail debugging
    if (!powerData.powerConsumption || isNaN(powerData.powerConsumption) || powerData.powerConsumption <= 0) {
      console.error('❌ POWER DATA COLLECTION FAILURE: powerConsumption is null/invalid:', {
        powerConsumption: powerData.powerConsumption,
        currentDraw: powerData.currentDraw,
        voltage: powerData.voltage,
        level: powerData.level,
        status: powerData.status,
        rawPowerData: powerData
      });
      return; // Fast fail - don't process invalid power data
    }
    
    // Convert units - powerConsumption (W) to mW
    const batteryCurrentMa = (powerData.currentDraw || 0) / 1000;
    const batteryVoltageMv = (powerData.voltage || 0) / 1000;
    const powerConsumptionMw = powerData.powerConsumption * 1000;
    
    // Add to battery timeline using new structure
    this._addTimelineEvent('batteryDrain', {
      batteryCurrentMa,
      batteryVoltageMv,
      powerConsumptionMw,
      level: powerData.level || 0,
      charge: (powerData.charge || 0) / 1000, // Convert uAh to mAh
      status: powerData.status || 'unknown',
      temperature: thermalData.temperature || 0,
      cumulativeEnergyMj: this.academicMetrics.summary.totalEnergyConsumed,
      timestamp
    });
    
    // Record thermal-power correlation using new structure
    if (thermalData.temperature) {
      // Store as thermal data with power correlation
      this._addPhaseMetric('decode', 'thermal', {
        temperature: thermalData.temperature,
        powerConsumptionMw,
        correlation: this._calculateThermalPowerCorrelation(thermalData.temperature, powerConsumptionMw),
        timestamp
      });
    }
    
    console.log('🔋 Battery metrics extracted (STRICT MODE):', {
      powerMw: powerConsumptionMw.toFixed(2),
      currentMa: batteryCurrentMa.toFixed(2),
      voltageMv: batteryVoltageMv.toFixed(2),
      level: powerData.level,
      status: powerData.status,
      temperature: thermalData.temperature || 'N/A'
    });
  }
  
  /**
   * Analyze phase-specific power consumption
   * @param {string} phase - 'prefill' or 'decode'
   * @private
   */
  _analyzePhaseSpecificPower(phase) {
    const phaseData = this.academicMetrics.byPhase[phase].power;
    
    if (phaseData.length === 0) {
      return {
        averagePowerMw: 0,
        peakPowerMw: 0,
        totalEnergyMj: 0,
        powerEfficiency: 0,
        measurements: 0
      };
    }
    
    const powers = phaseData.map(d => d.powerMw || d.powerConsumptionMw || 0);
    const averagePowerMw = powers.reduce((a, b) => a + b, 0) / powers.length;
    const peakPowerMw = Math.max(...powers);
    
    // Calculate total energy for this phase (estimate based on timeline)
    let totalEnergyMj = 0;
    if (phaseData.length > 1) {
      for (let i = 1; i < phaseData.length; i++) {
        const timeDelta = (phaseData[i].timestamp - phaseData[i-1].timestamp) / 1000; // seconds
        const avgPower = (powers[i] + powers[i-1]) / 2;
        totalEnergyMj += avgPower * timeDelta; // mW * s = mJ
      }
    }
    
    return {
      averagePowerMw: Math.round(averagePowerMw * 100) / 100,
      peakPowerMw: Math.round(peakPowerMw * 100) / 100,
      totalEnergyMj: Math.round(totalEnergyMj * 1000) / 1000,
      powerEfficiency: 0, // Cannot calculate without token data in new structure
      measurements: phaseData.length
    };
  }
  
  /**
   * Calculate thermal-power correlation for a single measurement
   * @private
   */
  _calculateThermalPowerCorrelation(temperature, powerMw) {
    // Simple correlation based on expected thermal behavior
    // Higher temperatures should correlate with higher power consumption
    const baselinePower = 1000; // mW
    const baselineTemp = 30; // Celsius
    
    const expectedPower = baselinePower + (temperature - baselineTemp) * 50; // 50mW per degree
    const correlation = powerMw > 0 ? Math.min(1, expectedPower / powerMw) : 0;
    
    return Math.max(0, correlation); // Ensure positive correlation
  }

  /**
   * Collect power data during inference phases
   * 
   * Uses battery structure from systemMetrics with automatic unit conversions:
   * - currentDraw (microamps) ÷ 1000 → currentMa (milliamps)
   * - voltage (microvolts) ÷ 1000 → voltageMv (millivolts) 
   * - charge (microamp-hours) ÷ 1000 → chargeMah (milliamp-hours)
   * - powerConsumption (watts) × 1000 → powerConsumptionMw (milliwatts)
   * 
   * @param {string} phase - 'prefill' or 'decode'
   * @param {Object} systemMetrics - System metrics containing battery data
   * @param {Object} systemMetrics.battery - Battery metrics structure
   * @param {number} systemMetrics.battery.level - Battery percentage (0-100)
   * @param {number} systemMetrics.battery.currentDraw - Current in microamps (uA)
   * @param {number} systemMetrics.battery.voltage - Voltage in microvolts (uV)
   * @param {number} systemMetrics.battery.charge - Charge in microamp-hours (uAh)
   * @param {string} systemMetrics.battery.status - Battery status ('charging', 'discharging', etc.)
   * @param {number} systemMetrics.battery.powerConsumption - Power consumption in watts (W)
   * @param {number} systemMetrics.battery.timestamp - Measurement timestamp
   * @param {Object} [systemMetrics.thermal] - Optional thermal data
   * @param {number} [systemMetrics.thermal.temperature] - Temperature in Celsius
   * @param {Object} phaseData - Phase-specific data (tokens, duration, etc.)
   * @param {number} [phaseData.tokens] - Number of tokens processed
   * @param {number} [phaseData.duration] - Phase duration in milliseconds
   * @param {number} [phaseData.tokensPerSecond] - Processing rate
   */
  collectPowerForPhase(phase, systemMetrics, phaseData = {}) {
    if (!this.isAcademicTracking) {
      return;
    }
    
    if (!systemMetrics || !systemMetrics.battery) {
      console.warn(`⚠️ No enhanced battery data available for ${phase} phase`);
      return;
    }
    
    const powerData = systemMetrics.battery;
    const thermalData = systemMetrics.thermal || {};
    const timestamp = Date.now();
    
    // STRICT: Require valid powerConsumption for fast-fail debugging
    if (!powerData.powerConsumption || isNaN(powerData.powerConsumption) || powerData.powerConsumption <= 0) {
      console.error(`❌ POWER DATA COLLECTION FAILURE in ${phase} phase: powerConsumption is null/invalid:`, {
        phase,
        powerConsumption: powerData.powerConsumption,
        currentDraw: powerData.currentDraw,
        voltage: powerData.voltage,
        level: powerData.level,
        status: powerData.status,
        rawPowerData: powerData
      });
      return; // Fast fail - don't process invalid power data
    }
    
    // Convert units - powerConsumption (W) to mW
    const batteryCurrentMa = (powerData.currentDraw || 0) / 1000;
    const batteryVoltageMv = (powerData.voltage || 0) / 1000;
    const powerConsumptionMw = powerData.powerConsumption * 1000;
    
    // Calculate energy per token if token data is available
    const tokensPerSecond = phaseData.tokensPerSecond || 0;
    const energyPerTokenMj = tokensPerSecond > 0 ? (powerConsumptionMw / tokensPerSecond) : 0;
    
    // Record power data for this phase
    const powerEntry = {
      phase,
      timestamp,
      batteryCurrentMa,
      batteryVoltageMv,
      powerConsumptionMw,
      level: powerData.level || 0,
      charge: (powerData.charge || 0) / 1000, // Convert uAh to mAh
      status: powerData.status || 'unknown',
      temperature: thermalData.temperature || 0,
      tokens: phaseData.tokens || 0,
      duration: phaseData.duration || 0,
      tokensPerSecond,
      energyPerTokenMj
    };
    
    // Add to phase-specific power data using new structure
    this._addPhaseMetric(phase, 'power', powerEntry);
    
    // Update battery timeline using new structure
    this._addTimelineEvent('batteryDrain', {
      phase,
      batteryCurrentMa,
      batteryVoltageMv,
      powerConsumptionMw,
      cumulativeEnergyMj: this.academicMetrics.summary.totalEnergyConsumed + (powerConsumptionMw * (phaseData.duration || 0) / 1000),
      timestamp
    });
    
    // Update total energy consumption using new structure
    if (phaseData.duration) {
      const energyMj = (powerConsumptionMw * phaseData.duration) / 1000;
      this.academicMetrics.summary.totalEnergyConsumed += energyMj;
    }
    
    // Update peak power draw using new structure
    if (powerConsumptionMw > this.academicMetrics.summary.peakMetrics[phase].power) {
      this.academicMetrics.summary.peakMetrics[phase].power = powerConsumptionMw;
    }
    
    // Record thermal-power correlation using new structure
    if (thermalData.temperature) {
      this._addPhaseMetric(phase, 'thermal', {
        temperature: thermalData.temperature,
        powerConsumptionMw,
        correlation: this._calculateThermalPowerCorrelation(thermalData.temperature, powerConsumptionMw),
        timestamp
      });
    }
    
    // Record energy per token using timeline structure
    if (energyPerTokenMj > 0) {
      this._addTimelineEvent('scalingPatterns', {
        phase,
        energyPerTokenMj,
        tokensPerSecond,
        powerConsumptionMw,
        type: 'energy_efficiency',
        timestamp
      });
    }
    
    console.log(`🔋 Battery data collected for ${phase} phase (STRICT MODE):`, {
      powerMw: powerConsumptionMw.toFixed(2),
      currentMa: batteryCurrentMa.toFixed(2),
      voltageMv: batteryVoltageMv.toFixed(2),
      level: powerData.level,
      status: powerData.status,
      temperature: thermalData.temperature,
      tokens: phaseData.tokens
    });
  }
  
  /**
   * Collect DVFS data during inference phases (Ticket-005)
   * @param {string} phase - 'prefill' or 'decode'
   * @param {Object} systemMetrics - System metrics containing DVFS data
   * @param {Object} phaseData - Phase-specific data (tokens, duration, etc.)
   */
  collectDVFSForPhase(phase, systemMetrics, phaseData = {}) {
    if (!this.isAcademicTracking) {
      return;
    }
    
    if (!systemMetrics || !systemMetrics.dvfs) {
      console.warn(`⚠️ No DVFS data available for ${phase} phase`);
      return;
    }
    
    const dvfsData = systemMetrics.dvfs;
    const timestamp = Date.now();
    
    // Record DVFS data for this phase
    const dvfsEntry = {
      phase,
      timestamp,
      avgFrequency: dvfsData.avgFrequencyKhz,
      coreCount: dvfsData.coreCount,
      activeCores: dvfsData.activeCores,
      frequencies: [...dvfsData.frequenciesKhz], // Copy array
      coreUtilization: dvfsData.coreUtilization,
      scalingActivity: dvfsData.scalingActivity,
      tokens: phaseData.tokens || 0,
      duration: phaseData.duration || 0,
      tokensPerSecond: phaseData.tokensPerSecond || 0
    };
    
    // Add to phase-specific DVFS data using new structure
    this._addPhaseMetric(phase, 'dvfs', dvfsEntry);
    
    // Update frequency timeline using new structure
    this._addTimelineEvent('frequencyChanges', {
      phase,
      avgFrequency: dvfsData.avgFrequencyKhz,
      maxFrequency: Math.max(...dvfsData.frequenciesKhz),
      minFrequency: Math.min(...dvfsData.frequenciesKhz),
      activeCores: dvfsData.activeCores,
      timestamp
    });
    
    // Update peak frequencies using new structure
    if (dvfsData.avgFrequencyKhz > this.academicMetrics.summary.peakMetrics[phase].frequency) {
      this.academicMetrics.summary.peakMetrics[phase].frequency = dvfsData.avgFrequencyKhz;
    }
    
    // Detect thermal throttling
    this._detectThermalThrottling(dvfsData, timestamp, phase);
    
    // Record scaling patterns using new structure
    if (dvfsData.scalingActivity) {
      this._addTimelineEvent('scalingPatterns', {
        phase,
        ...dvfsData.scalingActivity,
        timestamp
      });
    }
    
    console.log(`📊 DVFS data collected for ${phase} phase:`, {
      avgFreq: dvfsData.avgFrequencyKhz,
      activeCores: dvfsData.activeCores,
      tokens: phaseData.tokens,
      duration: phaseData.duration
    });
  }

  /**
   * Detect thermal throttling events (Ticket-005)
   * @param {Object} dvfsData - Current DVFS data
   * @param {number} timestamp - Current timestamp
   * @param {string} phase - Current phase
   * @private
   */
  _detectThermalThrottling(dvfsData, timestamp, phase) {
    const timeline = this.academicMetrics.timelines.frequencyChanges;
    
    // Need at least 2 data points to detect throttling
    if (timeline.length < 2) {
      return;
    }
    
    const previousEntry = timeline[timeline.length - 2];
    const currentFreq = dvfsData.avgFrequencyKhz;
    const previousFreq = previousEntry.avgFrequency;
    
    // Calculate frequency drop percentage
    const frequencyDrop = ((previousFreq - currentFreq) / previousFreq) * 100;
    
    // Detect significant frequency drops (potential throttling)
    if (frequencyDrop > 15) { // 15% drop threshold
      const thermalEvent = {
        phase,
        frequencyDrop: Math.round(frequencyDrop * 100) / 100,
        previousFreq: Math.round(previousFreq),
        currentFreq: Math.round(currentFreq),
        severity: frequencyDrop > 30 ? 'severe' : frequencyDrop > 25 ? 'moderate' : 'mild',
        timestamp
      };
      
      this._addTimelineEvent('thermalEvents', thermalEvent);
      
      console.warn(`🌡️ Thermal throttling detected: ${frequencyDrop.toFixed(1)}% frequency drop (${phase} phase)`);
      
      // Publish thermal event for real-time monitoring
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'thermal_throttling',
        service: 'AcademicSessionManager',
        data: thermalEvent,
        timestamp: Date.now()
      });
    }
  }

  /**
   * Record inference data for academic analysis
   */
  async recordInference(inferenceData) {
    if (!this.isAcademicTracking) {
      console.warn('⚠️ Academic tracking not active - inference not recorded');
      return;
    }

    console.log('📊 Recording inference for academic session:', inferenceData.experimentId || 'unknown');
    
    // Add to completed inferences
    const academicInferenceData = {
      ...inferenceData,
      sessionId: this.currentSessionId,
      recordedAt: Date.now(),
      success: true
    };
    
    this.completedInferences.push(academicInferenceData);
    
    // Add to current session
    if (this.currentAcademicSession) {
      this.currentAcademicSession.inferences.push(academicInferenceData);
    }
    
    console.log(`✅ Inference recorded - Total: ${this.completedInferences.length}`);
  }

  // Event handlers
  handleInferenceStarted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceId = data.inferenceId || `inference_${Date.now()}`;
    
    const inferenceData = {
      inferenceId,
      modelName: data.modelName,
      contextLength: data.contextLength,
      startTime: data.timestamp,
      sessionId: this.currentSessionId,
      phases: { prefill: {}, decode: {} }
    };
    
    this.activeInferences.set(inferenceId, inferenceData);
    console.log(`🔬 Academic session tracking inference: ${inferenceId}`);
  }

  handleInferenceStarted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = {
      inferenceId: data.inferenceId,
      modelName: data.modelName,
      contextLength: data.contextLength,
      startTime: data.timestamp,
      currentPhase: 'prefill', // Start with prefill phase
      phases: {
        prefill: null,
        decode: null
      },
      endTime: null,
      duration: null,
      tokenCount: null,
      metrics: null
    };
    
    this.activeInferences.set(data.inferenceId, inferenceData);
    console.log(`📊 Started tracking inference: ${data.inferenceId}`);
  }
  
  handleInferenceCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      inferenceData.endTime = data.timestamp;
      inferenceData.duration = data.duration;
      inferenceData.tokenCount = data.tokenCount;
      inferenceData.metrics = data.metrics;
      inferenceData.currentPhase = null; // Clear phase
      
      // Move to completed
      this.completedInferences.push(inferenceData);
      this.activeInferences.delete(data.inferenceId);
      
      // Add to current session
      if (this.currentAcademicSession) {
        this.currentAcademicSession.inferences.push(inferenceData);
      }
      
      // Update summary inference count
      this.academicMetrics.summary.inferenceCount = this.completedInferences.length;
      
      console.log(`✅ Completed tracking inference: ${data.inferenceId} (${this.completedInferences.length} total)`);
    }
  }

  handlePrefillCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      inferenceData.phases.prefill = {
        duration: data.duration,
        tokenCount: data.tokenCount,
        tokensPerSecond: data.tokensPerSecond,
        systemMetrics: data.systemMetrics
      };
      
      // Mark current phase for ongoing metrics collection
      inferenceData.currentPhase = 'decode'; // Prefill complete, now in decode
    }
    
    // Store final prefill metrics in new structure
    if (data.systemMetrics) {
      this._storePhaseMetrics('prefill', data.systemMetrics, data.timestamp);
      
      // Update summary with prefill completion data
      const summaryMetrics = this._extractSummaryMetrics(data.systemMetrics);
      if (summaryMetrics) {
        this._updatePhaseSummary('prefill', summaryMetrics);
      }
    }
    
    console.log(`📊 Prefill completed: ${data.tokenCount} tokens in ${data.duration}ms (${data.tokensPerSecond.toFixed(2)} t/s)`);
  }

  handleDecodeCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      inferenceData.phases.decode = {
        duration: data.duration,
        tokenCount: data.tokenCount,
        tokensPerSecond: data.tokensPerSecond,
        systemMetrics: data.systemMetrics
      };
      
      // Clear current phase as inference is complete
      inferenceData.currentPhase = null;
    }
    
    // Store final decode metrics in new structure
    if (data.systemMetrics) {
      this._storePhaseMetrics('decode', data.systemMetrics, data.timestamp);
      
      // Update summary with decode completion data
      const summaryMetrics = this._extractSummaryMetrics(data.systemMetrics);
      if (summaryMetrics) {
        this._updatePhaseSummary('decode', summaryMetrics);
      }
    }
    
    console.log(`📊 Decode completed: ${data.tokenCount} tokens in ${data.duration}ms (${data.tokensPerSecond.toFixed(2)} t/s)`);
  }

  handleTokenGenerated(data) {
    if (!this.isAcademicTracking) return;

    console.log('Token Metrics data:', data);
    
    // Store token-level metrics using new structure (decode phase)
    if (data.systemMetrics) {
      // Store CPU metrics
      if (data.systemMetrics.processCpu !== undefined) {
        this._addPhaseMetric('decode', 'cpu', {
          tokenId: data.tokenId,
          value: data.systemMetrics.processCpu,
          timestamp: data.timestamp
        });
      }
      
      // Store memory metrics
      if (data.systemMetrics.systemMemory !== undefined) {
        this._addPhaseMetric('decode', 'memory', {
          tokenId: data.tokenId,
          type: 'system',
          value: data.systemMetrics.systemMemory,
          timestamp: data.timestamp
        });
      }
      if (data.systemMetrics.processMemory !== undefined) {
        this._addPhaseMetric('decode', 'memory', {
          tokenId: data.tokenId,
          type: 'process',
          value: data.systemMetrics.processMemory,
          timestamp: data.timestamp
        });
      }

      // Store DVFS metrics
      if (data.systemMetrics.dvfs && data.systemMetrics.dvfs.valid) {
        this._addPhaseMetric('decode', 'dvfs', {
          tokenId: data.tokenId,
          ...data.systemMetrics.dvfs,
          timestamp: data.timestamp
        });
      }
    
      // Store power metrics
      if (data.systemMetrics.battery) {
        const battery = data.systemMetrics.battery;
        if (battery.currentDraw !== null && battery.voltage !== null) {
          const powerMw = (Math.abs(battery.currentDraw) * battery.voltage) / 1000000000; // uA * uV to mW
          
          this._addPhaseMetric('decode', 'power', {
            tokenId: data.tokenId,
            level: battery.level,
            currentMa: battery.currentDraw / 1000, // uA to mA
            voltageMv: battery.voltage / 1000, // uV to mV
            powerMw,
            status: battery.status,
            timestamp: data.timestamp
          });
        }
      }

      
      // Store DVFS and power data using new structure
      //this._storePhaseMetrics('decode', data.systemMetrics, data.timestamp);
      
      // Update summary with token-level data
      const summaryMetrics = this._extractSummaryMetrics(data.systemMetrics);
      if (summaryMetrics) {
        this._updatePhaseSummary('decode', summaryMetrics);
      }
    }
  }

  handleSystemMetrics(data) {
    if (!this.isAcademicTracking) {
      // If not tracking, warn about unexpected metrics
      console.warn('⚠️ AcademicSessionManager: Received metrics but no active session - this indicates a cleanup issue');
      return;
    }
    
    // NULL/NaN VALUE REPORTING: Check metrics quality
    if (data.metrics) {
      const qualityReport = this.analyzeMetricsQuality(data.metrics);
      
      if (qualityReport.hasNullValues || qualityReport.hasNaNValues) {
        console.warn('⚠️ Academic session received metrics with null/NaN values:', qualityReport);
        
        // Log detailed null/NaN report for debugging
        this.logNullValueReport(qualityReport, data);
      } else {
        console.log('📊 Academic session collecting valid metrics for correlation');
      }
      
      // Extract and store power metrics if available
      if (data.metrics.battery) {
        this._extractPowerMetrics(data.metrics.battery, data.metrics.thermal, data.timestamp);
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

    // Check CPU field
    if (metrics.processCpu !== undefined) checkField(metrics.processCpu, 'processCpu');
    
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
        'level', 'currentDraw', 'voltage', 'charge', 'status', 'powerConsumption'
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
    
    /*
    if (metrics.thermal) {
      checkField(metrics.thermal.temperature, 'thermal.temperature');
    }
    */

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
      service: 'AcademicSessionManager',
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

  getAcademicMetrics() {
    return {
      ...this.academicMetrics,
      inferenceSummary: {
        total: this.completedInferences.length,
        active: this.activeInferences.size
      }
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
    console.log('🧹 AcademicSessionManager: Null value incident history cleared');
  }

  /**
   * Reset academic tracking state (synchronous)
   */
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
    this.academicMetrics = this._initializeAcademicMetricsStructure();
    
    console.log('✅ Academic tracking state reset complete');
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 AcademicSessionManager destroying...');
    
    // Stop active session
    if (this.isAcademicTracking) {
      this.stopAcademicSession('destroyed');
    }
    
    // Clear all data
    this.activeInferences.clear();
    this.completedInferences = [];
    this.academicMetrics = null;
    this.currentAcademicSession = null;
    
    console.log('✅ AcademicSessionManager destroyed');
  }
}

// Export singleton instance
const academicSessionManager = new AcademicSessionManager();
export default academicSessionManager;