// DVFSIntegration.test.js - Comprehensive DVFS system integration tests (Ticket-007)
// Tests end-to-end DVFS data collection, validation, and academic research integration

import SystemMetricsCollector from '../src/services/SystemMetricsCollector';
import AcademicSessionManager from '../src/services/AcademicSessionManager';
import PerfettoNativeInterface from '../src/services/PerfettoNativeInterface';
import CPUBaselineManager from '../src/services/CPUBaselineManager';
import EventBus from '../src/services/EventBus';
import { EventTypes } from '../src/types/events';

// Mock native interface for CI/CD environments that simulate DVFS availability
class MockDVFSNativeInterface {
  constructor(simulateFailure = false) {
    this.simulateFailure = simulateFailure;
    this.isInitialized = !simulateFailure;
    this.mockCoreCount = 8;
    this.mockFrequencies = [1800000, 1900000, 2000000, 2100000, 1700000, 1600000, 1500000, 1400000];
    this.mockTimestamp = Date.now();
  }

  validateDVFSCapability() {
    if (this.simulateFailure) {
      throw new Error('Mock DVFS validation failure - device does not support DVFS');
    }
    return true;
  }

  getCpuCoreCount() {
    if (this.simulateFailure) {
      throw new Error('Mock core count failure');
    }
    return this.mockCoreCount;
  }

  getDVFSMetrics() {
    if (this.simulateFailure) {
      throw new Error('Mock DVFS data collection failure');
    }
    
    return {
      core_count: this.mockCoreCount,
      frequencies_khz: [...this.mockFrequencies],
      avg_frequency_khz: this.mockFrequencies.reduce((a, b) => a + b, 0) / this.mockFrequencies.length,
      active_cores: this.mockCoreCount,
      cores_online: this.mockCoreCount,
      timestamp: this.mockTimestamp,
      valid: true,
      error_message: null
    };
  }

  getProcessCpuUsage() {
    if (this.simulateFailure) {
      return NaN;
    }
    // Convert DVFS to approximate CPU percentage
    const dvfsData = this.getDVFSMetrics();
    const maxExpectedFreq = 2500000;
    const freqUtilization = Math.min(dvfsData.avg_frequency_khz / maxExpectedFreq, 1.0);
    return freqUtilization * 100;
  }

  getCurrentMemoryUsage() {
    return this.simulateFailure ? NaN : 4096 * 1024 * 1024; // 4GB
  }

  getProcessMemoryUsage() {
    return this.simulateFailure ? NaN : 512 * 1024 * 1024; // 512MB
  }

  // Simulate frequency changes for thermal throttling tests
  simulateFrequencyDrop(dropPercent = 20) {
    if (!this.simulateFailure) {
      this.mockFrequencies = this.mockFrequencies.map(freq => 
        Math.round(freq * (1 - dropPercent / 100))
      );
      this.mockTimestamp = Date.now();
    }
  }

  // Reset to normal frequencies
  resetFrequencies() {
    this.mockFrequencies = [1800000, 1900000, 2000000, 2100000, 1700000, 1600000, 1500000, 1400000];
    this.mockTimestamp = Date.now();
  }
}

describe('DVFS Integration Tests', () => {
  let mockNativeInterface;
  let originalNativeInterface;

  beforeEach(() => {
    // Reset all services to clean state
    SystemMetricsCollector.clearHistory();
    SystemMetricsCollector.clearValidationFailures();
    AcademicSessionManager.resetAcademicTracking();
    
    // Store original native interface
    originalNativeInterface = PerfettoNativeInterface.nativeTracer;
    
    // Create mock native interface
    mockNativeInterface = new MockDVFSNativeInterface(false);
    
    // Mock the native interface
    PerfettoNativeInterface.nativeTracer = mockNativeInterface;
    PerfettoNativeInterface.isInitialized = true;
    
    // Initialize SystemMetricsCollector with mock interface
    SystemMetricsCollector.initialize(PerfettoNativeInterface);
  });

  afterEach(() => {
    // Restore original native interface
    PerfettoNativeInterface.nativeTracer = originalNativeInterface;
    
    // Clean up any active academic sessions
    if (AcademicSessionManager.getSessionInfo().isActive) {
      AcademicSessionManager.resetAcademicTracking();
    }
    
    // Clear event listeners
    EventBus.destroy();
  });

  describe('DVFS Capability Validation', () => {
    test('should validate DVFS capability successfully', async () => {
      const result = PerfettoNativeInterface.validateDVFSCapability();
      expect(result).toBe(true);
    });

    test('should get CPU core count successfully', () => {
      const coreCount = PerfettoNativeInterface.getCpuCoreCount();
      expect(coreCount).toBe(8);
      expect(typeof coreCount).toBe('number');
      expect(coreCount).toBeGreaterThan(0);
    });

    test('should collect DVFS metrics successfully', () => {
      const dvfsData = PerfettoNativeInterface.getDVFSMetrics();
      
      expect(dvfsData).toHaveProperty('core_count');
      expect(dvfsData).toHaveProperty('frequencies_khz');
      expect(dvfsData).toHaveProperty('avg_frequency_khz');
      expect(dvfsData).toHaveProperty('valid');
      expect(dvfsData.valid).toBe(true);
      expect(Array.isArray(dvfsData.frequencies_khz)).toBe(true);
      expect(dvfsData.frequencies_khz.length).toBeGreaterThan(0);
      expect(dvfsData.core_count).toBe(8);
    });

    test('should fail gracefully when DVFS unavailable', () => {
      // Switch to failure mode
      mockNativeInterface = new MockDVFSNativeInterface(true);
      PerfettoNativeInterface.nativeTracer = mockNativeInterface;
      
      expect(() => {
        PerfettoNativeInterface.validateDVFSCapability();
      }).toThrow('Mock DVFS validation failure');
      
      expect(() => {
        PerfettoNativeInterface.getDVFSMetrics();
      }).toThrow('Mock DVFS data collection failure');
    });
  });

  describe('DVFS Metrics Validation', () => {
    test('should validate DVFS data structure strictly', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      expect(metrics).toHaveProperty('dvfs');
      expect(metrics.dvfs).not.toBeNull();
      expect(metrics.dvfs).toHaveProperty('coreCount');
      expect(metrics.dvfs).toHaveProperty('frequenciesKhz');
      expect(metrics.dvfs).toHaveProperty('avgFrequencyKhz');
      expect(metrics.dvfs).toHaveProperty('valid');
      expect(metrics.dvfs.valid).toBe(true);
    });

    test('should detect and log DVFS validation failures', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      // Force validation failure by providing invalid data
      const invalidDvfsData = {
        core_count: -1, // Invalid core count
        frequencies_khz: [], // Empty frequencies
        valid: false
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
      
      consoleSpy.mockRestore();
    });

    test('should convert DVFS to CPU percentage for backward compatibility', () => {
      const dvfsData = {
        valid: true,
        avg_frequency_khz: 2000000,
        active_cores: 4,
        core_count: 8
      };
      
      const cpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(dvfsData);
      
      expect(typeof cpuPercent).toBe('number');
      expect(cpuPercent).toBeGreaterThanOrEqual(0);
      expect(cpuPercent).toBeLessThanOrEqual(100);
      expect(isNaN(cpuPercent)).toBe(false);
    });

    test('should handle invalid DVFS data gracefully', () => {
      const invalidData = null;
      const cpuPercent = SystemMetricsCollector.convertDVFSToCpuPercent(invalidData);
      expect(isNaN(cpuPercent)).toBe(true);
    });
  });

  describe('Academic Session DVFS Integration', () => {
    test('should collect DVFS data during academic session', async () => {
      // Start academic session
      await AcademicSessionManager.startAcademicSession(
        'test_dvfs_session',
        'experiment'
      );
      
      expect(AcademicSessionManager.getSessionInfo().isActive).toBe(true);
      
      // Simulate prefill phase with DVFS data
      const mockSystemMetrics = await SystemMetricsCollector.collectSystemMetrics();
      
      AcademicSessionManager.collectDVFSForPhase('prefill', mockSystemMetrics, {
        tokens: 50,
        duration: 1000,
        tokensPerSecond: 50
      });
      
      // Simulate decode phase with DVFS data
      AcademicSessionManager.collectDVFSForPhase('decode', mockSystemMetrics, {
        tokens: 100,
        duration: 2000,
        tokensPerSecond: 50
      });
      
      // Check that DVFS data was collected
      const academicMetrics = AcademicSessionManager.getAcademicMetrics();
      
      expect(academicMetrics.systemCorrelation.dvfsDataByPhase.prefill.length).toBe(1);
      expect(academicMetrics.systemCorrelation.dvfsDataByPhase.decode.length).toBe(1);
      
      const prefillData = academicMetrics.systemCorrelation.dvfsDataByPhase.prefill[0];
      expect(prefillData).toHaveProperty('phase', 'prefill');
      expect(prefillData).toHaveProperty('avgFrequency');
      expect(prefillData).toHaveProperty('coreCount');
      expect(prefillData).toHaveProperty('tokens', 50);
    });

    test('should analyze DVFS patterns for academic insights', async () => {
      await AcademicSessionManager.startAcademicSession(
        'test_dvfs_analysis',
        'experiment'
      );
      
      // Add multiple DVFS data points
      for (let i = 0; i < 5; i++) {
        const mockMetrics = await SystemMetricsCollector.collectSystemMetrics();
        AcademicSessionManager.collectDVFSForPhase('prefill', mockMetrics, {
          tokens: 10 + i,
          duration: 100 + i * 10
        });
      }
      
      const dvfsAnalysis = AcademicSessionManager.analyzeDVFSPatterns();
      
      expect(dvfsAnalysis).toHaveProperty('frequencyAnalysis');
      expect(dvfsAnalysis).toHaveProperty('thermalAnalysis');
      expect(dvfsAnalysis).toHaveProperty('scalingEfficiency');
      expect(dvfsAnalysis).toHaveProperty('phaseComparison');
      expect(dvfsAnalysis).toHaveProperty('academicInsights');
      
      expect(Array.isArray(dvfsAnalysis.academicInsights)).toBe(true);
    });

    test('should detect thermal throttling events', async () => {
      await AcademicSessionManager.startAcademicSession(
        'test_thermal_throttling',
        'experiment'
      );
      
      // Collect initial DVFS data
      let mockMetrics = await SystemMetricsCollector.collectSystemMetrics();
      AcademicSessionManager.collectDVFSForPhase('decode', mockMetrics, {
        tokens: 10,
        duration: 100
      });
      
      // Simulate thermal throttling (frequency drop)
      mockNativeInterface.simulateFrequencyDrop(25); // 25% drop
      
      // Collect DVFS data after throttling
      mockMetrics = await SystemMetricsCollector.collectSystemMetrics();
      AcademicSessionManager.collectDVFSForPhase('decode', mockMetrics, {
        tokens: 10,
        duration: 100
      });
      
      // Check for thermal event detection
      const analysis = AcademicSessionManager.analyzeDVFSPatterns();
      expect(analysis.thermalAnalysis.throttlingDetected).toBe(true);
      expect(analysis.thermalAnalysis.throttlingEvents).toBeGreaterThan(0);
      
      // Reset frequencies for cleanup
      mockNativeInterface.resetFrequencies();
    });

    test('should export DVFS data in academic session', async () => {
      await AcademicSessionManager.startAcademicSession(
        'test_dvfs_export',
        'experiment'
      );
      
      // Add some DVFS data
      const mockMetrics = await SystemMetricsCollector.collectSystemMetrics();
      AcademicSessionManager.collectDVFSForPhase('prefill', mockMetrics, {
        tokens: 25,
        duration: 500
      });
      
      // Format export data (without actually saving to file system in tests)
      const exportData = await AcademicSessionManager.formatAcademicExport();
      
      expect(exportData).toHaveProperty('performanceData');
      expect(exportData.performanceData).toHaveProperty('academicMetrics');
      expect(exportData.performanceData.academicMetrics).toHaveProperty('dvfsAnalysis');
      expect(exportData.performanceData.academicMetrics).toHaveProperty('systemCorrelation');
      expect(exportData.performanceData.academicMetrics.systemCorrelation).toHaveProperty('dvfsDataByPhase');
    });
  });

  describe('DVFS Baseline Establishment', () => {
    test('should establish DVFS-based baselines successfully', async () => {
      const success = await CPUBaselineManager.initialize();
      expect(success).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues).toHaveProperty('isEstablished', true);
      expect(baselineValues).toHaveProperty('averageProcessCpu');
      expect(typeof baselineValues.averageProcessCpu).toBe('number');
    });

    test('should handle baseline establishment failure gracefully', async () => {
      // Switch to failure mode
      mockNativeInterface = new MockDVFSNativeInterface(true);
      PerfettoNativeInterface.nativeTracer = mockNativeInterface;
      
      // Initialize SystemMetricsCollector with failing interface
      await SystemMetricsCollector.initialize(PerfettoNativeInterface);
      
      const success = await CPUBaselineManager.initialize();
      expect(success).toBe(false);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(false);
    });
  });

  describe('App Startup Integration', () => {
    test('should validate DVFS capability during app startup', async () => {
      let dvfsValidationResult = null;
      let errorOccurred = false;
      
      // Listen for DVFS validation events
      const unsubscribe = EventBus.subscribe(EventTypes.SYSTEM_ERROR, (data) => {
        if (data.type === 'dvfs_validation_failed') {
          errorOccurred = true;
        }
      });
      
      try {
        // Simulate app startup DVFS validation
        PerfettoNativeInterface.validateDVFSCapability();
        const coreCount = PerfettoNativeInterface.getCpuCoreCount();
        const dvfsData = PerfettoNativeInterface.getDVFSMetrics();
        
        dvfsValidationResult = {
          coreCount,
          maxFrequencies: `${Math.max(...dvfsData.frequencies_khz)} kHz`,
          dvfsSupported: true
        };
      } catch (error) {
        dvfsValidationResult = {
          coreCount: 'unknown',
          maxFrequencies: 'unknown',
          dvfsSupported: false,
          error: error.message
        };
      }
      
      unsubscribe();
      
      expect(dvfsValidationResult).not.toBeNull();
      expect(dvfsValidationResult.dvfsSupported).toBe(true);
      expect(dvfsValidationResult.coreCount).toBe(8);
      expect(errorOccurred).toBe(false);
    });

    test('should handle app startup failure when DVFS unavailable', async () => {
      // Switch to failure mode
      mockNativeInterface = new MockDVFSNativeInterface(true);
      PerfettoNativeInterface.nativeTracer = mockNativeInterface;
      
      let errorEventReceived = false;
      
      // Listen for DVFS validation failure events
      const unsubscribe = EventBus.subscribe(EventTypes.SYSTEM_ERROR, (data) => {
        if (data.type === 'dvfs_validation_failed') {
          errorEventReceived = true;
          expect(data).toHaveProperty('message');
          expect(data).toHaveProperty('error');
          expect(data).toHaveProperty('impact');
        }
      });
      
      let dvfsValidationResult = null;
      
      try {
        PerfettoNativeInterface.validateDVFSCapability();
        dvfsValidationResult = { dvfsSupported: true };
      } catch (error) {
        dvfsValidationResult = { 
          dvfsSupported: false, 
          error: error.message 
        };
        
        // Publish error event (simulating app behavior)
        EventBus.publish(EventTypes.SYSTEM_ERROR, {
          type: 'dvfs_validation_failed',
          service: 'AppStartup',
          message: 'DVFS capability validation failed during app startup',
          error: error.message,
          impact: 'Academic research will use basic CPU data instead of DVFS frequency data',
          timestamp: Date.now()
        });
      }
      
      // Allow event to be processed
      await new Promise(resolve => setTimeout(resolve, 10));
      
      unsubscribe();
      
      expect(dvfsValidationResult.dvfsSupported).toBe(false);
      expect(errorEventReceived).toBe(true);
    });
  });

  describe('Backward Compatibility', () => {
    test('should maintain CPU percentage compatibility', async () => {
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      // Should have traditional CPU percentage field for backward compatibility
      expect(metrics).toHaveProperty('processCpu');
      expect(typeof metrics.processCpu).toBe('number');
      expect(isNaN(metrics.processCpu)).toBe(false);
      
      // Should also have rich DVFS data
      expect(metrics).toHaveProperty('dvfs');
      expect(metrics.dvfs).not.toBeNull();
    });

    test('should fall back to NaN when DVFS unavailable', async () => {
      // Switch to failure mode
      mockNativeInterface = new MockDVFSNativeInterface(true);
      PerfettoNativeInterface.nativeTracer = mockNativeInterface;
      
      await SystemMetricsCollector.initialize(PerfettoNativeInterface);
      
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      // Process CPU should be NaN when DVFS fails
      expect(isNaN(metrics.processCpu)).toBe(true);
      
      // DVFS data should be null
      expect(metrics.dvfs).toBeNull();
    });
  });

  describe('Performance and Memory', () => {
    test('should not cause memory leaks during continuous DVFS collection', async () => {
      await AcademicSessionManager.startAcademicSession(
        'test_memory_leak',
        'experiment'
      );
      
      const initialMemoryUsage = process.memoryUsage().heapUsed;
      
      // Collect DVFS data continuously
      for (let i = 0; i < 100; i++) {
        const mockMetrics = await SystemMetricsCollector.collectSystemMetrics();
        AcademicSessionManager.collectDVFSForPhase('decode', mockMetrics, {
          tokens: 1,
          duration: 10
        });
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      const finalMemoryUsage = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemoryUsage - initialMemoryUsage;
      
      // Memory increase should be reasonable (less than 10MB for 100 data points)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });

    test('should collect DVFS data efficiently', async () => {
      const startTime = Date.now();
      
      // Collect multiple DVFS metrics
      for (let i = 0; i < 10; i++) {
        await SystemMetricsCollector.collectSystemMetrics();
      }
      
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      
      // Should complete 10 collections in reasonable time (less than 1 second)
      expect(totalTime).toBeLessThan(1000);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('should handle null DVFS data gracefully', () => {
      const isValid = SystemMetricsCollector.validateDVFSValues(null);
      expect(isValid).toBe(false);
    });

    test('should handle empty frequency arrays', () => {
      const invalidDvfsData = {
        core_count: 4,
        frequencies_khz: [],
        valid: true,
        timestamp: Date.now()
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
    });

    test('should handle invalid frequency values', () => {
      const invalidDvfsData = {
        core_count: 4,
        frequencies_khz: [1000000, -1, 2000000], // Negative frequency
        avg_frequency_khz: 1000000,
        active_cores: 4,
        cores_online: 4,
        valid: true,
        timestamp: Date.now()
      };
      
      const isValid = SystemMetricsCollector.validateDVFSValues(invalidDvfsData);
      expect(isValid).toBe(false);
    });
  });
});