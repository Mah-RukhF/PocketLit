🎓 Starting simplified academic experiment (synchronous approach)...
App.tsx:980 🔬 Starting academic performance session...
AcademicSessionManager.js:555 📊 Starting academic session: academic_experiment_1756145926170 (experiment)
AcademicSessionManager.js:558 📊 Validating global CPU baseline availability...
AcademicSessionManager.js:575 ✅ Global CPU baselines are ready for academic session
AcademicSessionManager.js:577 📊 Using baseline - Process CPU: 39.51%, Measurements: 5
EventBus.js:249 📡 EventBus: Published system:initialized (no listeners)
AcademicSessionManager.js:593 📊 CPU baseline validation completed - proceeding with academic session
EventBus.js:247 📡 EventBus: Published session:started to 2 listeners
AcademicSessionManager.js:644 ✅ Academic session started: academic_experiment_1756145926170 (experiment)
PerfettoLLMTracer.js:30 🎓 PerfettoLLMTracer: Academic session started - academic_experiment_1756145926170
PerfettoNativeInterface.js:220 ✅ Perfetto trace started with categories: llm,llm.prefill,llm.decode,llm.memory,llm.system,llm.performance,llm.academic
App.tsx:408 🎓 Academic session started: academic_experiment_1756145926170
App.tsx:990 📊 Simple experiment plan: 2 models × 3 quantizations × 2 repetitions = 12 tests
App.tsx:1000 
🔄 Testing model: Qwen2.5-0.5B-Instruct
App.tsx:1012 ⚠️ Model Qwen2.5-0.5B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1012
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 15 more frames
Show less
App.tsx:1012 ⚠️ Model Qwen2.5-0.5B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1012
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 15 more frames
Show less
App.tsx:1017 📋 Testing quantization: Q8_0.gguf
App.tsx:808 🧪 Running simplified experiments for Qwen2.5-0.5B-Instruct with Q8_0.gguf
App.tsx:812 🦙 Loading Qwen2.5-0.5B-Instruct-Q8_0.gguf...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:659 🧹 Starting memory cleanup before model load...
App.tsx:595 🧹 Starting aggressive memory cleanup...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:619 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:623 🗑️ Running garbage collection...
App.tsx:625 ✅ Garbage collection completed
PerfettoLLMTracer.js:121 🎓 Academic trace session started
SystemMetricsCollector.js:118 📊 Starting continuous metrics collection (500ms interval)
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1756145926762}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1756145926768}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1756145926768, validationTimestamp: 1756145926759}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145926777,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145926777
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145926785,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145926759,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145926777}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:635 ✅ Memory cleanup completed
App.tsx:662 🦙 Loading model: Qwen2.5-0.5B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145927277}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145927281}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145927281, validationTimestamp: 1756145927275}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145927285,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145927285
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145927290,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145927275,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145927285}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1756145927764}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1756145927769}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1756145927769, validationTimestamp: 1756145927762}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145927773,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145927773
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145927778,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145927762,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145927773}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145928277}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2009000, activeCores: 8, approximateCpu: 80.36}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145928290}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145928290, validationTimestamp: 1756145928269}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145928296,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145928296
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145928301,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145928269,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145928296}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
EventBus.js:249 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:691 🦙 Model loaded successfully: Qwen2.5-0.5B-Instruct-Q8_0.gguf
App.tsx:820 ✅ Model Qwen2.5-0.5B-Instruct-Q8_0.gguf loaded and ready
App.tsx:826 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:849 🔬 Experiment 5/12: exp_1756145928639_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:863 💭 Running inference for exp_1756145928639_Qwen2.5_Q8_0_512_technical_explanation_1...
PerfettoLLMTracer.js:169 📊 TRACE: Inference started - Model: Qwen2.5-0.5B-Instruct, Context: 512
EventBus.js:247 📡 EventBus: Published inference:started to 1 listeners
PerfettoLLMTracer.js:275 📊 TRACE: Prefill started - Tokens: 15
EventBus.js:249 📡 EventBus: Published phase:prefill:started (no listeners)
AcademicSessionManager.js:1630 📊 Started tracking inference: Qwen2.5-0.5B-Instruct_1756145928665
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928771}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928774}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928774, validationTimestamp: 1756145928769}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145928778,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145928778
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145928782,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145928769,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145928778}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928944}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928948}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928948, validationTimestamp: 1756145928943}
PerfettoLLMTracer.js:310 📊 TRACE: Prefill ended - 15 tokens in 276ms (54.35 tok/s)
EventBus.js:247 📡 EventBus: Published phase:prefill:completed to 1 listeners
PerfettoLLMTracer.js:343 📊 TRACE: Decode started
EventBus.js:249 📡 EventBus: Published phase:decode:started (no listeners)
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928955}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928959}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145928959, validationTimestamp: 1756145928954}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:1687 📊 Prefill completed: 15 tokens in 276ms (54.35 t/s)
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929005}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929009}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929009, validationTimestamp: 1756145929003}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929051}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929055}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929055, validationTimestamp: 1756145929050}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929099}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929102}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929102, validationTimestamp: 1756145929097}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929145}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929151}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929151, validationTimestamp: 1756145929143}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929196}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929202}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929202, validationTimestamp: 1756145929194}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929246}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929251}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929251, validationTimestamp: 1756145929243}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929280}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929284}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929284, validationTimestamp: 1756145929278}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145929289,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145929289
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145929307,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145929278,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145929289}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929318}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929322}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929322, validationTimestamp: 1756145929316}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929375}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929378}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929378, validationTimestamp: 1756145929373}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929430}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929434}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929434, validationTimestamp: 1756145929428}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:432 📊 TRACE: Token 10 generated - Process CPU: 88.0%, Process MEM: 1057.8MB
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929480}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929486}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929486, validationTimestamp: 1756145929477}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929533}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929537}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929537, validationTimestamp: 1756145929530}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929579}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929582}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929582, validationTimestamp: 1756145929577}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929627}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929632}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929632, validationTimestamp: 1756145929625}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929677}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929681}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929681, validationTimestamp: 1756145929675}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929723}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929727}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929727, validationTimestamp: 1756145929721}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929770}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929773}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929773, validationTimestamp: 1756145929768}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929789}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929792}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929792, validationTimestamp: 1756145929787}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145929797,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145929797
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145929806,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145929787,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145929797}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929852}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929857}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929857, validationTimestamp: 1756145929849}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929910}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929914}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929914, validationTimestamp: 1756145929908}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929956}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929960}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145929960, validationTimestamp: 1756145929954}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:432 📊 TRACE: Token 20 generated - Process CPU: 88.0%, Process MEM: 1051.3MB
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930003}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930006}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930006, validationTimestamp: 1756145930001}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930049}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930055}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930055, validationTimestamp: 1756145930047}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930100}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930106}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930106, validationTimestamp: 1756145930098}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930150}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930154}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930154, validationTimestamp: 1756145930148}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930199}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930203}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930203, validationTimestamp: 1756145930197}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930209}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930213}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930213, validationTimestamp: 1756145930207}
PerfettoLLMTracer.js:377 📊 TRACE: Decode ended - 25 tokens in 1255ms (19.92 tok/s)
EventBus.js:247 📡 EventBus: Published phase:decode:completed to 1 listeners
PerfettoLLMTracer.js:206 📊 TRACE: Inference completed - 25 tokens in 1.55s (16.13 tok/s)
EventBus.js:247 📡 EventBus: Published inference:completed to 1 listeners
PerfettoLLMTracer.js:224 📊 TRACE: Inference ended
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145930677}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2009000, activeCores: 8, approximateCpu: 80.36}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145930683}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2009000, activeCores: 8, timestamp: 1756145930683, validationTimestamp: 1756145930675}
AcademicSessionManager.js:1571 📊 Recording inference for academic session: exp_1756145928639_Qwen2.5_Q8_0_512_technical_explanation_1
AcademicSessionManager.js:1588 ✅ Inference recorded - Total: 1
AcademicSessionManager.js:1717 📊 Decode completed: 25 tokens in 1255ms (19.92 t/s)
AcademicSessionManager.js:1656 ✅ Completed tracking inference: Qwen2.5-0.5B-Instruct_1756145928665 (2 total)
App.tsx:936 ✅ Experiment completed: exp_1756145928639_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:849 🔬 Experiment 6/12: exp_1756145930689_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:863 💭 Running inference for exp_1756145930689_Qwen2.5_Q8_0_512_technical_explanation_2...
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930713}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930717}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930717, validationTimestamp: 1756145930711}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145930721,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145930721
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145930725,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145930711,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145930721}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930797}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930801}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145930801, validationTimestamp: 1756145930795}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145930805,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145930805
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145930810,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145930795,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145930805}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145931297}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145931301}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145931301, validationTimestamp: 1756145931295}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145931306,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145931306
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145931323,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145931295,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145931306}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931799}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931803}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931803, validationTimestamp: 1756145931797}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145931807,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145931807
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145931812,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145931797,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145931807}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931862}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931865}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145931865, validationTimestamp: 1756145931860}
AcademicSessionManager.js:1571 📊 Recording inference for academic session: exp_1756145930689_Qwen2.5_Q8_0_512_technical_explanation_2
AcademicSessionManager.js:1588 ✅ Inference recorded - Total: 3
App.tsx:936 ✅ Experiment completed: exp_1756145930689_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:1000 
🔄 Testing model: Llama-3.2-1B-Instruct
App.tsx:1012 ⚠️ Model Llama-3.2-1B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1012
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
invokeCallbackAndReturnFlushedQueue @ MessageQueue.js:127
Show 15 more frames
Show less
App.tsx:1012 ⚠️ Model Llama-3.2-1B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1012
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
invokeCallbackAndReturnFlushedQueue @ MessageQueue.js:127
Show 15 more frames
Show less
App.tsx:1017 📋 Testing quantization: Q8_0.gguf
App.tsx:808 🧪 Running simplified experiments for Llama-3.2-1B-Instruct with Q8_0.gguf
App.tsx:812 🦙 Loading Llama-3.2-1B-Instruct-Q8_0.gguf...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:659 🧹 Starting memory cleanup before model load...
App.tsx:595 🧹 Starting aggressive memory cleanup...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:619 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:623 🗑️ Running garbage collection...
App.tsx:625 ✅ Garbage collection completed
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1130500, activeCores: 8, timestamp: 1756145932323}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1130500, activeCores: 8, approximateCpu: 45.22}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145932337}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145932337, validationTimestamp: 1756145932308}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145932341,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145932341
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145932345,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145932308,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145932341}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1164750, activeCores: 8, timestamp: 1756145932831}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1164750, activeCores: 8, approximateCpu: 46.59}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145932844}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145932844, validationTimestamp: 1756145932816}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145932848,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145932848
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145932852,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145932816,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145932848}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:635 ✅ Memory cleanup completed
App.tsx:662 🦙 Loading model: Llama-3.2-1B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1756145933323}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1756145933327}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1756145933327, validationTimestamp: 1756145933321}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145933331,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145933331
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145933337,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145933321,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145933331}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1833750, activeCores: 8, timestamp: 1756145933831}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1833750, activeCores: 8, approximateCpu: 73.35}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145933845}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145933845, validationTimestamp: 1756145933829}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145933851,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145933851
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145933859,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145933829,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145933851}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
EventBus.js:249 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:691 🦙 Model loaded successfully: Llama-3.2-1B-Instruct-Q8_0.gguf
App.tsx:820 ✅ Model Llama-3.2-1B-Instruct-Q8_0.gguf loaded and ready
App.tsx:826 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:849 🔬 Experiment 11/12: exp_1756145934261_Llama_Q8_0_512_technical_explanation_1
App.tsx:863 💭 Running inference for exp_1756145934261_Llama_Q8_0_512_technical_explanation_1...
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145934338}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145934342}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145934342, validationTimestamp: 1756145934336}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145934346,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145934346
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145934351,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145934336,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145934346}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145934848}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1536000, activeCores: 8, approximateCpu: 61.44}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145934851}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145934851, validationTimestamp: 1756145934846}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145934855,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145934855
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145934870,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145934846,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145934855}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145935349}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145935353}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145935353, validationTimestamp: 1756145935348}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145935360,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145935360
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145935380,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145935348,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145935360}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1756145935857}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1488000, activeCores: 8, approximateCpu: 59.52}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145935865}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145935865, validationTimestamp: 1756145935856}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145935873,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145935873
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145935889,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145935856,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145935873}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145936357}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145936361}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145936361, validationTimestamp: 1756145936355}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145936368,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145936368
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145936388,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145936355,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145936368}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145936873}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1536000, activeCores: 8, approximateCpu: 61.44}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145936877}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145936877, validationTimestamp: 1756145936871}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145936884,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145936884
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145936900,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145936871,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145936884}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937239}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937243}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937243, validationTimestamp: 1756145937238}
AcademicSessionManager.js:1571 📊 Recording inference for academic session: exp_1756145934261_Llama_Q8_0_512_technical_explanation_1
AcademicSessionManager.js:1588 ✅ Inference recorded - Total: 4
App.tsx:936 ✅ Experiment completed: exp_1756145934261_Llama_Q8_0_512_technical_explanation_1
App.tsx:849 🔬 Experiment 12/12: exp_1756145937246_Llama_Q8_0_512_technical_explanation_2
App.tsx:863 💭 Running inference for exp_1756145937246_Llama_Q8_0_512_technical_explanation_2...
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1632000, activeCores: 8, timestamp: 1756145937375}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1632000, activeCores: 8, approximateCpu: 65.28}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937379}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937379, validationTimestamp: 1756145937371}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145937383,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145937383
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145937388,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145937371,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145937383}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937872}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937875}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1756145937875, validationTimestamp: 1756145937870}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145937884,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145937884
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145937900,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145937870,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145937884}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145938399}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2153000, activeCores: 8, approximateCpu: 86.12}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145938406}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145938406, validationTimestamp: 1756145938397}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145938414,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145938414
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145938421,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145938397,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145938414}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1370500, activeCores: 8, timestamp: 1756145938889}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 1370500, activeCores: 8, approximateCpu: 54.82}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1756145938896}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1756145938896, validationTimestamp: 1756145938887}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145938920,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145938920
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145938925,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145938887,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145938920}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2153000, activeCores: 8, timestamp: 1756145939419}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2153000, activeCores: 8, approximateCpu: 86.12}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1756145939482}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1756145939482, validationTimestamp: 1756145939390}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145939489,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]0: "capacityPercent"1: "currentUa"2: "chargeUah"3: "voltageUv"4: "status"5: "healthPercent"6: "technology"7: "cycleCount"8: "tempCelsius"9: "designCapacityUah"10: "present"11: "chargeType"12: "timestamp"13: "valid"length: 14[[Prototype]]: Array(0)
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145939489
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145939494,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145939390,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145939489}
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1756145939797}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2105000, activeCores: 8, approximateCpu: 84.2}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1756145939801}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1756145939801, validationTimestamp: 1756145939795}
AcademicSessionManager.js:1571 📊 Recording inference for academic session: exp_1756145937246_Llama_Q8_0_512_technical_explanation_2
AcademicSessionManager.js:1588 ✅ Inference recorded - Total: 5
App.tsx:936 ✅ Experiment completed: exp_1756145937246_Llama_Q8_0_512_technical_explanation_2
App.tsx:1042 📊 Exporting experiment results...
AcademicSessionManager.js:717 📤 Exporting academic session: academic_experiment_1756145926170
AcademicSessionManager.js:729 📁 Attempting to write file to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145939904}
PerfettoNativeInterface.js:508 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145939908}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145939908, validationTimestamp: 1756145939902}
SystemMetricsCollector.js:607 🔍 SystemMetricsCollector: Collecting enhanced metrics...
SystemMetricsCollector.js:608 🔍 Native interface available: true
SystemMetricsCollector.js:609 🔍 getEnhancedBatteryMetrics method available: function
SystemMetricsCollector.js:617 🔍 About to call getEnhancedBatteryMetrics...
SystemMetricsCollector.js:619 🔍 Raw battery metrics from native: {
  "capacityPercent": 0,
  "currentUa": 0,
  "chargeUah": 0,
  "voltageUv": 0,
  "status": "",
  "healthPercent": 0,
  "technology": "",
  "cycleCount": 0,
  "tempCelsius": 0,
  "designCapacityUah": 0,
  "present": false,
  "chargeType": "",
  "timestamp": 1756145939912,
  "valid": false
}
SystemMetricsCollector.js:629 🔍 Battery metrics valid: false
SystemMetricsCollector.js:630 🔍 Battery metrics fields: (14) ['capacityPercent', 'currentUa', 'chargeUah', 'voltageUv', 'status', 'healthPercent', 'technology', 'cycleCount', 'tempCelsius', 'designCapacityUah', …]0: "capacityPercent"1: "currentUa"2: "chargeUah"3: "voltageUv"4: "status"5: "healthPercent"6: "technology"7: "cycleCount"8: "tempCelsius"9: "designCapacityUah"10: "present"11: "chargeType"12: "timestamp"13: "valid"length: 14[[Prototype]]: Array(0)
SystemMetricsCollector.js:670 🔍 Final enhanced metrics battery section: {
  "level": null,
  "currentDraw": null,
  "charge": null,
  "voltage": null,
  "status": "unknown",
  "powerConsumption": null,
  "timestamp": 1756145939912
}
SystemMetricsCollector.js:671 🔍 Enhanced metrics overall valid: true
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1775 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(5), nanFields: Array(0), validFields: Array(8), totalFields: 13, validPercentage: 62, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:1775
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
AcademicSessionManager.js:1904 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756145939917,
  "sessionId": "academic_experiment_1756145926170",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "enhanced.battery.level",
      "enhanced.battery.currentDraw",
      "enhanced.battery.voltage",
      "enhanced.battery.charge",
      "enhanced.battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "processCpu",
      "systemMemory",
      "processMemory",
      "enhanced.cpu.processUsage",
      "enhanced.cpu.frequency",
      "enhanced.battery.status",
      "enhanced.battery.timestamp",
      "enhanced.thermal.temperature"
    ],
    "totalFields": 13,
    "validPercentage": 62,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 2,
      "batteryFieldsTotal": 7,
      "missingBatteryFields": [
        "level",
        "currentDraw",
        "voltage",
        "charge",
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756145939902,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:1904
handleSystemMetrics @ AcademicSessionManager.js:1778
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:1192 ❌ MISSING ENHANCED BATTERY FIELDS: (5) ['level', 'currentDraw', 'voltage', 'charge', 'powerConsumption']
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1192
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:1193 ❌ Raw powerData: {level: null, currentDraw: null, charge: null, voltage: null, status: 'unknown', powerConsumption: null, timestamp: 1756145939912}charge: nullcurrentDraw: nulllevel: nullpowerConsumption: nullstatus: "unknown"timestamp: 1756145939912voltage: null[[Prototype]]: Object
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
_extractPowerMetrics @ AcademicSessionManager.js:1193
handleSystemMetrics @ AcademicSessionManager.js:1785
anonymous @ AcademicSessionManager.js:355
?anon_0_ @ EventBus.js:116
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:110
anonymous @ EventBus.js:233
anonymous @ EventBus.js:231
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 18 more frames
Show less
AcademicSessionManager.js:731 📁 Academic data saved successfully to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json
AcademicSessionManager.js:735 📁 File exists after write: true
EventBus.js:247 📡 EventBus: Published session:exported to 1 listeners
AcademicSessionManager.js:658 🛑 Stopping academic session: academic_experiment_1756145926170 (exported)
AcademicSessionManager.js:665 🛑 Stopping continuous metrics collection...
App.tsx:413 📊 Academic session exported: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json
SystemMetricsCollector.js:140 🛑 SystemMetricsCollector: Stopped continuous metrics collection
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1788 📊 Academic session collecting metrics for correlation (no metrics data)
PerfettoNativeInterface.js:741 📊 Stopped continuous monitoring
AcademicSessionManager.js:677 ✅ Continuous metrics collection stopped
EventBus.js:247 📡 EventBus: Published session:stopped to 1 listeners
AcademicSessionManager.js:705 ✅ Academic session stopped: academic_experiment_1756145926170
PerfettoLLMTracer.js:38 🎓 PerfettoLLMTracer: Academic session stopped - academic_experiment_1756145926170
PerfettoLLMTracer.js:41 🛑 PerfettoLLMTracer: Stopping metrics collection for ended session
SystemMetricsCollector.js:130 📊 SystemMetricsCollector: Already stopped
PerfettoNativeInterface.js:741 📊 Stopped continuous monitoring
PerfettoLLMTracer.js:51 ✅ PerfettoLLMTracer: Metrics collection stopped
AcademicSessionManager.js:753 ✅ Academic session exported successfully
App.tsx:1044 📊 Export result received: {sessionInfo: {…}, inferences: Array(5), academicMetrics: {…}, analysisResults: {…}, exportMetadata: {…}, filename: 'academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json', path: '/data/user/0/com.smartva/files/academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json'}
App.tsx:1067 🎉 Academic experiment completed successfully
App.tsx:1063 📋 Experiment results saved to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756145926170_2025-08-25T18-18-59-810Z.json
EventBus.js:75 📡 EventBus: Cleaned up 117 old events