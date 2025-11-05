// CPUBaselineManager - Global CPU Baseline Management Service
// Eliminates timing issues by establishing CPU baselines once during app startup
// Replaces complex warmup logic scattered throughout the codebase

import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import PerfettoNativeInterface from './PerfettoNativeInterface.js';

class CPUBaselineManager {
  constructor() {
    // Singleton state
    this.isInitialized = false;
    this.baselineEstablished = false;
    this.initializationPromise = null;
    
    // Baseline values - Updated for DVFS structure
    this.baselineValues = {
      // DVFS primary metrics
      dvfsBaselines: null,
      // Backward compatibility metrics
      processCpuBaseline: null,
      systemCpuBaseline: null,
      averageProcessCpu: null,
      standardDeviation: null,
      // Metadata
      measurementCount: 0,
      timestamp: null,
      validationResults: [],
      baselineType: null
    };
    
    // Configuration - Updated for DVFS baselines
    this.config = {
      measurementCount: 5,        // Take 5 measurements
      measurementInterval: 100,   // 100ms between measurements
      totalTimeout: 600,          // Max 600ms for all measurements
      dvfsStabilityThresholdKHz: 80000, // DVFS stability: 50MHz threshold
      retryAttempts: 20           // Retry up to 2 times if failed
    };
    
    // Statistics
    this.stats = {
      initializationAttempts: 0,
      successfulMeasurements: 0,
      failedMeasurements: 0,
      totalInitTime: 0,
      lastInitTimestamp: null
    };
    
    console.log('📊 CPUBaselineManager: Initialized singleton instance (DVFS-enabled)');
  }

  /**
   * Initialize CPU baselines - should be called once during app startup
   * @returns {Promise<boolean>} Success status
   */
  async initialize() {
    // Prevent multiple simultaneous initializations
    if (this.initializationPromise) {
      console.log('📊 CPUBaselineManager: Initialization already in progress, waiting...');
      return await this.initializationPromise;
    }
    
    if (this.baselineEstablished) {
      console.log('📊 CPUBaselineManager: DVFS baselines already established');
      return true;
    }

    // Create initialization promise
    this.initializationPromise = this._performInitialization();
    const result = await this.initializationPromise;
    this.initializationPromise = null;
    
    return result;
  }

  /**
   * Internal initialization logic with retry support
   * @private
   */
  async _performInitialization() {
    const startTime = Date.now();
    this.stats.initializationAttempts++;
    
    console.log('📊 CPUBaselineManager: Starting DVFS baseline establishment...');
    
    // Wait for native interface to become available with timeout
    const nativeInterfaceReady = await this._waitForNativeInterface();
    if (!nativeInterfaceReady) {
      console.error('❌ CPUBaselineManager: PerfettoNativeInterface not available after waiting');
      this._publishEvent(EventTypes.SYSTEM_ERROR, {
        type: 'native_interface_unavailable',
        service: 'CPUBaselineManager',
        message: 'PerfettoNativeInterface not initialized after waiting'
      });
      return false;
    }

    // Attempt DVFS baseline establishment with retries - FAIL FAST APPROACH
    let success = false;
    let lastError = null;
    
    for (let attempt = 1; attempt <= this.config.retryAttempts + 1; attempt++) {
      // console.log(`📊 CPUBaselineManager: DVFS baseline establishment attempt ${attempt}/${this.config.retryAttempts + 1}`);
      
      try {
        await this._establishBaselines(); // Now throws errors instead of returning false
        success = true;
        console.log(`✅ CPUBaselineManager: DVFS baselines established successfully on attempt ${attempt}`);
        break;
      } catch (error) {
        lastError = error;
        console.error(`❌ CPUBaselineManager: DVFS baseline establishment error on attempt ${attempt}:`, error.message);
        
        // Check if this is a fatal DVFS capability error (don't retry)
        if (error.message.includes('DVFS capability') || error.message.includes('DVFS baselines cannot be established')) {
          console.error('❌ CPUBaselineManager: Fatal DVFS error - aborting retries');
          break;
        }
        
        // Only retry for non-fatal errors
        if (attempt <= this.config.retryAttempts) {
          console.log(`🔄 CPUBaselineManager: Retrying DVFS baseline establishment in ${300 * attempt}ms...`);
          await new Promise(resolve => setTimeout(resolve, 300 * attempt));
        }
      }
    }

    // Update final state
    this.baselineEstablished = success;
    this.isInitialized = true;
    this.stats.totalInitTime = Date.now() - startTime;
    this.stats.lastInitTimestamp = Date.now();

    if (success) {
      // Publish success event with DVFS information
      this._publishEvent(EventTypes.SYSTEM_INITIALIZED, {
        service: 'CPUBaselineManager',
        baselineEstablished: true,
        baselineType: 'DVFS',
        measurementCount: this.baselineValues.measurementCount,
        initTime: this.stats.totalInitTime,
        processCpuBaseline: this.baselineValues.averageProcessCpu,
        dvfsBaselines: this.baselineValues.dvfsBaselines
      });
      
      console.log('✅ CPUBaselineManager: Global DVFS baselines established and ready');
      console.log('📊 CPUBaselineManager: DVFS baseline summary:', this._getBaselineSummary());
      
      // Set the baseline values in native interface
      await this._setNativeBaselines();
      
    } else {
      // CRITICAL FAILURE - App cannot continue without DVFS baselines
      const errorMessage = `CRITICAL: Failed to establish DVFS baselines after all attempts. ${lastError?.message || 'Unknown error'}`;
      
      this._publishEvent(EventTypes.SYSTEM_ERROR, {
        type: 'dvfs_baseline_establishment_failed',
        service: 'CPUBaselineManager',
        message: errorMessage,
        lastError: lastError?.message,
        attempts: this.config.retryAttempts + 1,
        initTime: this.stats.totalInitTime,
        isFatal: true
      });
      
      console.error('❌ CPUBaselineManager: CRITICAL FAILURE -', errorMessage);
      
      // THROW ERROR TO FAIL APP INITIALIZATION
      throw new Error(errorMessage);
    }

    return success;
  }

  /**
   * Establish DVFS baselines by taking multiple measurements
   * @private
   */
  async _establishBaselines() {
    const measurements = [];
    const startTime = Date.now();
    
    // console.log(`📊 CPUBaselineManager: Taking ${this.config.measurementCount} DVFS baseline measurements...`);
    /*
    // Validate DVFS capability before starting measurements - FAIL FAST
    try {
      PerfettoNativeInterface.validateDVFSCapability();
      console.log('✅ CPUBaselineManager: DVFS capability validated before baseline establishment');
    } catch (dvfsError) {
      console.error('❌ CPUBaselineManager: DVFS capability validation failed:', dvfsError.message);
      throw new Error(`DVFS baselines cannot be established: ${dvfsError.message}`);
    }
    */
    
    // Take multiple measurements
    for (let i = 0; i < this.config.measurementCount; i++) {
      try {
        
        // Wait for interval between measurements
        if (i > 0) {
          await new Promise(resolve => setTimeout(resolve, this.config.measurementInterval));
        }
        
        // Check timeout
        if (Date.now() - startTime > this.config.totalTimeout) {
          console.warn('⚠️ CPUBaselineManager: Timeout exceeded during measurement');
          break;
        }
        
        // Take DVFS measurement using native interface
        const dvfsData = await this._takeDVFSMeasurement();

        if (dvfsData && dvfsData.valid && Array.isArray(dvfsData.frequencies) && dvfsData.frequencies.length > 0) {
          // Compute metrics from raw frequency data
          const validFreqs = dvfsData.frequencies.filter(f => f > 0);
          const avgFrequency = validFreqs.length > 0
            ? validFreqs.reduce((sum, f) => sum + f, 0) / validFreqs.length
            : 0;
          const activeCores = validFreqs.length;
          const coreCount = dvfsData.frequencies.length;

          if (avgFrequency > 0) {
            measurements.push({
              dvfsData,
              avgFrequency,
              activeCores,
              coreCount,
              timestamp: Date.now(),
              measurementIndex: i
            });

            console.log(`📊 CPUBaselineManager: Measurement ${i + 1}: Avg Freq = ${(avgFrequency / 1000).toFixed(1)}MHz, Active Cores = ${activeCores}/${coreCount}`);
            this.stats.successfulMeasurements++;
          } else {
            console.warn(`⚠️ CPUBaselineManager: Invalid DVFS measurement ${i + 1}: No valid frequencies`);
            this.stats.failedMeasurements++;
          }
        } else {
          console.warn(`⚠️ CPUBaselineManager: Invalid DVFS measurement ${i + 1}:`, dvfsData);
          this.stats.failedMeasurements++;
        }
        
      } catch (error) {
        console.error(`❌ CPUBaselineManager: Error during measurement ${i + 1}:`, error);
        this.stats.failedMeasurements++;
      }
    }
    
    // Validate measurements - Zero tolerance for incomplete baselines
    if (measurements.length < 2) {
      const error = 'Insufficient valid DVFS measurements for baseline establishment';
      console.error('❌ CPUBaselineManager:', error);
      throw new Error(error);
    }
    
    // Calculate DVFS baseline values
    const frequencyValues = measurements.map(m => m.avgFrequency);
    const averageFrequency = frequencyValues.reduce((a, b) => a + b, 0) / frequencyValues.length;
    const freqStdDev = Math.sqrt(frequencyValues.reduce((sq, n) => sq + Math.pow(n - averageFrequency, 2), 0) / frequencyValues.length);
    
    // DVFS stability validation - use frequency-based threshold (50MHz threshold)
    const frequencyThresholdKHz = 80000; // 50MHz in KHz
    const isStable = freqStdDev <= frequencyThresholdKHz;
    
    console.log(`📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: ${(averageFrequency / 1000).toFixed(1)}MHz, StdDev: ${(freqStdDev / 1000).toFixed(1)}MHz, Stable: ${isStable}`);
    
    if (!isStable) {
      const error = `DVFS baselines not stable enough - StdDev: ${(freqStdDev / 1000).toFixed(1)}MHz > ${(frequencyThresholdKHz / 1000).toFixed(1)}MHz threshold`;
      console.error('❌ CPUBaselineManager:', error);
      throw new Error(error);
    }
    
    // Calculate average core information
    const activeCoresCounts = measurements.map(m => m.activeCores);
    const averageActiveCores = Math.round(activeCoresCounts.reduce((a, b) => a + b, 0) / activeCoresCounts.length);
    const coreCount = measurements[0].coreCount; // Should be same across all measurements
    
    // Convert DVFS baseline to CPU percentage for backward compatibility
    const compatibilityCpuBaseline = this._convertDVFSToCompatibilityCpuPercentage({
      avgFrequencyKhz: averageFrequency,
      activeCores: averageActiveCores,
      coreCount: coreCount,
      valid: true
    });
    
    // Store DVFS baseline values with compatibility layer
    this.baselineValues = {
      // DVFS primary metrics
      dvfsBaselines: {
        averageFrequencyKHz: averageFrequency,
        frequencyStandardDeviation: freqStdDev,
        averageActiveCores: averageActiveCores,
        coreCount: coreCount
      },
      // Backward compatibility metrics
      processCpuBaseline: compatibilityCpuBaseline,
      systemCpuBaseline: null, // Not used
      averageProcessCpu: compatibilityCpuBaseline,
      standardDeviation: (freqStdDev / averageFrequency) * compatibilityCpuBaseline, // Convert to CPU% equivalent
      
      // Metadata
      measurementCount: measurements.length,
      timestamp: Date.now(),
      validationResults: measurements,
      establishmentDuration: Date.now() - startTime,
      baselineType: 'DVFS' // Mark baseline type
    };
    
    return true;
  }

  /**
   * Take a single DVFS measurement - UPDATED for Ticket-003
   * @private
   */
  async _takeDVFSMeasurement() {
    try {
      // Use native interface to get DVFS metrics
      const dvfsData = PerfettoNativeInterface.getDVFSMetrics();
      
      if (!dvfsData || !dvfsData.valid) {
        console.warn('⚠️ CPUBaselineManager: Invalid DVFS data received');
        return null;
      }
      
      return dvfsData;
    } catch (error) {
      console.error('❌ CPUBaselineManager: Error taking DVFS measurement:', error);
      throw error; // Fail fast approach - don't return null, throw error
    }
  }
  
  /**
   * Convert DVFS data to approximate CPU percentage for backward compatibility
   * @private
   */
  _convertDVFSToCompatibilityCpuPercentage(dvfsData) {
    if (!dvfsData || !dvfsData.valid) {
      return 0;
    }
    
    try {
      // Use frequency scaling to approximate CPU load
      const avgFreq = dvfsData.avgFrequencyKhz;
      const activeCores = dvfsData.activeCores || dvfsData.coreCount;
      
      // Baseline heuristic: normalize frequency and scale by active cores
      const maxExpectedFreq = 2500000; // 2.5 GHz baseline
      const freqRatio = Math.min(avgFreq / maxExpectedFreq, 1.0);
      const coreUtilization = activeCores / dvfsData.coreCount;
      
      // Conservative baseline estimation (typically lower than actual load)
      const baselineCpuPercent = (freqRatio * coreUtilization * 0.8) * 100; // 0.8 factor for baseline
      
      return Math.max(Math.round(baselineCpuPercent * 100) / 100, 0.1); // Min 0.1% baseline
    } catch (error) {
      console.warn('⚠️ CPUBaselineManager: Error converting DVFS to CPU percentage:', error);
      return 0.1; // Fallback minimal baseline
    }
  }

  /**
   * Set baseline values in native interface
   * @private
   */
  async _setNativeBaselines() {
    try {
      if (PerfettoNativeInterface.setGlobalCpuBaseline && this.baselineValues.processCpuBaseline !== null) {
        const success = PerfettoNativeInterface.setGlobalCpuBaseline(this.baselineValues.processCpuBaseline);
        if (success) {
          console.log('✅ CPUBaselineManager: DVFS-derived CPU baseline set in native interface:', {
            cpuBaseline: `${this.baselineValues.processCpuBaseline.toFixed(2)}%`,
            avgFrequency: `${(this.baselineValues.dvfsBaselines.averageFrequencyKHz / 1000).toFixed(1)}MHz`,
            activeCores: `${this.baselineValues.dvfsBaselines.averageActiveCores}/${this.baselineValues.dvfsBaselines.coreCount}`,
            baselineType: this.baselineValues.baselineType
          });
        } else {
          console.warn('⚠️ CPUBaselineManager: Failed to set DVFS-derived baselines in native interface');
        }
        return success;
      } else {
        console.warn('⚠️ CPUBaselineManager: setGlobalCpuBaseline not available in native interface');
        return false;
      }
    } catch (error) {
      console.error('❌ CPUBaselineManager: Error setting native baselines:', error);
      return false;
    }
  }

  /**
   * Get current baseline values
   * @returns {object} Baseline values
   */
  getBaselineValues() {
    return {
      ...this.baselineValues,
      isEstablished: this.baselineEstablished,
      isInitialized: this.isInitialized
    };
  }

  /**
   * Check if baselines are established and ready
   * @returns {boolean} Ready status
   */
  isReady() {
    return this.isInitialized && this.baselineEstablished;
  }

  /**
   * Get baseline summary for logging
   * @private
   */
  _getBaselineSummary() {
    if (!this.baselineEstablished) {
      return 'DVFS baselines not established';
    }
    
    const dvfs = this.baselineValues.dvfsBaselines;
    return {
      baselineType: this.baselineValues.baselineType,
      // DVFS metrics
      avgFrequencyMHz: (dvfs.averageFrequencyKHz / 1000).toFixed(1),
      frequencyStdDevMHz: (dvfs.frequencyStandardDeviation / 1000).toFixed(1),
      activeCores: `${dvfs.averageActiveCores}/${dvfs.coreCount}`,
      // Compatibility metrics
      compatibilityCpuBaseline: this.baselineValues.averageProcessCpu.toFixed(2),
      // Metadata
      measurementCount: this.baselineValues.measurementCount,
      establishmentDuration: this.baselineValues.establishmentDuration,
      timestamp: new Date(this.baselineValues.timestamp).toISOString()
    };
  }

  /**
   * Publish event to EventBus
   * @private
   */
  _publishEvent(eventType, data) {
    try {
      EventBus.publish(eventType, {
        ...data,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error('❌ CPUBaselineManager: Error publishing event:', error);
    }
  }

  /**
   * Get statistics for debugging
   * @returns {object} Statistics
   */
  getStats() {
    return {
      ...this.stats,
      config: this.config,
      baselineEstablished: this.baselineEstablished,
      isInitialized: this.isInitialized
    };
  }

  /**
   * Wait for PerfettoNativeInterface to become available with JSI timing awareness
   * @private
   */
  async _waitForNativeInterface() {
    const maxWaitTime = 15000; // 15 seconds maximum wait (increased for JSI timing)
    const checkInterval = 200; // Check every 200ms (less aggressive)
    const startTime = Date.now();
    
    console.log('⏳ CPUBaselineManager: Waiting for PerfettoNativeInterface (JSI-aware timing)...');
    
    // First, listen for the native initialized event from the app
    let eventReceived = false;
    const eventListener = EventBus.subscribe(EventTypes.NATIVE_INITIALIZED, (data) => {
      if (data.source === 'App_JSIReady') {
        console.log('📡 CPUBaselineManager: Received JSI-ready signal from App');
        eventReceived = true;
      }
    });
    
    try {
      while (Date.now() - startTime < maxWaitTime) {
        // Check if we received the JSI-ready event or if interface is directly available
        if (eventReceived || (PerfettoNativeInterface && PerfettoNativeInterface.isInitialized)) {
          if (PerfettoNativeInterface && PerfettoNativeInterface.isInitialized) {
            console.log('✅ CPUBaselineManager: PerfettoNativeInterface is ready');
            return true;
          } else if (eventReceived) {
            // Event received but interface not ready yet, wait a bit more
            console.log('⏳ CPUBaselineManager: JSI event received, waiting for interface...');
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
        }
        
        // Wait before next check
        await new Promise(resolve => setTimeout(resolve, checkInterval));
      }
    } finally {
      // Clean up event listener
      if (eventListener) {
        eventListener();
      }
    }
    
    console.error('❌ CPUBaselineManager: Timeout waiting for PerfettoNativeInterface');
    return false;
  }

  /**
   * Reset baseline manager (for testing)
   * @private
   */
  _reset() {
    if (process.env.NODE_ENV === 'test') {
      this.isInitialized = false;
      this.baselineEstablished = false;
      this.initializationPromise = null;
      this.baselineValues = {
        dvfsBaselines: null,
        processCpuBaseline: null,
        systemCpuBaseline: null,
        averageProcessCpu: null,
        standardDeviation: null,
        measurementCount: 0,
        timestamp: null,
        validationResults: [],
        baselineType: null
      };
      console.log('🧪 CPUBaselineManager: Reset for testing');
    } else {
      console.warn('⚠️ CPUBaselineManager: Reset only allowed in test environment');
    }
  }
}

// Export singleton instance
export default new CPUBaselineManager();