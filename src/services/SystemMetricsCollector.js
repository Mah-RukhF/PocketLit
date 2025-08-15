// SystemMetricsCollector - Dedicated service for system metrics collection
// Extracted from PerfettoLLMTracer to isolate responsibilities

import EventBus from './EventBus';
import { EventTypes } from '../types/events';
import CPUBaselineManager from './CPUBaselineManager';

class SystemMetricsCollector {
  constructor() {
    this.isInitialized = false;
    this.nativeInterface = null; // Will be set by PerfettoNativeInterface
    this.metricsHistory = [];
    this.maxHistorySize = 1000;
    
    // Collection state
    this.isCollecting = false;
    this.collectionInterval = null;
    this.collectionFrequency = 1000; // 1 second default
    
    // Warning flags
    this.baselineWarningShown = false;
    
    console.log('📊 SystemMetricsCollector initialized');
  }

  /**
   * Initialize with native interface
   * @param {object} nativeInterface - Native interface for metrics collection
   */
  async initialize(nativeInterface) {
    this.nativeInterface = nativeInterface;
    this.isInitialized = !!nativeInterface;
    
    console.log('📊 SystemMetricsCollector initializing with native interface:', this.isInitialized);
    
    if (this.isInitialized) {
      // Wait briefly for CPU baselines to be established
      console.log('⏳ SystemMetricsCollector: Waiting for CPU baselines...');
      const baselinesReady = await this._waitForBaselines(5000); // Wait up to 5 seconds
      
      if (baselinesReady && CPUBaselineManager.isReady()) {
        console.log('✅ SystemMetricsCollector initialized - global CPU baselines are ready');
      } else {
        console.warn('⚠️ SystemMetricsCollector initialized but global CPU baselines not ready');
        console.warn('⚠️ Metrics collection will proceed but CPU values may be unreliable');
      }
    }
    
    console.log('📊 SystemMetricsCollector initialization complete:', this.isInitialized);
    return this.isInitialized;
  }

  /**
   * Wait for CPU baselines to be established with JSI timing awareness
   * @private
   */
  async _waitForBaselines(maxWaitTime = 8000) {
    const startTime = Date.now();
    const checkInterval = 300; // Check every 300ms (less aggressive)
    
    console.log('⏳ SystemMetricsCollector: Waiting for CPU baselines (JSI-aware)...');
    
    // Listen for JSI ready signal to know when it's safe to expect baselines
    let jsiReady = false;
    const eventListener = EventBus.subscribe(EventTypes.NATIVE_INITIALIZED, (data) => {
      if (data.source === 'App_JSIReady') {
        console.log('📡 SystemMetricsCollector: JSI ready signal received');
        jsiReady = true;
      }
    });
    
    try {
      while (Date.now() - startTime < maxWaitTime) {
        if (CPUBaselineManager.isReady()) {
          console.log('✅ SystemMetricsCollector: CPU baselines became ready');
          return true;
        }
        
        // If JSI isn't ready yet, don't expect baselines to be ready
        if (!jsiReady && Date.now() - startTime < 3000) {
          console.log('⏳ SystemMetricsCollector: Waiting for JSI ready signal...');
        }
        
        await new Promise(resolve => setTimeout(resolve, checkInterval));
      }
    } finally {
      // Clean up event listener
      if (eventListener) {
        eventListener();
      }
    }
    
    console.warn('⚠️ SystemMetricsCollector: Timeout waiting for CPU baselines');
    return false;
  }




  /**
   * Start continuous metrics collection
   * @param {number} frequency - Collection frequency in milliseconds
   */
  startContinuousCollection(frequency = 1000) {
    if (this.isCollecting) {
      console.warn('⚠️ SystemMetricsCollector: Already collecting metrics');
      return;
    }

    if (!this.isInitialized || !this.nativeInterface) {
      console.warn('⚠️ SystemMetricsCollector: Not initialized with native interface');
      return;
    }

    this.collectionFrequency = frequency;
    this.isCollecting = true;
    
    console.log(`📊 Starting continuous metrics collection (${frequency}ms interval)`);
    
    this.collectionInterval = setInterval(() => {
      this.collectAndPublishMetrics();
    }, frequency);
  }

  /**
   * Stop continuous metrics collection
   */
  stopContinuousCollection() {
    if (!this.isCollecting) {
      console.log('📊 SystemMetricsCollector: Already stopped');
      return;
    }

    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
    }

    this.isCollecting = false;
    console.log('🛑 SystemMetricsCollector: Stopped continuous metrics collection');
    
    // Publish final metrics collection stopped event
    EventBus.publish(EventTypes.METRICS_COLLECTED, {
      timestamp: Date.now(),
      metrics: null,
      source: 'SystemMetricsCollector',
      status: 'collection_stopped'
    });
  }

  /**
   * Collect current system metrics with retry logic and validation
   * @returns {object} Current system metrics
   */
  collectSystemMetrics() {
    if (!this.isInitialized || !this.nativeInterface) {
      console.warn('⚠️ SystemMetricsCollector: Cannot collect metrics - not initialized');
      return this.getEmptyMetrics();
    }

    // Check if global baseline manager is ready
    if (!CPUBaselineManager.isReady()) {
      if (!this.baselineWarningShown) {
        console.warn('⚠️ SystemMetricsCollector: Global CPU baselines not ready - metrics may be unreliable');
        this.baselineWarningShown = true;
      }
    }

    return this.collectSystemMetricsWithRetry(3); // 3 attempts
  }

  /**
   * Collect system metrics with retry logic - ENHANCED with DVFS data (Ticket-004)
   * @param {number} maxAttempts - Maximum number of retry attempts
   * @returns {object} Current system metrics with DVFS data
   */
  collectSystemMetricsWithRetry(maxAttempts = 3) {
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const timestamp = Date.now();
        
        // Collect basic metrics with validation (REMOVED: System CPU collection due to app permissions)
        const processCpu = this.nativeInterface.getProcessCpuUsage?.() || NaN;
        const systemMemoryBytes = this.nativeInterface.getCurrentMemoryUsage?.() || NaN;
        const processMemoryBytes = this.nativeInterface.getProcessMemoryUsage?.() || NaN;
        
        // ENHANCED: Collect DVFS metrics with strict validation (Ticket-004)
        let dvfsMetrics = null;
        let dvfsValid = false;
        try {
          dvfsMetrics = this.nativeInterface.getDVFSMetrics();
          dvfsValid = this.validateDVFSValues(dvfsMetrics, attempt, timestamp);
        } catch (dvfsError) {
          this.logDVFSValidationFailure(dvfsError, attempt, timestamp);
          console.error(`❌ DVFS collection failed on attempt ${attempt}:`, dvfsError.message);
          
          // FAIL-FAST: If DVFS becomes unavailable during runtime, fail the entire collection
          if (dvfsError.message.includes('DVFS data collection impossible') || 
              dvfsError.message.includes('device does not support DVFS')) {
            throw new Error(`DVFS capability lost during runtime: ${dvfsError.message}`);
          }
        }
        
        // ENHANCED VALIDATION: Check for null/invalid CPU values with detailed logging
        const processCpuValid = this.validateSingleCpuValue(processCpu, 'process');
        const memoryValuesValid = this.validateMemoryValues(systemMemoryBytes, processMemoryBytes);
        
        // DETAILED ERROR LOGGING: Log specific validation failures
        if (!processCpuValid) {
          this.logCpuValidationFailure('process', processCpu, attempt, timestamp);
        }
        
        // Enhanced metrics structure with DVFS data and backward compatibility (Ticket-004)
        const metrics = {
          timestamp,
          // BACKWARD COMPATIBILITY: Maintain original CPU percentage for existing consumers
          processCpu: processCpuValid ? processCpu : 
                     (dvfsValid ? this.convertDVFSToCpuPercent(dvfsMetrics) : NaN),
          systemMemory: memoryValuesValid && !isNaN(systemMemoryBytes) ? systemMemoryBytes / (1024 * 1024) : NaN,
          processMemory: memoryValuesValid && !isNaN(processMemoryBytes) ? processMemoryBytes / (1024 * 1024) : NaN,
          
          // NEW: Rich DVFS data for academic research (Ticket-004)
          dvfs: dvfsValid ? {
            coreCount: dvfsMetrics.coreCount,
            frequenciesKhz: dvfsMetrics.frequencies,
            avgFrequencyKhz: dvfsMetrics.avgFrequencyKhz,
            activeCores: dvfsMetrics.activeCores,
            coresOnline: dvfsMetrics.coresOnline,
            timestamp: dvfsMetrics.timestamp,
            valid: dvfsMetrics.valid,
            // Additional computed metrics for research
            frequencyVariance: this._calculateFrequencyVariance(dvfsMetrics.frequencies),
            coreUtilization: dvfsMetrics.activeCores / dvfsMetrics.coreCount,
            scalingActivity: this._analyzeScalingActivity(dvfsMetrics)
          } : null,
          
          valid: processCpuValid || memoryValuesValid || dvfsValid,
          attempt: attempt,
          retried: attempt > 1,
          
          // DEBUG INFO: Include raw values for debugging
          debug: {
            rawProcessCpu: processCpu,
            processCpuValid,
            dvfsValid,
            dvfsError: dvfsValid ? null : 'DVFS collection failed',
            validationTimestamp: timestamp
          }
        };

        // If we got valid metrics (including DVFS), return immediately
        if (processCpuValid || memoryValuesValid || dvfsValid) {
          if (attempt > 1) {
            console.log(`✅ SystemMetricsCollector: Metrics validated after ${attempt} attempts`);
          }
          
          // Add to history
          this.addToHistory(metrics);
          return metrics;
        }
        
        // If values are invalid but this isn't the last attempt, retry
        if (attempt < maxAttempts) {
          console.warn(`⚠️ SystemMetricsCollector: Invalid values on attempt ${attempt}, retrying... (processCpu: ${processCpu}, dvfs: ${dvfsValid ? 'valid' : 'invalid'})`);
          
          // Small delay before retry to allow CPU baseline to stabilize
          if (attempt === 1) {
            // On first retry, try warming up CPU baselines
            try {
              if (this.nativeInterface.warmupCpuBaselines?.()) {
                console.log('🔥 CPU baselines warmed up during retry');
              }
            } catch (warmupError) {
              console.warn('⚠️ CPU baseline warmup failed during retry:', warmupError);
            }
          }
          
          // Small synchronous delay (busy wait for very short time)
          const start = Date.now();
          while (Date.now() - start < (10 * attempt)) {
            // Busy wait for a few milliseconds
          }
          continue;
        }
        
        // Last attempt - return whatever we have with warning
        console.warn(`❌ SystemMetricsCollector: Failed to get valid metrics after ${maxAttempts} attempts`);
        console.warn(`📊 Final attempt results: CPU=${processCpuValid}, Memory=${memoryValuesValid}, DVFS=${dvfsValid}`);
        
        // Add to history even if invalid for debugging
        this.addToHistory(metrics);
        return metrics;
        
      } catch (error) {
        lastError = error;
        console.warn(`⚠️ SystemMetricsCollector: Error on attempt ${attempt}:`, error);
        
        // If this is the last attempt, return error metrics
        if (attempt === maxAttempts) {
          break;
        }
        
        // Small synchronous delay before retry
        const start = Date.now();
        while (Date.now() - start < (20 * attempt)) {
          // Busy wait
        }
      }
    }
    
    console.error('❌ SystemMetricsCollector: All collection attempts failed:', lastError);
    return this.getEmptyMetrics();
  }

  /**
   * Validate CPU values for null/invalid data
   * @param {number} processCpu - Process CPU percentage  
   * @returns {boolean} True if CPU values are valid
   */
  validateCpuValues(processCpu) {
    const processValid = this.validateSingleCpuValue(processCpu, 'process');
    
    // Process CPU metric should be valid
    return processValid;
  }

  /**
   * Validate DVFS values with strict validation for academic research (Ticket-004)
   * @param {object} dvfsData - DVFS metrics data
   * @param {number} attempt - Current validation attempt
   * @param {number} timestamp - Validation timestamp
   * @returns {boolean} True if DVFS values are valid and complete
   */
  validateDVFSValues(dvfsData, attempt = 1, timestamp = Date.now()) {
    // ZERO TOLERANCE: Null or undefined DVFS data is invalid
    if (!dvfsData || typeof dvfsData !== 'object') {
      this.logDVFSValidationFailure({
        type: 'structure_invalid',
        message: 'DVFS data is null, undefined, or not an object',
        dvfsData: dvfsData
      }, attempt, timestamp);
      return false;
    }

    // STRICT VALIDATION: All required fields must be present
    const requiredFields = ['coreCount', 'frequencies', 'coresOnline', 'valid', 'timestamp'];
    for (const field of requiredFields) {
      if (!(field in dvfsData)) {
        this.logDVFSValidationFailure({
          type: 'missing_field',
          message: `Missing required DVFS field: ${field}`,
          field: field,
          availableFields: Object.keys(dvfsData)
        }, attempt, timestamp);
        return false;
      }
    }

    // VALIDITY FLAG: Native side must mark data as valid
    if (!dvfsData.valid) {
      this.logDVFSValidationFailure({
        type: 'native_invalid',
        message: `Native DVFS data marked as invalid: ${dvfsData.error_message || 'Unknown error'}`,
        errorMessage: dvfsData.error_message
      }, attempt, timestamp);
      return false;
    }

    // CORE COUNT VALIDATION: Must be positive integer
    if (typeof dvfsData.coreCount !== 'number' || dvfsData.coreCount <= 0 || 
        !Number.isInteger(dvfsData.coreCount)) {
      this.logDVFSValidationFailure({
        type: 'invalid_core_count',
        message: `Invalid core count: ${dvfsData.coreCount}`,
        coreCount: dvfsData.coreCount,
        coreCountType: typeof dvfsData.coreCount
      }, attempt, timestamp);
      return false;
    }

    // FREQUENCY DATA VALIDATION: Must be non-empty array of positive numbers
    if (!Array.isArray(dvfsData.frequencies) || dvfsData.frequencies.length === 0) {
      this.logDVFSValidationFailure({
        type: 'invalid_frequencies',
        message: 'Frequencies data must be non-empty array',
        frequenciesType: typeof dvfsData.frequencies,
        frequenciesLength: Array.isArray(dvfsData.frequencies) ? dvfsData.frequencies.length : 'N/A'
      }, attempt, timestamp);
      return false;
    }

    // FREQUENCY VALUES VALIDATION: All frequencies must be positive numbers
    for (let i = 0; i < dvfsData.frequencies.length; i++) {
      const freq = dvfsData.frequencies[i];
      if (typeof freq !== 'number' || freq <= 0 || !isFinite(freq)) {
        this.logDVFSValidationFailure({
          type: 'invalid_frequency_value',
          message: `Invalid frequency value at index ${i}: ${freq}`,
          frequencyIndex: i,
          frequencyValue: freq,
          frequencyType: typeof freq
        }, attempt, timestamp);
        return false;
      }
    }

    // FREQUENCY COUNT VALIDATION: Should match or be related to core count
    if (dvfsData.frequencies.length > dvfsData.coreCount * 2) {
      this.logDVFSValidationFailure({
        type: 'frequency_count_suspicious',
        message: `Frequency count (${dvfsData.frequencies.length}) seems excessive for ${dvfsData.coreCount} cores`,
        frequencyCount: dvfsData.frequencies.length,
        coreCount: dvfsData.coreCount
      }, attempt, timestamp);
      // This is a warning, not a failure - continue validation
    }

    // TIMESTAMP VALIDATION: Must be recent and reasonable
    const now = Date.now();
    if (typeof dvfsData.timestamp !== 'number' || 
        dvfsData.timestamp <= 0 || 
        Math.abs(dvfsData.timestamp - now) > 30000) { // 30 second tolerance
      this.logDVFSValidationFailure({
        type: 'invalid_timestamp',
        message: `DVFS timestamp is invalid or too old: ${dvfsData.timestamp}`,
        dvfsTimestamp: dvfsData.timestamp,
        currentTimestamp: now,
        timeDiff: Math.abs(dvfsData.timestamp - now)
      }, attempt, timestamp);
      return false;
    }

    // SUCCESS: All validations passed
    console.log(`✅ DVFS validation passed on attempt ${attempt}:`, {
      coreCount: dvfsData.coreCount,
      frequencyCount: dvfsData.frequencies.length,
      avgFrequency: dvfsData.avgFrequencyKhz,
      activeCores: dvfsData.activeCores,
      timestamp: dvfsData.timestamp,
      validationTimestamp: timestamp
    });
    
    return true;
  }

  /**
   * Validate a single CPU value with detailed checking
   * @param {any} cpuValue - CPU value to validate
   * @param {string} type - Type of CPU value (only 'process' now)
   * @returns {boolean} True if CPU value is valid
   */
  validateSingleCpuValue(cpuValue, type) {
    // Note: type parameter kept for compatibility but only process CPU is validated now
    // Check for null, undefined, NaN, or invalid range
    const isValid = (typeof cpuValue === 'number' && 
                    !isNaN(cpuValue) && 
                    cpuValue !== null && 
                    cpuValue !== undefined &&
                    cpuValue >= 0 && 
                    cpuValue <= 100);
    
    return isValid;
  }

  /**
   * Log detailed CPU validation failure for debugging
   * @param {string} type - Type of CPU ('system' or 'process')
   * @param {any} value - The invalid CPU value
   * @param {number} attempt - Current attempt number
   * @param {number} timestamp - Collection timestamp
   */
  logCpuValidationFailure(type, value, attempt, timestamp) {
    const failureData = {
      type,
      value,
      valueType: typeof value,
      isNull: value === null,
      isUndefined: value === undefined,
      isNaN: isNaN(value),
      attempt,
      timestamp,
      source: 'SystemMetricsCollector'
    };

    console.warn(`⚠️ CPU VALIDATION FAILURE [${type}]:`, JSON.stringify(failureData, null, 2));

    // Track validation failures for pattern analysis
    if (!this.validationFailures) {
      this.validationFailures = [];
    }
    
    this.validationFailures.push(failureData);
    
    // Keep only last 50 failures to prevent memory leaks
    if (this.validationFailures.length > 50) {
      this.validationFailures = this.validationFailures.slice(-50);
    }

    // Publish validation failure event for real-time monitoring
    try {
      const EventBus = require('./EventBus').default;
      const { EventTypes } = require('../types/events');
      
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'cpu_validation_failure',
        service: 'SystemMetricsCollector',
        data: failureData,
        timestamp: Date.now()
      });
    } catch (eventError) {
      console.warn('⚠️ Could not publish CPU validation failure event:', eventError);
    }
  }

  /**
   * Log DVFS validation failures with detailed information (Ticket-004)
   * @param {object|Error} failureInfo - DVFS failure information or error object
   * @param {number} attempt - Current attempt number
   * @param {number} timestamp - Collection timestamp
   */
  logDVFSValidationFailure(failureInfo, attempt, timestamp) {
    let failureData;
    
    if (failureInfo instanceof Error) {
      failureData = {
        type: 'dvfs_exception',
        message: failureInfo.message,
        stack: failureInfo.stack,
        attempt,
        timestamp,
        source: 'SystemMetricsCollector'
      };
    } else {
      failureData = {
        ...failureInfo,
        attempt,
        timestamp,
        source: 'SystemMetricsCollector'
      };
    }

    console.warn(`⚠️ DVFS VALIDATION FAILURE [${failureData.type}]:`, JSON.stringify(failureData, null, 2));

    // Track DVFS validation failures separately
    if (!this.dvfsValidationFailures) {
      this.dvfsValidationFailures = [];
    }
    
    this.dvfsValidationFailures.push(failureData);
    
    // Keep only last 30 DVFS failures to prevent memory leaks
    if (this.dvfsValidationFailures.length > 30) {
      this.dvfsValidationFailures = this.dvfsValidationFailures.slice(-30);
    }

    // Publish DVFS validation failure event for real-time monitoring
    try {
      const EventBus = require('./EventBus').default;
      const { EventTypes } = require('../types/events');
      
      EventBus.publish(EventTypes.SYSTEM_ERROR, {
        type: 'dvfs_validation_failure',
        service: 'SystemMetricsCollector',
        data: failureData,
        timestamp: Date.now()
      });
    } catch (eventError) {
      console.warn('⚠️ Could not publish DVFS validation failure event:', eventError);
    }
  }

  /**
   * Validate memory values for null/invalid data
   * @param {number} systemMemory - System memory in bytes
   * @param {number} processMemory - Process memory in bytes
   * @returns {boolean} True if memory values are valid
   */
  validateMemoryValues(systemMemory, processMemory) {
    const systemValid = (typeof systemMemory === 'number' && 
                        !isNaN(systemMemory) && 
                        systemMemory !== null && 
                        systemMemory !== undefined &&
                        systemMemory >= 0);
    
    const processValid = (typeof processMemory === 'number' && 
                         !isNaN(processMemory) && 
                         processMemory !== null && 
                         processMemory !== undefined &&
                         processMemory >= 0);
    
    return systemValid || processValid;
  }

  /**
   * Collect enhanced system metrics if available
   * @returns {object} Enhanced system metrics
   */
  collectEnhancedMetrics() {
    if (!this.isInitialized || !this.nativeInterface) {
      return this.getEmptyEnhancedMetrics();
    }

    try {
      // Collect enhanced metrics if available
      const cpuMetrics = this.nativeInterface.getEnhancedCpuMetrics?.() || { valid: false };
      const batteryMetrics = this.nativeInterface.getEnhancedBatteryMetrics?.() || { valid: false };
      const processMetrics = this.nativeInterface.getEnhancedProcessMetrics?.() || { valid: false };
      const thermalMetrics = this.nativeInterface.getEnhancedThermalMetrics?.() || { valid: false };
      
      const enhancedMetrics = {
        timestamp: Date.now(),
        cpu: {
          processUsage: cpuMetrics.valid ? cpuMetrics.processUsage : null,
          cores: cpuMetrics.valid ? cpuMetrics.cores : null,
          frequency: cpuMetrics.valid ? cpuMetrics.frequencyKhz : null,
          userTicks: cpuMetrics.valid && cpuMetrics.userNs ? (cpuMetrics.userNs / 1000000) : null,
          systemTicks: cpuMetrics.valid && cpuMetrics.systemNs ? (cpuMetrics.systemNs / 1000000) : null,
          idleTicks: cpuMetrics.valid && cpuMetrics.idleNs ? (cpuMetrics.idleNs / 1000000) : null,
          timestamp: cpuMetrics.timestamp
        },
        battery: {
          level: batteryMetrics.valid ? batteryMetrics.capacityPercent : null,
          currentDraw: batteryMetrics.valid ? batteryMetrics.currentUa : null,
          charge: batteryMetrics.valid ? batteryMetrics.chargeUah : null,
          voltage: batteryMetrics.valid ? batteryMetrics.voltageUv : null,
          status: batteryMetrics.valid ? batteryMetrics.status : 'unknown',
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
        valid: cpuMetrics.valid || batteryMetrics.valid || processMetrics.valid || thermalMetrics.valid
      };

      return enhancedMetrics;
    } catch (error) {
      console.warn('⚠️ SystemMetricsCollector: Error collecting enhanced metrics:', error);
      return this.getEmptyEnhancedMetrics();
    }
  }

  /**
   * Collect and publish metrics via EventBus
   */
  async collectAndPublishMetrics() {
    try {
      const basicMetrics = await this.collectSystemMetrics();
      const enhancedMetrics = this.collectEnhancedMetrics();
      
      const combinedMetrics = {
        ...basicMetrics,
        enhanced: enhancedMetrics,
        source: 'SystemMetricsCollector'
      };
      
      // Publish metrics event
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        timestamp: combinedMetrics.timestamp,
        metrics: combinedMetrics,
        source: 'SystemMetricsCollector'
      });
    } catch (error) {
      console.error('❌ SystemMetricsCollector: Error in collectAndPublishMetrics:', error);
      
      // Publish error event with empty metrics
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        timestamp: Date.now(),
        metrics: this.getEmptyMetrics(),
        source: 'SystemMetricsCollector',
        error: error.message
      });
    }
  }

  /**
   * Get metrics for specific timestamp or most recent
   * @param {number} timestamp - Optional timestamp to find metrics for
   * @returns {object} Metrics data
   */
  getMetricsAt(timestamp = null) {
    if (this.metricsHistory.length === 0) {
      return this.getEmptyMetrics();
    }

    if (timestamp === null) {
      return this.metricsHistory[this.metricsHistory.length - 1];
    }

    // Find closest metrics to timestamp
    let closest = this.metricsHistory[0];
    let minDiff = Math.abs(closest.timestamp - timestamp);

    for (const metrics of this.metricsHistory) {
      const diff = Math.abs(metrics.timestamp - timestamp);
      if (diff < minDiff) {
        minDiff = diff;
        closest = metrics;
      }
    }

    return closest;
  }

  /**
   * Get metrics history
   * @param {number} count - Number of recent metrics to return
   * @returns {array} Array of metrics
   */
  getMetricsHistory(count = 100) {
    return this.metricsHistory.slice(-count);
  }

  /**
   * Calculate metrics delta between two points
   * @param {number} startTimestamp - Start timestamp
   * @param {number} endTimestamp - End timestamp  
   * @returns {object} Metrics delta
   */
  getMetricsDelta(startTimestamp, endTimestamp) {
    const startMetrics = this.getMetricsAt(startTimestamp);
    const endMetrics = this.getMetricsAt(endTimestamp);

    if (!startMetrics.valid || !endMetrics.valid) {
      return { valid: false, reason: 'Invalid metrics data' };
    }

    return {
      valid: true,
      duration: endMetrics.timestamp - startMetrics.timestamp,
      cpuDelta: {
        processCpu: endMetrics.processCpu - startMetrics.processCpu
      },
      memoryDelta: {
        systemMemory: endMetrics.systemMemory - startMetrics.systemMemory,
        processMemory: endMetrics.processMemory - startMetrics.processMemory
      },
      startMetrics,
      endMetrics
    };
  }

  /**
   * Add metrics to history with size management
   */
  addToHistory(metrics) {
    this.metricsHistory.push(metrics);
    
    // Limit history size to prevent memory leaks
    if (this.metricsHistory.length > this.maxHistorySize) {
      this.metricsHistory = this.metricsHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Get empty metrics structure
   */
  getEmptyMetrics() {
    return {
      timestamp: Date.now(),
      processCpu: NaN,
      systemMemory: NaN,
      processMemory: NaN,
      valid: false
    };
  }

  /**
   * Get empty enhanced metrics structure
   */
  getEmptyEnhancedMetrics() {
    return {
      timestamp: Date.now(),
      cpu: { processUsage: null, cores: null, frequency: null },
      battery: { level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown' },
      process: { pid: null, name: 'Unknown', threadCount: null, oomScore: null },
      thermal: { temperature: null, zone: 'unknown', state: 'unknown' },
      valid: false
    };
  }

  /**
   * Clear metrics history
   */
  clearHistory() {
    this.metricsHistory = [];
    console.log('📊 SystemMetricsCollector: History cleared');
  }

  /**
   * Get collector statistics including validation failure analysis
   */
  getStats() {
    const validationStats = this.getValidationFailureStats();
    
    return {
      isInitialized: this.isInitialized,
      isCollecting: this.isCollecting,
      collectionFrequency: this.collectionFrequency,
      historySize: this.metricsHistory.length,
      maxHistorySize: this.maxHistorySize,
      lastCollection: this.metricsHistory.length > 0 ? 
        this.metricsHistory[this.metricsHistory.length - 1].timestamp : null,
      validationFailures: validationStats,
      note: 'System CPU collection removed due to app permission restrictions'
    };
  }

  /**
   * Get validation failure statistics for debugging - ENHANCED with DVFS stats (Ticket-004)
   */
  getValidationFailureStats() {
    const cpuStats = this._getCpuValidationStats();
    const dvfsStats = this._getDvfsValidationStats();
    
    return {
      cpu: cpuStats,
      dvfs: dvfsStats,
      summary: {
        totalCpuFailures: cpuStats.totalFailures,
        totalDvfsFailures: dvfsStats.totalFailures,
        lastCpuFailure: cpuStats.lastFailureTimestamp,
        lastDvfsFailure: dvfsStats.lastFailureTimestamp
      }
    };
  }

  /**
   * Get CPU validation failure statistics
   * @private
   */
  _getCpuValidationStats() {
    if (!this.validationFailures || this.validationFailures.length === 0) {
      return {
        totalFailures: 0,
        processCpuFailures: 0,
        recentFailures: [],
        patterns: {}
      };
    }

    const totalFailures = this.validationFailures.length;
    const processCpuFailures = this.validationFailures.filter(f => f.type === 'process').length;
    const recentFailures = this.validationFailures.slice(-10); // Last 10 failures

    // Analyze failure patterns
    const patterns = {};
    this.validationFailures.forEach(failure => {
      const key = `${failure.type}_${failure.valueType}_${failure.isNull ? 'null' : failure.isUndefined ? 'undefined' : failure.isNaN ? 'nan' : 'other'}`;
      patterns[key] = (patterns[key] || 0) + 1;
    });

    return {
      totalFailures,
      processCpuFailures,
      recentFailures,
      patterns,
      lastFailureTimestamp: this.validationFailures.length > 0 ? 
        this.validationFailures[this.validationFailures.length - 1].timestamp : null
    };
  }

  /**
   * Get DVFS validation failure statistics (Ticket-004)
   * @private
   */
  _getDvfsValidationStats() {
    if (!this.dvfsValidationFailures || this.dvfsValidationFailures.length === 0) {
      return {
        totalFailures: 0,
        recentFailures: [],
        patterns: {},
        lastFailureTimestamp: null
      };
    }

    const totalFailures = this.dvfsValidationFailures.length;
    const recentFailures = this.dvfsValidationFailures.slice(-5); // Last 5 DVFS failures

    // Analyze DVFS failure patterns
    const patterns = {};
    this.dvfsValidationFailures.forEach(failure => {
      const key = failure.type || 'unknown';
      patterns[key] = (patterns[key] || 0) + 1;
    });

    return {
      totalFailures,
      recentFailures,
      patterns,
      lastFailureTimestamp: this.dvfsValidationFailures.length > 0 ? 
        this.dvfsValidationFailures[this.dvfsValidationFailures.length - 1].timestamp : null
    };
  }

  /**
   * Convert DVFS metrics to CPU percentage for backward compatibility (Ticket-004)
   * @param {Object} dvfsData - DVFS metrics data
   * @returns {number} Approximate CPU percentage based on frequency scaling
   */
  convertDVFSToCpuPercent(dvfsData) {
    if (!dvfsData || !dvfsData.valid) {
      console.warn('⚠️ Invalid DVFS data provided for CPU conversion');
      return NaN;
    }
    
    try {
      // Use frequency scaling and core utilization to estimate CPU usage
      const avgFreq = dvfsData.avgFrequencyKhz || 0;
      const activeCores = dvfsData.activeCores || dvfsData.coresOnline || 0;
      const totalCores = dvfsData.coreCount || 1;
      
      // Estimate maximum frequency based on typical mobile CPU ranges
      const maxExpectedFreq = 2800000; // 2.8 GHz baseline for modern mobile CPUs
      
      // Calculate frequency utilization ratio (0.0 to 1.0)
      const freqUtilization = Math.min(avgFreq / maxExpectedFreq, 1.0);
      
      // Calculate core utilization ratio (0.0 to 1.0)
      const coreUtilization = activeCores / totalCores;
      
      // Combine both metrics for CPU percentage estimate
      // Weight frequency more heavily as it's a better indicator of actual work
      const cpuPercent = (freqUtilization * 0.7 + coreUtilization * 0.3) * 100;
      
      // Ensure reasonable bounds
      const boundedCpuPercent = Math.max(0, Math.min(100, cpuPercent));
      
      console.log('🔄 DVFS to CPU conversion:', {
        avgFreqKhz: avgFreq,
        activeCores: activeCores,
        totalCores: totalCores,
        freqUtilization: freqUtilization.toFixed(3),
        coreUtilization: coreUtilization.toFixed(3),
        estimatedCpu: boundedCpuPercent.toFixed(2)
      });
      
      return Math.round(boundedCpuPercent * 100) / 100; // Round to 2 decimal places
    } catch (error) {
      console.error('❌ Error converting DVFS to CPU percentage:', error);
      return NaN;
    }
  }

  /**
   * Calculate frequency variance for DVFS analysis (Ticket-004)
   * @param {Array} frequencies - Array of frequency values in kHz
   * @returns {number} Frequency variance
   * @private
   */
  _calculateFrequencyVariance(frequencies) {
    if (!Array.isArray(frequencies) || frequencies.length === 0) {
      return 0;
    }
    
    if (frequencies.length === 1) {
      return 0; // No variance for single value
    }
    
    try {
      const mean = frequencies.reduce((sum, freq) => sum + freq, 0) / frequencies.length;
      const variance = frequencies.reduce((sum, freq) => sum + Math.pow(freq - mean, 2), 0) / frequencies.length;
      return Math.round(variance);
    } catch (error) {
      console.warn('⚠️ Error calculating frequency variance:', error);
      return 0;
    }
  }

  /**
   * Analyze CPU scaling activity patterns (Ticket-004)
   * @param {Object} dvfsData - DVFS metrics data
   * @returns {Object} Scaling activity analysis
   * @private
   */
  _analyzeScalingActivity(dvfsData) {
    if (!dvfsData || !dvfsData.frequencies_khz || !Array.isArray(dvfsData.frequencies_khz)) {
      return {
        scalingActive: false,
        pattern: 'unknown',
        efficiency: 0
      };
    }
    
    try {
      const frequencies = dvfsData.frequencies;
      const minFreq = Math.min(...frequencies);
      const maxFreq = Math.max(...frequencies);
      const avgFreq = dvfsData.avgFrequencyKhz || (frequencies.reduce((a, b) => a + b, 0) / frequencies.length);
      
      // Determine scaling pattern
      let pattern = 'static';
      let scalingActive = false;
      
      if (maxFreq > minFreq) {
        scalingActive = true;
        const freqRange = maxFreq - minFreq;
        const relativeRange = freqRange / maxFreq;
        
        if (relativeRange > 0.5) {
          pattern = 'aggressive';
        } else if (relativeRange > 0.2) {
          pattern = 'moderate';
        } else {
          pattern = 'conservative';
        }
      }
      
      // Calculate efficiency (how well cores are utilizing available frequency)
      const efficiency = maxFreq > 0 ? (avgFreq / maxFreq) * 100 : 0;
      
      return {
        scalingActive,
        pattern,
        efficiency: Math.round(efficiency * 100) / 100,
        frequencyRange: {
          min: minFreq,
          max: maxFreq,
          spread: maxFreq - minFreq
        }
      };
    } catch (error) {
      console.warn('⚠️ Error analyzing scaling activity:', error);
      return {
        scalingActive: false,
        pattern: 'error',
        efficiency: 0
      };
    }
  }

  /**
   * Clear validation failure history - ENHANCED for DVFS (Ticket-004)
   */
  clearValidationFailures() {
    this.validationFailures = [];
    this.dvfsValidationFailures = [];
    console.log('📊 SystemMetricsCollector: All validation failure histories cleared');
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 SystemMetricsCollector: Destroying...');
    
    this.stopContinuousCollection();
    this.clearHistory();
    
    this.isInitialized = false;
    this.nativeInterface = null;
    
    console.log('✅ SystemMetricsCollector: Destroyed');
  }
}

// Export singleton instance
const systemMetricsCollector = new SystemMetricsCollector();
export default systemMetricsCollector;