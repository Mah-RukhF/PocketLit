// ForceStopMonitoring - Emergency utility to stop all monitoring systems
// Use this if metrics collection gets stuck running after an experiment

import EventBus from '../services/EventBus.js';
import SystemMetricsCollector from '../services/SystemMetricsCollector.js';
import PerfettoLLMTracer from '../services/PerfettoLLMTracer.js';
import PerformanceExperimentRunner from '../services/PerformanceExperimentRunner.js';
import { EventTypes } from '../types/events.js';

class ForceStopMonitoring {
  /**
   * Emergency stop all monitoring and metrics collection
   */
  static async forceStopAll() {
    console.log('🚨 EMERGENCY: Force stopping all monitoring systems...');
    
    try {
      // 1. Stop SystemMetricsCollector
      console.log('🛑 Stopping SystemMetricsCollector...');
      SystemMetricsCollector.stopContinuousCollection();
      
      // 2. Stop PerfettoLLMTracer monitoring
      console.log('🛑 Stopping PerfettoLLMTracer monitoring...');
      if (PerfettoLLMTracer.nativeInterface && PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring) {
        PerfettoLLMTracer.nativeInterface.stopContinuousMonitoring();
      }
      
      // 3. Stop any active academic session
      console.log('🛑 Stopping PerformanceExperimentRunner...');
      if (PerformanceExperimentRunner.isAcademicTracking) {
        await PerformanceExperimentRunner.stopAcademicSession('force_stopped');
      } else {
        PerformanceExperimentRunner.resetAcademicTracking();
      }
      
      // 4. Stop Perfetto traces
      console.log('🛑 Stopping Perfetto traces...');
      if (PerfettoLLMTracer.isTracing()) {
        await PerfettoLLMTracer.stopTrace();
      }
      
      // 5. Publish emergency stop event
      EventBus.publish(EventTypes.NATIVE_ERROR, {
        source: 'ForceStopMonitoring',
        error: 'Emergency stop - all monitoring forcibly terminated',
        timestamp: Date.now(),
        operation: 'force_stop'
      });
      
      console.log('✅ EMERGENCY STOP COMPLETE - All monitoring systems stopped');
      
      return {
        success: true,
        timestamp: Date.now(),
        message: 'All monitoring systems forcibly stopped'
      };
      
    } catch (error) {
      console.error('❌ Error during emergency stop:', error);
      
      return {
        success: false,
        error: error.message,
        timestamp: Date.now()
      };
    }
  }
  
  /**
   * Check monitoring status
   */
  static getMonitoringStatus() {
    return {
      timestamp: Date.now(),
      systemMetricsCollector: {
        isCollecting: SystemMetricsCollector.getStats().isCollecting,
        stats: SystemMetricsCollector.getStats()
      },
      performanceExperimentRunner: {
        isActive: PerformanceExperimentRunner.getSessionInfo().isActive,
        sessionInfo: PerformanceExperimentRunner.getSessionInfo()
      },
      perfettoLLMTracer: {
        isTracing: PerfettoLLMTracer.isTracing(),
        status: PerfettoLLMTracer.getStatus()
      },
      eventBus: {
        stats: EventBus.getStats()
      }
    };
  }
  
  /**
   * Force cleanup event listeners (nuclear option)
   */
  static forceCleanupEventListeners() {
    console.log('🧨 NUCLEAR: Force cleaning up EventBus listeners...');
    
    try {
      // Remove all listeners for metrics events
      EventBus.removeAllListeners(EventTypes.METRICS_COLLECTED);
      EventBus.removeAllListeners(EventTypes.SESSION_STARTED);
      EventBus.removeAllListeners(EventTypes.SESSION_STOPPED);
      
      console.log('✅ EventBus listeners forcibly cleaned up');
      
      return { success: true, timestamp: Date.now() };
    } catch (error) {
      console.error('❌ Error cleaning up listeners:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * Show help text
   */
  static showHelp() {
    console.log(`
🚨 ForceStopMonitoring - Emergency Monitoring Control

Available methods:
- ForceStopMonitoring.forceStopAll()        - Stop all monitoring systems
- ForceStopMonitoring.getMonitoringStatus() - Check current status  
- ForceStopMonitoring.forceCleanupEventListeners() - Remove all event listeners
- ForceStopMonitoring.showHelp()            - Show this help

Example usage in React Native debugger:
> const ForceStop = require('./src/utils/ForceStopMonitoring.js').default;
> await ForceStop.forceStopAll();

This utility helps when academic experiments end but metrics collection
continues running in the background.
    `);
  }
}

export default ForceStopMonitoring;