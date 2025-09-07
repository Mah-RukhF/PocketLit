// SystemMetricsCollector - Dedicated service for system metrics collection
// Extracted from PerfettoLLMTracer to isolate responsibilities

import EventBus from './EventBus';
import { EventTypes } from '../types/events';
import CPUBaselineManager from './CPUBaselineManager';
import { NativeModules } from 'react-native';

const { PerfettoLLMModule } = NativeModules;

class SystemMetricsCollector {
  constructor() {
    this.isInitialized = false;
    this.nativeInterface = null; // Will be set by PerfettoNativeInterface
    
    // Collection state
    this.isCollecting = false;
    this.collectionInterval = null;
    this.collectionFrequency = 1000; // 1 second default
    this.isCollectingMetrics = false; // Overlap protection flag
    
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
      // console.log('⏳ SystemMetricsCollector: Waiting for CPU baselines...');
      // const baselinesReady = await this._waitForBaselines(5000); // Wait up to 5 seconds
      
      if (CPUBaselineManager.isReady()) {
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
   * Get collector statistics
   */
  getStats() {
    return {
      isInitialized: this.isInitialized,
      isCollecting: this.isCollecting,
      collectionFrequency: this.collectionFrequency,
    };
  }

  /**
   * Start metrics collection with configurable frequency and purpose
   * @param {number} frequency - Collection frequency in milliseconds
   * @param {string} purpose - Collection purpose ('continuous', 'prefill', 'decode')
   */
  startMetricsCollection(frequency = 1000, purpose = 'continuous') {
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
    
    console.log(`📊 Starting metrics collection (${frequency}ms interval, purpose: ${purpose})`);
    
    this.collectionInterval = setInterval(() => {
      this.collectAndPublishMetrics(purpose);
    }, frequency);
  }

  /**
   * Stop metrics collection
   */
  stopMetricsCollection() {
    if (!this.isCollecting) {
      console.log('📊 SystemMetricsCollector: Collection already stopped');
      return;
    }

    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
    }

    this.isCollecting = false;
    
    // Wait for any in-progress collection to complete
    if (this.isCollectingMetrics) {
      console.log('⏳ SystemMetricsCollector: Waiting for in-progress collection to complete...');
      const maxWait = 5000; // 5 second timeout
      const startWait = Date.now();
      
      const waitForCompletion = () => {
        if (!this.isCollectingMetrics || (Date.now() - startWait) > maxWait) {
          console.log('🛑 SystemMetricsCollector: Stopped metrics collection');
          
          // Publish final metrics collection stopped event
          EventBus.publish(EventTypes.METRICS_COLLECTED, {
            timestamp: Date.now(),
            metrics: null,
            source: 'SystemMetricsCollector',
            status: 'collection_stopped'
          });
        } else {
          setTimeout(waitForCompletion, 100);
        }
      };
      
      waitForCompletion();
    } else {
      console.log('🛑 SystemMetricsCollector: Stopped metrics collection');
      
      // Publish final metrics collection stopped event
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        timestamp: Date.now(),
        metrics: null,
        source: 'SystemMetricsCollector',
        status: 'collection_stopped'
      });
    }
  }

  /**
   * Collect current system metrics with retry logic and validation
   * @returns {object} Current system metrics
   */
  async collectSystemMetrics() {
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

    const timestamp = Date.now();
        
    // Collect basic metrics with validation (REMOVED: System CPU collection due to app permissions)
    // const processCpu = this.nativeInterface.getProcessCpuUsage?.() || NaN;
    const systemMemoryBytes = this.nativeInterface.getCurrentMemoryUsage?.() || NaN;
    const processMemoryBytes = this.nativeInterface.getProcessMemoryUsage?.() || NaN;
    
    // ENHANCED: Collect DVFS metrics with strict validation (Ticket-004)
    let dvfsMetrics = null;
    // let dvfsValid = false;
    try {
      dvfsMetrics = this.nativeInterface.getDVFSMetrics();
      // dvfsValid = this.validateDVFSValues(dvfsMetrics, 1, timestamp);
    } catch (dvfsError) {
      this.logDVFSValidationFailure(dvfsError, 1, timestamp);
      console.error(`❌ DVFS collection failed:`, dvfsError.message);
      
      // FAIL-FAST: If DVFS becomes unavailable during runtime, fail the entire collection
      if (dvfsError.message.includes('DVFS data collection impossible') || 
          dvfsError.message.includes('device does not support DVFS')) {
        throw new Error(`DVFS capability lost during runtime: ${dvfsError.message}`);
      }
    }

    // const processCpu = this.nativeInterface._convertDVFSToApproximateCpuPercentage(dvfsMetrics);

    // Battery metrics collection via React Native bridge (correct layer)
    const batteryMetrics = await this._collectBatteryDataAsync();
    
    // Thermal metrics collection via React Native bridge
    const thermalMetrics = await this._collectThermalDataAsync();
        
    // ENHANCED VALIDATION: Check for null/invalid CPU values with detailed logging
    // const processCpuValid = this.validateSingleCpuValue(processCpu, 'process');
    const memoryValuesValid = this.validateMemoryValues(systemMemoryBytes, processMemoryBytes);
    
    /*
    // DETAILED ERROR LOGGING: Log specific validation failures
    if (!processCpuValid) {
      this.logCpuValidationFailure('process', processCpu, 1, timestamp);
    }
    */
    
    // Enhanced metrics structure with DVFS data and backward compatibility (Ticket-004)
    const metrics = {
      timestamp,
      // BACKWARD COMPATIBILITY: Maintain original CPU percentage for existing consumers
      // processCpu: dvfsValid ? this.convertDVFSToCpuPercent(dvfsMetrics) : NaN,
      systemMemory: memoryValuesValid && !isNaN(systemMemoryBytes) ? systemMemoryBytes / (1024 * 1024) : NaN,
      processMemory: memoryValuesValid && !isNaN(processMemoryBytes) ? processMemoryBytes / (1024 * 1024) : NaN,
          
      // NEW: Rich DVFS data for academic research (Ticket-004)
      dvfs: {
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
      },

      battery: {
          level: batteryMetrics.valid ? batteryMetrics.capacityPercent : null,
          currentDraw: batteryMetrics.valid ? batteryMetrics.currentUa : null,
          charge: batteryMetrics.valid ? batteryMetrics.chargeUah : null,
          voltage: batteryMetrics.valid ? batteryMetrics.voltageUv : null,
          temperature: batteryMetrics.valid ? batteryMetrics.temperatureCelsius : null,
          status: batteryMetrics.valid ? batteryMetrics.status : 'unknown',
          powerConsumption: (batteryMetrics.valid && batteryMetrics.currentUa && batteryMetrics.voltageUv) 
            ? (Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000) : null
      },

      thermal: {
          deviceStatus: thermalMetrics.valid ? thermalMetrics.deviceStatus : 'THERMAL_STATUS_NONE',
          throttlingActive: thermalMetrics.valid ? thermalMetrics.throttlingActive : false,
          timestamp: thermalMetrics.timestamp || timestamp,
          valid: thermalMetrics.valid || false
      },

      valid: memoryValuesValid || batteryMetrics.valid || thermalMetrics.valid,
      
    };

    console.log('🔍 Collect system metrics:', metrics);

    return metrics;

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
   * Collect and publish metrics via EventBus with overlap protection
   * @param {string} purpose - Collection purpose for context
   */
  async collectAndPublishMetrics(purpose = 'continuous') {
    // Prevent overlapping collections
    if (this.isCollectingMetrics) {
      console.warn('⚠️ SystemMetricsCollector: Metrics collection already in progress, skipping...');
      return;
    }
    
    this.isCollectingMetrics = true;
    const collectionStartTime = Date.now();
    
    try {
      const collectedMetrics = await this.collectSystemMetrics();
      const collectionDuration = Date.now() - collectionStartTime;
      
      console.log(`Published Metrics (${collectionDuration}ms):`, collectedMetrics);

      // Publish metrics event with purpose context
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        timestamp: collectedMetrics.timestamp,
        metrics: collectedMetrics,
        source: 'SystemMetricsCollector',
        purpose: purpose,
        collectionDuration
      });
      
      // Warn if collection is taking too long relative to interval
      if (collectionDuration > this.collectionFrequency * 0.8) {
        console.warn(`⚠️ SystemMetricsCollector: Slow collection detected (${collectionDuration}ms), consider increasing interval from ${this.collectionFrequency}ms`);
      }
      
    } catch (error) {
      console.error('❌ SystemMetricsCollector: Error in collectAndPublishMetrics:', error);
      
      // Publish error event with empty metrics
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        timestamp: Date.now(),
        metrics: this.getEmptyMetrics(),
        source: 'SystemMetricsCollector',
        purpose: purpose,
        error: error.message,
        collectionDuration: Date.now() - collectionStartTime
      });
    } finally {
      this.isCollectingMetrics = false;
    }
  }

  /**
   * Get empty metrics structure
   */
  getEmptyMetrics() {
    return {
      timestamp: Date.now(),
      // processCpu: NaN,
      systemMemory: NaN,
      processMemory: NaN,
      valid: false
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

      /*
      console.log('🔄 DVFS to CPU conversion:', {
        avgFreqKhz: avgFreq,
        activeCores: activeCores,
        totalCores: totalCores,
        freqUtilization: freqUtilization.toFixed(3),
        coreUtilization: coreUtilization.toFixed(3),
        estimatedCpu: boundedCpuPercent.toFixed(2)
      });
      */
      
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

  // Backward compatibility methods
  startContinuousCollection(frequency = 1000) {
    return this.startMetricsCollection(frequency, 'continuous');
  }
  
  stopContinuousCollection() {
    return this.stopMetricsCollection();
  }

  /**
   * Cleanup resources
   */
  destroy() {
    console.log('🧹 SystemMetricsCollector: Destroying...');
    
    this.stopMetricsCollection();
    
    // Reset state
    this.isInitialized = false;
    this.nativeInterface = null;
    this.isCollectingMetrics = false;
    
    console.log('✅ SystemMetricsCollector: Destroyed');
  }

  /**
   * Private helper to collect battery data via React Native bridge
   * @returns {Promise<object>} Battery metrics in expected format
   */
  async _collectBatteryDataAsync() {
    try {
      // console.log('🔋 Collecting battery data via React Native bridge...');
      
      if (!PerfettoLLMModule?.getBatteryMetrics) {
        console.warn('⚠️ PerfettoLLMModule.getBatteryMetrics not available');
        return { valid: false };
      }

      const batteryData = await PerfettoLLMModule.getBatteryMetrics();
      
      // Convert to expected format for compatibility with existing code
      const formattedMetrics = {
        valid: batteryData.valid || false,
        capacityPercent: batteryData.capacity || 0,
        currentUa: batteryData.current || 0,
        voltageUv: batteryData.voltage || 0,
        chargeUah: batteryData.charge || 0,
        temperatureCelsius: batteryData.temperature || 0,
        status: batteryData.status || 'unknown',
        timestamp: batteryData.timestamp || Date.now()
      };

      // console.log(`✅ Battery data collected: ${formattedMetrics.capacityPercent}%, ${formattedMetrics.currentUa}µA, ${formattedMetrics.voltageUv}µV`);
      return formattedMetrics;

    } catch (error) {
      console.error('❌ Error collecting battery data via React Native bridge:', error);
      return { valid: false };
    }
  }

  /**
   * Private helper to collect thermal data via React Native bridge
   * @returns {Promise<object>} Thermal metrics in expected format
   */
  async _collectThermalDataAsync() {
    try {
      // console.log('🌡️ Collecting thermal data via React Native bridge...');
      
      if (!PerfettoLLMModule?.getThermalMetrics) {
        console.warn('⚠️ PerfettoLLMModule.getThermalMetrics not available');
        return { valid: false };
      }

      const thermalData = await PerfettoLLMModule.getThermalMetrics();
      
      // Return raw thermal data exactly as received
      const formattedMetrics = {
        deviceStatus: thermalData.deviceStatus || 'THERMAL_STATUS_NONE',
        throttlingActive: thermalData.throttlingActive || false,
        timestamp: thermalData.timestamp || Date.now(),
        valid: thermalData.valid || false
      };

      // console.log(`✅ Thermal data collected: ${formattedMetrics.deviceStatus}, throttling: ${formattedMetrics.throttlingActive}`);
      return formattedMetrics;

    } catch (error) {
      console.error('❌ Error collecting thermal data via React Native bridge:', error);
      return { valid: false };
    }
  }
}

// Export singleton instance
const systemMetricsCollector = new SystemMetricsCollector();
export default systemMetricsCollector;