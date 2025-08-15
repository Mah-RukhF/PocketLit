// PerfettoNativeInterface - Unified interface for all Perfetto native operations
// Consolidates JSI binding installation and native method calls

import { NativeModules } from 'react-native';
import EventBus from './EventBus';
import { EventTypes } from '../types/events';

const { PerfettoLLMModule } = NativeModules;

class PerfettoNativeInterface {
  constructor() {
    this.isInitialized = false;
    this.bindingsInstalled = false;
    this.nativeTracer = null;
    this.llmModule = PerfettoLLMModule;
    
    // Initialization state
    this.initializationPromise = null;
    this.initializationAttempts = 0;
    this.maxInitializationAttempts = 3;
    
    console.log('🔧 PerfettoNativeInterface created');
  }

  /**
   * Initialize the native interface - single entry point for all JSI setup
   */
  async initialize() {
    // Return existing promise if initialization is already in progress
    if (this.initializationPromise) {
      console.log('⏳ PerfettoNativeInterface: Initialization already in progress');
      return this.initializationPromise;
    }

    // Return immediately if already initialized
    if (this.isInitialized) {
      console.log('✅ PerfettoNativeInterface: Already initialized');
      return true;
    }

    console.log('🔧 PerfettoNativeInterface: Starting initialization...');

    // Create initialization promise
    this.initializationPromise = this._performInitialization();
    
    try {
      const result = await this.initializationPromise;
      this.initializationPromise = null; // Clear promise on completion
      return result;
    } catch (error) {
      this.initializationPromise = null; // Clear promise on error
      throw error;
    }
  }

  /**
   * Internal initialization logic
   */
  async _performInitialization() {
    if (!this.llmModule) {
      const error = 'PerfettoLLMModule not found - native module not available';
      console.error('❌', error);
      
      EventBus.publish(EventTypes.NATIVE_ERROR, {
        source: 'PerfettoNativeInterface',
        error,
        timestamp: Date.now(),
        operation: 'initialization'
      });
      
      throw new Error(error);
    }

    try {
      this.initializationAttempts++;
      console.log(`🔧 Initialization attempt ${this.initializationAttempts}/${this.maxInitializationAttempts}`);

      // Step 1: Install JSI bindings with crash protection
      if (!this.bindingsInstalled) {
        console.log('📦 Installing JSI bindings...');
        try {
          await this.llmModule.installBindingsManually();
          this.bindingsInstalled = true;
          console.log('✅ JSI bindings installed successfully');
          
          // Brief delay to allow native initialization
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (bindingError) {
          console.error('❌ JSI binding installation failed:', bindingError);
          throw new Error(`JSI binding installation failed: ${bindingError.message}`);
        }
      }

      // Step 2: Access JSI global object with safety checks
      if (!this.nativeTracer) {
        console.log('🔗 Accessing JSI global object...');
        
        try {
          this.nativeTracer = global.PerfettoLLMTracer;
          
          if (!this.nativeTracer) {
            throw new Error('PerfettoLLMTracer JSI object not found after installation');
          }
          
          // Verify the object is actually functional
          if (typeof this.nativeTracer !== 'object') {
            throw new Error('PerfettoLLMTracer is not a valid object');
          }
          
          console.log('✅ JSI global object accessed and validated');
          
        } catch (objectError) {
          console.error('❌ JSI global object access failed:', objectError);
          throw new Error(`JSI global object access failed: ${objectError.message}`);
        }
      }

      // Step 3: Test native functionality
      console.log('🧪 Testing native functionality...');
      const testResult = this.testPerfettoAvailability();
      
      if (!testResult || !testResult.available) {
        throw new Error('Perfetto functionality test failed: ' + (testResult?.status || 'unknown'));
      }

      // Step 4: Initialize native tracer
      console.log('🎯 Initializing native tracer...');
      const tracerInitialized = this.nativeTracer.initialize();
      
      if (!tracerInitialized) {
        throw new Error('Native tracer initialization failed');
      }

      // Step 5: Test DVFS data collection during initialization (Ticket-002)
      console.log('🧪 Testing DVFS data collection during initialization...');
      try {
        await this.testDVFSDataCollection();
        console.log('✅ DVFS data collection validated during initialization');
      } catch (dvfsError) {
        console.error('❌ DVFS validation failed during initialization:', dvfsError);
        throw new Error(`DVFS capability required but unavailable: ${dvfsError.message}`);
      }

      this.isInitialized = true;
      console.log('✅ PerfettoNativeInterface initialized successfully with DVFS support');

      // Publish initialization success event
      EventBus.publish(EventTypes.NATIVE_INITIALIZED, {
        source: 'PerfettoNativeInterface',
        timestamp: Date.now(),
        attempts: this.initializationAttempts,
        bindingsInstalled: this.bindingsInstalled,
        dvfsCapable: true
      });

      return true;

    } catch (error) {
      console.error(`❌ PerfettoNativeInterface initialization failed (attempt ${this.initializationAttempts}):`, error);

      // Publish error event
      EventBus.publish(EventTypes.NATIVE_ERROR, {
        source: 'PerfettoNativeInterface',
        error: error.message,
        timestamp: Date.now(),
        operation: 'initialization',
        attempt: this.initializationAttempts
      });

      // Retry if we haven't exceeded max attempts
      if (this.initializationAttempts < this.maxInitializationAttempts) {
        console.log(`🔄 Retrying initialization in 1 second...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return this._performInitialization();
      }

      // Max attempts exceeded
      throw error;
    }
  }

  /**
   * Test Perfetto availability
   */
  testPerfettoAvailability() {
    try {
      if (!this.nativeTracer) {
        return { available: false, status: 'native_tracer_not_available' };
      }

      const result = this.nativeTracer.testPerfettoAvailability();
      console.log('🧪 Perfetto availability test result:', result);
      return result;
    } catch (error) {
      console.warn('⚠️ Error testing Perfetto availability:', error);
      return { available: false, status: 'test_error', error: error.message };
    }
  }

  // ===============================
  // TRACING OPERATIONS
  // ===============================

  /**
   * Start Perfetto trace with categories
   */
  async startTrace(categories = ['llm']) {
    if (!this.isInitialized) {
      console.warn('⚠️ PerfettoNativeInterface: Not initialized, cannot start trace');
      return false;
    }

    try {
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

  /**
   * Stop Perfetto trace
   */
  async stopTrace() {
    if (!this.nativeTracer) {
      console.warn('⚠️ Native tracer not available');
      return false;
    }

    try {
      const success = this.nativeTracer.stopTrace();
      
      if (success) {
        console.log('✅ Perfetto trace stopped successfully');
      } else {
        console.error('❌ Failed to stop Perfetto trace');
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error stopping Perfetto trace:', error);
      return false;
    }
  }

  /**
   * Check if tracing is active
   */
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

  // ===============================
  // INFERENCE TRACING
  // ===============================

  traceInferenceStart(modelName, contextLength) {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.traceInferenceStart(modelName, contextLength);
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing inference start:', error);
      return false;
    }
  }

  traceInferenceEnd() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.traceInferenceEnd();
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing inference end:', error);
      return false;
    }
  }

  tracePrefillStart(tokenCount) {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.tracePrefillStart(tokenCount);
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing prefill start:', error);
      return false;
    }
  }

  tracePrefillEnd() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.tracePrefillEnd();
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing prefill end:', error);
      return false;
    }
  }

  traceDecodeStart() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.traceDecodeStart();
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing decode start:', error);
      return false;
    }
  }

  traceDecodeEnd() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.traceDecodeEnd();
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing decode end:', error);
      return false;
    }
  }

  traceTokenGenerated(token, tokenId) {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.traceTokenGenerated(token, tokenId);
      return true;
    } catch (error) {
      console.warn('⚠️ Error tracing token generation:', error);
      return false;
    }
  }

  // ===============================
  // DVFS DATA COLLECTION (Ticket-002)
  // ===============================

  /**
   * Validate DVFS capability - fail fast if DVFS data unavailable
   * @throws {Error} If DVFS functionality is not available
   */
  validateDVFSCapability() {
    if (!this.nativeTracer) {
      throw new Error('Native tracer not available - DVFS data collection impossible');
    }
    
    if (typeof this.nativeTracer.validateDVFSCapability !== 'function') {
      throw new Error('DVFS capability validation method not available in native interface');
    }
    
    try {
      const isValid = this.nativeTracer.validateDVFSCapability();
      if (!isValid) {
        throw new Error('DVFS capability validation failed - device does not support DVFS data collection');
      }
      console.log('✅ DVFS capability validated successfully');
      return true;
    } catch (error) {
      console.error('❌ DVFS capability validation failed:', error);
      throw new Error(`DVFS validation error: ${error.message}`);
    }
  }

  /**
   * Get comprehensive DVFS metrics from native interface
   * @returns {Object} Structured DVFS data with frequencies and core information
   * @throws {Error} If DVFS data collection fails
   */
  getDVFSMetrics() {
    // Validate DVFS capability first - fail fast approach
    this.validateDVFSCapability();
    
    try {
      const dvfsData = this.nativeTracer.getDVFSMetrics();
      
      // Strict validation for DVFS data structure
      if (!dvfsData || typeof dvfsData !== 'object') {
        throw new Error('Invalid DVFS data structure received from native interface');
      }
      
      // Required fields validation with zero tolerance - Updated for JSI camelCase mapping
      const requiredFields = ['coreCount', 'frequencies', 'coresOnline', 'valid', 'timestamp'];
      for (const field of requiredFields) {
        if (!(field in dvfsData)) {
          throw new Error(`Missing required DVFS field: ${field}`);
        }
      }
      
      // Validate data completeness
      if (!dvfsData.valid) {
        throw new Error(`DVFS data invalid: ${dvfsData.errorMessage || 'Unknown error'}`);
      }
      
      if (!Array.isArray(dvfsData.frequencies) || dvfsData.frequencies.length === 0) {
        throw new Error('Invalid or empty frequency data in DVFS metrics');
      }
      
      if (dvfsData.coreCount <= 0) {
        throw new Error('Invalid core count in DVFS metrics');
      }
      
      console.log('✅ DVFS metrics collected successfully:', {
        coreCount: dvfsData.coreCount,
        activeFrequencies: dvfsData.frequencies.length,
        avgFrequency: dvfsData.avgFrequencyKhz,
        activeCores: dvfsData.activeCores,
        timestamp: dvfsData.timestamp
      });
      
      return dvfsData;
    } catch (error) {
      console.error('❌ Error getting DVFS metrics:', error);
      throw error;
    }
  }

  /**
   * Get CPU core count for device capability detection
   * @returns {number} Number of CPU cores
   * @throws {Error} If core count detection fails
   */
  getCpuCoreCount() {
    if (!this.nativeTracer) {
      throw new Error('Native tracer not available - CPU core count detection impossible');
    }
    
    if (typeof this.nativeTracer.getCpuCoreCount !== 'function') {
      throw new Error('CPU core count method not available in native interface');
    }
    
    try {
      const coreCount = this.nativeTracer.getCpuCoreCount();
      
      if (typeof coreCount !== 'number' || coreCount <= 0) {
        throw new Error(`Invalid CPU core count: ${coreCount}`);
      }
      
      console.log(`✅ CPU core count detected: ${coreCount}`);
      return coreCount;
    } catch (error) {
      console.error('❌ Error getting CPU core count:', error);
      throw error;
    }
  }

  /**
   * Convert DVFS metrics to approximate CPU percentage for backward compatibility
   * Uses frequency scaling analysis to estimate CPU usage
   * @param {Object} dvfsData DVFS metrics from getDVFSMetrics()
   * @returns {number} Approximate CPU usage percentage
   */
  _convertDVFSToApproximateCpuPercentage(dvfsData) {
    if (!dvfsData || !dvfsData.valid) {
      return NaN;
    }
    
    try {
      // Use frequency scaling to approximate CPU load
      // Higher frequencies typically indicate higher CPU usage
      const avgFreq = dvfsData.avgFrequencyKhz;
      const activeCores = dvfsData.activeCores || dvfsData.coreCount;
      
      // Simple heuristic: normalize frequency and scale by active cores
      // This is an approximation - actual CPU percentage would require load data
      const maxExpectedFreq = 2500000; // 2.5 GHz baseline
      const freqRatio = Math.min(avgFreq / maxExpectedFreq, 1.0);
      const coreUtilization = activeCores / dvfsData.coreCount;
      
      // Combine frequency scaling and core utilization
      const approximateCpuPercent = (freqRatio * coreUtilization) * 100;
      
      return Math.round(approximateCpuPercent * 100) / 100; // Round to 2 decimal places
    } catch (error) {
      console.warn('⚠️ Error converting DVFS to CPU percentage:', error);
      return NaN;
    }
  }

  /**
   * Get process CPU usage - UPDATED to use DVFS data (Ticket-002)
   * Maintains backward compatibility by returning CPU percentage
   */
  getProcessCpuUsage() {
    try {
      // Use new DVFS-based approach
      const dvfsData = this.getDVFSMetrics();
      const approximateCpu = this._convertDVFSToApproximateCpuPercentage(dvfsData);
      
      console.log('🔄 CPU usage derived from DVFS data:', {
        avgFrequency: dvfsData.avgFrequencyKhz,
        activeCores: dvfsData.activeCores,
        approximateCpu: approximateCpu
      });
      
      return approximateCpu;
    } catch (dvfsError) {
      // Fail fast approach - log error and return NaN
      console.error('❌ DVFS-based CPU usage failed:', dvfsError.message);
      
      // Don't fallback to old method - enforce DVFS requirement
      console.warn('⚠️ DVFS data required for CPU usage - returning NaN');
      return NaN;
    }
  }

  // ===============================
  // LEGACY SYSTEM METRICS
  // ===============================

  getCurrentMemoryUsage() {
    if (!this.nativeTracer) return NaN;
    try {
      const memoryUsage = this.nativeTracer.getCurrentMemoryUsage();
      return (memoryUsage !== undefined && memoryUsage !== null) ? memoryUsage : NaN;
    } catch (error) {
      console.warn('⚠️ Error getting memory usage:', error);
      return NaN;
    }
  }

  getProcessMemoryUsage() {
    if (!this.nativeTracer) return NaN;
    try {
      const processMemory = this.nativeTracer.getProcessMemoryUsage();
      return (processMemory !== undefined && processMemory !== null) ? processMemory : NaN;
    } catch (error) {
      console.warn('⚠️ Error getting process memory usage:', error);
      return NaN;
    }
  }

  // ===============================
  // ENHANCED METRICS
  // ===============================

  getEnhancedCpuMetrics() {
    if (!this.nativeTracer?.getEnhancedCpuMetrics) {
      return { valid: false, reason: 'method_not_available' };
    }
    try {
      return this.nativeTracer.getEnhancedCpuMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced CPU metrics:', error);
      return { valid: false, error: error.message };
    }
  }

  getEnhancedBatteryMetrics() {
    if (!this.nativeTracer?.getEnhancedBatteryMetrics) {
      return { valid: false, reason: 'method_not_available' };
    }
    try {
      return this.nativeTracer.getEnhancedBatteryMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced battery metrics:', error);
      return { valid: false, error: error.message };
    }
  }

  getEnhancedProcessMetrics() {
    if (!this.nativeTracer?.getEnhancedProcessMetrics) {
      return { valid: false, reason: 'method_not_available' };
    }
    try {
      return this.nativeTracer.getEnhancedProcessMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced process metrics:', error);
      return { valid: false, error: error.message };
    }
  }

  getEnhancedThermalMetrics() {
    if (!this.nativeTracer?.getEnhancedThermalMetrics) {
      return { valid: false, reason: 'method_not_available' };
    }
    try {
      return this.nativeTracer.getEnhancedThermalMetrics();
    } catch (error) {
      console.warn('⚠️ Error getting enhanced thermal metrics:', error);
      return { valid: false, error: error.message };
    }
  }

  // ===============================
  // ACADEMIC SESSION OPERATIONS
  // ===============================

  startAcademicDVFSSession(sessionId) {
    if (!this.nativeTracer) {
      return { success: false, error: 'native_tracer_not_available' };
    }
    try {
      return this.nativeTracer.startAcademicDVFSSession(sessionId);
    } catch (error) {
      console.warn('⚠️ Error starting academic DVFS session:', error);
      return { success: false, error: error.message };
    }
  }

  stopAcademicDVFSSession() {
    if (!this.nativeTracer) {
      return { success: false, error: 'native_tracer_not_available' };
    }
    try {
      return this.nativeTracer.stopAcademicDVFSSession();
    } catch (error) {
      console.warn('⚠️ Error stopping academic DVFS session:', error);
      return { success: false, error: error.message };
    }
  }

  exportAcademicDVFSData() {
    if (!this.nativeTracer) {
      throw new Error('Native tracer not available');
    }
    try {
      return this.nativeTracer.exportAcademicDVFSData();
    } catch (error) {
      console.error('❌ Error exporting academic DVFS data:', error);
      throw error;
    }
  }

  markInferencePhaseForDVFS(phase, modelName, tokenCount, timestamp) {
    if (!this.nativeTracer) return false;
    try {
      return this.nativeTracer.markInferencePhaseForDVFS(phase, modelName, tokenCount, timestamp);
    } catch (error) {
      console.warn('⚠️ Error marking inference phase for DVFS:', error);
      return false;
    }
  }

  markMemoryEvent(eventType, modelName, additionalData) {
    if (!this.nativeTracer?.markMemoryEvent) return false;
    try {
      this.nativeTracer.markMemoryEvent(eventType, modelName, additionalData);
      return true;
    } catch (error) {
      console.warn('⚠️ Error marking memory event:', error);
      return false;
    }
  }

  recordInferenceData(inferenceData) {
    if (!this.nativeTracer?.recordInferenceData) {
      return Promise.resolve(false);
    }
    try {
      return this.nativeTracer.recordInferenceData(inferenceData);
    } catch (error) {
      console.warn('⚠️ Error recording inference data:', error);
      return Promise.resolve(false);
    }
  }

  // ===============================
  // CPU BASELINE MANAGEMENT
  // ===============================

  warmupCpuBaselines() {
    if (!this.nativeTracer) return false;
    try {
      // Only warm up process CPU baselines - system CPU collection removed
      const success = this.nativeTracer.warmupCpuBaselines();
      if (success) {
        console.log('🔥 Process CPU baselines warmed up successfully');
      } else {
        console.warn('⚠️ Process CPU baseline warmup failed');
      }
      return success;
    } catch (error) {
      console.warn('⚠️ Error warming up CPU baselines:', error);
      return false;
    }
  }

  setGlobalCpuBaseline(baselineValue) {
    if (!this.nativeTracer) {
      console.warn('⚠️ PerfettoNativeInterface: Native tracer not available for setGlobalCpuBaseline');
      return false;
    }
    try {
      if (typeof this.nativeTracer.setGlobalCpuBaseline === 'function') {
        const success = this.nativeTracer.setGlobalCpuBaseline(baselineValue);
        if (success) {
          console.log(`✅ Global CPU baseline set to: ${baselineValue.toFixed(2)}%`);
        } else {
          console.warn(`⚠️ Failed to set global CPU baseline: ${baselineValue}`);
        }
        return success;
      } else {
        console.warn('⚠️ setGlobalCpuBaseline method not available in native tracer');
        return false;
      }
    } catch (error) {
      console.error('❌ Error setting global CPU baseline:', error);
      return false;
    }
  }

  // ===============================
  // MONITORING CONTROL
  // ===============================

  startContinuousMonitoring() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.startContinuousMonitoring();
      console.log('📊 Started continuous monitoring');
      return true;
    } catch (error) {
      console.warn('⚠️ Error starting continuous monitoring:', error);
      return false;
    }
  }

  stopContinuousMonitoring() {
    if (!this.nativeTracer) return false;
    try {
      this.nativeTracer.stopContinuousMonitoring();
      console.log('📊 Stopped continuous monitoring');
      return true;
    } catch (error) {
      console.warn('⚠️ Error stopping continuous monitoring:', error);
      return false;
    }
  }

  // ===============================
  // DVFS STARTUP VALIDATION
  // ===============================

  /**
   * Test DVFS data collection during app startup
   * Should be called during app initialization to ensure DVFS availability
   * @returns {Promise<boolean>} True if DVFS collection works, throws otherwise
   */
  async testDVFSDataCollection() {
    console.log('🧪 Testing DVFS data collection during startup...');
    
    try {
      // Test 1: Validate DVFS capability
      this.validateDVFSCapability();
      console.log('✅ DVFS capability test passed');
      
      // Test 2: Get core count
      const coreCount = this.getCpuCoreCount();
      if (coreCount <= 0) {
        throw new Error(`Invalid core count detected: ${coreCount}`);
      }
      console.log(`✅ Core count test passed: ${coreCount} cores`);
      
      // Test 3: Get DVFS metrics
      const dvfsData = this.getDVFSMetrics();
      console.log('✅ DVFS metrics test passed:', {
        coreCount: dvfsData.coreCount,
        frequencyCount: dvfsData.frequencies?.length,
        avgFreq: dvfsData.avgFrequencyKhz,
        valid: dvfsData.valid
      });
      
      // Test 4: CPU percentage conversion
      const cpuPercent = this._convertDVFSToApproximateCpuPercentage(dvfsData);
      if (isNaN(cpuPercent)) {
        throw new Error('Failed to convert DVFS data to CPU percentage');
      }
      console.log(`✅ DVFS to CPU conversion test passed: ${cpuPercent}%`);
      
      console.log('🎉 All DVFS startup tests passed successfully');
      return true;
      
    } catch (error) {
      console.error('❌ DVFS startup test failed:', error);
      throw new Error(`DVFS startup validation failed: ${error.message}`);
    }
  }

  // ===============================
  // STATUS AND DEBUGGING
  // ===============================

  /**
   * Get interface status - UPDATED with DVFS capability info (Ticket-002)
   */
  getStatus() {
    const baseStatus = {
      isInitialized: this.isInitialized,
      bindingsInstalled: this.bindingsInstalled,
      nativeTracerAvailable: !!this.nativeTracer,
      llmModuleAvailable: !!this.llmModule,
      jsiGlobalAvailable: !!global.PerfettoLLMTracer,
      initializationAttempts: this.initializationAttempts,
      isTracing: this.isTracing(),
      perfettoAvailability: this.nativeTracer ? this.testPerfettoAvailability() : null
    };
    
    // Add DVFS capability status
    let dvfsStatus = {
      dvfsCapable: false,
      dvfsError: null,
      coreCount: null,
      lastDVFSTest: null
    };
    
    if (this.nativeTracer) {
      try {
        this.validateDVFSCapability();
        const coreCount = this.getCpuCoreCount();
        const dvfsData = this.getDVFSMetrics();
        
        dvfsStatus = {
          dvfsCapable: true,
          dvfsError: null,
          coreCount: coreCount,
          lastDVFSTest: {
            timestamp: Date.now(),
            avgFrequency: dvfsData.avgFrequencyKhz,
            activeCores: dvfsData.activeCores,
            valid: dvfsData.valid
          }
        };
      } catch (error) {
        dvfsStatus = {
          dvfsCapable: false,
          dvfsError: error.message,
          coreCount: null,
          lastDVFSTest: null
        };
      }
    }
    
    return {
      ...baseStatus,
      ...dvfsStatus
    };
  }

  /**
   * Reset interface state (for testing/debugging)
   */
  reset() {
    console.log('🔄 Resetting PerfettoNativeInterface...');
    
    this.isInitialized = false;
    this.bindingsInstalled = false;
    this.nativeTracer = null;
    this.initializationPromise = null;
    this.initializationAttempts = 0;
    
    console.log('✅ PerfettoNativeInterface reset complete');
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 PerfettoNativeInterface: Destroying...');
    
    // Stop any active tracing
    if (this.isTracing()) {
      this.stopTrace();
    }
    
    // Stop continuous monitoring
    this.stopContinuousMonitoring();
    
    // Reset state
    this.reset();
    
    console.log('✅ PerfettoNativeInterface destroyed');
  }
}

// Export singleton instance
const perfettoNativeInterface = new PerfettoNativeInterface();
export default perfettoNativeInterface;