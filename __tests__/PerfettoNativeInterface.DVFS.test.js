/**
 * DVFS Integration Tests for PerfettoNativeInterface (Ticket-002)
 * Tests the new DVFS data collection functionality
 */

import PerfettoNativeInterface from '../src/services/PerfettoNativeInterface';

// Mock the global JSI object
global.PerfettoLLMTracer = {
  initialize: jest.fn(() => true),
  validateDVFSCapability: jest.fn(() => true),
  getCpuCoreCount: jest.fn(() => 8),
  getDVFSMetrics: jest.fn(() => ({
    core_count: 8,
    frequencies_khz: [1800000, 1900000, 2000000, 2100000, 1800000, 1900000, 2000000, 2100000],
    cores_online: [true, true, true, true, true, true, true, true],
    core_ids: [0, 1, 2, 3, 4, 5, 6, 7],
    avg_frequency_khz: 1950000,
    active_cores: 8,
    timestamp: Date.now(),
    valid: true,
    error_message: null
  })),
  testPerfettoAvailability: jest.fn(() => ({ available: true, status: 'available' })),
  isTracing: jest.fn(() => false)
};

// Mock React Native modules
jest.mock('react-native', () => ({
  NativeModules: {
    PerfettoLLMModule: {
      installBindingsManually: jest.fn(() => Promise.resolve())
    }
  }
}));

// Mock EventBus
jest.mock('../src/services/EventBus', () => ({
  publish: jest.fn()
}));

describe('PerfettoNativeInterface DVFS Tests (Ticket-002)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    PerfettoNativeInterface.reset();
    // Reset mocks to successful state
    global.PerfettoLLMTracer.validateDVFSCapability.mockReturnValue(true);
    global.PerfettoLLMTracer.getCpuCoreCount.mockReturnValue(8);
    global.PerfettoLLMTracer.getDVFSMetrics.mockReturnValue({
      core_count: 8,
      frequencies_khz: [1800000, 1900000, 2000000, 2100000, 1800000, 1900000, 2000000, 2100000],
      cores_online: [true, true, true, true, true, true, true, true],
      core_ids: [0, 1, 2, 3, 4, 5, 6, 7],
      avg_frequency_khz: 1950000,
      active_cores: 8,
      timestamp: Date.now(),
      valid: true,
      error_message: null
    });
  });

  describe('validateDVFSCapability', () => {
    it('should validate DVFS capability successfully', async () => {
      await PerfettoNativeInterface.initialize();
      
      expect(() => {
        PerfettoNativeInterface.validateDVFSCapability();
      }).not.toThrow();
      
      expect(global.PerfettoLLMTracer.validateDVFSCapability).toHaveBeenCalled();
    });

    it('should throw error when native tracer not available', () => {
      expect(() => {
        PerfettoNativeInterface.validateDVFSCapability();
      }).toThrow('Native tracer not available');
    });

    it('should throw error when DVFS capability validation fails', async () => {
      global.PerfettoLLMTracer.validateDVFSCapability.mockReturnValue(false);
      
      // Initialize will fail, so we test the method directly after setting up tracer
      PerfettoNativeInterface.nativeTracer = global.PerfettoLLMTracer;
      
      expect(() => {
        PerfettoNativeInterface.validateDVFSCapability();
      }).toThrow('DVFS capability validation failed');
    });
  });

  describe('getDVFSMetrics', () => {
    it('should return valid DVFS metrics', async () => {
      await PerfettoNativeInterface.initialize();
      
      const dvfsData = PerfettoNativeInterface.getDVFSMetrics();
      
      expect(dvfsData).toHaveProperty('core_count', 8);
      expect(dvfsData).toHaveProperty('frequencies_khz');
      expect(dvfsData.frequencies_khz).toHaveLength(8);
      expect(dvfsData).toHaveProperty('valid', true);
      expect(dvfsData).toHaveProperty('avg_frequency_khz', 1950000);
    });

    it('should throw error for invalid DVFS data structure', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock failure for getDVFSMetrics call
      global.PerfettoLLMTracer.getDVFSMetrics.mockReturnValue(null);
      
      expect(() => {
        PerfettoNativeInterface.getDVFSMetrics();
      }).toThrow('Invalid DVFS data structure');
    });

    it('should throw error for missing required fields', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock incomplete data
      global.PerfettoLLMTracer.getDVFSMetrics.mockReturnValue({
        core_count: 8
        // Missing other required fields
      });
      
      expect(() => {
        PerfettoNativeInterface.getDVFSMetrics();
      }).toThrow('Missing required DVFS field');
    });

    it('should throw error when DVFS data is invalid', async () => {
      // Setup for initialization success first  
      await PerfettoNativeInterface.initialize();
      
      // Then mock invalid data
      global.PerfettoLLMTracer.getDVFSMetrics.mockReturnValue({
        core_count: 8,
        frequencies_khz: [],
        cores_online: [],
        valid: false,
        timestamp: Date.now(),
        error_message: 'Test error'
      });
      
      expect(() => {
        PerfettoNativeInterface.getDVFSMetrics();
      }).toThrow('DVFS data invalid: Test error');
    });
  });

  describe('getCpuCoreCount', () => {
    it('should return valid CPU core count', async () => {
      await PerfettoNativeInterface.initialize();
      
      const coreCount = PerfettoNativeInterface.getCpuCoreCount();
      
      expect(coreCount).toBe(8);
      expect(global.PerfettoLLMTracer.getCpuCoreCount).toHaveBeenCalled();
    });

    it('should throw error for invalid core count', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock invalid core count
      global.PerfettoLLMTracer.getCpuCoreCount.mockReturnValue(0);
      
      expect(() => {
        PerfettoNativeInterface.getCpuCoreCount();
      }).toThrow('Invalid CPU core count: 0');
    });
  });

  describe('getProcessCpuUsage (DVFS-based)', () => {
    it('should convert DVFS metrics to CPU percentage', async () => {
      await PerfettoNativeInterface.initialize();
      
      const cpuUsage = PerfettoNativeInterface.getProcessCpuUsage();
      
      expect(typeof cpuUsage).toBe('number');
      expect(cpuUsage).toBeGreaterThan(0);
      expect(cpuUsage).toBeLessThanOrEqual(100);
    });

    it('should return NaN when DVFS data is unavailable', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock DVFS failure
      global.PerfettoLLMTracer.validateDVFSCapability.mockImplementation(() => {
        throw new Error('DVFS not available');
      });
      
      const cpuUsage = PerfettoNativeInterface.getProcessCpuUsage();
      
      expect(cpuUsage).toBeNaN();
    });
  });

  describe('testDVFSDataCollection', () => {
    it('should pass all DVFS startup tests', async () => {
      await PerfettoNativeInterface.initialize();
      
      const result = await PerfettoNativeInterface.testDVFSDataCollection();
      
      expect(result).toBe(true);
      expect(global.PerfettoLLMTracer.validateDVFSCapability).toHaveBeenCalled();
      expect(global.PerfettoLLMTracer.getCpuCoreCount).toHaveBeenCalled();
      expect(global.PerfettoLLMTracer.getDVFSMetrics).toHaveBeenCalled();
    });

    it('should fail when DVFS capability validation fails', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock DVFS failure for the test
      global.PerfettoLLMTracer.validateDVFSCapability.mockImplementation(() => {
        throw new Error('DVFS validation failed');
      });
      
      await expect(PerfettoNativeInterface.testDVFSDataCollection()).rejects.toThrow('DVFS startup validation failed');
    });
  });

  describe('getStatus (with DVFS info)', () => {
    it('should include DVFS capability status', async () => {
      await PerfettoNativeInterface.initialize();
      
      const status = PerfettoNativeInterface.getStatus();
      
      expect(status).toHaveProperty('dvfsCapable', true);
      expect(status).toHaveProperty('coreCount', 8);
      expect(status).toHaveProperty('lastDVFSTest');
      expect(status.lastDVFSTest).toHaveProperty('avgFrequency', 1950000);
      expect(status.lastDVFSTest).toHaveProperty('activeCores', 8);
      expect(status.lastDVFSTest).toHaveProperty('valid', true);
    });

    it('should show DVFS error when capability fails', async () => {
      // Setup for initialization success first
      await PerfettoNativeInterface.initialize();
      
      // Then mock DVFS failure for status check
      global.PerfettoLLMTracer.validateDVFSCapability.mockImplementation(() => {
        throw new Error('Test DVFS error');
      });
      
      const status = PerfettoNativeInterface.getStatus();
      
      expect(status).toHaveProperty('dvfsCapable', false);
      expect(status).toHaveProperty('dvfsError');
      expect(status.dvfsError).toContain('Test DVFS error');
      expect(status).toHaveProperty('coreCount', null);
      expect(status).toHaveProperty('lastDVFSTest', null);
    });
  });

  describe('Backward Compatibility', () => {
    it('should maintain existing API contracts', async () => {
      await PerfettoNativeInterface.initialize();
      
      // Test that existing methods still work
      const cpuUsage = PerfettoNativeInterface.getProcessCpuUsage();
      expect(typeof cpuUsage === 'number' || isNaN(cpuUsage)).toBe(true);
      
      const status = PerfettoNativeInterface.getStatus();
      expect(status).toHaveProperty('isInitialized');
      expect(status).toHaveProperty('bindingsInstalled');
    });
  });
});