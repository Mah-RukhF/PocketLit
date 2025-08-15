// CPUBaselineManager.test.js - Tests for DVFS-enhanced CPU baseline management (Ticket-007)

import CPUBaselineManager from '../src/services/CPUBaselineManager';
import SystemMetricsCollector from '../src/services/SystemMetricsCollector';
import PerfettoNativeInterface from '../src/services/PerfettoNativeInterface';

// Mock DVFS-capable native interface for testing
class MockDVFSInterface {
  constructor(shouldFail = false) {
    this.shouldFail = shouldFail;
    this.baselineValue = 15.5; // Mock baseline CPU percentage
  }

  validateDVFSCapability() {
    if (this.shouldFail) {
      throw new Error('Mock DVFS validation failure');
    }
    return true;
  }

  getDVFSMetrics() {
    if (this.shouldFail) {
      throw new Error('Mock DVFS collection failure');
    }
    
    return {
      core_count: 8,
      frequencies_khz: [1800000, 1900000, 2000000, 2100000, 1700000, 1600000, 1500000, 1400000],
      avg_frequency_khz: 1850000,
      active_cores: 8,
      cores_online: 8,
      timestamp: Date.now(),
      valid: true
    };
  }

  getProcessCpuUsage() {
    if (this.shouldFail) {
      return NaN;
    }
    
    // Convert DVFS to CPU percentage for baseline
    const dvfsData = this.getDVFSMetrics();
    const maxExpectedFreq = 2500000;
    const freqUtilization = Math.min(dvfsData.avg_frequency_khz / maxExpectedFreq, 1.0);
    return freqUtilization * 100 + Math.random() * 5; // Add some variance
  }

  warmupCpuBaselines() {
    return !this.shouldFail;
  }

  setGlobalCpuBaseline(value) {
    if (this.shouldFail) {
      return false;
    }
    this.baselineValue = value;
    return true;
  }
}

describe('CPUBaselineManager with DVFS Integration', () => {
  let mockInterface;
  let originalConsoleLog;
  let originalConsoleWarn;

  beforeEach(() => {
    // Reset CPUBaselineManager state
    CPUBaselineManager.reset();
    
    // Create mock interface
    mockInterface = new MockDVFSInterface(false);
    
    // Mock SystemMetricsCollector to use our mock interface
    SystemMetricsCollector.initialize(mockInterface);
    
    // Suppress console output during tests
    originalConsoleLog = console.log;
    originalConsoleWarn = console.warn;
    console.log = jest.fn();
    console.warn = jest.fn();
  });

  afterEach(() => {
    // Restore console output
    console.log = originalConsoleLog;
    console.warn = originalConsoleWarn;
    
    // Reset state
    CPUBaselineManager.reset();
  });

  describe('DVFS-Based Baseline Establishment', () => {
    test('should establish DVFS-based CPU baselines successfully', async () => {
      const success = await CPUBaselineManager.initialize();
      
      expect(success).toBe(true);
      expect(CPUBaselineManager.isReady()).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(true);
      expect(typeof baselineValues.averageProcessCpu).toBe('number');
      expect(baselineValues.averageProcessCpu).toBeGreaterThan(0);
      expect(baselineValues.measurementCount).toBeGreaterThan(0);
    });

    test('should handle DVFS validation failure during baseline establishment', async () => {
      // Switch to failure mode
      mockInterface = new MockDVFSInterface(true);
      SystemMetricsCollector.initialize(mockInterface);
      
      const success = await CPUBaselineManager.initialize();
      
      expect(success).toBe(false);
      expect(CPUBaselineManager.isReady()).toBe(false);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(false);
    });

    test('should validate baseline stability with DVFS data', async () => {
      const success = await CPUBaselineManager.initialize();
      expect(success).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      
      // DVFS-based baselines should be more stable than traditional CPU percentages
      expect(baselineValues.stability).toBeGreaterThan(0.8); // Expect good stability
      expect(baselineValues.averageProcessCpu).toBeGreaterThan(50); // DVFS typically shows higher utilization
    });

    test('should retry baseline establishment on failure', async () => {
      let attemptCount = 0;
      const originalCollectMetrics = SystemMetricsCollector.collectSystemMetrics;
      
      // Mock first few calls to fail, then succeed
      SystemMetricsCollector.collectSystemMetrics = jest.fn().mockImplementation(async () => {
        attemptCount++;
        if (attemptCount <= 2) {
          return { processCpu: NaN, valid: false };
        }
        return originalCollectMetrics.call(SystemMetricsCollector);
      });
      
      const success = await CPUBaselineManager.initialize();
      
      expect(success).toBe(true);
      expect(attemptCount).toBeGreaterThan(2);
      
      // Restore original method
      SystemMetricsCollector.collectSystemMetrics = originalCollectMetrics;
    });
  });

  describe('DVFS Baseline Quality Metrics', () => {
    test('should calculate baseline stability from DVFS data', async () => {
      await CPUBaselineManager.initialize();
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      
      expect(baselineValues).toHaveProperty('stability');
      expect(typeof baselineValues.stability).toBe('number');
      expect(baselineValues.stability).toBeGreaterThanOrEqual(0);
      expect(baselineValues.stability).toBeLessThanOrEqual(1);
    });

    test('should provide DVFS-specific baseline metadata', async () => {
      await CPUBaselineManager.initialize();
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      
      // Should include metadata about DVFS data quality
      expect(baselineValues).toHaveProperty('measurementCount');
      expect(baselineValues).toHaveProperty('collectionTime');
      expect(baselineValues.measurementCount).toBeGreaterThan(0);
    });
  });

  describe('Baseline Validation and Error Handling', () => {
    test('should detect unreliable DVFS baselines', async () => {
      // Mock inconsistent DVFS data
      let callCount = 0;
      const originalGetProcessCpu = mockInterface.getProcessCpuUsage;
      
      mockInterface.getProcessCpuUsage = () => {
        callCount++;
        // Return wildly varying values to trigger instability detection
        return callCount % 2 === 0 ? 10 : 90;
      };
      
      const success = await CPUBaselineManager.initialize();
      
      // Should either fail or warn about instability
      if (success) {
        const baselineValues = CPUBaselineManager.getBaselineValues();
        expect(baselineValues.stability).toBeLessThan(0.7); // Should detect instability
      } else {
        expect(success).toBe(false); // May fail due to instability
      }
      
      // Restore original method
      mockInterface.getProcessCpuUsage = originalGetProcessCpu;
    });

    test('should timeout baseline establishment gracefully', async () => {
      // Mock very slow DVFS data collection
      const originalCollectMetrics = SystemMetricsCollector.collectSystemMetrics;
      
      SystemMetricsCollector.collectSystemMetrics = jest.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100)); // Slow operation
        return { processCpu: NaN, valid: false }; // Always fail
      });
      
      const startTime = Date.now();
      const success = await CPUBaselineManager.initialize();
      const endTime = Date.now();
      
      expect(success).toBe(false);
      expect(endTime - startTime).toBeLessThan(10000); // Should timeout before 10 seconds
      
      // Restore original method
      SystemMetricsCollector.collectSystemMetrics = originalCollectMetrics;
    });
  });

  describe('Integration with Academic Sessions', () => {
    test('should provide baseline validation for academic sessions', async () => {
      await CPUBaselineManager.initialize();
      
      expect(CPUBaselineManager.isReady()).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(true);
      
      // Academic sessions should be able to rely on these baselines
      expect(baselineValues.averageProcessCpu).not.toBeNaN();
      expect(baselineValues.measurementCount).toBeGreaterThan(5); // Sufficient data points
    });

    test('should warn when baselines not ready for academic use', async () => {
      // Don't initialize baselines
      expect(CPUBaselineManager.isReady()).toBe(false);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(false);
      
      // Academic sessions should detect this condition
      expect(baselineValues.averageProcessCpu).toBeNaN();
    });
  });

  describe('DVFS Baseline Persistence and Recovery', () => {
    test('should handle baseline reset and re-establishment', async () => {
      // Establish initial baselines
      const initialSuccess = await CPUBaselineManager.initialize();
      expect(initialSuccess).toBe(true);
      
      const initialValues = CPUBaselineManager.getBaselineValues();
      expect(initialValues.isEstablished).toBe(true);
      
      // Reset baselines
      CPUBaselineManager.reset();
      expect(CPUBaselineManager.isReady()).toBe(false);
      
      // Re-establish baselines
      const secondSuccess = await CPUBaselineManager.initialize();
      expect(secondSuccess).toBe(true);
      
      const newValues = CPUBaselineManager.getBaselineValues();
      expect(newValues.isEstablished).toBe(true);
    });

    test('should provide diagnostic information for troubleshooting', async () => {
      await CPUBaselineManager.initialize();
      
      const diagnostics = CPUBaselineManager.getDiagnostics();
      
      expect(diagnostics).toHaveProperty('isEstablished');
      expect(diagnostics).toHaveProperty('lastInitializationTime');
      expect(diagnostics).toHaveProperty('initializationAttempts');
      expect(diagnostics).toHaveProperty('dataQuality');
      
      // Should include DVFS-specific diagnostics
      expect(diagnostics.dataQuality).toHaveProperty('stabilityScore');
      expect(diagnostics.dataQuality).toHaveProperty('measurementCount');
    });
  });

  describe('Performance and Resource Management', () => {
    test('should establish baselines efficiently', async () => {
      const startTime = Date.now();
      
      const success = await CPUBaselineManager.initialize();
      
      const endTime = Date.now();
      const initializationTime = endTime - startTime;
      
      expect(success).toBe(true);
      expect(initializationTime).toBeLessThan(5000); // Should complete within 5 seconds
    });

    test('should not cause memory leaks during baseline establishment', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      
      // Initialize baselines multiple times
      for (let i = 0; i < 10; i++) {
        CPUBaselineManager.reset();
        await CPUBaselineManager.initialize();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be minimal (less than 5MB)
      expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024);
    });
  });
});