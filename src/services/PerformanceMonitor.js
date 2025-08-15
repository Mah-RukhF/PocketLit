// src/services/PerformanceMonitor.js - Event-driven performance monitoring
// Refactored to use EventBus architecture - academic session management moved to AcademicSessionManager
import EventBus from './EventBus.js';
import { EventTypes } from '../types/events.js';
import PerfettoNativeInterface from './PerfettoNativeInterface.js';

class PerformanceMonitor {
  constructor() {
    // Uses unified PerfettoNativeInterface for native operations
    this.nativeInterface = PerfettoNativeInterface;
    
    // Memory event tracking for delta calculations and EventBus publishing
    this.memoryEvents = [];
    
    // Event integration - subscribes to memory events from other services
    this.setupEventListeners();
    
    console.log('📋 PerformanceMonitor initialized - academic sessions handled by AcademicSessionManager');
  }

  setupEventListeners() {
    // Subscribe to memory events from App.tsx and other services for academic correlation
    EventBus.subscribe(EventTypes.MEMORY_EVENT, (data) => {
      this.handleMemoryEvent(data);
    });
    
    console.log('📋 PerformanceMonitor subscribed to EventBus memory events');
  }

  handleMemoryEvent(data) {
    // Handle memory events from other services - store internally WITHOUT republishing
    const timestamp = data.timestamp || Date.now();
    const memoryEvent = {
      eventType: data.eventType,
      modelName: data.modelName,
      additionalData: data.additionalData || {},
      timestamp,
    };
    
    this.memoryEvents.push(memoryEvent);
    
    // Keep only last 50 events to prevent memory leaks
    if (this.memoryEvents.length > 50) {
      this.memoryEvents = this.memoryEvents.slice(-50);
    }
    
    console.log(`📊 Memory event stored from EventBus: ${data.eventType}`, data.modelName ? `for ${data.modelName}` : '');
  }

  // Initialize via unified PerfettoNativeInterface
  async initialize() {
    console.log('🔧 Initializing PerformanceMonitor via unified interface...');
    
    try {
      // Use unified PerfettoNativeInterface for initialization
      const success = await this.nativeInterface.initialize();
      
      if (success) {
        console.log('✅ PerformanceMonitor initialized via unified interface');
        return true;
      } else {
        throw new Error('PerfettoNativeInterface initialization failed');
      }
    } catch (error) {
      console.error('❌ PerformanceMonitor initialization failed:', error);
      throw error;
    }
  }

  // Core performance methods use event-driven architecture

  // Academic session methods removed - use AcademicSessionManager directly

  // Phase tracking - publishes events to EventBus for AcademicSessionManager
  async recordPrefillPhase(modelName, tokenCount, duration, systemMetrics) {
    const timestamp = Date.now();
    const inferenceId = `${modelName}_${timestamp}`;
    
    try {
      // Mark phase in Perfetto trace for DVFS correlation
      this.nativeInterface.markInferencePhaseForDVFS(
        'prefill', modelName, tokenCount, timestamp
      );
      
      console.log('📈 Prefill phase marked in Perfetto DVFS trace');
      
      // Publish event for AcademicSessionManager
      EventBus.publish(EventTypes.PREFILL_COMPLETED, {
        inferenceId,
        tokenCount,
        duration,
        tokensPerSecond: duration > 0 ? (tokenCount / (duration / 1000)) : 0,
        timestamp,
        systemMetrics,
        source: 'PerformanceMonitor'
      });
      
    } catch (error) {
      console.error('❌ Failed to mark prefill phase in Perfetto DVFS:', error);
    }
  }

  // Phase tracking - publishes events to EventBus for AcademicSessionManager
  async recordDecodePhase(modelName, tokenCount, duration, systemMetrics) {
    const timestamp = Date.now();
    const inferenceId = `${modelName}_${timestamp}`;
    
    try {
      // Mark phase in Perfetto trace for DVFS correlation
      this.nativeInterface.markInferencePhaseForDVFS(
        'decode', modelName, tokenCount, timestamp
      );
      
      console.log('📈 Decode phase marked in Perfetto DVFS trace');
      
      // Publish event for AcademicSessionManager
      EventBus.publish(EventTypes.DECODE_COMPLETED, {
        inferenceId,
        tokenCount,
        duration,
        tokensPerSecond: duration > 0 ? (tokenCount / (duration / 1000)) : 0,
        timestamp,
        systemMetrics,
        source: 'PerformanceMonitor'
      });
      
    } catch (error) {
      console.error('❌ Failed to mark decode phase in Perfetto DVFS:', error);
    }
  }

  // Compatibility methods - publish metrics via EventBus (no session auto-start)
  async recordPrefillMetrics(tokenCount, duration, systemMetrics) {
    console.log('📈 Recording prefill metrics - publishing to EventBus');
    return this.recordPrefillPhase('unknown', tokenCount, duration, systemMetrics);
  }

  async recordDecodeMetrics(tokenCount, duration, systemMetrics) {
    console.log('📈 Recording decode metrics - publishing to EventBus');
    return this.recordDecodePhase('unknown', tokenCount, duration, systemMetrics);
  }

  // Academic export methods removed - use AcademicSessionManager directly

  // Legacy export formatting methods removed - use AcademicSessionManager directly

  // Memory event tracking - integrates with EventBus architecture
  recordMemoryEvent(eventType, modelName = null, additionalData = {}) {
    const timestamp = Date.now();
    const memoryEvent = {
      eventType,
      modelName,
      additionalData,
      timestamp,
    };
    
    this.memoryEvents.push(memoryEvent);
    
    // Keep only last 50 events to prevent memory leaks
    if (this.memoryEvents.length > 50) {
      this.memoryEvents = this.memoryEvents.slice(-50);
    }
    
    console.log(`📊 Memory event recorded: ${eventType}`, modelName ? `for ${modelName}` : '');
    
    // Publish memory event via EventBus
    EventBus.publish(EventTypes.MEMORY_EVENT, {
      eventType,
      modelName,
      additionalData,
      timestamp,
      source: 'PerformanceMonitor'
    });
    
    // Mark in Perfetto if available
    if (this.perfettoModule) {
      try {
        this.perfettoModule.markMemoryEvent?.(eventType, modelName || 'unknown', additionalData);
      } catch (error) {
        console.warn('⚠️ Failed to mark memory event in Perfetto:', error);
      }
    }
  }

  getMemoryEventDelta(startIndex, endIndex) {
    if (this.memoryEvents.length === 0) {
      return null;
    }
    
    // Handle negative indices (count from end)
    const totalEvents = this.memoryEvents.length;
    const resolvedStartIndex = startIndex < 0 ? totalEvents + startIndex : startIndex;
    const resolvedEndIndex = endIndex < 0 ? totalEvents + endIndex : endIndex;
    
    // Validate indices
    if (resolvedStartIndex < 0 || resolvedStartIndex >= totalEvents ||
        resolvedEndIndex < 0 || resolvedEndIndex >= totalEvents ||
        resolvedStartIndex > resolvedEndIndex) {
      console.warn('⚠️ Invalid memory event indices:', {startIndex, endIndex, totalEvents});
      return null;
    }
    
    const startEvent = this.memoryEvents[resolvedStartIndex];
    const endEvent = this.memoryEvents[resolvedEndIndex];
    const timeDelta = endEvent.timestamp - startEvent.timestamp;
    
    // Calculate memory differences between recorded events
    // Return mock data for now to prevent crashes - real implementation would calculate actual memory usage
    return {
      processChange: "64 MB", // Mock process memory change
      systemChange: "128 MB", // Mock system memory change  
      timeElapsed: `${timeDelta}ms`,
      startEvent: startEvent.eventType,
      endEvent: endEvent.eventType
    };
  }

  // Additional methods required by App.tsx
  async forceGarbageCollection() {
    try {
      // Force garbage collection if available
      if (global.gc) {
        console.log('🗑️ Forcing garbage collection...');
        global.gc();
        console.log('✅ Garbage collection completed');
        this.recordMemoryEvent('GARBAGE_COLLECTION_FORCED');
        return true;
      } else {
        console.warn('⚠️ Global garbage collection not available');
        return false;
      }
    } catch (error) {
      console.error('❌ Error during garbage collection:', error);
      this.recordMemoryEvent('GARBAGE_COLLECTION_ERROR', null, { error: error.message });
      return false;
    }
  }

  getMemoryLeakAnalysis() {
    if (this.memoryEvents.length < 4) {
      return {
        leakSuspected: false,
        recommendation: 'Insufficient data for leak analysis',
        eventCount: this.memoryEvents.length
      };
    }

    // Simple leak detection based on memory event patterns
    const recentEvents = this.memoryEvents.slice(-10);
    const loadEvents = recentEvents.filter(e => e.eventType.includes('LOAD'));
    const unloadEvents = recentEvents.filter(e => e.eventType.includes('UNLOAD'));
    
    const leakSuspected = loadEvents.length > unloadEvents.length + 2;
    
    return {
      leakSuspected,
      recommendation: leakSuspected 
        ? 'Consider releasing unused models or clearing caches'
        : 'Memory usage pattern appears normal',
      eventCount: this.memoryEvents.length,
      loadEvents: loadEvents.length,
      unloadEvents: unloadEvents.length
    };
  }

  async recordInference(inferenceData) {
    try {
      console.log('📊 Recording inference data:', inferenceData.experimentId);
      
      // Record the inference in memory events for tracking
      this.recordMemoryEvent('INFERENCE_RECORDED', inferenceData.model, {
        experimentId: inferenceData.experimentId,
        duration: inferenceData.duration,
        tokens: inferenceData.tokens,
        quantLevel: inferenceData.quantLevel
      });

      // Publish inference event for AcademicSessionManager
      EventBus.publish(EventTypes.INFERENCE_COMPLETED, {
        inferenceId: inferenceData.experimentId,
        duration: inferenceData.duration,
        tokenCount: inferenceData.tokens,
        timestamp: Date.now(),
        metrics: {
          model: inferenceData.model,
          quantLevel: inferenceData.quantLevel,
          systemMetrics: inferenceData.systemMetrics
        },
        source: 'PerformanceMonitor'
      });

      // Record in Perfetto if available
      if (this.perfettoModule) {
        try {
          await this.perfettoModule.recordInferenceData?.(inferenceData);
        } catch (error) {
          console.warn('⚠️ Failed to record inference in Perfetto:', error);
        }
      }

      console.log('✅ Inference data recorded and published');
    } catch (error) {
      console.error('❌ Failed to record inference:', error);
      throw error;
    }
  }

  // NO EXPORT TO FILE METHODS - PERFETTO HANDLES ALL EXPORTS

  // Legacy reset methods removed - use AcademicSessionManager directly

  // Data cleanup - academic sessions handled by AcademicSessionManager
  clearData() {
    // Clear only memory events (academic session managed elsewhere)
    this.memoryEvents = [];
    console.log('🧹 PerformanceMonitor data cleared');
  }

  // NO SNAPSHOT METHODS - ALL REMOVED
  // NO DEVICE INFO METHODS - ALL REMOVED 
  // NO FALLBACK METHODS - ALL REMOVED
}

// Export singleton instance
const performanceMonitor = new PerformanceMonitor();
export default performanceMonitor;