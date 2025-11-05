// Event type definitions for service communication
// This eliminates circular dependencies by providing a shared event contract

export const EventTypes = {
  // Academic Session Events
  SESSION_STARTED: 'session:started',
  SESSION_STOPPED: 'session:stopped', 
  SESSION_EXPORTED: 'session:exported',
  SESSION_ERROR: 'session:error',

  // Inference Events
  INFERENCE_STARTED: 'inference:started',
  INFERENCE_COMPLETED: 'inference:completed',
  INFERENCE_ERROR: 'inference:error',

  // Phase Events
  PREFILL_STARTED: 'phase:prefill:started',
  PREFILL_COMPLETED: 'phase:prefill:completed', 
  DECODE_STARTED: 'phase:decode:started',
  DECODE_COMPLETED: 'phase:decode:completed',

  // Token Events
  TOKEN_GENERATED: 'token:generated',

  // System Metrics Events
  METRICS_COLLECTED: 'metrics:collected',
  MEMORY_EVENT: 'memory:event',

  // System Events
  SYSTEM_INITIALIZED: 'system:initialized',
  SYSTEM_ERROR: 'system:error',

  // Native Interface Events
  JSI_READY: 'native:jsi:ready',
  PERFETTO_READY: 'native:perfetto:ready',
  NATIVE_INITIALIZED: 'native:initialized',
  NATIVE_ERROR: 'native:error',

  // RAG System Events
  RAG_READY: 'rag:ready',
  RAG_TEST_COMPLETE: 'rag:test:complete',
  RAG_TEST_FAILED: 'rag:test:failed',

  // CPU Baseline Events
  CPU_BASELINE_READY: 'cpu:baseline:ready',
  CPU_BASELINE_FAILED: 'cpu:baseline:failed',

  // System Metrics Events (extended)
  SYSTEM_COLLECTOR_READY: 'system:collector:ready',
  SYSTEM_FULLY_READY: 'system:fully:ready',

  // Model Events
  MODEL_LOADED: 'model:loaded',
  MODEL_UNLOADED: 'model:unloaded',
  MODEL_ERROR: 'model:error'
};

// Event validation schemas
export const EventSchemas = {
  [EventTypes.SESSION_STARTED]: {
    required: ['sessionId', 'sessionType', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.SESSION_STOPPED]: {
    required: ['sessionId', 'timestamp'],
    optional: ['reason', 'metadata']
  },

  [EventTypes.SESSION_EXPORTED]: {
    required: ['sessionId', 'exportPath', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.INFERENCE_STARTED]: {
    required: ['inferenceId', 'modelName', 'contextLength', 'promptQuery', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.INFERENCE_COMPLETED]: {
    required: ['inferenceId', 'duration', 'response', 'timestamp'],
    optional: ['phaseMetrics', 'metadata']
  },

  [EventTypes.PREFILL_STARTED]: {
    required: ['inferenceId', 'tokenCount', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.PREFILL_COMPLETED]: {
    required: ['inferenceId', 'duration', 'tokenCount', 'tokensPerSecond', 'timestamp'],
    optional: ['systemMetrics', 'metadata']
  },

  [EventTypes.DECODE_STARTED]: {
    required: ['inferenceId', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.DECODE_COMPLETED]: {
    required: ['inferenceId', 'duration', 'tokenCount', 'tokensPerSecond', 'timestamp'],
    optional: ['systemMetrics', 'metadata']
  },

  [EventTypes.TOKEN_GENERATED]: {
    required: ['inferenceId', 'token', 'tokenId', 'timestamp'],
    optional: ['systemMetrics', 'metadata']
  },

  [EventTypes.METRICS_COLLECTED]: {
    required: ['timestamp'],
    optional: [
      'source', 'purpose', 'collectionDuration', 'status', 'error',
      // Flat CPU/Memory fields
      'processCpu', 'systemMemory', 'processMemory',
      // Flat DVFS fields
      'dvfs_frequenciesKhz', 'dvfs_timestamp', 'dvfs_valid',
      // Flat battery fields
      'battery_level', 'battery_currentDraw', 'battery_charge', 'battery_voltage',
      'battery_temperature', 'battery_status',
      // Flat thermal fields
      'thermal_deviceStatus', 'thermal_throttlingActive', 'thermal_timestamp', 'thermal_valid',
      // Overall validity
      'valid'
    ]
  },

  [EventTypes.MEMORY_EVENT]: {
    required: ['eventType', 'timestamp'],
    optional: ['modelName', 'additionalData', 'metadata']
  },

  [EventTypes.SYSTEM_INITIALIZED]: {
    required: ['service', 'timestamp'],
    optional: ['nativeInterfaceReady', 'metricsCollectorReady', 'cpuBaselinesWarmed', 'metadata']
  },

  [EventTypes.SYSTEM_ERROR]: {
    required: ['type', 'service', 'timestamp'],
    optional: ['message', 'error', 'stack', 'data', 'metadata']
  },

  [EventTypes.MODEL_LOADED]: {
    required: ['modelName', 'timestamp'],
    optional: ['modelPath', 'metadata']
  },

  [EventTypes.MODEL_UNLOADED]: {
    required: ['modelName', 'timestamp'],
    optional: ['metadata']
  },

  [EventTypes.NATIVE_INITIALIZED]: {
    required: ['source', 'timestamp'],
    optional: ['attempts', 'bindingsInstalled', 'metadata']
  },

  [EventTypes.NATIVE_ERROR]: {
    required: ['source', 'error', 'timestamp'],
    optional: ['operation', 'attempt', 'metadata']
  },

  [EventTypes.JSI_READY]: {
    required: ['timestamp'],
    optional: ['jsiBridge', 'turboModules', 'metadata']
  },

  [EventTypes.PERFETTO_READY]: {
    required: ['initialized', 'timestamp'],
    optional: ['status', 'bindingsInstalled', 'metadata']
  },

  [EventTypes.RAG_READY]: {
    required: ['initialized', 'timestamp'],
    optional: ['ragStats', 'documentCount', 'metadata']
  },

  [EventTypes.RAG_TEST_COMPLETE]: {
    required: ['testResults', 'timestamp'],
    optional: ['documentsRetrieved', 'queryTime', 'metadata']
  },

  [EventTypes.RAG_TEST_FAILED]: {
    required: ['error', 'timestamp'],
    optional: ['testQuery', 'metadata']
  },

  [EventTypes.CPU_BASELINE_READY]: {
    required: ['baselines', 'timestamp'],
    optional: ['baselineValues', 'dvfsEnabled', 'metadata']
  },

  [EventTypes.CPU_BASELINE_FAILED]: {
    required: ['error', 'timestamp'],
    optional: ['reason', 'metadata']
  },

  [EventTypes.SYSTEM_COLLECTOR_READY]: {
    required: ['initialized', 'timestamp'],
    optional: ['nativeInterface', 'baselineAvailable', 'metadata']
  },

  [EventTypes.SYSTEM_FULLY_READY]: {
    required: ['allSystemsOnline', 'timestamp'],
    optional: ['systemSummary', 'metadata']
  }
};

// Helper function to validate event data
export function validateEventData(eventType, data) {
  const schema = EventSchemas[eventType];
  if (!schema) {
    return { valid: false, error: `Unknown event type: ${eventType}` };
  }

  // Check required fields
  for (const field of schema.required) {
    if (!(field in data)) {
      return { valid: false, error: `Missing required field: ${field}` };
    }
  }

  return { valid: true };
}

// Event data interfaces for TypeScript-like documentation
export const EventInterfaces = {
  SessionEvent: {
    sessionId: 'string',
    sessionType: 'string', // 'experiment' | 'auto'
    timestamp: 'number',
    metadata: 'object?'
  },

  InferenceEvent: {
    inferenceId: 'string',
    modelName: 'string',
    contextLength: 'number',
    timestamp: 'number',
    metadata: 'object?'
  },

  PhaseEvent: {
    inferenceId: 'string',
    duration: 'number?',
    tokenCount: 'number',
    tokensPerSecond: 'number?',
    timestamp: 'number',
    systemMetrics: 'object?',
    metadata: 'object?'
  },

  TokenEvent: {
    inferenceId: 'string',
    token: 'string',
    tokenId: 'number',
    timestamp: 'number',
    systemMetrics: 'object?',
    metadata: 'object?'
  },

  MetricsEvent: {
    timestamp: 'number',
    metrics: 'object',
    source: 'string?',
    metadata: 'object?'
  }
};