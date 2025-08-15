// CPUBaseline.integration.test.js - Comprehensive integration tests for refactored CPU baseline system
// Tests the entire flow from app startup to academic session creation with CPU baseline validation

import CPUBaselineManager from '../src/services/CPUBaselineManager';
import SystemMetricsCollector from '../src/services/SystemMetricsCollector';
import AcademicSessionManager from '../src/services/AcademicSessionManager';
import EventBus from '../src/services/EventBus';
import { EventTypes } from '../src/types/events';

// Mock PerfettoNativeInterface for testing
const mockNativeInterface = {
  isInitialized: true,
  warmupCpuBaselines: jest.fn(() => true),
  setGlobalCpuBaseline: jest.fn(() => true),
  getProcessCpuUsage: jest.fn(() => 5.5),
  initialize: jest.fn(() => Promise.resolve(true))
};

// Mock module imports
jest.mock('../src/services/PerfettoNativeInterface', () => mockNativeInterface);

describe('CPU Baseline System Integration Tests', () => {
  let eventSpy;
  let originalConsoleLog;
  let originalConsoleWarn;
  let originalConsoleError;

  beforeAll(() => {
    // Capture console output for testing
    originalConsoleLog = console.log;
    originalConsoleWarn = console.warn;
    originalConsoleError = console.error;
    
    console.log = jest.fn();
    console.warn = jest.fn();
    console.error = jest.fn();
  });

  afterAll(() => {
    // Restore console output
    console.log = originalConsoleLog;
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  });

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Reset CPUBaselineManager state
    if (process.env.NODE_ENV === 'test') {
      CPUBaselineManager._reset();
    }
    
    // Set up event spy
    eventSpy = jest.spyOn(EventBus, 'publish');
  });

  afterEach(() => {
    // Clean up event spy
    eventSpy.mockRestore();
  });

  describe('App Startup Flow with CPU Baseline Initialization', () => {
    test('should initialize CPU baselines successfully during app startup', async () => {
      // Arrange
      expect(CPUBaselineManager.isReady()).toBe(false);
      
      // Act - Simulate app startup baseline initialization
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(true);
      expect(CPUBaselineManager.isReady()).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.isEstablished).toBe(true);
      expect(baselineValues.averageProcessCpu).toBeDefined();
      expect(baselineValues.measurementCount).toBeGreaterThan(0);
      expect(baselineValues.timestamp).toBeDefined();
      
      // Verify native interface was called to set the baseline
      expect(mockNativeInterface.setGlobalCpuBaseline).toHaveBeenCalledWith(
        expect.any(Number)
      );
      
      // Verify success event was published
      expect(eventSpy).toHaveBeenCalledWith(
        EventTypes.SYSTEM_INITIALIZED,
        expect.objectContaining({
          service: 'CPUBaselineManager',
          baselineEstablished: true
        })
      );
    });

    test('should handle CPU baseline initialization failure gracefully', async () => {
      // Arrange - Mock native interface failure
      mockNativeInterface.getProcessCpuUsage.mockReturnValue(null);
      
      // Act
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(false);
      expect(CPUBaselineManager.isReady()).toBe(false);
      
      // Verify error event was published
      expect(eventSpy).toHaveBeenCalledWith(
        EventTypes.SYSTEM_ERROR,
        expect.objectContaining({
          type: 'baseline_establishment_failed',
          service: 'CPUBaselineManager'
        })
      );
    });

    test('should prevent multiple simultaneous baseline initializations', async () => {
      // Act - Start two initializations simultaneously
      const promise1 = CPUBaselineManager.initialize();
      const promise2 = CPUBaselineManager.initialize();
      
      const [result1, result2] = await Promise.all([promise1, promise2]);
      
      // Assert - Both should succeed but only one actual initialization should occur
      expect(result1).toBe(true);
      expect(result2).toBe(true);
      
      // Native interface should only be called once for measurements
      expect(mockNativeInterface.getProcessCpuUsage).toHaveBeenCalled();
      expect(mockNativeInterface.setGlobalCpuBaseline).toHaveBeenCalledTimes(1);
    });
  });

  describe('SystemMetricsCollector Integration', () => {
    test('should initialize SystemMetricsCollector with global baseline ready', async () => {
      // Arrange - Initialize baselines first
      await CPUBaselineManager.initialize();
      
      // Act - Initialize SystemMetricsCollector
      const success = await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Assert
      expect(success).toBe(true);
      expect(SystemMetricsCollector.isInitialized).toBe(true);
      
      // Should log success about ready baselines
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('global CPU baselines are ready')
      );
    });

    test('should warn when SystemMetricsCollector initializes without ready baselines', async () => {
      // Act - Initialize SystemMetricsCollector without baselines
      const success = await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Assert
      expect(success).toBe(true);
      
      // Should warn about baselines not being ready
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('global CPU baselines not ready')
      );
    });

    test('should collect metrics with baseline warning when baselines not ready', async () => {
      // Arrange - Initialize without baselines
      await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Act - Collect metrics
      const metrics = await SystemMetricsCollector.collectSystemMetrics();
      
      // Assert
      expect(metrics).toBeDefined();
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Global CPU baselines not ready')
      );
    });
  });

  describe('Academic Session Flow Integration', () => {
    test('should start academic session successfully with ready baselines', async () => {
      // Arrange - Initialize baselines and SystemMetricsCollector
      await CPUBaselineManager.initialize();
      await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Act - Start academic session
      const sessionId = 'test-session-' + Date.now();
      await AcademicSessionManager.startAcademicSession(
        sessionId, 
        'experiment', 
        { test: true }
      );
      
      // Assert
      expect(AcademicSessionManager.isAcademicTracking).toBe(true);
      expect(AcademicSessionManager.currentSessionId).toBe(sessionId);
      
      // Should log success about ready baselines
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('Global CPU baselines are ready for academic session')
      );
      
      // Should publish baseline validated event
      expect(eventSpy).toHaveBeenCalledWith(
        EventTypes.SYSTEM_INITIALIZED,
        expect.objectContaining({
          type: 'baseline_validated',
          service: 'AcademicSessionManager',
          sessionId
        })
      );
    });

    test('should warn when starting academic session without ready baselines', async () => {
      // Arrange - Initialize SystemMetricsCollector but not baselines
      await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Act - Start academic session
      const sessionId = 'test-session-no-baseline-' + Date.now();
      await AcademicSessionManager.startAcademicSession(
        sessionId, 
        'experiment', 
        { test: true }
      );
      
      // Assert - Session should start but with warnings
      expect(AcademicSessionManager.isAcademicTracking).toBe(true);
      
      // Should warn about baselines not being ready
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining('Global CPU baselines not established')
      );
      
      // Should publish warning event
      expect(eventSpy).toHaveBeenCalledWith(
        EventTypes.SYSTEM_ERROR,
        expect.objectContaining({
          type: 'baseline_not_ready',
          service: 'AcademicSessionManager',
          sessionId
        })
      );
    });

    test('should handle baseline validation errors gracefully during session start', async () => {
      // Arrange - Mock CPUBaselineManager to throw error
      const originalIsReady = CPUBaselineManager.isReady;
      CPUBaselineManager.isReady = jest.fn(() => {
        throw new Error('Baseline validation error');
      });
      
      try {
        // Act - Start academic session
        const sessionId = 'test-session-error-' + Date.now();
        await AcademicSessionManager.startAcademicSession(
          sessionId, 
          'experiment', 
          { test: true }
        );
        
        // Assert - Session should start despite error
        expect(AcademicSessionManager.isAcademicTracking).toBe(true);
        
        // Should publish error event
        expect(eventSpy).toHaveBeenCalledWith(
          EventTypes.SYSTEM_ERROR,
          expect.objectContaining({
            type: 'baseline_validation_error',
            service: 'AcademicSessionManager',
            sessionId
          })
        );
        
      } finally {
        // Restore original method
        CPUBaselineManager.isReady = originalIsReady;
      }
    });
  });

  describe('Performance and Timing Tests', () => {
    test('should establish baselines within acceptable time limit', async () => {
      // Act
      const startTime = Date.now();
      const success = await CPUBaselineManager.initialize();
      const endTime = Date.now();
      
      // Assert
      expect(success).toBe(true);
      expect(endTime - startTime).toBeLessThan(1000); // Should complete in under 1 second
      
      const stats = CPUBaselineManager.getStats();
      expect(stats.totalInitTime).toBeLessThan(1000);
    });

    test('should handle rapid successive metric collections efficiently', async () => {
      // Arrange
      await CPUBaselineManager.initialize();
      await SystemMetricsCollector.initialize(mockNativeInterface);
      
      // Act - Collect metrics multiple times rapidly
      const startTime = Date.now();
      const promises = Array(10).fill().map(() => 
        SystemMetricsCollector.collectSystemMetrics()
      );
      
      const results = await Promise.all(promises);
      const endTime = Date.now();
      
      // Assert
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.valid).toBeDefined();
      });
      
      expect(endTime - startTime).toBeLessThan(2000); // Should complete rapidly
    });
  });

  describe('Error Handling and Recovery', () => {
    test('should handle native interface unavailability during baseline initialization', async () => {
      // Arrange - Mock PerfettoNativeInterface as unavailable
      const mockUnavailableInterface = {
        isInitialized: false,
        warmupCpuBaselines: undefined,
        setGlobalCpuBaseline: undefined,
        getProcessCpuUsage: undefined
      };
      
      // Mock the import to return unavailable interface
      jest.doMock('../src/services/PerfettoNativeInterface', () => mockUnavailableInterface);
      
      // Act
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(false);
      expect(eventSpy).toHaveBeenCalledWith(
        EventTypes.SYSTEM_ERROR,
        expect.objectContaining({
          type: 'native_interface_unavailable'
        })
      );
    });

    test('should retry baseline establishment on failure', async () => {
      // Arrange - Mock first attempt to fail, second to succeed
      let attemptCount = 0;
      mockNativeInterface.getProcessCpuUsage.mockImplementation(() => {
        attemptCount++;
        if (attemptCount === 1) {
          return null; // First attempt fails
        }
        return 4.2; // Second attempt succeeds
      });
      
      // Act
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(true);
      expect(mockNativeInterface.getProcessCpuUsage).toHaveBeenCalledTimes(
        expect.any(Number)
      );
      expect(CPUBaselineManager.isReady()).toBe(true);
    });
  });

  describe('Baseline Value Validation', () => {
    test('should validate baseline measurement stability', async () => {
      // Arrange - Mock consistent CPU measurements
      const mockCpuValues = [3.1, 3.2, 3.0, 3.1, 3.2];
      let callIndex = 0;
      mockNativeInterface.getProcessCpuUsage.mockImplementation(() => {
        const value = mockCpuValues[callIndex % mockCpuValues.length];
        callIndex++;
        return value;
      });
      
      // Act
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(true);
      
      const baselineValues = CPUBaselineManager.getBaselineValues();
      expect(baselineValues.standardDeviation).toBeLessThan(0.2); // Should be stable
      expect(baselineValues.averageProcessCpu).toBeCloseTo(3.1, 1);
    });

    test('should reject unstable baseline measurements', async () => {
      // Arrange - Mock wildly varying CPU measurements
      const mockCpuValues = [1.0, 10.0, 2.0, 15.0, 3.0];
      let callIndex = 0;
      mockNativeInterface.getProcessCpuUsage.mockImplementation(() => {
        const value = mockCpuValues[callIndex % mockCpuValues.length];
        callIndex++;
        return value;
      });
      
      // Act
      const success = await CPUBaselineManager.initialize();
      
      // Assert
      expect(success).toBe(false); // Should fail due to instability
      expect(CPUBaselineManager.isReady()).toBe(false);
    });
  });

  describe('Event System Integration', () => {
    test('should publish appropriate events throughout baseline lifecycle', async () => {
      // Act - Full lifecycle
      await CPUBaselineManager.initialize();
      await SystemMetricsCollector.initialize(mockNativeInterface);
      
      const sessionId = 'event-test-session';
      await AcademicSessionManager.startAcademicSession(sessionId, 'experiment', {});
      
      // Assert - Check that all expected events were published
      const publishedEvents = eventSpy.mock.calls.map(call => call[0]);
      
      expect(publishedEvents).toContain(EventTypes.SYSTEM_INITIALIZED);
      
      // Check event data structure
      const initEvents = eventSpy.mock.calls.filter(call => 
        call[0] === EventTypes.SYSTEM_INITIALIZED
      );
      
      expect(initEvents.length).toBeGreaterThan(0);
      initEvents.forEach(([eventType, eventData]) => {
        expect(eventData).toHaveProperty('service');
        expect(eventData).toHaveProperty('timestamp');
      });
    });
  });

  describe('Memory and Resource Management', () => {
    test('should not leak memory during baseline operations', async () => {
      // Arrange - Get initial memory state
      const initialMemory = process.memoryUsage();
      
      // Act - Perform multiple baseline operations
      for (let i = 0; i < 10; i++) {
        if (process.env.NODE_ENV === 'test') {
          CPUBaselineManager._reset();
        }
        await CPUBaselineManager.initialize();
      }
      
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
      
      // Assert - Memory usage should not have grown significantly
      const finalMemory = process.memoryUsage();
      const memoryGrowth = finalMemory.heapUsed - initialMemory.heapUsed;
      
      // Allow for some growth but not excessive (< 10MB)
      expect(memoryGrowth).toBeLessThan(10 * 1024 * 1024);
    });
  });
});

// Utility function to wait for async operations
const waitFor = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Performance benchmark utility
const benchmark = async (name, operation) => {
  const start = process.hrtime();
  await operation();
  const [seconds, nanoseconds] = process.hrtime(start);
  const milliseconds = seconds * 1000 + nanoseconds / 1000000;
  console.log(`${name}: ${milliseconds.toFixed(2)}ms`);
  return milliseconds;
};