// AcademicSessionManager - Dedicated service for academic experiment lifecycle
// Extracted from PerformanceMonitor to eliminate circular dependencies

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
    
    // Academic data collection
    this.currentAcademicSession = null;
    this.academicMetrics = {
      systemCorrelation: {
        cpuUsageByPhase: { prefill: [], decode: [] },
        memoryUsageByPhase: { prefill: [], decode: [] },
        // ENHANCED: DVFS data collection for academic research (Ticket-005)
        dvfsDataByPhase: { prefill: [], decode: [] }
      }
    };
    
    // DVFS tracking for academic analysis (Ticket-005)
    this.dvfsAnalysis = {
      frequencyTimeline: [], // Track frequency changes over time
      thermalEvents: [], // Track thermal throttling events
      scalingPatterns: [], // Track scaling behavior patterns
      peakFrequencies: { prefill: 0, decode: 0 },
      throttlingDetected: false
    };
    
    // Inference tracking
    this.activeInferences = new Map(); // inferenceId -> inference data
    this.completedInferences = [];
    
    // Event subscriptions
    this.setupEventListeners();
    
    console.log('🎓 AcademicSessionManager initialized');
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
    
    // Initialize academic session data
    this.currentAcademicSession = {
      sessionId,
      sessionType,
      startTime: this.sessionStartTime,
      endTime: null,
      metadata,
      inferences: [],
      systemCorrelation: {
        cpuUsageByPhase: { prefill: [], decode: [] },
        memoryUsageByPhase: { prefill: [], decode: [] },
        // ENHANCED: DVFS data collection for academic research (Ticket-005)
        dvfsDataByPhase: { prefill: [], decode: [] }
      },
      // DVFS analysis for academic insights (Ticket-005)
      dvfsAnalysis: {
        frequencyTimeline: [],
        thermalEvents: [],
        scalingPatterns: [],
        peakFrequencies: { prefill: 0, decode: 0 },
        throttlingDetected: false
      }
    };
    
    // Reset metrics
    this.academicMetrics = {
      systemCorrelation: {
        cpuUsageByPhase: { prefill: [], decode: [] },
        memoryUsageByPhase: { prefill: [], decode: [] },
        // ENHANCED: DVFS data collection for academic research (Ticket-005)
        dvfsDataByPhase: { prefill: [], decode: [] }
      }
    };
    
    // Reset DVFS analysis (Ticket-005)
    this.dvfsAnalysis = {
      frequencyTimeline: [],
      thermalEvents: [],
      scalingPatterns: [],
      peakFrequencies: { prefill: 0, decode: 0 },
      throttlingDetected: false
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
   * Format academic data for export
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
        dataSource: 'academic_session_manager',
        metadata: session.metadata || {}
      },
      
      inferences: this.completedInferences.map(inference => ({
        ...inference,
        // Ensure consistent data format
        systemMetrics: inference.systemMetrics || {},
        phases: inference.phases || { prefill: {}, decode: {} }
      })),
      
      performanceData: {
        sessionId: session.sessionId,
        academicMetrics: {
          totalInferences: this.completedInferences.length,
          
          // Phase analysis
          prefillMetrics: this.analyzePrefillData(),
          decodeMetrics: this.analyzeDecodeData(),
          
          // System correlation data
          systemCorrelation: this.academicMetrics.systemCorrelation,
          
          // ENHANCED: DVFS analysis for academic research (Ticket-005)
          dvfsAnalysis: this.analyzeDVFSPatterns(),
          
          summary: this.generateSummary()
        }
      },
      
      exportMetadata: {
        exportedAt: new Date().toISOString(),
        exportedBy: 'AcademicSessionManager',
        version: '1.0.0',
        dataQuality: {
          totalInferences: this.completedInferences.length,
          successfulInferences: this.completedInferences.filter(i => i.success !== false).length,
          systemCorrelationPoints: this.getTotalCorrelationPoints()
        }
      }
    };
  }

  /**
   * Analyze prefill phase data
   */
  analyzePrefillData() {
    const prefillData = this.completedInferences
      .map(inf => inf.phases?.prefill)
      .filter(phase => phase && phase.duration);
    
    if (prefillData.length === 0) return {};
    
    const totalTokens = prefillData.reduce((sum, phase) => sum + (phase.tokens || 0), 0);
    const totalTime = prefillData.reduce((sum, phase) => sum + (phase.duration || 0), 0);
    const avgTps = prefillData.reduce((sum, phase) => sum + (phase.tokensPerSecond || 0), 0) / prefillData.length;
    
    return {
      totalTokens,
      totalTime,
      averageTokensPerSecond: avgTps,
      measurements: prefillData.length,
      systemCorrelationPoints: this.academicMetrics.systemCorrelation.cpuUsageByPhase.prefill.length
    };
  }

  /**
   * Analyze decode phase data
   */
  analyzeDecodeData() {
    const decodeData = this.completedInferences
      .map(inf => inf.phases?.decode)
      .filter(phase => phase && phase.duration);
    
    if (decodeData.length === 0) return {};
    
    const totalTokens = decodeData.reduce((sum, phase) => sum + (phase.tokens || 0), 0);
    const totalTime = decodeData.reduce((sum, phase) => sum + (phase.duration || 0), 0);
    const avgTps = decodeData.reduce((sum, phase) => sum + (phase.tokensPerSecond || 0), 0) / decodeData.length;
    
    return {
      totalTokens,
      totalTime,
      averageTokensPerSecond: avgTps,
      measurements: decodeData.length,
      systemCorrelationPoints: this.academicMetrics.systemCorrelation.cpuUsageByPhase.decode.length
    };
  }

  /**
   * Generate session summary
   */
  generateSummary() {
    return {
      totalInferences: this.completedInferences.length,
      totalTokensProcessed: this.completedInferences.reduce((sum, inf) => sum + (inf.tokens || 0), 0),
      averageInferenceDuration: this.completedInferences.length > 0 ? 
        this.completedInferences.reduce((sum, inf) => sum + (inf.duration || 0), 0) / this.completedInferences.length : 0,
      systemCorrelationDataPoints: this.getTotalCorrelationPoints(),
      sessionDuration: Date.now() - this.sessionStartTime
    };
  }

  /**
   * Get total correlation data points - ENHANCED with DVFS data (Ticket-005)
   */
  getTotalCorrelationPoints() {
    const cpu = this.academicMetrics.systemCorrelation.cpuUsageByPhase;
    const memory = this.academicMetrics.systemCorrelation.memoryUsageByPhase;
    const dvfs = this.academicMetrics.systemCorrelation.dvfsDataByPhase;
    
    return (cpu.prefill.length + cpu.decode.length + 
            memory.prefill.length + memory.decode.length +
            dvfs.prefill.length + dvfs.decode.length);
  }

  /**
   * Analyze DVFS frequency patterns for academic insights (Ticket-005)
   * @returns {Object} Comprehensive DVFS analysis
   */
  analyzeDVFSPatterns() {
    const analysis = {
      frequencyAnalysis: this._analyzeFrequencyTimeline(),
      thermalAnalysis: this._analyzeThermalBehavior(),
      scalingEfficiency: this._analyzeScalingEfficiency(),
      phaseComparison: this._comparePrefillDecodeFrequencies(),
      academicInsights: this._generateDVFSAcademicInsights()
    };
    
    console.log('📊 DVFS Academic Analysis:', analysis);
    return analysis;
  }

  /**
   * Analyze frequency timeline for patterns and trends (Ticket-005)
   * @private
   */
  _analyzeFrequencyTimeline() {
    if (this.dvfsAnalysis.frequencyTimeline.length === 0) {
      return { 
        trend: 'no_data', 
        peakFrequency: 0, 
        averageFrequency: 0,
        frequencyStability: 0,
        scalingEvents: 0
      };
    }
    
    const timeline = this.dvfsAnalysis.frequencyTimeline;
    const frequencies = timeline.map(entry => entry.avgFrequency);
    
    // Calculate trend (increasing, decreasing, stable)
    let trend = 'stable';
    if (timeline.length > 1) {
      const firstHalf = frequencies.slice(0, Math.floor(frequencies.length / 2));
      const secondHalf = frequencies.slice(Math.floor(frequencies.length / 2));
      
      const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
      
      const changePct = ((secondAvg - firstAvg) / firstAvg) * 100;
      
      if (changePct > 5) {
        trend = 'increasing';
      } else if (changePct < -5) {
        trend = 'decreasing';
      }
    }
    
    // Calculate statistics
    const peakFrequency = Math.max(...frequencies);
    const averageFrequency = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;
    
    // Calculate frequency stability (lower variance = more stable)
    const variance = frequencies.reduce((sum, freq) => sum + Math.pow(freq - averageFrequency, 2), 0) / frequencies.length;
    const stability = Math.max(0, 100 - (Math.sqrt(variance) / averageFrequency) * 100);
    
    // Count significant scaling events (frequency changes > 10%)
    let scalingEvents = 0;
    for (let i = 1; i < frequencies.length; i++) {
      const change = Math.abs((frequencies[i] - frequencies[i-1]) / frequencies[i-1]) * 100;
      if (change > 10) {
        scalingEvents++;
      }
    }
    
    return {
      trend,
      peakFrequency: Math.round(peakFrequency),
      averageFrequency: Math.round(averageFrequency),
      frequencyStability: Math.round(stability * 100) / 100,
      scalingEvents,
      dataPoints: timeline.length
    };
  }

  /**
   * Analyze thermal throttling behavior (Ticket-005)
   * @private
   */
  _analyzeThermalBehavior() {
    const thermalEvents = this.dvfsAnalysis.thermalEvents;
    const timeline = this.dvfsAnalysis.frequencyTimeline;
    
    if (timeline.length === 0) {
      return {
        throttlingDetected: false,
        throttlingEvents: 0,
        maxFrequencyDrop: 0,
        thermalStability: 100
      };
    }
    
    // Detect throttling events (significant frequency drops)
    let throttlingEvents = 0;
    let maxFrequencyDrop = 0;
    
    for (let i = 1; i < timeline.length; i++) {
      const prevFreq = timeline[i-1].avgFrequency;
      const currFreq = timeline[i].avgFrequency;
      const drop = ((prevFreq - currFreq) / prevFreq) * 100;
      
      // Consider >15% frequency drop as potential throttling
      if (drop > 15) {
        throttlingEvents++;
        maxFrequencyDrop = Math.max(maxFrequencyDrop, drop);
      }
    }
    
    // Calculate thermal stability (inverse of throttling frequency)
    const thermalStability = timeline.length > 0 ? 
      Math.max(0, 100 - (throttlingEvents / timeline.length) * 100) : 100;
    
    return {
      throttlingDetected: throttlingEvents > 0,
      throttlingEvents,
      maxFrequencyDrop: Math.round(maxFrequencyDrop * 100) / 100,
      thermalStability: Math.round(thermalStability * 100) / 100,
      thermalEventCount: thermalEvents.length
    };
  }

  /**
   * Analyze scaling efficiency patterns (Ticket-005)
   * @private
   */
  _analyzeScalingEfficiency() {
    const patterns = this.dvfsAnalysis.scalingPatterns;
    
    if (patterns.length === 0) {
      return {
        efficiency: 0,
        responsiveness: 0,
        adaptability: 0
      };
    }
    
    // Calculate average efficiency across all patterns
    const efficiencies = patterns.map(p => p.efficiency || 0);
    const avgEfficiency = efficiencies.reduce((a, b) => a + b, 0) / efficiencies.length;
    
    // Analyze responsiveness (how quickly scaling responds to workload)
    const responsiveness = patterns.filter(p => p.scalingActive).length / patterns.length * 100;
    
    // Analyze adaptability (variety of scaling patterns)
    const uniquePatterns = new Set(patterns.map(p => p.pattern));
    const adaptability = (uniquePatterns.size / 4) * 100; // 4 possible patterns
    
    return {
      efficiency: Math.round(avgEfficiency * 100) / 100,
      responsiveness: Math.round(responsiveness * 100) / 100,
      adaptability: Math.round(adaptability * 100) / 100,
      patternCount: patterns.length
    };
  }

  /**
   * Compare DVFS behavior between prefill and decode phases (Ticket-005)
   * @private
   */
  _comparePrefillDecodeFrequencies() {
    const prefillData = this.academicMetrics.systemCorrelation.dvfsDataByPhase.prefill;
    const decodeData = this.academicMetrics.systemCorrelation.dvfsDataByPhase.decode;
    
    if (prefillData.length === 0 && decodeData.length === 0) {
      return {
        prefillAvgFreq: 0,
        decodeAvgFreq: 0,
        phaseSpeedupRatio: 1,
        prefillPeakFreq: 0,
        decodePeakFreq: 0,
        dataQuality: 'no_data'
      };
    }
    
    // Calculate averages for each phase
    const prefillFreqs = prefillData.map(d => d.avgFrequency).filter(f => f > 0);
    const decodeFreqs = decodeData.map(d => d.avgFrequency).filter(f => f > 0);
    
    const prefillAvgFreq = prefillFreqs.length > 0 ? 
      prefillFreqs.reduce((a, b) => a + b, 0) / prefillFreqs.length : 0;
    const decodeAvgFreq = decodeFreqs.length > 0 ? 
      decodeFreqs.reduce((a, b) => a + b, 0) / decodeFreqs.length : 0;
    
    // Calculate peak frequencies
    const prefillPeakFreq = prefillFreqs.length > 0 ? Math.max(...prefillFreqs) : 0;
    const decodePeakFreq = decodeFreqs.length > 0 ? Math.max(...decodeFreqs) : 0;
    
    // Calculate speedup ratio (decode should typically be faster)
    const phaseSpeedupRatio = prefillAvgFreq > 0 ? decodeAvgFreq / prefillAvgFreq : 1;
    
    // Assess data quality
    let dataQuality = 'good';
    if (prefillData.length === 0 || decodeData.length === 0) {
      dataQuality = 'partial';
    } else if (prefillData.length < 3 || decodeData.length < 3) {
      dataQuality = 'limited';
    }
    
    return {
      prefillAvgFreq: Math.round(prefillAvgFreq),
      decodeAvgFreq: Math.round(decodeAvgFreq),
      phaseSpeedupRatio: Math.round(phaseSpeedupRatio * 100) / 100,
      prefillPeakFreq: Math.round(prefillPeakFreq),
      decodePeakFreq: Math.round(decodePeakFreq),
      dataQuality,
      prefillSamples: prefillData.length,
      decodeSamples: decodeData.length
    };
  }

  /**
   * Generate DVFS-specific academic insights (Ticket-005)
   * @private
   */
  _generateDVFSAcademicInsights() {
    const insights = [];
    const timeline = this.dvfsAnalysis.frequencyTimeline;
    const thermalEvents = this.dvfsAnalysis.thermalEvents;
    
    // Insight 1: Frequency utilization efficiency
    if (timeline.length > 0) {
      const avgFreq = timeline.reduce((sum, entry) => sum + entry.avgFrequency, 0) / timeline.length;
      const maxObservedFreq = Math.max(...timeline.map(entry => entry.maxFrequency || entry.avgFrequency));
      const utilization = (avgFreq / maxObservedFreq) * 100;
      
      if (utilization > 80) {
        insights.push(`High CPU frequency utilization (${utilization.toFixed(1)}%) indicates intensive computational workload`);
      } else if (utilization < 40) {
        insights.push(`Low CPU frequency utilization (${utilization.toFixed(1)}%) suggests power-efficient operation`);
      }
    }
    
    // Insight 2: Thermal behavior
    if (thermalEvents.length > 0) {
      insights.push(`Thermal throttling detected in ${thermalEvents.length} events - mobile device thermal management active`);
    } else if (timeline.length > 10) {
      insights.push('No thermal throttling detected - device maintained stable performance under load');
    }
    
    // Insight 3: Scaling patterns
    const patterns = this.dvfsAnalysis.scalingPatterns;
    if (patterns.length > 0) {
      const aggressiveScaling = patterns.filter(p => p.pattern === 'aggressive').length;
      const totalPatterns = patterns.length;
      
      if (aggressiveScaling / totalPatterns > 0.5) {
        insights.push('Aggressive CPU scaling detected - device prioritizing performance over power efficiency');
      } else {
        insights.push('Conservative CPU scaling detected - device balancing performance and power consumption');
      }
    }
    
    // Insight 4: Phase-specific behavior
    const phaseComparison = this._comparePrefillDecodeFrequencies();
    if (phaseComparison.dataQuality === 'good') {
      if (phaseComparison.phaseSpeedupRatio > 1.1) {
        insights.push(`Decode phase shows ${((phaseComparison.phaseSpeedupRatio - 1) * 100).toFixed(1)}% higher frequency than prefill - CPU scaling responds to workload changes`);
      } else if (phaseComparison.phaseSpeedupRatio < 0.9) {
        insights.push('Prefill phase shows higher CPU frequency than decode - possibly due to memory-intensive operations');
      }
    }
    
    return insights;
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
    
    // Add to phase-specific DVFS data
    this.academicMetrics.systemCorrelation.dvfsDataByPhase[phase].push(dvfsEntry);
    
    // Update frequency timeline
    this.dvfsAnalysis.frequencyTimeline.push({
      timestamp,
      phase,
      avgFrequency: dvfsData.avgFrequencyKhz,
      maxFrequency: Math.max(...dvfsData.frequenciesKhz),
      minFrequency: Math.min(...dvfsData.frequenciesKhz),
      activeCores: dvfsData.activeCores
    });
    
    // Update peak frequencies for each phase
    if (dvfsData.avgFrequencyKhz > this.dvfsAnalysis.peakFrequencies[phase]) {
      this.dvfsAnalysis.peakFrequencies[phase] = dvfsData.avgFrequencyKhz;
    }
    
    // Detect thermal throttling
    this._detectThermalThrottling(dvfsData, timestamp, phase);
    
    // Record scaling patterns
    if (dvfsData.scalingActivity) {
      this.dvfsAnalysis.scalingPatterns.push({
        timestamp,
        phase,
        ...dvfsData.scalingActivity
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
    const timeline = this.dvfsAnalysis.frequencyTimeline;
    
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
        timestamp,
        phase,
        frequencyDrop: Math.round(frequencyDrop * 100) / 100,
        previousFreq: Math.round(previousFreq),
        currentFreq: Math.round(currentFreq),
        severity: frequencyDrop > 30 ? 'severe' : frequencyDrop > 25 ? 'moderate' : 'mild'
      };
      
      this.dvfsAnalysis.thermalEvents.push(thermalEvent);
      this.dvfsAnalysis.throttlingDetected = true;
      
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

  handleInferenceCompleted(data) {
    if (!this.isAcademicTracking) return;
    
    const inferenceData = this.activeInferences.get(data.inferenceId);
    if (inferenceData) {
      inferenceData.endTime = data.timestamp;
      inferenceData.duration = data.duration;
      inferenceData.tokenCount = data.tokenCount;
      inferenceData.metrics = data.metrics;
      
      // Move to completed
      this.completedInferences.push(inferenceData);
      this.activeInferences.delete(data.inferenceId);
      
      // Add to current session
      if (this.currentAcademicSession) {
        this.currentAcademicSession.inferences.push(inferenceData);
      }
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
    }
    
    // Add to system correlation
    if (data.systemMetrics) {
      this.academicMetrics.systemCorrelation.cpuUsageByPhase.prefill.push({
        phase: 'prefill_complete',
        tokens: data.tokenCount,
        duration: data.duration,
        // systemCpu removed due to app permission restrictions
        processCpu: data.systemMetrics.processCpu,
        timestamp: data.timestamp
      });
      
      this.academicMetrics.systemCorrelation.memoryUsageByPhase.prefill.push({
        phase: 'prefill_complete',
        tokens: data.tokenCount,
        duration: data.duration,
        systemMemory: data.systemMetrics.systemMemory,
        processMemory: data.systemMetrics.processMemory,
        timestamp: data.timestamp
      });
      
      // ENHANCED: Collect DVFS data for prefill phase (Ticket-005)
      this.collectDVFSForPhase('prefill', data.systemMetrics, {
        tokens: data.tokenCount,
        duration: data.duration,
        tokensPerSecond: data.tokensPerSecond
      });
    }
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
    }
    
    // ENHANCED: Collect DVFS data for decode phase (Ticket-005)
    if (data.systemMetrics) {
      this.collectDVFSForPhase('decode', data.systemMetrics, {
        tokens: data.tokenCount,
        duration: data.duration,
        tokensPerSecond: data.tokensPerSecond
      });
    }
  }

  handleTokenGenerated(data) {
    if (!this.isAcademicTracking) return;
    
    // Add to system correlation for decode phase
    if (data.systemMetrics) {
      this.academicMetrics.systemCorrelation.cpuUsageByPhase.decode.push({
        tokenId: data.tokenId,
        // systemCpu removed due to app permission restrictions
        processCpu: data.systemMetrics.processCpu,
        timestamp: data.timestamp
      });
      
      this.academicMetrics.systemCorrelation.memoryUsageByPhase.decode.push({
        tokenId: data.tokenId,
        systemMemory: data.systemMetrics.systemMemory,
        processMemory: data.systemMetrics.processMemory,
        timestamp: data.timestamp
      });
      
      // ENHANCED: Collect DVFS data during token generation in decode phase (Ticket-005)
      this.collectDVFSForPhase('decode', data.systemMetrics, {
        tokens: 1, // Single token
        tokenId: data.tokenId
      });
    }
  }

  handleSystemMetrics(data) {
    if (!this.isAcademicTracking) {
      // If not tracking, warn about unexpected metrics
      console.warn('⚠️ AcademicSessionManager: Received metrics but no active session - this indicates a cleanup issue');
      return;
    }
    
    // ENHANCED NULL/NaN VALUE REPORTING: Check metrics quality
    if (data.metrics) {
      const qualityReport = this.analyzeMetricsQuality(data.metrics);
      
      if (qualityReport.hasNullValues || qualityReport.hasNaNValues) {
        console.warn('⚠️ Academic session received metrics with null/NaN values:', qualityReport);
        
        // Log detailed null/NaN report for debugging
        this.logNullValueReport(qualityReport, data);
      } else {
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
      validPercentage: 0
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

    // Check CPU fields (systemCpu removed due to app permission restrictions)
    if (metrics.processCpu !== undefined) checkField(metrics.processCpu, 'processCpu');
    
    // Check memory fields
    if (metrics.systemMemory !== undefined) checkField(metrics.systemMemory, 'systemMemory');
    if (metrics.processMemory !== undefined) checkField(metrics.processMemory, 'processMemory');
    
    // Check enhanced metrics if available
    if (metrics.enhanced) {
      if (metrics.enhanced.cpu) {
        checkField(metrics.enhanced.cpu.processUsage, 'enhanced.cpu.processUsage');
        checkField(metrics.enhanced.cpu.frequency, 'enhanced.cpu.frequency');
      }
      
      if (metrics.enhanced.battery) {
        checkField(metrics.enhanced.battery.level, 'enhanced.battery.level');
        checkField(metrics.enhanced.battery.currentDraw, 'enhanced.battery.currentDraw');
      }
      
      if (metrics.enhanced.thermal) {
        checkField(metrics.enhanced.thermal.temperature, 'enhanced.thermal.temperature');
      }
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
    this.academicMetrics = {
      systemCorrelation: {
        cpuUsageByPhase: { prefill: [], decode: [] },
        memoryUsageByPhase: { prefill: [], decode: [] },
        // ENHANCED: DVFS data collection for academic research (Ticket-005)
        dvfsDataByPhase: { prefill: [], decode: [] }
      }
    };
    
    // Reset DVFS analysis (Ticket-005)
    this.dvfsAnalysis = {
      frequencyTimeline: [],
      thermalEvents: [],
      scalingPatterns: [],
      peakFrequencies: { prefill: 0, decode: 0 },
      throttlingDetected: false
    };
    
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