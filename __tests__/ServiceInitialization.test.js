// Service Initialization Order Tests - Ticket 002

import PerfettoNativeInterface from '../src/services/PerfettoNativeInterface.js';
import EventBus from '../src/services/EventBus.js';
import { EventTypes } from '../src/types/events.js';

// Mock the native modules to avoid requiring real native bindings
jest.mock('react-native', () => ({
  NativeModules: {
    PerfettoLLMModule: {
      installBindingsManually: jest.fn().mockResolvedValue(true)
    }
  }
}));

// Mock global JSI object
global.PerfettoLLMTracer = {
  initialize: jest.fn().mockReturnValue(true),
  testPerfettoAvailability: jest.fn().mockReturnValue({ available: true, status: 'ready' }),
  validateDVFSCapability: jest.fn().mockReturnValue(true),
  getDVFSMetrics: jest.fn().mockReturnValue({
    coreCount: 8,
    frequencies: [1800000, 1900000, 2000000, 2100000],
    coresOnline: 8,
    avgFrequencyKhz: 1950000,
    activeCores: 4,
    valid: true,
    timestamp: Date.now()
  }),
  getCpuCoreCount: jest.fn().mockReturnValue(8)
};

describe('Service Initialization Race Condition Fixes', () => {
  beforeEach(() => {
    // Reset the native interface before each test
    PerfettoNativeInterface.reset();
    jest.clearAllMocks();
  });

  afterEach(() => {
    PerfettoNativeInterface.destroy();
  });

  test('should provide isReady() method', () => {
    expect(typeof PerfettoNativeInterface.isReady).toBe('function');
    expect(PerfettoNativeInterface.isReady()).toBe(false); // Should be false before initialization
  });

  test('should initialize properly with event coordination', async () => {
    // Initialize service
    const initialized = await PerfettoNativeInterface.initialize();
    
    expect(initialized).toBe(true);
    expect(PerfettoNativeInterface.isReady()).toBe(true);
  });

  test('should coordinate service initialization without race conditions', async () => {
    const events = [];
    
    // Track initialization events
    const unsubscribe = EventBus.subscribe(EventTypes.NATIVE_INITIALIZED, (data) => {
      events.push({
        type: 'NATIVE_INITIALIZED',
        timestamp: Date.now(),
        source: data.source
      });
    });
    
    try {
      // Simulate event-driven coordination
      const initialized = await PerfettoNativeInterface.initialize();
      
      expect(initialized).toBe(true);
      expect(PerfettoNativeInterface.isReady()).toBe(true);
      
      // Should have received initialization event
      expect(events.some(e => e.type === 'NATIVE_INITIALIZED')).toBe(true);
      
    } finally {
      unsubscribe();
    }
  });

  test('should use targeted delays instead of long arbitrary timeouts', async () => {
    // Pragmatic approach: use shorter, targeted delays instead of long arbitrary ones
    const startTime = Date.now();
    
    await PerfettoNativeInterface.initialize();
    
    const endTime = Date.now();
    const initTime = endTime - startTime;
    
    // Should complete with targeted delays (300ms) instead of old 2000ms timeout
    // But still allow reasonable time for native initialization
    expect(initTime).toBeLessThan(2000); // Much shorter than before
    expect(PerfettoNativeInterface.isReady()).toBe(true);
  });

  test('should ensure services start in correct dependency order', async () => {
    const initializationOrder = [];
    
    // Mock dependencies
    const services = {
      perfetto: async () => {
        await PerfettoNativeInterface.initialize();
        initializationOrder.push('perfetto');
        return true;
      },
      
      dependentService: async () => {
        // This service depends on Perfetto being ready - use event-driven approach
        return new Promise((resolve) => {
          const checkReady = () => {
            if (PerfettoNativeInterface.isReady()) {
              initializationOrder.push('dependentService');
              resolve(true);
            } else {
              // Simple polling with short delay
              setTimeout(checkReady, 50);
            }
          };
          checkReady();
        });
      }
    };
    
    // Start all services concurrently but with proper dependency management
    const results = await Promise.allSettled([
      services.perfetto(),
      services.dependentService()
    ]);
    
    // All should succeed
    results.forEach(result => {
      expect(result.status).toBe('fulfilled');
      expect(result.value).toBe(true);
    });
    
    // Dependent service should initialize after Perfetto
    expect(initializationOrder).toEqual(['perfetto', 'dependentService']);
  });
});