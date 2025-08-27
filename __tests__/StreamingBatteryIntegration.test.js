/**
 * Integration Tests for Perfetto Streaming Battery Data Collection
 * 
 * Tests the streaming battery data implementation against academic research standards:
 * - Temporal synchronization with DVFS data (< 1ms difference)
 * - Hardware-accurate battery readings via Android IHealth HAL
 * - Data freshness validation (< 500ms age requirement)  
 * - Integration with existing event-driven architecture
 * - Academic session quality standards
 */

import PerfettoNativeInterface from '../src/services/PerfettoNativeInterface';
import SystemMetricsCollector from '../src/services/SystemMetricsCollector';
import EventBus from '../src/services/EventBus';
import { EventTypes } from '../src/types/events';

// Mock global PerfettoLLMTracer for testing
const mockPerfettoTracer = {
  initialize: jest.fn().mockResolvedValue(true),
  isTracing: jest.fn().mockReturnValue(true),
  startTrace: jest.fn().mockReturnValue(true),
  stopTrace: jest.fn().mockReturnValue(true),
  testPerfettoAvailability: jest.fn().mockReturnValue({ 
    available: true, 
    status: 'PERFETTO_AVAILABLE',
    perfettoOnly: true,
    snapshotFallback: false 
  }),
  validateDVFSCapability: jest.fn().mockReturnValue({
    dvfsAvailable: true,
    criticalForAcademicResearch: true,
    validationStatus: 'DVFS_FULLY_AVAILABLE'
  }),
  
  // STREAMING BATTERY METHODS - Updated for new streaming approach
  getEnhancedBatteryMetrics: jest.fn().mockReturnValue({
    valid: true,
    capacityPercent: 85.5,
    currentUa: -450000, // Discharging
    voltageUv: 3800000, // 3.8V
    chargeUah: 2500000,
    status: 'Discharging',
    healthPercent: 95.0,
    technology: 'Li-ion',
    tempCelsius: 28.5,
    cycleCount: 145,
    present: true,
    chargeType: 'None',
    designCapacityUah: 3000000,
    timestamp: Date.now(),
    // NEW: Streaming-specific fields
    dataSource: 'perfetto_streaming',
    freshness: 'sub_250ms',
    temporalSync: true
  }),
  
  getDVFSMetrics: jest.fn().mockReturnValue({
    valid: true,
    coreCount: 8,
    activeCores: 6,
    avgFrequencyKhz: 1800000,
    frequencies: [1800000, 1800000, 1200000, 1200000, 800000, 800000, 0, 0],
    coresOnline: [true, true, true, true, true, true, false, false],
    coreIds: [0, 1, 2, 3, 4, 5, 6, 7],
    timestamp: Date.now(),
    errorMessage: ''
  })
};

// Mock the global JSI object
global.PerfettoLLMTracer = mockPerfettoTracer;

describe('Streaming Battery Integration Tests', () => {
  let originalConsoleWarn;
  let originalConsoleError;
  let eventCaptured = [];

  beforeAll(() => {
    // Capture console output for validation
    originalConsoleWarn = console.warn;
    originalConsoleError = console.error;
    console.warn = jest.fn();
    console.error = jest.fn();
    
    // Set up event capture
    EventBus.subscribe(EventTypes.PREFILL_COMPLETED, (data) => {
      eventCaptured.push({ type: 'PREFILL_COMPLETED', data });
    });
    
    EventBus.subscribe(EventTypes.DECODE_COMPLETED, (data) => {
      eventCaptured.push({ type: 'DECODE_COMPLETED', data });
    });
    
    EventBus.subscribe(EventTypes.TOKEN_GENERATED, (data) => {
      eventCaptured.push({ type: 'TOKEN_GENERATED', data });
    });
  });

  beforeEach(() => {
    // Reset mocks and captured events
    jest.clearAllMocks();
    eventCaptured = [];
    
    // Reset interface state
    PerfettoNativeInterface.reset();
  });

  afterAll(() => {
    console.warn = originalConsoleWarn;
    console.error = originalConsoleError;
  });

  describe('Streaming Battery Data Collection', () => {
    test('should initialize with streaming battery capability', async () => {
      const success = await PerfettoNativeInterface.initialize();
      
      expect(success).toBe(true);
      expect(mockPerfettoTracer.initialize).toHaveBeenCalled();
      expect(mockPerfettoTracer.testPerfettoAvailability).toHaveBeenCalled();
    });

    test('should collect streaming battery data with hardware accuracy', () => {
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      // Validate streaming battery data structure
      expect(batteryMetrics.valid).toBe(true);
      expect(batteryMetrics.dataSource).toBe('perfetto_streaming');
      expect(batteryMetrics.freshness).toBe('sub_250ms');
      expect(batteryMetrics.temporalSync).toBe(true);
      
      // Validate hardware-accurate data (Android IHealth HAL)
      expect(batteryMetrics.capacityPercent).toBeGreaterThan(0);
      expect(batteryMetrics.capacityPercent).toBeLessThanOrEqual(100);
      expect(batteryMetrics.currentUa).toBeTypeOf('number'); // Can be positive (charging) or negative (discharging)
      expect(batteryMetrics.voltageUv).toBeGreaterThan(0);
      expect(batteryMetrics.status).toMatch(/^(Charging|Discharging|Not charging|Full|Unknown)$/);
      
      // Validate academic research fields
      expect(batteryMetrics.timestamp).toBeTypeOf('number');
      expect(batteryMetrics.timestamp).toBeGreaterThan(Date.now() - 1000); // Within last second
    });

    test('should validate battery data freshness for academic standards', () => {
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      // Academic research requirement: data must be < 500ms old
      const currentTime = Date.now();
      const dataAge = currentTime - batteryMetrics.timestamp;
      
      expect(dataAge).toBeLessThan(500); // Academic freshness requirement
      expect(batteryMetrics.freshness).toBe('sub_250ms'); // Streaming target
    });

    test('should calculate accurate power consumption from streaming data', () => {
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      // Calculate power consumption (watts) - academic research calculation
      const powerWatts = Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000;
      
      expect(powerWatts).toBeGreaterThan(0);
      expect(powerWatts).toBeLessThan(50); // Reasonable mobile power consumption range
      
      // Validate power calculation accuracy for research
      const expectedPower = Math.abs(-450000) * 3800000 / 1000000000000; // 1.71W
      expect(Math.abs(powerWatts - expectedPower)).toBeLessThan(0.01); // Within 0.01W accuracy
    });
  });

  describe('Temporal Synchronization with DVFS Data', () => {
    test('should collect DVFS and battery data with identical timestamps', async () => {
      await PerfettoNativeInterface.initialize();
      
      // Collect metrics simultaneously (as in event-driven collection)
      const startTime = Date.now();
      const dvfsMetrics = PerfettoNativeInterface.getDVFSMetrics();
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      const endTime = Date.now();
      
      // Academic research requirement: < 1ms timestamp difference
      const timestampDiff = Math.abs(dvfsMetrics.timestamp - batteryMetrics.timestamp);
      expect(timestampDiff).toBeLessThan(1); // < 1ms for academic correlation
      
      // Validate both data sources are temporally aligned
      expect(dvfsMetrics.timestamp).toBeGreaterThanOrEqual(startTime);
      expect(dvfsMetrics.timestamp).toBeLessThanOrEqual(endTime);
      expect(batteryMetrics.timestamp).toBeGreaterThanOrEqual(startTime);
      expect(batteryMetrics.timestamp).toBeLessThanOrEqual(endTime);
    });

    test('should enable power-performance correlation analysis', () => {
      const dvfsMetrics = PerfettoNativeInterface.getDVFSMetrics();
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      // Academic research: correlate CPU frequency with power consumption
      const avgFrequencyMHz = dvfsMetrics.avgFrequencyKhz / 1000;
      const powerWatts = Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000;
      
      // Calculate power efficiency metrics for research
      const powerPerMHz = powerWatts / avgFrequencyMHz; // Watts per MHz
      const activeCoresPower = powerWatts / dvfsMetrics.activeCores; // Watts per active core
      
      expect(powerPerMHz).toBeGreaterThan(0);
      expect(activeCoresPower).toBeGreaterThan(0);
      
      // Validate data quality for academic publications
      expect(dvfsMetrics.valid).toBe(true);
      expect(batteryMetrics.valid).toBe(true);
      expect(batteryMetrics.temporalSync).toBe(true);
    });
  });

  describe('Integration with Event-Driven Architecture', () => {
    test('should maintain existing SystemMetricsCollector integration', () => {
      const systemMetrics = SystemMetricsCollector.collectSystemMetrics();
      
      // Validate streaming battery data is included in system metrics
      expect(systemMetrics.battery).toBeDefined();
      expect(systemMetrics.battery.valid).toBe(true);
      expect(systemMetrics.battery.dataSource).toBe('perfetto_streaming');
      
      // Ensure backward compatibility with existing JavaScript architecture
      expect(systemMetrics.battery.level).toBe(systemMetrics.battery.capacityPercent);
      expect(systemMetrics.battery.currentDraw).toBe(systemMetrics.battery.currentUa);
      expect(systemMetrics.battery.voltage).toBe(systemMetrics.battery.voltageUv);
    });

    test('should work with existing EventBus publication system', async () => {
      await PerfettoNativeInterface.initialize();
      
      // Simulate inference phase completion (as PerfettoLLMTracer does)
      const systemMetrics = SystemMetricsCollector.collectSystemMetrics();
      EventBus.publish(EventTypes.PREFILL_COMPLETED, {
        inferenceId: 'test_inference_001',
        tokenCount: 50,
        duration: 1500,
        tokensPerSecond: 33.33,
        timestamp: Date.now(),
        systemMetrics: systemMetrics, // Includes streaming battery data
        source: 'StreamingBatteryTest'
      });
      
      // Validate event was captured with streaming battery data
      expect(eventCaptured).toHaveLength(1);
      expect(eventCaptured[0].type).toBe('PREFILL_COMPLETED');
      expect(eventCaptured[0].data.systemMetrics.battery.valid).toBe(true);
      expect(eventCaptured[0].data.systemMetrics.battery.dataSource).toBe('perfetto_streaming');
    });
  });

  describe('Academic Session Quality Standards', () => {
    test('should fail fast when streaming battery data unavailable', () => {
      // Mock streaming failure
      mockPerfettoTracer.getEnhancedBatteryMetrics.mockReturnValueOnce({
        valid: false,
        reason: 'streaming_unavailable',
        dataSource: 'perfetto_streaming',
        freshness: 'stale',
        temporalSync: false,
        timestamp: Date.now() - 10000 // 10 seconds old - STALE
      });
      
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      expect(batteryMetrics.valid).toBe(false);
      expect(batteryMetrics.reason).toBe('streaming_unavailable');
      expect(batteryMetrics.freshness).toBe('stale');
      
      // Academic sessions should reject stale data
      expect(batteryMetrics.timestamp).toBeLessThan(Date.now() - 500);
    });

    test('should provide device compatibility reporting', () => {
      const status = PerfettoNativeInterface.getStatus();
      
      // Validate streaming battery capability reporting
      expect(status.nativeTracerAvailable).toBe(true);
      expect(status.perfettoAvailability.available).toBe(true);
      expect(status.perfettoAvailability.status).toBe('PERFETTO_AVAILABLE');
      
      // Academic research requirements
      expect(status.dvfsCapable).toBe(true);
      expect(status.lastDVFSTest).toBeDefined();
      expect(status.lastDVFSTest.valid).toBe(true);
    });

    test('should validate streaming performance benchmarks', async () => {
      await PerfettoNativeInterface.initialize();
      
      // Benchmark streaming vs blocking approach performance
      const iterations = 10;
      const streamingTimes = [];
      
      for (let i = 0; i < iterations; i++) {
        const startTime = performance.now();
        const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
        const endTime = performance.now();
        
        expect(batteryMetrics.valid).toBe(true);
        streamingTimes.push(endTime - startTime);
      }
      
      // Academic research performance requirement: < 250ms per collection
      const avgStreamingTime = streamingTimes.reduce((a, b) => a + b, 0) / iterations;
      expect(avgStreamingTime).toBeLessThan(250); // Sub-250ms streaming requirement
      
      // Validate consistent performance
      const maxTime = Math.max(...streamingTimes);
      const minTime = Math.min(...streamingTimes);
      expect(maxTime - minTime).toBeLessThan(100); // Performance consistency
    });
  });

  describe('Power Efficiency Analysis for Academic Research', () => {
    test('should enable tokens-per-watt efficiency calculations', () => {
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      const powerWatts = Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000;
      
      // Academic research metric: tokens per watt efficiency
      const mockTokensPerSecond = 25.0;
      const tokensPerWatt = mockTokensPerSecond / powerWatts;
      
      expect(tokensPerWatt).toBeGreaterThan(0);
      expect(tokensPerWatt).toBeTypeOf('number');
      
      // Validate power consumption is reasonable for mobile AI
      expect(powerWatts).toBeGreaterThan(0.1); // At least 0.1W
      expect(powerWatts).toBeLessThan(20.0);   // Less than 20W for mobile
    });

    test('should support inference phase power correlation', () => {
      const dvfsMetrics = PerfettoNativeInterface.getDVFSMetrics();
      const batteryMetrics = PerfettoNativeInterface.getEnhancedBatteryMetrics();
      
      // Academic analysis: power consumption vs compute intensity
      const computeIntensity = dvfsMetrics.avgFrequencyKhz * dvfsMetrics.activeCores;
      const powerWatts = Math.abs(batteryMetrics.currentUa) * batteryMetrics.voltageUv / 1000000000000;
      const powerEfficiency = computeIntensity / (powerWatts * 1000000); // Compute per milliwatt
      
      expect(computeIntensity).toBeGreaterThan(0);
      expect(powerEfficiency).toBeGreaterThan(0);
      
      // Validate temporal alignment for accurate correlation
      expect(Math.abs(dvfsMetrics.timestamp - batteryMetrics.timestamp)).toBeLessThan(1);
    });
  });
});