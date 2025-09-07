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
  traceInferenceStart(modelName, contextLength, experimentId, promptQuery) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }
      
      const inferenceId = experimentId;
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
        promptQuery,
        timestamp: startTime,
        source: 'PerfettoLLMTracer'
      });
      
    } catch (error) {
      console.warn('⚠️ Error tracing inference start:', error);
    }
  }

  traceInferenceEnd(response) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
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
          response,
          timestamp: endTime,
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
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }
      
      const startTime = Date.now();
      
      // Track prefill phase
      this.phaseMetrics.prefill.tokens = tokenCount;
      this.phaseMetrics.prefill.startTime = startTime;
      
      this.nativeInterface.tracePrefillStart(tokenCount);
      console.log(`📊 TRACE: Prefill started - Tokens: ${tokenCount}`);
      
      // ENHANCED: Take immediate reading + start high-frequency collection during prefill
      // Take immediate reading first (setInterval has delay before first execution)
      SystemMetricsCollector.collectAndPublishMetrics('prefill');
      SystemMetricsCollector.startMetricsCollection(50, 'prefill'); // 50ms intervals for better granularity
      console.log('📊 TRACE: Started high-frequency prefill metrics collection (immediate + 50ms intervals)');
      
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

  async tracePrefillEnd() {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }
      
      // ENHANCED: Stop high-frequency prefill metrics collection first
      SystemMetricsCollector.stopMetricsCollection();
      console.log('📊 TRACE: Stopped high-frequency prefill metrics collection');
      
      // CRITICAL: Get timestamp immediately for accurate timing
      const endTime = Date.now();
      this.phaseMetrics.prefill.endTime = endTime;
      const duration = endTime - this.phaseMetrics.prefill.startTime;
      const tokensPerSecond = this.phaseMetrics.prefill.tokens / (duration / 1000);
      
      // CRITICAL: End Perfetto trace immediately for accurate timing
      this.nativeInterface.tracePrefillEnd();
      
      // Get current system metrics (final reading)
      const systemMetrics = await SystemMetricsCollector.collectSystemMetrics();
      
      console.log(`📊 TRACE: Prefill ended - ${this.phaseMetrics.prefill.tokens} tokens in ${duration}ms (${tokensPerSecond.toFixed(2)} tok/s)`);
      
      // Publish prefill completed event with final metrics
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
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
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

  async traceDecodeEnd() {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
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
      const systemMetrics = await SystemMetricsCollector.collectSystemMetrics();
      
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

  async traceTokenGenerated(token, tokenId) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }
      
      // Track all tokens
      this.tokenCount++;
      this.phaseMetrics.decode.tokens++;
      
      const timestamp = Date.now();
      
      // Get system metrics for token
      const systemMetrics = await SystemMetricsCollector.collectSystemMetrics();
      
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
        //const cpuStr = isNaN(systemMetrics.processCpu) ? 'N/A' : `${systemMetrics.processCpu.toFixed(1)}%`;
        const memStr = isNaN(systemMetrics.processMemory) ? 'N/A' : `${systemMetrics.processMemory.toFixed(1)}MB`;
        // console.log(`📊 TRACE: Token ${this.tokenCount} generated - Process CPU: ${cpuStr}, Process MEM: ${memStr}`);
        console.log(`📊 TRACE: Token ${this.tokenCount} generated - Process MEM: ${memStr}`);
      }
      
    } catch (error) {
      console.warn('⚠️ Error tracing token generation:', error);
    }
  }

  // Get current inference ID for coordination with other services
  getCurrentInferenceId() {
    return this.currentInference?.inferenceId || null;
  }

  // Get tracing status for debugging
  getStatus() {
    return {
      // Native interface status
      nativeInterface: this.nativeInterface.getStatus(),
      
      // Inference tracking status
      currentInferenceActive: !!this.currentInference,
      totalTokensTracked: this.tokenCount,
      currentInferenceId: this.getCurrentInferenceId(),
      
      // System services status
      systemMetricsCollector: SystemMetricsCollector.getStats(),
      eventBusStats: EventBus.getStats()
    };
  }

  // Academic LLM-specific wrapper methods
  async TraceLlamaRnInference(tokenCallback) {
    if (!this.nativeInterface.isSessionTracing()) {
      console.warn('⚠️ Academic trace session not active - start trace session first');
      return null;
    }

    try {
      console.log('🎓 Starting academic LLM inference tracing');
      
      // Enhanced callback that includes Perfetto events
      const enhancedCallback = async (token) => {
        // Generate token ID based on current count
        await this.traceTokenGenerated(token, this.tokenCount);
        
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

  /**
   * Hard reset for experiment cleanup (Phase 1)
   * Resets currentInference to null, tokenCount to zero
   * Clears phaseMetrics object completely
   * Does NOT publish events during reset
   */
  hardReset() {
    console.log('🔥 PerfettoLLMTracer: Performing hard reset for experiment cleanup');
    
    // Clean up any pending operations first
    this.cleanupPendingTasks();
    
    // Reset inference tracking state
    this.currentInference = null;
    this.tokenCount = 0;
    this.phaseMetrics = {
      prefill: { tokens: 0, startTime: null, endTime: null },
      decode: { tokens: 0, startTime: null, endTime: null }
    };
    
    // Reset native interface state (but don't stop active traces)
    // The native interface should handle its own state cleanup
    
    console.log('✅ PerfettoLLMTracer: Hard reset completed - all inference tracking cleared');
  }

  /**
   * Verify tracing state for pre-experiment validation (Phase 1)
   * Checks if tracer has null currentInference and zero tokenCount
   * Used to ensure tracer ready for new inference
   */
  verifyTracingState() {
    const hasCleanInference = this.currentInference === null;
    const hasZeroTokenCount = this.tokenCount === 0;
    const hasCleanPhaseMetrics = 
      this.phaseMetrics.prefill.tokens === 0 &&
      this.phaseMetrics.prefill.startTime === null &&
      this.phaseMetrics.prefill.endTime === null &&
      this.phaseMetrics.decode.tokens === 0 &&
      this.phaseMetrics.decode.startTime === null &&
      this.phaseMetrics.decode.endTime === null;
    
    const isClean = hasCleanInference && hasZeroTokenCount && hasCleanPhaseMetrics;
    
    if (!isClean) {
      console.warn('⚠️ PerfettoLLMTracer: Tracing state not clean:', {
        hasCleanInference,
        hasZeroTokenCount,
        hasCleanPhaseMetrics,
        currentInferenceId: this.currentInference?.inferenceId || null,
        tokenCount: this.tokenCount,
        phaseMetrics: this.phaseMetrics
      });
    }
    
    return isClean;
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