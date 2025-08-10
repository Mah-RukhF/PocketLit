import { NativeModules } from 'react-native';

const { PerfettoLLMModule } = NativeModules;

// Import PerformanceMonitor for integration (avoid circular dependency)
let PerformanceMonitor = null;
try {
  PerformanceMonitor = require('./PerformanceMonitor').default;
} catch (error) {
  console.warn('⚠️ PerformanceMonitor not available for PerfettoLLMTracer integration');
}

class PerfettoLLMTracer {
  constructor() {
    this.isInitialized = false;
    this.nativeTracer = null;
    this.bindingsInstalled = false;
    
    // Academic LLM Tracer properties
    this.academicSession = null;
    this.currentInference = null;
    this.tokenCount = 0;
    this.phaseMetrics = {
      prefill: { tokens: 0, startTime: null, endTime: null },
      decode: { tokens: 0, startTime: null, endTime: null }
    };
    
    // Perfetto-only approach - no fallback caching needed
  }

  async initialize() {
    try {
      console.log('🔧 Initializing PerfettoLLMTracer...');

      // First, try to install JSI bindings manually
      if (PerfettoLLMModule && !this.bindingsInstalled) {
        try {
          await PerfettoLLMModule.installBindingsManually();
          this.bindingsInstalled = true;
          console.log('✅ JSI bindings installed successfully');
        } catch (error) {
          console.error('❌ Failed to install JSI bindings:', error);
          return false;
        }
      }

      // Check if JSI bindings are now available
      if (global.PerfettoLLMTracer) {
        this.nativeTracer = global.PerfettoLLMTracer;
        console.log('✅ PerfettoLLMTracer JSI bindings found');
      } else {
        console.warn('⚠️ PerfettoLLMTracer JSI bindings still not available after installation');
        return false;
      }

      // Initialize the native tracer
      const success = this.nativeTracer.initialize();
      this.isInitialized = success;
      
      if (success) {
        console.log('✅ Perfetto LLM Tracer initialized successfully');
      } else {
        console.error('❌ Failed to initialize Perfetto LLM Tracer');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error initializing Perfetto LLM Tracer:', error);
      return false;
    }
  }

  async startTrace(categories = ['llm', 'system', 'inference']) {
    try {
      if (!this.nativeTracer || !this.isInitialized) {
        console.warn('⚠️ Tracer not initialized');
        return false;
      }

      const categoriesStr = Array.isArray(categories) ? categories.join(',') : categories;
      const success = this.nativeTracer.startTrace(categoriesStr);
      
      if (success) {
        console.log(`✅ Perfetto trace started with categories: ${categoriesStr}`);
      } else {
        console.error('❌ Failed to start Perfetto trace');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error starting Perfetto trace:', error);
      return false;
    }
  }

  // Academic LLM Tracer Methods
  async startAcademicTrace() {
    const academicCategories = [
      'llm', 'llm.prefill', 'llm.decode', 'llm.memory', 
      'llm.system', 'llm.performance', 'llm.academic'
    ];
    
    const success = await this.startTrace(academicCategories);
    if (success) {
      this.academicSession = {
        startTime: Date.now(),
        categories: academicCategories,
        inferences: []
      };
      console.log('🎓 Academic trace session started');
    }
    return success;
  }

  async stopTrace() {
    try {
      if (!this.nativeTracer) {
        console.warn('⚠️ Native tracer not available');
        return false;
      }

      const success = this.nativeTracer.stopTrace();
      
      if (success) {
        console.log('✅ Perfetto trace stopped successfully');
        console.log('📊 Check Android logs with: adb logcat | grep -E "(TRACE|PerfettoLLMTracer)"');
      } else {
        console.error('❌ Failed to stop Perfetto trace');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error stopping Perfetto trace:', error);
      return false;
    }
  }

  isTracing() {
    try {
      if (!this.nativeTracer) {
        return false;
      }
      return this.nativeTracer.isTracing();
    } catch (error) {
      console.error('❌ Error checking trace status:', error);
      return false;
    }
  }

  // Enhanced LLM-specific instrumentation methods
  traceInferenceStart(modelName, contextLength) {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // Initialize current inference for academic tracking
      this.currentInference = {
        modelName,
        contextLength,
        startTime: Date.now(),
        tokenCount: 0,
        phases: []
      };
      
      this.tokenCount = 0;
      this.phaseMetrics.prefill = { tokens: 0, startTime: null, endTime: null };
      this.phaseMetrics.decode = { tokens: 0, startTime: null, endTime: null };
      
      this.nativeTracer.traceInferenceStart(modelName, contextLength);
      console.log(`📊 TRACE: Academic Inference started - Model: ${modelName}, Context: ${contextLength}`);
      
      // Add to academic session if active
      if (this.academicSession) {
        this.academicSession.inferences.push(this.currentInference);
      }
    } catch (error) {
      console.warn('⚠️ Error tracing inference start:', error);
    }
  }

  traceInferenceEnd() {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      if (this.currentInference) {
        this.currentInference.endTime = Date.now();
        this.currentInference.duration = this.currentInference.endTime - this.currentInference.startTime;
        this.currentInference.totalTokens = this.tokenCount;
        
        // Calculate tokens per second
        const durationSeconds = this.currentInference.duration / 1000;
        this.currentInference.tokensPerSecond = this.tokenCount / durationSeconds;
        
        console.log(`📊 TRACE: Academic Inference completed - ${this.tokenCount} tokens in ${durationSeconds.toFixed(2)}s (${this.currentInference.tokensPerSecond.toFixed(2)} tok/s)`);
      }
      
      this.nativeTracer.traceInferenceEnd();
      console.log('📊 TRACE: Inference ended');
      
      // Auto-kill auto sessions after inference completes
      if (PerformanceMonitor && PerformanceMonitor.sessionType === 'auto') {
        console.log('🔄 Auto-killing auto session after inference completion');
        PerformanceMonitor.resetAcademicTracking();
      }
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
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // Academic tracking for prefill phase
      this.phaseMetrics.prefill.tokens = tokenCount;
      this.phaseMetrics.prefill.startTime = Date.now();
      
      if (this.currentInference) {
        this.currentInference.phases.push({
          phase: 'prefill',
          tokenCount,
          startTime: this.phaseMetrics.prefill.startTime
        });
      }
      
      this.nativeTracer.tracePrefillStart(tokenCount);
      console.log(`📊 TRACE: Academic Prefill started - Tokens: ${tokenCount}`);
    } catch (error) {
      console.warn('⚠️ Error tracing prefill start:', error);
    }
  }

  tracePrefillEnd() {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // CRITICAL: Get timestamp immediately for accurate timing
      this.phaseMetrics.prefill.endTime = Date.now();
      const duration = this.phaseMetrics.prefill.endTime - this.phaseMetrics.prefill.startTime;
      const tokensPerSecond = (this.phaseMetrics.prefill.tokens / (duration / 1000)).toFixed(2);
      
      // CRITICAL: End Perfetto trace immediately for accurate timing
      this.nativeTracer.tracePrefillEnd();
      
      // Update academic tracking data (synchronous)
      if (this.currentInference && this.currentInference.phases.length > 0) {
        const prefillPhase = this.currentInference.phases.find(p => p.phase === 'prefill');
        if (prefillPhase) {
          prefillPhase.endTime = this.phaseMetrics.prefill.endTime;
          prefillPhase.duration = duration;
          prefillPhase.tokensPerSecond = parseFloat(tokensPerSecond);
        }
      }

      // CRITICAL: Update PerformanceMonitor's current inference record with phase data
      if (PerformanceMonitor && PerformanceMonitor.currentAcademicSession && PerformanceMonitor.currentAcademicSession.inferences.length > 0) {
        const currentInference = PerformanceMonitor.currentAcademicSession.inferences[PerformanceMonitor.currentAcademicSession.inferences.length - 1];
        if (currentInference) {
          // Ensure phases object exists and populate prefill data
          if (!currentInference.phases) {
            currentInference.phases = { prefill: {}, decode: {} };
          }
          if (!currentInference.phases.prefill) {
            currentInference.phases.prefill = {};
          }
          
          currentInference.phases.prefill.tokens = this.phaseMetrics.prefill.tokens;
          currentInference.phases.prefill.duration = duration;
          currentInference.phases.prefill.tokensPerSecond = parseFloat(tokensPerSecond);
          console.log(`🔧 DEBUG: Updated prefill phase data for ${currentInference.experimentId} - Duration: ${duration}ms, TPS: ${tokensPerSecond}`);
        }
        
        // Add system correlation data for prefill phase synchronously
        const systemStats = this.getSystemStats();
        if (PerformanceMonitor.academicMetrics) {
          PerformanceMonitor.academicMetrics.systemCorrelation.cpuUsageByPhase.prefill.push({
            phase: 'prefill_complete',
            tokens: this.phaseMetrics.prefill.tokens,
            duration: duration,
            systemCpu: systemStats.systemCpu,
            processCpu: systemStats.processCpu,
            timestamp: Date.now()
          });
          
          PerformanceMonitor.academicMetrics.systemCorrelation.memoryUsageByPhase.prefill.push({
            phase: 'prefill_complete',
            tokens: this.phaseMetrics.prefill.tokens,
            duration: duration,
            systemMemory: systemStats.systemMemory,
            processMemory: systemStats.processMemory,
            timestamp: Date.now()
          });
        }
      }

      // Background integration with PerformanceMonitor (async, non-blocking)
      if (PerformanceMonitor) {
        const asyncTask = setImmediate(async () => {
          try {
            await PerformanceMonitor.recordPrefillMetrics(this.phaseMetrics.prefill.tokens, duration);
            
            // Add system correlation data for prefill phase (moved outside async to ensure correct timing)
            // This is now handled synchronously above to prevent race conditions
          } catch (error) {
            console.warn('⚠️ Error calling PerformanceMonitor.recordPrefillMetrics:', error);
          }
        });
        
        // Store reference for cleanup
        if (!this.pendingTasks) this.pendingTasks = new Set();
        this.pendingTasks.add(asyncTask);
      }
      
      console.log(`📊 TRACE: Academic Prefill ended - ${this.phaseMetrics.prefill.tokens} tokens in ${duration}ms (${tokensPerSecond} tok/s)`);
    } catch (error) {
      console.warn('⚠️ Error tracing prefill end:', error);
    }
  }

  traceDecodeStart() {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // Academic tracking for decode phase
      this.phaseMetrics.decode.startTime = Date.now();
      this.phaseMetrics.decode.tokens = 0; // Will be incremented per token
      
      if (this.currentInference) {
        this.currentInference.phases.push({
          phase: 'decode',
          startTime: this.phaseMetrics.decode.startTime,
          tokens: []
        });
      }
      
      this.nativeTracer.traceDecodeStart();
      console.log('📊 TRACE: Academic Decode started');
    } catch (error) {
      console.warn('⚠️ Error tracing decode start:', error);
    }
  }

  traceDecodeEnd() {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // CRITICAL: Get timestamp immediately for accurate timing
      this.phaseMetrics.decode.endTime = Date.now();
      const duration = this.phaseMetrics.decode.endTime - this.phaseMetrics.decode.startTime;
      const tokensPerSecond = (this.phaseMetrics.decode.tokens / (duration / 1000)).toFixed(2);
      
      // CRITICAL: End Perfetto trace immediately for accurate timing
      this.nativeTracer.traceDecodeEnd();
      
      // Update academic tracking data (synchronous)
      if (this.currentInference && this.currentInference.phases.length > 0) {
        const decodePhase = this.currentInference.phases.find(p => p.phase === 'decode');
        if (decodePhase) {
          decodePhase.endTime = this.phaseMetrics.decode.endTime;
          decodePhase.duration = duration;
          decodePhase.tokenCount = this.phaseMetrics.decode.tokens;
          decodePhase.tokensPerSecond = parseFloat(tokensPerSecond);
        }
      }

      // CRITICAL: Update PerformanceMonitor's current inference record with decode phase data
      if (PerformanceMonitor && PerformanceMonitor.currentAcademicSession && PerformanceMonitor.currentAcademicSession.inferences.length > 0) {
        const currentInference = PerformanceMonitor.currentAcademicSession.inferences[PerformanceMonitor.currentAcademicSession.inferences.length - 1];
        if (currentInference) {
          // Ensure phases object exists and populate decode data  
          if (!currentInference.phases) {
            currentInference.phases = { prefill: {}, decode: {} };
          }
          if (!currentInference.phases.decode) {
            currentInference.phases.decode = {};
          }
          
          currentInference.phases.decode.tokens = this.phaseMetrics.decode.tokens;
          currentInference.phases.decode.duration = duration;
          currentInference.phases.decode.tokensPerSecond = parseFloat(tokensPerSecond);
          console.log(`🔧 DEBUG: Updated decode phase data for ${currentInference.experimentId} - Duration: ${duration}ms, TPS: ${tokensPerSecond}`);
        }
      }

      // Background integration with PerformanceMonitor (async, non-blocking)
      if (PerformanceMonitor) {
        const asyncTask = setImmediate(async () => {
          try {
            await PerformanceMonitor.recordDecodeMetrics(this.phaseMetrics.decode.tokens, duration);
          } catch (error) {
            console.warn('⚠️ Error calling PerformanceMonitor.recordDecodeMetrics:', error);
          }
        });
        
        // Store reference for cleanup
        if (!this.pendingTasks) this.pendingTasks = new Set();
        this.pendingTasks.add(asyncTask);
      }
      
      console.log(`📊 TRACE: Academic Decode ended - ${this.phaseMetrics.decode.tokens} tokens in ${duration}ms (${tokensPerSecond} tok/s)`);
    } catch (error) {
      console.warn('⚠️ Error tracing decode end:', error);
    }
  }

  traceTokenGenerated(token, tokenId) {
    try {
      if (!this.nativeTracer || !this.isTracing()) {
        return;
      }
      
      // Academic tracking - count all tokens (not just every 10th)
      this.tokenCount++;
      this.phaseMetrics.decode.tokens++;
      
      // Enhanced token tracking for academic analysis with comprehensive system correlation
      const systemStats = this.getSystemStats();
      
      const tokenEvent = {
        token,
        tokenId: this.tokenCount,
        originalTokenId: tokenId,
        timestamp: Date.now(),
        systemStats: systemStats,
        // Additional academic research data
        memoryPressure: (isNaN(systemStats.processMemory) || isNaN(systemStats.systemMemory)) ? NaN : systemStats.processMemory / systemStats.systemMemory,
        cpuEfficiency: (isNaN(systemStats.processCpu) || isNaN(systemStats.systemCpu)) ? NaN : systemStats.processCpu / systemStats.systemCpu
      };
      
      // Add to current decode phase if active
      if (this.currentInference && this.currentInference.phases.length > 0) {
        const decodePhase = this.currentInference.phases.find(p => p.phase === 'decode');
        if (decodePhase && decodePhase.tokens) {
          decodePhase.tokens.push(tokenEvent);
        }
      }
      
      // Correlate with PerformanceMonitor for academic session
      if (PerformanceMonitor && PerformanceMonitor.currentAcademicSession) {
        // Update system correlation data for decode phase
        PerformanceMonitor.academicMetrics.systemCorrelation.cpuUsageByPhase.decode.push({
          tokenId: this.tokenCount,
          systemCpu: systemStats.systemCpu,
          processCpu: systemStats.processCpu,
          timestamp: tokenEvent.timestamp
        });
        
        PerformanceMonitor.academicMetrics.systemCorrelation.memoryUsageByPhase.decode.push({
          tokenId: this.tokenCount,
          systemMemory: systemStats.systemMemory,
          processMemory: systemStats.processMemory,
          timestamp: tokenEvent.timestamp
        });
      }
      
      // Call native tracer (still batched every 10th for performance)
      this.nativeTracer.traceTokenGenerated(token, tokenId);
      
      // Enhanced logging for academic research with system correlation
      if (this.tokenCount % 5 === 0) { // More frequent logging for academic tracking
        const cpuStr = isNaN(systemStats.processCpu) ? 'N/A' : `${systemStats.processCpu.toFixed(1)}%`;
        const memStr = isNaN(systemStats.processMemory) ? 'N/A' : `${systemStats.processMemory.toFixed(1)}MB`;
        console.log(`📊 TRACE: Academic Token ${this.tokenCount} generated (${token}) - CPU: ${cpuStr}, MEM: ${memStr}`);
      }
    } catch (error) {
      console.warn('⚠️ Error tracing token generation:', error);
    }
  }

  // Enhanced monitoring methods
  getCurrentCpuUsage() {
    try {
      if (!this.nativeTracer || !this.isInitialized) {
        console.warn('⚠️ Perfetto not initialized - returning NaN for system CPU');
        return NaN;
      }
      
      const cpuUsage = this.nativeTracer.getCurrentCpuUsage();
      if (cpuUsage === undefined || cpuUsage === null) {
        console.warn('⚠️ Perfetto getCurrentCpuUsage returned null/undefined');
        return NaN;
      }
      
      return cpuUsage;
    } catch (error) {
      console.warn('⚠️ Perfetto getCurrentCpuUsage failed:', error);
      return NaN;
    }
  }

  getProcessCpuUsage() {
    try {
      if (!this.nativeTracer || !this.isInitialized) {
        console.warn('⚠️ Perfetto not initialized - returning NaN for process CPU');
        return NaN;
      }
      
      const processCpu = this.nativeTracer.getProcessCpuUsage();
      if (processCpu === undefined || processCpu === null) {
        console.warn('⚠️ Perfetto getProcessCpuUsage returned null/undefined');
        return NaN;
      }
      
      return processCpu;
    } catch (error) {
      console.warn('⚠️ Perfetto getProcessCpuUsage failed:', error);
      return NaN;
    }
  }

  getCurrentMemoryUsage() {
    try {
      if (!this.nativeTracer || !this.isInitialized) {
        console.warn('⚠️ Perfetto not initialized - returning NaN for system memory');
        return NaN;
      }
      
      const memoryUsage = this.nativeTracer.getCurrentMemoryUsage();
      if (memoryUsage === undefined || memoryUsage === null) {
        console.warn('⚠️ Perfetto getCurrentMemoryUsage returned null/undefined');
        return NaN;
      }
      
      return memoryUsage;
    } catch (error) {
      console.warn('⚠️ Perfetto getCurrentMemoryUsage failed:', error);
      return NaN;
    }
  }

  getProcessMemoryUsage() {
    try {
      if (!this.nativeTracer || !this.isInitialized) {
        console.warn('⚠️ Perfetto not initialized - returning NaN for process memory');
        return NaN;
      }
      
      const processMemory = this.nativeTracer.getProcessMemoryUsage();
      if (processMemory === undefined || processMemory === null) {
        console.warn('⚠️ Perfetto getProcessMemoryUsage returned null/undefined');
        return NaN;
      }
      
      return processMemory;
    } catch (error) {
      console.warn('⚠️ Perfetto getProcessMemoryUsage failed:', error);
      return NaN;
    }
  }

  startContinuousMonitoring() {
    try {
      if (!this.nativeTracer) {
        return;
      }
      this.nativeTracer.startContinuousMonitoring();
      console.log('📊 Started continuous monitoring');
    } catch (error) {
      console.warn('⚠️ Error starting continuous monitoring:', error);
    }
  }

  stopContinuousMonitoring() {
    try {
      if (!this.nativeTracer) {
        return;
      }
      this.nativeTracer.stopContinuousMonitoring();
      console.log('📊 Stopped continuous monitoring');
    } catch (error) {
      console.warn('⚠️ Error stopping continuous monitoring:', error);
    }
  }

  // Utility method to get comprehensive system stats
  getSystemStats() {
    const systemMemoryBytes = this.getCurrentMemoryUsage();
    const processMemoryBytes = this.getProcessMemoryUsage();
    
    return {
      systemCpu: this.getCurrentCpuUsage(),
      processCpu: this.getProcessCpuUsage(),
      systemMemory: isNaN(systemMemoryBytes) ? NaN : systemMemoryBytes / (1024 * 1024), // Convert bytes to MB
      processMemory: isNaN(processMemoryBytes) ? NaN : processMemoryBytes / (1024 * 1024), // Convert bytes to MB
      timestamp: Date.now()
    };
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

  // Individual enhanced metric methods for granular access
  getEnhancedCpuMetrics() {
    try {
      if (!this.nativeTracer?.getEnhancedCpuMetrics) {
        return { valid: false };
      }
      return this.nativeTracer.getEnhancedCpuMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced CPU metrics:', error);
      return { valid: false };
    }
  }

  getEnhancedBatteryMetrics() {
    try {
      if (!this.nativeTracer?.getEnhancedBatteryMetrics) {
        return { valid: false };
      }
      return this.nativeTracer.getEnhancedBatteryMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced battery metrics:', error);
      return { valid: false };
    }
  }

  getEnhancedProcessMetrics() {
    try {
      if (!this.nativeTracer?.getEnhancedProcessMetrics) {
        return { valid: false };
      }
      return this.nativeTracer.getEnhancedProcessMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced process metrics:', error);
      return { valid: false };
    }
  }

  getEnhancedThermalMetrics() {
    try {
      if (!this.nativeTracer?.getEnhancedThermalMetrics) {
        return { valid: false };
      }
      return this.nativeTracer.getEnhancedThermalMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced thermal metrics:', error);
      return { valid: false };
    }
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
          usage: cpuMetrics.valid ? cpuMetrics.overallUsage : null,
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
        cpu: { usage: null, processUsage: null, cores: null, frequency: null, userTicks: null, systemTicks: null, idleTicks: null },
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
      isInitialized: this.isInitialized,
      isTracing: this.isTracing(),
      nativeAvailable: !!this.nativeTracer,
      bindingsInstalled: this.bindingsInstalled,
      jsiBindingsAvailable: !!global.PerfettoLLMTracer,
      nativeModuleAvailable: !!PerfettoLLMModule,
      // Academic status
      academicSessionActive: !!this.academicSession,
      currentInferenceActive: !!this.currentInference,
      totalTokensTracked: this.tokenCount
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

  // Get academic session data for analysis
  getAcademicSessionData() {
    return {
      session: this.academicSession,
      currentInference: this.currentInference,
      phaseMetrics: this.phaseMetrics,
      tokenCount: this.tokenCount
    };
  }

  // Export academic data for analysis
  exportAcademicData() {
    const data = {
      sessionId: this.academicSession?.startTime || Date.now(),
      session: this.academicSession,
      exportTime: Date.now(),
      systemInfo: {
        platform: 'android',
        framework: 'react-native',
        llm: 'llama.rn'
      }
    };
    
    console.log('📊 Academic data export:', JSON.stringify(data, null, 2));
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

  // Reset academic session (for new experiments)
  resetAcademicSession() {
    // Clean up any pending operations first
    this.cleanupPendingTasks();
    
    this.academicSession = null;
    this.currentInference = null;
    this.tokenCount = 0;
    this.phaseMetrics = {
      prefill: { tokens: 0, startTime: null, endTime: null },
      decode: { tokens: 0, startTime: null, endTime: null }
    };
    console.log('🧹 Academic session reset and cleaned up');
  }
}

// Export singleton instance
export default new PerfettoLLMTracer();