// AcademicSessionManager Refactoring Tests
// Tests for the new three-tier academic metrics structure

import AcademicSessionManager from '../src/services/AcademicSessionManager.js';
import EventBus from '../src/services/EventBus.js';
import { EventTypes } from '../src/types/events.js';

// Mock dependencies
jest.mock('../src/services/EventBus.js');
jest.mock('../src/services/CPUBaselineManager.js', () => ({
  isReady: () => true,
  getBaselineValues: () => ({ averageProcessCpu: 5.2, measurementCount: 10, isEstablished: true })
}));

describe('AcademicSessionManager - Refactored Structure', () => {
  let manager;
  let mockEventBusSubscribe;
  let mockEventBusPublish;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup EventBus mocks
    mockEventBusSubscribe = jest.fn().mockReturnValue(() => {}); // Mock unsubscribe function
    mockEventBusPublish = jest.fn();
    EventBus.subscribe = mockEventBusSubscribe;
    EventBus.publish = mockEventBusPublish;
    
    manager = new AcademicSessionManager();
  });

  describe('Phase 1: Structure Initialization', () => {
    test('academic metrics structure initialized correctly', () => {
      expect(manager.academicMetrics).toHaveProperty('byPhase');
      expect(manager.academicMetrics).toHaveProperty('timelines');
      expect(manager.academicMetrics).toHaveProperty('summary');
      
      // Check byPhase structure
      expect(manager.academicMetrics.byPhase).toHaveProperty('prefill');
      expect(manager.academicMetrics.byPhase).toHaveProperty('decode');
      
      ['cpu', 'memory', 'dvfs', 'power', 'thermal'].forEach(metricType => {
        expect(manager.academicMetrics.byPhase.prefill).toHaveProperty(metricType);
        expect(manager.academicMetrics.byPhase.decode).toHaveProperty(metricType);
        expect(Array.isArray(manager.academicMetrics.byPhase.prefill[metricType])).toBe(true);
        expect(Array.isArray(manager.academicMetrics.byPhase.decode[metricType])).toBe(true);
      });
      
      // Check timelines structure
      ['frequencyChanges', 'batteryDrain', 'thermalEvents', 'scalingPatterns'].forEach(timeline => {
        expect(manager.academicMetrics.timelines).toHaveProperty(timeline);
        expect(Array.isArray(manager.academicMetrics.timelines[timeline])).toBe(true);
      });
      
      // Check summary structure
      expect(manager.academicMetrics.summary).toHaveProperty('peakMetrics');
      expect(manager.academicMetrics.summary).toHaveProperty('averageMetrics');
      expect(manager.academicMetrics.summary).toHaveProperty('totalEnergyConsumed');
      expect(manager.academicMetrics.summary).toHaveProperty('inferenceCount');
      
      expect(manager.academicMetrics.summary.totalEnergyConsumed).toBe(0);
      expect(manager.academicMetrics.summary.inferenceCount).toBe(0);
    });
    
    test('legacy structures not created in constructor', () => {
      expect(manager).not.toHaveProperty('dvfsAnalysis');
      expect(manager).not.toHaveProperty('powerAnalysis');
    });
  });

  describe('Phase 2: Data Collection', () => {
    beforeEach(async () => {
      await manager.startAcademicSession('test-session', 'experiment', { test: true });
    });

    afterEach(async () => {
      if (manager.isAcademicTracking) {
        await manager.stopAcademicSession('test-cleanup');
      }
    });

    test('phase metrics added to correct buckets', () => {
      const testMetrics = {
        processCpu: 25.5,
        systemMemory: 1024,
        processMemory: 512,
        dvfs: {
          valid: true,
          avgFrequencyKhz: 1800000,
          activeCores: 4,
          coreCount: 8
        },
        enhanced: {
          battery: {
            currentDraw: 1500, // uA
            voltage: 3800000, // uV
            level: 85
          },
          thermal: {
            temperature: 45.5,
            zone: 'cpu',
            state: 'normal'
          }
        }
      };
      
      // Simulate prefill phase
      manager.activeInferences.set('test-inference', {
        inferenceId: 'test-inference',
        currentPhase: 'prefill',
        phases: { prefill: null, decode: null }
      });
      
      manager._storePhaseMetrics('prefill', testMetrics, Date.now());
      
      // Check CPU data
      expect(manager.academicMetrics.byPhase.prefill.cpu).toHaveLength(1);
      expect(manager.academicMetrics.byPhase.prefill.cpu[0].value).toBe(25.5);
      
      // Check memory data (2 entries: system and process)
      expect(manager.academicMetrics.byPhase.prefill.memory).toHaveLength(2);
      
      // Check DVFS data
      expect(manager.academicMetrics.byPhase.prefill.dvfs).toHaveLength(1);
      expect(manager.academicMetrics.byPhase.prefill.dvfs[0].avgFrequencyKhz).toBe(1800000);
      
      // Check power data
      expect(manager.academicMetrics.byPhase.prefill.power).toHaveLength(1);
      expect(manager.academicMetrics.byPhase.prefill.power[0].currentMa).toBe(1.5); // uA to mA
      
      // Check thermal data
      expect(manager.academicMetrics.byPhase.prefill.thermal).toHaveLength(1);
      expect(manager.academicMetrics.byPhase.prefill.thermal[0].temperature).toBe(45.5);
      
      // Verify decode phase is still empty
      expect(manager.academicMetrics.byPhase.decode.cpu).toHaveLength(0);
    });
    
    test('timeline events maintain chronological order', () => {
      const baseTime = Date.now();
      
      // Add events out of chronological order
      manager._addTimelineEvent('frequencyChanges', { 
        avgFrequency: 1600000, 
        timestamp: baseTime + 1000 
      });
      manager._addTimelineEvent('frequencyChanges', { 
        avgFrequency: 1800000, 
        timestamp: baseTime + 500 
      });
      manager._addTimelineEvent('frequencyChanges', { 
        avgFrequency: 2000000, 
        timestamp: baseTime + 1500 
      });
      
      const timeline = manager.academicMetrics.timelines.frequencyChanges;
      expect(timeline).toHaveLength(3);
      
      // Verify chronological order
      for (let i = 1; i < timeline.length; i++) {
        expect(timeline[i].timestamp).toBeGreaterThanOrEqual(timeline[i-1].timestamp);
      }
      
      expect(timeline[0].timestamp).toBe(baseTime + 500);
      expect(timeline[1].timestamp).toBe(baseTime + 1000);
      expect(timeline[2].timestamp).toBe(baseTime + 1500);
    });
    
    test('metric collection during inference phases', () => {
      // Start an inference
      const inferenceData = {
        inferenceId: 'test-inference',
        modelName: 'test-model',
        contextLength: 100,
        timestamp: Date.now()
      };
      
      manager.handleInferenceStarted(inferenceData);
      
      // Verify inference is tracked and in prefill phase
      expect(manager.activeInferences.has('test-inference')).toBe(true);
      expect(manager.activeInferences.get('test-inference').currentPhase).toBe('prefill');
      
      // Complete prefill
      manager.handlePrefillCompleted({
        inferenceId: 'test-inference',
        duration: 500,
        tokenCount: 50,
        tokensPerSecond: 100,
        timestamp: Date.now(),
        systemMetrics: { processCpu: 30 }
      });
      
      // Verify phase transition
      expect(manager.activeInferences.get('test-inference').currentPhase).toBe('decode');
      
      // Complete decode
      manager.handleDecodeCompleted({
        inferenceId: 'test-inference',
        duration: 1000,
        tokenCount: 100,
        tokensPerSecond: 100,
        timestamp: Date.now(),
        systemMetrics: { processCpu: 25 }
      });
      
      // Verify phase cleared
      expect(manager.activeInferences.get('test-inference').currentPhase).toBe(null);
      
      // Complete inference
      manager.handleInferenceCompleted({
        inferenceId: 'test-inference',
        duration: 1500,
        tokenCount: 150,
        timestamp: Date.now()
      });
      
      // Verify inference moved to completed
      expect(manager.activeInferences.has('test-inference')).toBe(false);
      expect(manager.completedInferences).toHaveLength(1);
      expect(manager.academicMetrics.summary.inferenceCount).toBe(1);
    });
  });

  describe('Phase 3: Summary Computation', () => {
    beforeEach(async () => {
      await manager.startAcademicSession('test-session', 'experiment');
    });

    afterEach(async () => {
      if (manager.isAcademicTracking) {
        await manager.stopAcademicSession('test-cleanup');
      }
    });

    test('summary metrics computed from phase data', () => {
      // Add test data to prefill phase
      manager._addPhaseMetric('prefill', 'cpu', { value: 20, timestamp: Date.now() });
      manager._addPhaseMetric('prefill', 'cpu', { value: 30, timestamp: Date.now() });
      manager._addPhaseMetric('prefill', 'memory', { value: 1000, timestamp: Date.now() });
      manager._addPhaseMetric('prefill', 'power', { powerMw: 500, timestamp: Date.now() });
      
      // Update summary
      manager._updatePhaseSummary('prefill', { cpu: 35, memory: 1200, power: 600 });
      
      const summary = manager.academicMetrics.summary;
      
      // Check peak metrics updated
      expect(summary.peakMetrics.prefill.cpu).toBe(35);
      expect(summary.peakMetrics.prefill.memory).toBe(1200);
      expect(summary.peakMetrics.prefill.power).toBe(600);
      
      // Check averages calculated
      expect(summary.averageMetrics.prefill.cpu).toBe(25); // (20 + 30) / 2
      expect(summary.averageMetrics.prefill.memory).toBe(1000); // Single value
      expect(summary.averageMetrics.prefill.power).toBe(500); // Single value
    });
    
    test('summary updates on new metrics', () => {
      const initialPeak = manager.academicMetrics.summary.peakMetrics.decode.cpu;
      
      manager._updatePhaseSummary('decode', { cpu: 45.5 });
      
      expect(manager.academicMetrics.summary.peakMetrics.decode.cpu).toBe(45.5);
      expect(manager.academicMetrics.summary.peakMetrics.decode.cpu).toBeGreaterThan(initialPeak);
    });
    
    test('energy consumption calculated correctly', () => {
      const baseTime = Date.now();
      
      // Add power data points for energy calculation
      manager._addPhaseMetric('prefill', 'power', { 
        powerMw: 500, 
        timestamp: baseTime 
      });
      manager._addPhaseMetric('prefill', 'power', { 
        powerMw: 600, 
        timestamp: baseTime + 1000 // 1 second later
      });
      
      manager._updateTotalEnergyConsumption('prefill');
      
      // Energy = average power * time = 550mW * 1s = 550mJ
      expect(manager.academicMetrics.summary.totalEnergyConsumed).toBe(550);
    });
  });

  describe('Phase 4: Export Functionality', () => {
    beforeEach(async () => {
      await manager.startAcademicSession('test-session', 'experiment');
      
      // Add some test data
      manager._addPhaseMetric('prefill', 'cpu', { value: 25, timestamp: Date.now() });
      manager._addPhaseMetric('decode', 'memory', { value: 1500, timestamp: Date.now() });
      manager._addTimelineEvent('frequencyChanges', { avgFrequency: 1800000, timestamp: Date.now() });
    });

    afterEach(async () => {
      if (manager.isAcademicTracking) {
        await manager.stopAcademicSession('test-cleanup');
      }
    });

    test('new structure export contains all data', async () => {
      const exportData = await manager.formatAcademicExport();
      
      // Check new structure is present
      expect(exportData).toHaveProperty('academicMetrics');
      expect(exportData.academicMetrics).toHaveProperty('byPhase');
      expect(exportData.academicMetrics).toHaveProperty('timelines');
      expect(exportData.academicMetrics).toHaveProperty('summary');
      
      // Check schema version updated
      expect(exportData.sessionInfo.schemaVersion).toBe('2.0.0');
      expect(exportData.sessionInfo.dataSource).toBe('academic_session_manager_v2');
      
      // Check analysis results derived from new structure
      expect(exportData).toHaveProperty('analysisResults');
      expect(exportData.analysisResults).toHaveProperty('powerAnalysis');
      expect(exportData.analysisResults).toHaveProperty('dvfsAnalysis');
      expect(exportData.analysisResults).toHaveProperty('performanceCorrelation');
      
      // Verify data is actually present
      expect(exportData.academicMetrics.byPhase.prefill.cpu).toHaveLength(1);
      expect(exportData.academicMetrics.byPhase.decode.memory).toHaveLength(1);
      expect(exportData.academicMetrics.timelines.frequencyChanges).toHaveLength(1);
    });
    
    test('helper methods work correctly', () => {
      const phaseData = {
        cpu: [{ timestamp: 1000 }, { timestamp: 3000 }],
        memory: [{ timestamp: 2000 }],
        power: []
      };
      
      expect(manager._getFirstTimestamp(phaseData)).toBe(1000);
      expect(manager._getLastTimestamp(phaseData)).toBe(3000);
      
      // Test with no data
      const emptyPhase = { cpu: [], memory: [], power: [] };
      expect(manager._getFirstTimestamp(emptyPhase)).toBe(null);
      expect(manager._getLastTimestamp(emptyPhase)).toBe(null);
    });
  });

  describe('Phase 5: Edge Cases', () => {
    test('empty session handles gracefully', async () => {
      await manager.startAcademicSession('empty-session', 'experiment');
      
      // Export with no data
      const exportData = await manager.formatAcademicExport();
      
      expect(exportData.academicMetrics.summary.inferenceCount).toBe(0);
      expect(exportData.academicMetrics.summary.totalEnergyConsumed).toBe(0);
      expect(exportData.inferences).toHaveLength(0);
      
      // All phase arrays should be empty but present
      ['prefill', 'decode'].forEach(phase => {
        ['cpu', 'memory', 'dvfs', 'power', 'thermal'].forEach(metricType => {
          expect(exportData.academicMetrics.byPhase[phase][metricType]).toHaveLength(0);
        });
      });
      
      await manager.stopAcademicSession('test-cleanup');
    });
    
    test('single inference summary calculation', async () => {
      await manager.startAcademicSession('single-inference', 'experiment');
      
      // Complete one full inference
      manager.handleInferenceStarted({
        inferenceId: 'single',
        modelName: 'test',
        contextLength: 50,
        timestamp: Date.now()
      });
      
      manager.handlePrefillCompleted({
        inferenceId: 'single',
        duration: 500,
        tokenCount: 25,
        tokensPerSecond: 50,
        timestamp: Date.now(),
        systemMetrics: { processCpu: 40 }
      });
      
      manager.handleDecodeCompleted({
        inferenceId: 'single',
        duration: 1000,
        tokenCount: 50,
        tokensPerSecond: 50,
        timestamp: Date.now(),
        systemMetrics: { processCpu: 35 }
      });
      
      manager.handleInferenceCompleted({
        inferenceId: 'single',
        duration: 1500,
        tokenCount: 75,
        timestamp: Date.now()
      });
      
      expect(manager.completedInferences).toHaveLength(1);
      expect(manager.academicMetrics.summary.inferenceCount).toBe(1);
      
      // Check that metrics were collected for both phases
      expect(manager.academicMetrics.byPhase.prefill.cpu).toHaveLength(1);
      expect(manager.academicMetrics.byPhase.decode.cpu).toHaveLength(1);
      
      await manager.stopAcademicSession('test-cleanup');
    });
    
    test('invalid helper function parameters handled', () => {
      // Test invalid phase
      manager._addPhaseMetric('invalid-phase', 'cpu', { value: 10 });
      // Should not crash, but also should not add data
      
      // Test invalid metric type
      manager._addPhaseMetric('prefill', 'invalid-metric', { value: 10 });
      // Should not crash
      
      // Test invalid timeline event type
      manager._addTimelineEvent('invalid-timeline', { data: 'test' });
      // Should not crash
      
      // Test invalid phase for summary update
      manager._updatePhaseSummary('invalid-phase', { cpu: 10 });
      // Should not crash
    });
  });

  describe('Integration Tests', () => {
    test('full session lifecycle with new structure', async () => {
      // Start session
      const sessionResult = await manager.startAcademicSession('integration-test', 'experiment', {
        researcher: 'test-suite',
        purpose: 'integration-testing'
      });
      
      expect(sessionResult.sessionId).toBe('integration-test');
      expect(manager.isAcademicTracking).toBe(true);
      
      // Simulate full inference lifecycle
      const baseTime = Date.now();
      
      // Start inference
      manager.handleInferenceStarted({
        inferenceId: 'integration-inference',
        modelName: 'test-model',
        contextLength: 100,
        timestamp: baseTime
      });
      
      // Simulate system metrics during prefill
      manager.handleSystemMetrics({
        timestamp: baseTime + 100,
        metrics: {
          processCpu: 30,
          systemMemory: 2048,
          processMemory: 1024,
          dvfs: {
            valid: true,
            avgFrequencyKhz: 1900000,
            activeCores: 6,
            coreCount: 8
          },
          enhanced: {
            battery: {
              currentDraw: 2000,
              voltage: 3700000,
              level: 80
            },
            thermal: {
              temperature: 42.0,
              zone: 'cpu',
              state: 'normal'
            }
          }
        }
      });
      
      // Complete prefill
      manager.handlePrefillCompleted({
        inferenceId: 'integration-inference',
        duration: 800,
        tokenCount: 50,
        tokensPerSecond: 62.5,
        timestamp: baseTime + 800,
        systemMetrics: {
          processCpu: 35,
          processMemory: 1100
        }
      });
      
      // Simulate decode phase metrics
      manager.handleSystemMetrics({
        timestamp: baseTime + 1000,
        metrics: {
          processCpu: 28,
          systemMemory: 2100,
          enhanced: {
            battery: {
              currentDraw: 1800,
              voltage: 3650000,
              level: 79
            }
          }
        }
      });
      
      // Complete decode
      manager.handleDecodeCompleted({
        inferenceId: 'integration-inference',
        duration: 1200,
        tokenCount: 80,
        tokensPerSecond: 66.7,
        timestamp: baseTime + 2000,
        systemMetrics: {
          processCpu: 25,
          processMemory: 900
        }
      });
      
      // Complete inference
      manager.handleInferenceCompleted({
        inferenceId: 'integration-inference',
        duration: 2000,
        tokenCount: 130,
        timestamp: baseTime + 2000
      });
      
      // Verify data collection
      expect(manager.completedInferences).toHaveLength(1);
      expect(manager.academicMetrics.summary.inferenceCount).toBe(1);
      
      // Check that all metric types have data
      expect(manager.academicMetrics.byPhase.prefill.cpu.length).toBeGreaterThan(0);
      expect(manager.academicMetrics.byPhase.decode.cpu.length).toBeGreaterThan(0);
      expect(manager.academicMetrics.timelines.frequencyChanges.length).toBeGreaterThan(0);
      expect(manager.academicMetrics.timelines.batteryDrain.length).toBeGreaterThan(0);
      
      // Export session
      const exportData = await manager.formatAcademicExport();
      
      expect(exportData.sessionInfo.sessionId).toBe('integration-test');
      expect(exportData.inferences).toHaveLength(1);
      expect(exportData.academicMetrics.summary.inferenceCount).toBe(1);
      
      // Verify comprehensive data structure
      expect(exportData.academicMetrics.byPhase.prefill.cpu.length).toBeGreaterThan(0);
      expect(exportData.academicMetrics.timelines.frequencyChanges.length).toBeGreaterThan(0);
      expect(exportData.analysisResults.powerAnalysis).toBeDefined();
      expect(exportData.analysisResults.dvfsAnalysis).toBeDefined();
      
      // Stop session
      await manager.stopAcademicSession('integration-complete');
      expect(manager.isAcademicTracking).toBe(false);
    });
  });
});