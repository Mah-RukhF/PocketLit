import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import SystemMetricsCollector from './SystemMetricsCollector.js';
import PerfettoNativeInterface from './PerfettoNativeInterface.js';

// No more direct native module access - use unified PerfettoNativeInterface

class PerfettoLLMTracer {
  constructor() {
    // Native interface delegation
    this.nativeInterface = PerfettoNativeInterface;
    
    // Current inference tracking (simplified)
    this.currentInference = null;
    this.tokenCount = 0;
    this.phaseMetrics = {
      prefill: { tokens: 0, startTime: null, endTime: null },
      decode: { tokens: 0, startTime: null, endTime: null }
    };
    
    // Event integration
    this.setupEventListeners();
    
    // Perfetto-only approach - no fallback caching needed
  }

  setupEventListeners() {
    // Listen for session events to coordinate with academic sessions
    EventBus.subscribe(EventTypes.SESSION_STARTED, (data) => {
      console.log('🎓 PerfettoLLMTracer: Academic session started -', data.sessionId);
      // Start academic tracing if not already active
      if (!this.isTracing()) {
        this.startAcademicTrace();
      }
    });

    EventBus.subscribe(EventTypes.SESSION_STOPPED, (data) => {
      console.log('🎓 PerfettoLLMTracer: Academic session stopped -', data.sessionId);
      
      // CRITICAL: Stop continuous metrics collection when academic session ends
      console.log('🛑 PerfettoLLMTracer: Stopping metrics collection for ended session');
      try {
        // Stop continuous collection via SystemMetricsCollector
        SystemMetricsCollector.stopContinuousCollection();
        
        // Stop native continuous monitoring
        if (this.nativeInterface && this.nativeInterface.stopContinuousMonitoring) {
          this.nativeInterface.stopContinuousMonitoring();
        }
        
        console.log('✅ PerfettoLLMTracer: Metrics collection stopped');
      } catch (error) {
        console.error('❌ PerfettoLLMTracer: Error stopping metrics collection:', error);
      }
    });
  }

  async initialize() {
    try {
      console.log('🔧 Initializing PerfettoLLMTracer via unified interface...');
      
      // Use unified PerfettoNativeInterface for all initialization
      const success = await this.nativeInterface.initialize();
      
      if (success) {
        console.log('✅ PerfettoLLMTracer initialized successfully via unified interface');
        
        // SystemMetricsCollector initialization moved to after CPUBaselineManager
        
        // Publish successful initialization event
        EventBus.publish(EventTypes.SYSTEM_INITIALIZED, {
          service: 'PerfettoLLMTracer',
          nativeInterfaceReady: true,
          metricsCollectorReady: false,
          cpuBaselinesWarmed: !!(this.nativeInterface.warmupCpuBaselines),
          timestamp: Date.now()
        });
        
      } else {
        console.error('❌ Failed to initialize PerfettoLLMTracer via unified interface');
        
        // Publish error event
        EventBus.publish(EventTypes.SYSTEM_ERROR, {
          type: 'initialization_failed',
          service: 'PerfettoLLMTracer',
          message: 'Native interface initialization failed',
          timestamp: Date.now()
        });
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error initializing PerfettoLLMTracer:', error);
      
      // Publish error event with details
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'initialization_exception',
        service: 'PerfettoLLMTracer',
        error: error.message,
        stack: error.stack,
        timestamp: Date.now()
      });
      
      return false;
    }
  }

  async startTrace(categories = ['llm', 'system', 'inference']) {
    return await this.nativeInterface.startTrace(categories);
  }

  // Academic LLM Tracer Methods - no longer manages session state
  async startAcademicTrace() {
    const academicCategories = [
      'llm', 'llm.prefill', 'llm.decode', 'llm.memory', 
      'llm.system', 'llm.performance', 'llm.academic'
    ];
    
    const success = await this.startTrace(academicCategories);
    if (success) {
      console.log('🎓 Academic trace session started');
      
      // Start continuous metrics collection
      SystemMetricsCollector.startContinuousCollection(500); // Collect every 500ms
    }
    return success;
  }

  async stopTrace() {
    const success = await this.nativeInterface.stopTrace();
    
    if (success) {
      // Stop metrics collection
      SystemMetricsCollector.stopContinuousCollection();
      console.log('📊 Check Android logs with: adb logcat | grep -E "(TRACE|PerfettoLLMTracer)"');
    }
    
    return success;
  }

  isTracing() {
    return this.nativeInterface.isTracing();
  }

  // Enhanced LLM-specific instrumentation methods - uses EventBus
  traceInferenceStart(modelName, contextLength) {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      const inferenceId = `${modelName}_${Date.now()}`;
      const startTime = Date.now();
      
      // Initialize current inference for tracing
      this.currentInference = {
        inferenceId,
        modelName,
        contextLength,
        startTime,
        tokenCount: 0
      };
      
      this.tokenCount = 0;
      this.phaseMetrics.prefill = { tokens: 0, startTime: null, endTime: null };
      this.phaseMetrics.decode = { tokens: 0, startTime: null, endTime: null };
      
      this.nativeInterface.traceInferenceStart(modelName, contextLength);
      console.log(`📊 TRACE: Inference started - Model: ${modelName}, Context: ${contextLength}`);
      
      // Publish inference started event
      EventBus.publish(EventTypes.INFERENCE_STARTED, {
        inferenceId,
        modelName,
        contextLength,
        timestamp: startTime,
        source: 'PerfettoLLMTracer'
      });
      
    } catch (error) {
      console.warn('⚠️ Error tracing inference start:', error);
    }
  }

  traceInferenceEnd() {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      const endTime = Date.now();
      let duration = 0;
      let tokensPerSecond = 0;
      
      if (this.currentInference) {
        this.currentInference.endTime = endTime;
        duration = endTime - this.currentInference.startTime;
        this.currentInference.duration = duration;
        this.currentInference.totalTokens = this.tokenCount;
        
        // Calculate tokens per second
        const durationSeconds = duration / 1000;
        tokensPerSecond = this.tokenCount / durationSeconds;
        this.currentInference.tokensPerSecond = tokensPerSecond;
        
        console.log(`📊 TRACE: Inference completed - ${this.tokenCount} tokens in ${durationSeconds.toFixed(2)}s (${tokensPerSecond.toFixed(2)} tok/s)`);
        
        // Publish inference completed event
        EventBus.publish(EventTypes.INFERENCE_COMPLETED, {
          inferenceId: this.currentInference.inferenceId,
          duration,
          tokenCount: this.tokenCount,
          tokensPerSecond,
          timestamp: endTime,
          metrics: {
            modelName: this.currentInference.modelName,
            contextLength: this.currentInference.contextLength
          },
          source: 'PerfettoLLMTracer'
        });
      }
      
      this.nativeInterface.traceInferenceEnd();
      console.log('📊 TRACE: Inference ended');
      
    } catch (error) {
      console.warn('⚠️ Error tracing inference end:', error);
    }
  }

  // Enhanced model lifecycle tracing
  traceModelLoadStart(modelName, modelSize = 0) {
    try {
      if (!this.nativeTracer) {
        return;
      }
      
      console.log(`📊 TRACE: Model load started - ${modelName}`);
      // Model load tracing is handled by the main Perfetto trace session
    } catch (error) {
      console.warn('⚠️ Error tracing model load start:', error);
    }
  }

  traceModelLoadEnd(modelName, success = true, errorMessage = null) {
    try {
      if (!this.nativeTracer) {
        return;
      }
      
      console.log(`📊 TRACE: Model load ${success ? 'completed' : 'failed'} - ${modelName}`);
      
      // Model load completion is handled by the main Perfetto trace session
      if (!success && errorMessage) {
        console.log(`📊 TRACE: Model load error - ${errorMessage}`);
      }
    } catch (error) {
      console.warn('⚠️ Error tracing model load end:', error);
    }
  }

  tracePrefillStart(tokenCount) {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      const startTime = Date.now();
      
      // Track prefill phase
      this.phaseMetrics.prefill.tokens = tokenCount;
      this.phaseMetrics.prefill.startTime = startTime;
      
      this.nativeInterface.tracePrefillStart(tokenCount);
      console.log(`📊 TRACE: Prefill started - Tokens: ${tokenCount}`);
      
      // Publish prefill started event
      if (this.currentInference) {
        EventBus.publish(EventTypes.PREFILL_STARTED, {
          inferenceId: this.currentInference.inferenceId,
          tokenCount,
          timestamp: startTime,
          source: 'PerfettoLLMTracer'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing prefill start:', error);
    }
  }

  tracePrefillEnd() {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      // CRITICAL: Get timestamp immediately for accurate timing
      const endTime = Date.now();
      this.phaseMetrics.prefill.endTime = endTime;
      const duration = endTime - this.phaseMetrics.prefill.startTime;
      const tokensPerSecond = this.phaseMetrics.prefill.tokens / (duration / 1000);
      
      // CRITICAL: End Perfetto trace immediately for accurate timing
      this.nativeInterface.tracePrefillEnd();
      
      // Get current system metrics
      const systemMetrics = SystemMetricsCollector.collectSystemMetrics();
      
      console.log(`📊 TRACE: Prefill ended - ${this.phaseMetrics.prefill.tokens} tokens in ${duration}ms (${tokensPerSecond.toFixed(2)} tok/s)`);
      
      // Publish prefill completed event with metrics
      if (this.currentInference) {
        EventBus.publish(EventTypes.PREFILL_COMPLETED, {
          inferenceId: this.currentInference.inferenceId,
          tokenCount: this.phaseMetrics.prefill.tokens,
          duration,
          tokensPerSecond,
          timestamp: endTime,
          systemMetrics,
          source: 'PerfettoLLMTracer'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing prefill end:', error);
    }
  }

  traceDecodeStart() {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      const startTime = Date.now();
      
      // Track decode phase
      this.phaseMetrics.decode.startTime = startTime;
      this.phaseMetrics.decode.tokens = 0; // Will be incremented per token
      
      this.nativeInterface.traceDecodeStart();
      console.log('📊 TRACE: Decode started');
      
      // Publish decode started event
      if (this.currentInference) {
        EventBus.publish(EventTypes.DECODE_STARTED, {
          inferenceId: this.currentInference.inferenceId,
          timestamp: startTime,
          source: 'PerfettoLLMTracer'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing decode start:', error);
    }
  }

  traceDecodeEnd() {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      // CRITICAL: Get timestamp immediately for accurate timing
      const endTime = Date.now();
      this.phaseMetrics.decode.endTime = endTime;
      const duration = endTime - this.phaseMetrics.decode.startTime;
      const tokensPerSecond = this.phaseMetrics.decode.tokens / (duration / 1000);
      
      // CRITICAL: End Perfetto trace immediately for accurate timing
      this.nativeInterface.traceDecodeEnd();
      
      // Get current system metrics
      const systemMetrics = SystemMetricsCollector.collectSystemMetrics();
      
      console.log(`📊 TRACE: Decode ended - ${this.phaseMetrics.decode.tokens} tokens in ${duration}ms (${tokensPerSecond.toFixed(2)} tok/s)`);
      
      // Publish decode completed event with metrics
      if (this.currentInference) {
        EventBus.publish(EventTypes.DECODE_COMPLETED, {
          inferenceId: this.currentInference.inferenceId,
          tokenCount: this.phaseMetrics.decode.tokens,
          duration,
          tokensPerSecond,
          timestamp: endTime,
          systemMetrics,
          source: 'PerfettoLLMTracer'
        });
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing decode end:', error);
    }
  }

  traceTokenGenerated(token, tokenId) {
    try {
      if (!this.isTracing()) {
        return;
      }
      
      // Track all tokens
      this.tokenCount++;
      this.phaseMetrics.decode.tokens++;
      
      const timestamp = Date.now();
      
      // Get system metrics for token
      const systemMetrics = SystemMetricsCollector.collectSystemMetrics();
      
      // Call native tracer
      this.nativeInterface.traceTokenGenerated(token, tokenId);
      
      // Publish token generated event with system metrics
      if (this.currentInference) {
        EventBus.publish(EventTypes.TOKEN_GENERATED, {
          inferenceId: this.currentInference.inferenceId,
          token,
          tokenId: this.tokenCount,
          originalTokenId: tokenId,
          timestamp,
          systemMetrics,
          source: 'PerfettoLLMTracer'
        });
      }
      
      // Log periodically for debugging
      if (this.tokenCount % 10 === 0) {
        const cpuStr = isNaN(systemMetrics.processCpu) ? 'N/A' : `${systemMetrics.processCpu.toFixed(1)}%`;
        const memStr = isNaN(systemMetrics.processMemory) ? 'N/A' : `${systemMetrics.processMemory.toFixed(1)}MB`;
        console.log(`📊 TRACE: Token ${this.tokenCount} generated - Process CPU: ${cpuStr}, Process MEM: ${memStr}`);
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing token generation:', error);
    }
  }

  // REMOVED: System CPU usage collection disabled due to app permission restrictions

  getProcessCpuUsage() {
    console.warn('⚠️ PerfettoLLMTracer.getProcessCpuUsage() is deprecated');
    return this.nativeInterface.getProcessCpuUsage();
  }

  getCurrentMemoryUsage() {
    console.warn('⚠️ PerfettoLLMTracer.getCurrentMemoryUsage() is deprecated');
    return this.nativeInterface.getCurrentMemoryUsage();
  }

  getProcessMemoryUsage() {
    console.warn('⚠️ PerfettoLLMTracer.getProcessMemoryUsage() is deprecated');
    return this.nativeInterface.getProcessMemoryUsage();
  }

  startContinuousMonitoring() {
    console.warn('⚠️ PerfettoLLMTracer.startContinuousMonitoring() is deprecated - use SystemMetricsCollector');
    return this.nativeInterface.startContinuousMonitoring();
  }

  stopContinuousMonitoring() {
    console.warn('⚠️ PerfettoLLMTracer.stopContinuousMonitoring() is deprecated - use SystemMetricsCollector');
    return this.nativeInterface.stopContinuousMonitoring();
  }

  // DEPRECATED: Use SystemMetricsCollector instead
  // Kept for backward compatibility
  getSystemStats() {
    console.warn('⚠️ PerfettoLLMTracer.getSystemStats() is deprecated - use SystemMetricsCollector');
    return SystemMetricsCollector.collectSystemMetrics();
  }

  // Enhanced system information from Perfetto (academic research)
  getExtendedSystemInfo() {
    try {
      return {
        processId: this.nativeTracer?.getProcessId?.() || null,
        cpuCores: this.nativeTracer?.getCpuCoreCount?.() || null,
        clockTicksPerSecond: this.nativeTracer?.getClockTicksPerSecond?.() || null,
        systemUptime: this.nativeTracer?.getSystemUptime?.() || null,
        processVirtualMemory: this.nativeTracer?.getProcessVmSize?.() || null
      };
    } catch (error) {
      console.warn('⚠️ Error getting extended system info:', error.message);
      return {
        processId: null,
        cpuCores: null,
        clockTicksPerSecond: null,
        systemUptime: null,
        processVirtualMemory: null
      };
    }
  }

  // DEPRECATED: Use PerfettoNativeInterface directly
  getEnhancedCpuMetrics() {
    console.warn('⚠️ PerfettoLLMTracer.getEnhancedCpuMetrics() is deprecated');
    return this.nativeInterface.getEnhancedCpuMetrics();
  }

  getEnhancedBatteryMetrics() {
    console.warn('⚠️ PerfettoLLMTracer.getEnhancedBatteryMetrics() is deprecated');
    return this.nativeInterface.getEnhancedBatteryMetrics();
  }

  getEnhancedProcessMetrics() {
    console.warn('⚠️ PerfettoLLMTracer.getEnhancedProcessMetrics() is deprecated');
    return this.nativeInterface.getEnhancedProcessMetrics();
  }

  getEnhancedThermalMetrics() {
    console.warn('⚠️ PerfettoLLMTracer.getEnhancedThermalMetrics() is deprecated');
    return this.nativeInterface.getEnhancedThermalMetrics();
  }

  // Enhanced system information with rich performance data (Perfetto-based)
  getEnhancedSystemInfo() {
    try {
      const cpuMetrics = this.getEnhancedCpuMetrics();
      const batteryMetrics = this.getEnhancedBatteryMetrics();
      const processMetrics = this.getEnhancedProcessMetrics();
      const thermalMetrics = this.getEnhancedThermalMetrics();
      
      return {
        cpu: {
          processUsage: cpuMetrics.valid ? cpuMetrics.processUsage : null,
          cores: cpuMetrics.valid ? cpuMetrics.cores : null,
          frequency: cpuMetrics.valid ? cpuMetrics.frequencyKhz : null,
          // Convert nanoseconds to milliseconds for easier handling
          userTicks: cpuMetrics.valid && cpuMetrics.userNs ? (cpuMetrics.userNs / 1000000) : null,
          systemTicks: cpuMetrics.valid && cpuMetrics.systemNs ? (cpuMetrics.systemNs / 1000000) : null,
          idleTicks: cpuMetrics.valid && cpuMetrics.idleNs ? (cpuMetrics.idleNs / 1000000) : null,
          iowaitTicks: cpuMetrics.valid && cpuMetrics.iowaitNs ? (cpuMetrics.iowaitNs / 1000000) : null,
          irqTicks: cpuMetrics.valid && cpuMetrics.irqNs ? (cpuMetrics.irqNs / 1000000) : null,
          softirqTicks: cpuMetrics.valid && cpuMetrics.softirqNs ? (cpuMetrics.softirqNs / 1000000) : null,
          timestamp: cpuMetrics.timestamp
        },
        battery: {
          level: batteryMetrics.valid ? batteryMetrics.capacityPercent : null,
          currentDraw: batteryMetrics.valid ? batteryMetrics.currentUa : null,
          charge: batteryMetrics.valid ? batteryMetrics.chargeUah : null,
          voltage: batteryMetrics.valid ? batteryMetrics.voltageUv : null,
          status: batteryMetrics.valid ? batteryMetrics.status : 'unknown',
          // Calculate power consumption in watts (approximation)
          powerConsumption: (batteryMetrics.valid && batteryMetrics.currentUa && batteryMetrics.voltageUv) 
            ? (Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000) : null,
          timestamp: batteryMetrics.timestamp
        },
        process: {
          pid: processMetrics.valid ? processMetrics.pid : null,
          name: processMetrics.valid ? processMetrics.name : 'Unknown',
          threadCount: processMetrics.valid ? processMetrics.numThreads : null,
          oomScore: processMetrics.valid ? processMetrics.oomScoreAdj : null,
          timestamp: processMetrics.timestamp
        },
        thermal: {
          temperature: thermalMetrics.valid ? thermalMetrics.temperature : null,
          zone: thermalMetrics.valid ? thermalMetrics.zoneName : 'unknown',
          state: thermalMetrics.valid ? thermalMetrics.thermalState : 'unknown',
          timestamp: thermalMetrics.timestamp
        },
        // Overall validity check
        valid: cpuMetrics.valid || batteryMetrics.valid || processMetrics.valid || thermalMetrics.valid
      };
    } catch (error) {
      console.warn('⚠️ Error getting enhanced system info:', error.message);
      return {
        cpu: { processUsage: null, cores: null, frequency: null, userTicks: null, systemTicks: null, idleTicks: null },
        battery: { level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null },
        process: { pid: null, name: 'Unknown', threadCount: null, oomScore: null },
        thermal: { temperature: null, zone: 'unknown', state: 'unknown' },
        valid: false
      };
    }
  }

  // Get tracing status for debugging
  getStatus() {
    return {
      // Native interface status
      nativeInterface: this.nativeInterface.getStatus(),
      
      // Inference tracking status
      currentInferenceActive: !!this.currentInference,
      totalTokensTracked: this.tokenCount,
      
      // System services status
      systemMetricsCollector: SystemMetricsCollector.getStats(),
      eventBusStats: EventBus.getStats()
    };
  }

  // Academic LLM-specific wrapper methods
  async TraceLlamaRnInference(tokenCallback) {
    if (!this.isTracing()) {
      console.warn('⚠️ Academic tracing not active - start trace first');
      return null;
    }

    try {
      console.log('🎓 Starting academic LLM inference tracing');
      
      // Enhanced callback that includes Perfetto events
      const enhancedCallback = (token) => {
        // Generate token ID based on current count
        this.traceTokenGenerated(token, this.tokenCount);
        
        // Call original callback if provided
        if (tokenCallback) {
          tokenCallback(token);
        }
      };

      return enhancedCallback;
    } catch (error) {
      console.error('❌ Error setting up academic LLM inference tracing:', error);
      return tokenCallback; // Fallback to original callback
    }
  }

  // DEPRECATED: Academic session data moved to AcademicSessionManager
  getAcademicSessionData() {
    console.warn('⚠️ PerfettoLLMTracer.getAcademicSessionData() is deprecated - use AcademicSessionManager');
    return {
      currentInference: this.currentInference,
      phaseMetrics: this.phaseMetrics,
      tokenCount: this.tokenCount,
      legacy: true
    };
  }

  // DEPRECATED: Academic data export moved to AcademicSessionManager
  exportAcademicData() {
    console.warn('⚠️ PerfettoLLMTracer.exportAcademicData() is deprecated - use AcademicSessionManager');
    
    const data = {
      exportTime: Date.now(),
      currentInference: this.currentInference,
      tokenCount: this.tokenCount,
      systemInfo: {
        platform: 'android',
        framework: 'react-native',
        llm: 'llama.rn'
      },
      legacy: true
    };
    
    console.log('📊 Legacy tracer data export:', JSON.stringify(data, null, 2));
    return data;
  }

  // Clean up pending async operations to prevent memory leaks
  cleanupPendingTasks() {
    if (this.pendingTasks) {
      console.log(`🧹 Cleaning up ${this.pendingTasks.size} pending async tasks`);
      this.pendingTasks.forEach(task => {
        try {
          if (task && typeof task === 'object' && task._destroyed !== true) {
            clearImmediate(task);
          }
        } catch (error) {
          // Task may already be completed or cleared
        }
      });
      this.pendingTasks.clear();
    }
  }

  // Reset inference tracking (no longer manages academic sessions)
  resetInferenceTracking() {
    // Clean up any pending operations first
    this.cleanupPendingTasks();
    
    this.currentInference = null;
    this.tokenCount = 0;
    this.phaseMetrics = {
      prefill: { tokens: 0, startTime: null, endTime: null },
      decode: { tokens: 0, startTime: null, endTime: null }
    };
    console.log('🧹 Inference tracking reset and cleaned up');
  }

  // DEPRECATED: Academic session reset moved to AcademicSessionManager
  resetAcademicSession() {
    console.warn('⚠️ PerfettoLLMTracer.resetAcademicSession() is deprecated - use AcademicSessionManager');
    this.resetInferenceTracking();
  }
}

// Export singleton instance
export default new PerfettoLLMTracer();