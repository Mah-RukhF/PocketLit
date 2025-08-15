// SystemMetricsCollector.test.js - Tests for DVFS-enhanced metrics collection (Ticket-007)

import SystemMetricsCollector from '../src/services/SystemMetricsCollector';

// Mock DVFS-capable native interface
class MockSystemMetricsInterface {
  constructor(options = {}) {
    this.shouldFailDVFS = options.failDVFS || false;
    this.shouldFailMemory = options.failMemory || false;
    this.shouldFailCpu = options.failCpu || false;
    this.dvfsMetrics = this.generateMockDVFSData();
  }

  generateMockDVFSData() {
    return {
      core_count: 8,
      frequencies_khz: [1800000, 1900000, 2000000, 2100000, 1700000, 1600000, 1500000, 1400000],
      avg_frequency_khz: 1850000,
      active_cores: 6,
      cores_online: 8,
      timestamp: Date.now(),
      valid: true,
      error_message: null
    };
  }

  validateDVFSCapability() {
    if (this.shouldFailDVFS) {
      throw new Error('Mock DVFS validation failure');
    }
    return true;
  }

  getDVFSMetrics() {
    if (this.shouldFailDVFS) {
      throw new Error('Mock DVFS data collection failure');
    }
    return { ...this.dvfsMetrics, timestamp: Date.now() };
  }

  getCpuCoreCount() {
    if (this.shouldFailDVFS) {
      throw new Error('Mock core count failure');
    }
    return this.dvfsMetrics.core_count;
  }

  getProcessCpuUsage() {
    if (this.shouldFailCpu) {
      return NaN;
    }
    
    // Convert DVFS to approximate CPU percentage
    const dvfsData = this.getDVFSMetrics();
    const maxExpectedFreq = 2500000;
    const freqUtilization = Math.min(dvfsData.avg_frequency_khz / maxExpectedFreq, 1.0);
    const coreUtilization = dvfsData.active_cores / dvfsData.core_count;
    return (freqUtilization * 0.7 + coreUtilization * 0.3) * 100;
  }

  getCurrentMemoryUsage() {
    if (this.shouldFailMemory) {
      return NaN;
    }
    return 4096 * 1024 * 1024; // 4GB
  }

  getProcessMemoryUsage() {
    if (this.shouldFailMemory) {
      return NaN;
    }
    return 512 * 1024 * 1024; // 512MB
  }

  // Simulate frequency changes
  updateFrequencies(newFrequencies) {
    this.dvfsMetrics.frequencies_khz = newFrequencies;
    this.dvfsMetrics.avg_frequency_khz = newFrequencies.reduce((a, b) => a + b, 0) / newFrequencies.length;
    this.dvfsMetrics.timestamp = Date.now();
  }

  // Simulate invalid DVFS data
  makeInvalidDVFS() {
    this.dvfsMetrics.valid = false;
    this.dvfsMetrics.error_message = 'Mock DVFS data marked invalid';
  }
}

describe('SystemMetricsCollector DVFS Integration', () => {
  let mockInterface;
  let originalConsoleLog;
  let originalConsoleWarn;
  let originalConsoleError;

  beforeEach(() => {
    // Create clean mock interface
    mockInterface = new MockSystemMetricsInterface();
    
    // Initialize SystemMetricsCollector with mock
    SystemMetricsCollector.initialize(mockInterface);
    
    // Clear any existing history
    SystemMetricsCollector.clearHistory();
    SystemMetricsCollector.clearValidationFailures();
    
    // Suppress console output during tests
    originalConsoleLog = console.log;
    originalConsoleWarn = console.warn;
    originalConsoleError = console.error;
    console.log = jest.fn();
    console.warn = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    // Restore console output
    console.log = originalConsoleLog;
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
    
    // Clean up
    SystemMetricsCollector.clearHistory();
  });

  describe('DVFS Metrics Collection', () => {
    test('should collect DVFS metrics successfully', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(metrics).toHaveProperty('dvfs');
      expect(metrics.dvfs).not.toBeNull();
      expect(metrics.dvfs).toHaveProperty('coreCount', 8);
      expect(metrics.dvfs).toHaveProperty('frequenciesKhz');
      expect(metrics.dvfs).toHaveProperty('avgFrequencyKhz');
      expect(metrics.dvfs).toHaveProperty('activeCores');
      expect(metrics.dvfs).toHaveProperty('valid', true);
      
      expect(Array.isArray(metrics.dvfs.frequenciesKhz)).toBe(true);
      expect(metrics.dvfs.frequenciesKhz.length).toBe(8);
      expect(metrics.dvfs.avgFrequencyKhz).toBeGreaterThan(0);
    });

    test('should include computed DVFS analysis metrics', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(metrics.dvfs).toHaveProperty('frequencyVariance');
      expect(metrics.dvfs).toHaveProperty('coreUtilization');
      expect(metrics.dvfs).toHaveProperty('scalingActivity');
      
      expect(typeof metrics.dvfs.frequencyVariance).toBe('number');
      expect(typeof metrics.dvfs.coreUtilization).toBe('number');
      expect(typeof metrics.dvfs.scalingActivity).toBe('object');
      
      expect(metrics.dvfs.coreUtilization).toBeGreaterThanOrEqual(0);
      expect(metrics.dvfs.coreUtilization).toBeLessThanOrEqual(1);
    });

    test('should handle DVFS collection failure gracefully', async () => {
      // Switch to failure mode
      mockInterface = new MockSystemMetricsInterface({ failDVFS: true });
      SystemMetricsCollector.initialize(mockInterface);
      
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(metrics.dvfs).toBeNull();
      expect(metrics.valid).toBe(true); // Should still be valid due to memory metrics
      expect(isNaN(metrics.processCpu)).toBe(true); // CPU should be NaN when DVFS fails
    });

    test('should retry DVFS collection on transient failures', async () => {
      let callCount = 0;
      const originalGetDVFS = mockInterface.getDVFSMetrics;
      
      // Fail first call, succeed on retry
      mockInterface.getDVFSMetrics = () => {
        callCount++;
        if (callCount === 1) {
          throw new Error('Transient DVFS failure');
        }
        return originalGetDVFS.call(mockInterface);
      };
      
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(callCount).toBeGreaterThan(1); // Should have retried
      expect(metrics.dvfs).not.toBeNull(); // Should succeed after retry
      expect(metrics.retried).toBe(true);
    });
  });

  describe('DVFS Data Validation', () => {
    test('should validate DVFS data structure strictly', () => {
      const validDvfsData = {
        core_count: 4,
        frequencies_khz: [1500000, 1600000, 1700000, 1800000],
        avg_frequency_khz: 1650000,
        active_cores: 4,
        cores_online: 4,
        timestamp: Date.now(),
        valid: true
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(validDvfsData);
      expect(isValid).toBe(true);
    });

    test('should reject DVFS data with missing fields', () => {
      const invalidDvfsData = {
        core_count: 4,
        // Missing frequencies_khz field
        valid: true,
        timestamp: Date.now()
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
    });

    test('should reject DVFS data with invalid values', () => {
      const invalidDvfsData = {
        core_count: -1, // Invalid core count
        frequencies_khz: [1500000, -1000000, 1700000], // Invalid frequency
        avg_frequency_khz: 1400000,
        active_cores: 2,
        cores_online: 2,
        timestamp: Date.now(),
        valid: true
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
    });

    test('should reject DVFS data marked as invalid by native layer', () => {
      const invalidDvfsData = {
        core_count: 4,
        frequencies_khz: [1500000, 1600000, 1700000, 1800000],
        avg_frequency_khz: 1650000,
        active_cores: 4,
        cores_online: 4,
        timestamp: Date.now(),
        valid: false, // Marked invalid by native layer
        error_message: 'Native validation failed'
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
    });

    test('should reject DVFS data with stale timestamps', () => {
      const staleDvfsData = {
        core_count: 4,
        frequencies_khz: [1500000, 1600000, 1700000, 1800000],
        avg_frequency_khz: 1650000,
        active_cores: 4,
        cores_online: 4,
        timestamp: Date.now() - 60000, // 1 minute old
        valid: true
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(staleDvfsData);
      expect(isValid).toBe(false);
    });
  });

  describe('DVFS to CPU Conversion', () => {
    test('should convert DVFS metrics to CPU percentage', () => {
      const dvfsData = {
        valid: true,
        avg_frequency_khz: 2000000, // 2 GHz
        active_cores: 4,
        core_count: 8,
        cores_online: 8
      };
      
      const cpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(dvfsData);
      
      expect(typeof cpuPercent).toBe('number');
      expect(cpuPercent).toBeGreaterThanOrEqual(0);
      expect(cpuPercent).toBeLessThanOrEqual(100);
      expect(isNaN(cpuPercent)).toBe(false);
    });

    test('should handle edge cases in DVFS to CPU conversion', () => {
      // Very high frequency
      const highFreqData = {
        valid: true,
        avg_frequency_khz: 5000000, // 5 GHz (unrealistic but should be capped)
        active_cores: 8,
        core_count: 8
      };
      
      const highCpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(highFreqData);
      expect(highCpuPercent).toBeLessThanOrEqual(100);
      
      // Very low frequency
      const lowFreqData = {
        valid: true,
        avg_frequency_khz: 100000, // 100 MHz
        active_cores: 1,
        core_count: 8
      };
      
      const lowCpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(lowFreqData);
      expect(lowCpuPercent).toBeGreaterThanOrEqual(0);
    });

    test('should return NaN for invalid DVFS data', () => {
      const invalidData = null;
      const cpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(invalidData);
      expect(isNaN(cpuPercent)).toBe(true);
    });
  });

  describe('DVFS Analysis Helpers', () => {
    test('should calculate frequency variance correctly', () => {
      const frequencies = [1500000, 1600000, 1700000, 1800000, 1900000];
      const variance = SystemMetricsCollector._calculateFrequencyVariance(frequencies);
      
      expect(typeof variance).toBe('number');
      expect(variance).toBeGreaterThanOrEqual(0);
    });

    test('should handle empty frequency arrays', () => {
      const variance = SystemMetricsCollector._calculateFrequencyVariance([]);
      expect(variance).toBe(0);
    });

    test('should handle single frequency value', () => {
      const variance = SystemMetricsCollector._calculateFrequencyVariance([1500000]);
      expect(variance).toBe(0);
    });

    test('should analyze scaling activity patterns', () => {
      const dvfsData = {
        frequencies_khz: [1000000, 1500000, 2000000, 2500000],
        avg_frequency_khz: 1750000
      };
      
      const scalingAnalysis = SystemMetricsCollector._analyzeScalingActivity(dvfsData);
      
      expect(scalingAnalysis).toHaveProperty('scalingActive');
      expect(scalingAnalysis).toHaveProperty('pattern');
      expect(scalingAnalysis).toHaveProperty('efficiency');
      expect(scalingAnalysis).toHaveProperty('frequencyRange');
      
      expect(scalingAnalysis.scalingActive).toBe(true); // Should detect scaling
      expect(typeof scalingAnalysis.efficiency).toBe('number');
    });
  });

  describe('Error Handling and Logging', () => {
    test('should log DVFS validation failures with detailed information', async () => {
      // Make DVFS data invalid
      mockInterface.makeInvalidDVFS();
      
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(metrics.dvfs).toBeNull();
      
      // Check that validation failure was logged
      const stats = SystemMetricsCollector.getValidationFailureStats();
      expect(stats.dvfs.totalFailures).toBeGreaterThan(0);
    });

    test('should track validation failure patterns', async () => {
      // Generate multiple validation failures
      for (let i = 0; i < 3; i++) {
        mockInterface = new MockSystemMetricsInterface({ failDVFS: true });
        SystemMetricsCollector.initialize(mockInterface);
        await SystemMetricsCollector.collectSystemMetrics();
      }
      
      const stats = SystemMetricsCollector.getValidationFailureStats();
      expect(stats.dvfs.totalFailures).toBe(3);
      expect(stats.dvfs.recentFailures.length).toBeLessThanOrEqual(5); // Should limit recent failures
    });

    test('should clear validation failure history', async () => {
      // Generate validation failure
      mockInterface = new MockSystemMetricsInterface({ failDVFS: true });
      SystemMetricsCollector.initialize(mockInterface);
      await SystemMetricsCollector.collectSystemMetrics();
      
      let stats = SystemMetricsCollector.getValidationFailureStats();
      expect(stats.dvfs.totalFailures).toBeGreaterThan(0);
      
      // Clear failures
      SystemMetricsCollector.clearValidationFailures();
      
      stats = SystemMetricsCollector.getValidationFailureStats();
      expect(stats.dvfs.totalFailures).toBe(0);
    });
  });

  describe('Backward Compatibility', () => {
    test('should maintain CPU percentage field for compatibility', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      // Should have processCpu field
      expect(metrics).toHaveProperty('processCpu');
      expect(typeof metrics.processCpu).toBe('number');
      expect(isNaN(metrics.processCpu)).toBe(false);
      
      // Should also have rich DVFS data
      expect(metrics).toHaveProperty('dvfs');
      expect(metrics.dvfs).not.toBeNull();
    });

    test('should fall back to NaN when all data sources fail', async () => {
      mockInterface = new MockSystemMetricsInterface({ 
        failDVFS: true, 
        failMemory: true, 
        failCpu: true 
      });
      SystemMetricsCollector.initialize(mockInterface);
      
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(isNaN(metrics.processCpu)).toBe(true);
      expect(isNaN(metrics.systemMemory)).toBe(true);
      expect(isNaN(metrics.processMemory)).toBe(true);
      expect(metrics.dvfs).toBeNull();
      expect(metrics.valid).toBe(false);
    });
  });

  describe('Performance and Resource Management', () => {
    test('should collect metrics efficiently', async () => {
      const startTime = Date.now();
      
      // Collect multiple metrics
      for (let i = 0; i < 10; i++) {
        await SystemMetricsCollector.collectSystemMetrics();
      }
      
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      
      // Should complete 10 collections quickly (less than 1 second)
      expect(totalTime).toBeLessThan(1000);
    });

    test('should manage metrics history size', async () => {
      const maxHistorySize = 1000;
      
      // Collect more metrics than max history size
      for (let i = 0; i < maxHistorySize + 100; i++) {
        await SystemMetricsCollector.collectSystemMetrics();
      }
      
      const history = SystemMetricsCollector.getMetricsHistory();
      expect(history.length).toBeLessThanOrEqual(maxHistorySize);
    });

    test('should not cause memory leaks with continuous collection', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Collect many metrics
      for (let i = 0; i < 100; i++) {
        await SystemMetricsCollector.collectSystemMetrics();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Integration with Other Services', () => {
    test('should provide metrics in format expected by academic sessions', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      // Academic sessions expect this structure
      expect(metrics).toHaveProperty('timestamp');
      expect(metrics).toHaveProperty('processCpu');
      expect(metrics).toHaveProperty('systemMemory');
      expect(metrics).toHaveProperty('processMemory');
      expect(metrics).toHaveProperty('dvfs');
      expect(metrics).toHaveProperty('valid');
      
      // DVFS data should be in expected format
      if (metrics.dvfs) {
        expect(metrics.dvfs).toHaveProperty('avgFrequencyKhz');
        expect(metrics.dvfs).toHaveProperty('coreCount');
        expect(metrics.dvfs).toHaveProperty('activeCores');
        expect(metrics.dvfs).toHaveProperty('frequenciesKhz');
      }
    });

    test('should support continuous collection for monitoring', () => {
      expect(typeof SystemMetricsCollector.startContinuousCollection).toBe('function');
      expect(typeof SystemMetricsCollector.stopContinuousCollection).toBe('function');
      
      // Should not throw when starting/stopping collection
      expect(() => {
        SystemMetricsCollector.startContinuousCollection(1000);
        SystemMetricsCollector.stopContinuousCollection();
      }).not.toThrow();
    });
  });
});