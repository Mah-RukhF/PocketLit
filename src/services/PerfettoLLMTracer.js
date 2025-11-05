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

    // Phase tracking: Only track token count for metrics collection coordination
    // Timing measurements come from llama.rn native timings (more accurate)
    this.prefillTokenCount = 0;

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
        SystemMetricsCollector.stopMetricsCollection();
        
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
      // SystemMetricsCollector.startContinuousCollection(500); // Collect every 500ms
    }
    return success;
  }

  async stopTrace() {
    const success = await this.nativeInterface.stopTrace();

    if (success) {
      // Stop metrics collection (await to ensure clean shutdown)
      await SystemMetricsCollector.stopMetricsCollection();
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

      // Reset token tracking
      this.tokenCount = 0;
      this.prefillTokenCount = 0;
      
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

  traceInferenceEnd(response, nativeTimings = null) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }

      const endTime = Date.now();

      if (this.currentInference) {
        // ALL metrics derived from native timings (no manual calculations)
        let duration = 0;
        let prefillMetrics = null;
        let decodeMetrics = null;

        if (nativeTimings) {
          // Use llama.rn's internal measurements (no JavaScript overhead)
          prefillMetrics = {
            duration: nativeTimings.prompt_ms,
            tokenCount: nativeTimings.prompt_n,
            tokensPerSecond: nativeTimings.prompt_per_second
          };

          decodeMetrics = {
            duration: nativeTimings.predicted_ms,
            tokenCount: nativeTimings.predicted_n,
            tokensPerSecond: nativeTimings.predicted_per_second
          };

          // Total duration for top-level coordination
          duration = nativeTimings.prompt_ms + nativeTimings.predicted_ms;

          console.log(`📊 TRACE: Inference completed (native timings)`);
          console.log(`   Prefill: ${prefillMetrics.tokenCount} tokens in ${prefillMetrics.duration.toFixed(0)}ms (${prefillMetrics.tokensPerSecond.toFixed(2)} tok/s)`);
          console.log(`   Decode: ${decodeMetrics.tokenCount} tokens in ${decodeMetrics.duration.toFixed(0)}ms (${decodeMetrics.tokensPerSecond.toFixed(2)} tok/s)`);
          console.log(`   Total: ${duration.toFixed(0)}ms`);
        } else {
          // Fallback: No native timings available (shouldn't happen in experiments)
          console.warn('⚠️ Native timings not provided to traceInferenceEnd() - using manual measurements');
          duration = endTime - this.currentInference.startTime;
          console.log(`📊 TRACE: Inference completed - ${this.tokenCount} tokens in ${duration}ms (no phase breakdown)`);
        }

        // Publish inference completed event with clean structure:
        // - Top level: Coordination data (duration, response, timestamp)
        // - Phase metrics: All performance details (durations, tokens, TPS)
        EventBus.publish(EventTypes.INFERENCE_COMPLETED, {
          inferenceId: this.currentInference.inferenceId,
          duration,           // Total inference time (prefill + decode)
          response,           // Generated text
          timestamp: endTime, // Event timestamp for coordination
          // Detailed phase breakdown - all performance data lives here
          phaseMetrics: {
            prefill: prefillMetrics,  // {duration, tokenCount, tokensPerSecond}
            decode: decodeMetrics     // {duration, tokenCount, tokensPerSecond}
          },
          source: 'PerfettoLLMTracer'
        });
      }

      this.nativeInterface.traceInferenceEnd();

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

  tracePrefillStart(tokenCount, collectionFrequency = 50) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }

      // Track prefill token count (for metrics collection coordination only)
      // Actual timing is measured by llama.rn native layer (more accurate)
      this.prefillTokenCount = tokenCount;

      this.nativeInterface.tracePrefillStart(tokenCount);
      // PERFORMANCE: Logging commented out for hot path optimization
      // if (__DEV__) console.log(`📊 TRACE: Prefill started - Tokens: ${tokenCount}`);

      // ENHANCED: Start context-adaptive metrics collection during prefill
      // Collection frequency tuned per context length to avoid overlap warnings
      SystemMetricsCollector.startMetricsCollection(collectionFrequency, 'prefill');
      // PERFORMANCE: Logging commented out for hot path optimization
      // if (__DEV__) console.log(`📊 TRACE: Started prefill metrics collection (${collectionFrequency}ms intervals)`);

    } catch (error) {
      console.warn('⚠️ Error tracing prefill start:', error);
    }
  }

  tracePrefillEnd() {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }

      // End Perfetto trace (synchronous)
      // No manual timing - llama.rn measures prefill duration internally
      this.nativeInterface.tracePrefillEnd();

      // CRITICAL: Start decode phase IMMEDIATELY - decode starts in native right after prefill
      this.traceDecodeStart();

      // NOTE: Metrics collection stop moved to caller (token callback in PerformanceExperimentRunner)
      // This ensures proper await and prevents overlap with decode metrics collection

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

      // Coordinate with native Perfetto tracing
      // No manual timing - llama.rn measures decode duration internally
      this.nativeInterface.traceDecodeStart();
      // PERFORMANCE: Logging commented out for hot path optimization
      // if (__DEV__) console.log('📊 TRACE: Decode started');

    } catch (error) {
      console.warn('⚠️ Error tracing decode start:', error);
    }
  }

  traceDecodeEnd() {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }

      // Coordinate with native Perfetto tracing (synchronous)
      // No manual timing - llama.rn measures decode duration internally
      this.nativeInterface.traceDecodeEnd();

      // PERFORMANCE: Logging commented out for hot path optimization
      // Phase metrics are now included in INFERENCE_COMPLETED event, no separate event needed

    } catch (error) {
      console.warn('⚠️ Error tracing decode end:', error);
    }
  }


  traceTokenGenerated(token, tokenId) {
    try {
      if (!this.nativeInterface.isSessionTracing()) {
        console.warn('⚠️ Trace session not active - start trace session first')
        return;
      }

      // CRITICAL: Capture state IMMEDIATELY (synchronous - no await)
      // Multiple tokens can arrive rapidly (20-50ms apart) - must not block
      this.tokenCount++;
      const currentTokenId = this.tokenCount;
      const timestamp = Date.now();

      // Call native tracer immediately (synchronous)
      this.nativeInterface.traceTokenGenerated(token, tokenId);

      // Fire-and-forget: collect metrics and publish event asynchronously
      // Don't await - let it run in background to avoid blocking next token
      this.publishTokenMetrics(currentTokenId, token, tokenId, timestamp);

    } catch (error) {
      console.warn('⚠️ Error tracing token generation:', error);
    }
  }

  // Fire-and-forget async helper for token metrics
  async publishTokenMetrics(currentTokenId, token, tokenId, timestamp) {
    try {
      // Collect system metrics asynchronously (doesn't block token callback)
      const systemMetrics = await SystemMetricsCollector.collectSystemMetrics();

      // Publish token generated event with metrics
      if (this.currentInference) {
        EventBus.publish(EventTypes.TOKEN_GENERATED, {
          inferenceId: this.currentInference.inferenceId,
          token,
          tokenId: currentTokenId,
          originalTokenId: tokenId,
          timestamp,
          systemMetrics,
          source: 'PerfettoLLMTracer'
        });
      }
    } catch (error) {
      console.warn('⚠️ Error publishing token metrics:', error);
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
      console.log('🎓 Starting performance LLM inference tracing');
      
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
   * Clears phase tracking
   * Does NOT publish events during reset
   */
  hardReset() {
    console.log('🔥 PerfettoLLMTracer: Performing hard reset for experiment cleanup');

    // Clean up any pending operations first
    this.cleanupPendingTasks();

    // Reset inference tracking state
    this.currentInference = null;
    this.tokenCount = 0;
    this.prefillTokenCount = 0;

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
    const hasZeroPrefillTokenCount = this.prefillTokenCount === 0;

    const isClean = hasCleanInference && hasZeroTokenCount && hasZeroPrefillTokenCount;

    if (!isClean) {
      console.warn('⚠️ PerfettoLLMTracer: Tracing state not clean:', {
        hasCleanInference,
        hasZeroTokenCount,
        hasZeroPrefillTokenCount,
        currentInferenceId: this.currentInference?.inferenceId || null,
        tokenCount: this.tokenCount,
        prefillTokenCount: this.prefillTokenCount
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
    this.prefillTokenCount = 0;
    console.log('🧹 Inference tracking reset and cleaned up');
  }
}

// Export singleton instance
export default new PerfettoLLMTracer();