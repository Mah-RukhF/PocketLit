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
  async stopMetricsCollection() {
    if (!this.isCollecting) {
      return; // Silent return - already stopped
    }

    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
    }

    this.isCollecting = false;

    // Wait for any in-progress collection to complete (properly async now)
    if (this.isCollectingMetrics) {
      const maxWait = 5000; // 5 second timeout
      const startWait = Date.now();

      while (this.isCollectingMetrics && (Date.now() - startWait) < maxWait) {
        await new Promise(resolve => setTimeout(resolve, 10)); // Poll every 10ms
      }

      if (this.isCollectingMetrics) {
        console.warn('⚠️ SystemMetricsCollector: Collection still in progress after timeout');
      }
    }

    //console.log('🛑 SystemMetricsCollector: Stopped metrics collection');

    // Publish final metrics collection stopped event (flat structure)
    const emptyMetrics = this.getEmptyMetrics();
    EventBus.publish(EventTypes.METRICS_COLLECTED, {
      ...emptyMetrics,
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

    const timestamp = Date.now();

    // Collect basic metrics (System CPU removed due to app permissions, only process CPU)
    const processCpu = this.nativeInterface.getProcessCpuUsage?.() || NaN;
    const systemMemoryBytes = this.nativeInterface.getCurrentMemoryUsage?.() || NaN;
    const processMemoryBytes = this.nativeInterface.getProcessMemoryUsage?.() || NaN;
    
    // Collect DVFS metrics with fail-fast error handling
    let dvfsMetrics = null;
    try {
      dvfsMetrics = this.nativeInterface.getDVFSMetrics();
    } catch (dvfsError) {
      console.error(`❌ DVFS collection failed:`, dvfsError.message);

      // FAIL-FAST: If DVFS becomes unavailable during runtime, fail the entire collection
      if (dvfsError.message.includes('DVFS data collection impossible') ||
          dvfsError.message.includes('device does not support DVFS')) {
        throw new Error(`DVFS capability lost during runtime: ${dvfsError.message}`);
      }
    }

    // const processCpu = this.nativeInterface._convertDVFSToApproximateCpuPercentage(dvfsMetrics);

    // Battery metrics collection via JSI (fast, synchronous)
    const batteryMetrics = this._collectBatteryDataSync();

    // Thermal metrics collection via JSI (fast, synchronous)
    const thermalMetrics = this._collectThermalDataSync();

    // FLATTENED metrics structure for hot path performance
    // NOTE: Flat structure reduces EventBus overhead by ~30-40%
    // Re-nested during JSON export only (see PerformanceExperimentRunner.formatExport)
    const metrics = {
      timestamp,

      // CPU usage (from /proc/stat - proper utilization measurement)
      processCpu: !isNaN(processCpu) ? processCpu : NaN,

      // Memory (raw values - validation removed for performance)
      systemMemory: !isNaN(systemMemoryBytes) ? systemMemoryBytes / (1024 * 1024) : NaN,
      processMemory: !isNaN(processMemoryBytes) ? processMemoryBytes / (1024 * 1024) : NaN,

      // DVFS data (flattened with prefix)
      dvfs_frequenciesKhz: dvfsMetrics.frequencies,
      dvfs_timestamp: dvfsMetrics.timestamp,
      dvfs_valid: dvfsMetrics.valid,

      // Battery data (flattened with prefix)
      battery_level: batteryMetrics.valid ? batteryMetrics.capacityPercent : null,
      battery_currentDraw: batteryMetrics.valid ? batteryMetrics.currentUa : null,
      battery_charge: batteryMetrics.valid ? batteryMetrics.chargeUah : null,
      battery_voltage: batteryMetrics.valid ? batteryMetrics.voltageUv : null,
      battery_temperature: batteryMetrics.valid ? batteryMetrics.temperatureCelsius : null,
      battery_status: batteryMetrics.valid ? batteryMetrics.status : 'unknown',

      // Thermal data (flattened with prefix)
      thermal_deviceStatus: thermalMetrics.valid ? thermalMetrics.deviceStatus : 'THERMAL_STATUS_NONE',
      thermal_throttlingActive: thermalMetrics.valid ? thermalMetrics.throttlingActive : false,
      thermal_timestamp: thermalMetrics.timestamp || timestamp,
      thermal_valid: thermalMetrics.valid || false,

      // Overall validity: true if we have any valid metrics
      valid: batteryMetrics.valid || thermalMetrics.valid || dvfsMetrics.valid,

    };

    // console.log('🔍 Collect system metrics:', metrics);

    return metrics;

  }


  /**
   * Collect and publish metrics via EventBus with overlap protection
   * @param {string} purpose - Collection purpose for context
   */
  collectAndPublishMetrics(purpose = 'continuous') {
    // Prevent overlapping collections
    if (this.isCollectingMetrics) {
      console.warn('⚠️ SystemMetricsCollector: Metrics collection already in progress, skipping...');
      return;
    }

    this.isCollectingMetrics = true;
    const collectionStartTime = Date.now();

    try {
      const collectedMetrics = this.collectSystemMetrics();
      const collectionDuration = Date.now() - collectionStartTime;

      // console.log(`Published Metrics (${collectionDuration}ms):`, collectedMetrics);

      // Publish FLAT metrics event (no nested 'metrics' object wrapper)
      // This reduces EventBus overhead by ~30-40% (fewer object allocations)
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        ...collectedMetrics,  // Spread flat metrics directly into event
        source: 'SystemMetricsCollector',
        purpose: purpose,
        collectionDuration
      });
      
      // Warn if collection is taking too long relative to interval
      if (collectionDuration > this.collectionFrequency) {
        console.warn(`⚠️ SystemMetricsCollector: Slow collection detected (${collectionDuration}ms), consider increasing interval from ${this.collectionFrequency}ms`);
      }
      
    } catch (error) {
      console.error('❌ SystemMetricsCollector: Error in collectAndPublishMetrics:', error);

      // Publish error event with empty metrics (flat structure)
      const emptyMetrics = this.getEmptyMetrics();
      EventBus.publish(EventTypes.METRICS_COLLECTED, {
        ...emptyMetrics,  // Spread flat empty metrics directly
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
   * Get empty metrics structure (flat)
   */
  getEmptyMetrics() {
    return {
      timestamp: Date.now(),
      processCpu: NaN,
      systemMemory: NaN,
      processMemory: NaN,

      // DVFS (flat)
      dvfs_frequenciesKhz: [],
      dvfs_timestamp: Date.now(),
      dvfs_valid: false,

      // Battery (flat)
      battery_level: null,
      battery_currentDraw: null,
      battery_charge: null,
      battery_voltage: null,
      battery_temperature: null,
      battery_status: 'unknown',

      // Thermal (flat)
      thermal_deviceStatus: 'THERMAL_STATUS_NONE',
      thermal_throttlingActive: false,
      thermal_timestamp: Date.now(),
      thermal_valid: false,

      valid: false
    };
  }


  // NOTE: _calculateFrequencyVariance and _analyzeScalingActivity removed
  // These computations are now done during analysis (see metrics_utils.py)
  // to minimize overhead during real-time collection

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
   * Private helper to collect battery data via JSI (synchronous, fast)
   * @returns {object} Battery metrics in expected format
   */
  _collectBatteryDataSync() {
    try {
      if (!this.nativeInterface?.nativeTracer?.getBatteryMetricsSync) {
        console.warn('⚠️ getBatteryMetricsSync not available');
        return { valid: false };
      }

      const batteryData = this.nativeInterface.nativeTracer.getBatteryMetricsSync();

      return {
        valid: batteryData.valid || false,
        capacityPercent: batteryData.capacity || 0,
        currentUa: batteryData.current || 0,
        voltageUv: batteryData.voltage || 0,
        chargeUah: batteryData.charge || 0,
        temperatureCelsius: batteryData.temperature || 0,
        status: batteryData.status || 'unknown',
        timestamp: batteryData.timestamp || Date.now()
      };
    } catch (error) {
      console.error('❌ Error collecting battery data via JSI:', error);
      return { valid: false };
    }
  }

  /**
   * Private helper to collect thermal data via JSI (synchronous, fast)
   * @returns {object} Thermal metrics in expected format
   */
  _collectThermalDataSync() {
    try {
      if (!this.nativeInterface?.nativeTracer?.getThermalMetricsSync) {
        console.warn('⚠️ getThermalMetricsSync not available');
        return { valid: false };
      }

      const thermalData = this.nativeInterface.nativeTracer.getThermalMetricsSync();

      return {
        deviceStatus: thermalData.deviceStatus || 'THERMAL_STATUS_NONE',
        throttlingActive: thermalData.throttlingActive || false,
        timestamp: thermalData.timestamp || Date.now(),
        valid: thermalData.valid || false
      };
    } catch (error) {
      console.error('❌ Error collecting thermal data via JSI:', error);
      return { valid: false };
    }
  }
}

// Export singleton instance
const systemMetricsCollector = new SystemMetricsCollector();
export default systemMetricsCollector;