✅ Academic session started: academic_experiment_1755267446161 (experiment)
PerfettoLLMTracer.js:30 🎓 PerfettoLLMTracer: Academic session started - academic_experiment_1755267446161
PerfettoNativeInterface.js:219 ✅ Perfetto trace started with categories: llm,llm.prefill,llm.decode,llm.memory,llm.system,llm.performance,llm.academic
App.tsx:214 🎓 Academic session started: academic_experiment_1755267446161
App.tsx:849 📊 Simple experiment plan: 2 models × 3 quantizations × 2 repetitions = 12 tests
App.tsx:859 
🔄 Testing model: Qwen2.5-0.5B-Instruct
App.tsx:871 ⚠️ Model Qwen2.5-0.5B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:871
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
App.tsx:871 ⚠️ Model Qwen2.5-0.5B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:871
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
App.tsx:876 📋 Testing quantization: Q8_0.gguf
App.tsx:667 🧪 Running simplified experiments for Qwen2.5-0.5B-Instruct with Q8_0.gguf
App.tsx:671 🦙 Loading Qwen2.5-0.5B-Instruct-Q8_0.gguf...
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:518 🧹 Starting memory cleanup before model load...
App.tsx:455 🧹 Starting aggressive memory cleanup...
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:479 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:483 🗑️ Running garbage collection...
PerformanceMonitor.js:223 🗑️ Forcing garbage collection...
PerformanceMonitor.js:225 ✅ Garbage collection completed
PerformanceMonitor.js:164 📊 Memory event recorded: GARBAGE_COLLECTION_FORCED 
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_LOAD_START for Qwen2.5-0.5B-Instruct-Q8_0.gguf
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: CLEANUP_START 
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: GARBAGE_COLLECTION_FORCED 
PerfettoLLMTracer.js:121 🎓 Academic trace session started
SystemMetricsCollector.js:118 📊 Starting continuous metrics collection (500ms interval)
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267446772}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267446776}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267446776, validationTimestamp: 1755267446770}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1226500, activeCores: 8, timestamp: 1755267447255}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1226500, activeCores: 8, approximateCpu: 49.06}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267447269}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267447269, validationTimestamp: 1755267447239}
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:494 ✅ Memory cleanup completed
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: CLEANUP_COMPLETE 
App.tsx:521 🦙 Loading model: Qwen2.5-0.5B-Instruct-Q8_0.gguf
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_INIT_START for Qwen2.5-0.5B-Instruct-Q8_0.gguf
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267447738}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267447744}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267447744, validationTimestamp: 1755267447736}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
EventBus.js:195 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:550 🦙 Model loaded successfully: Qwen2.5-0.5B-Instruct-Q8_0.gguf
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_LOAD_SUCCESS for Qwen2.5-0.5B-Instruct-Q8_0.gguf
App.tsx:679 ✅ Model Qwen2.5-0.5B-Instruct-Q8_0.gguf loaded and ready
App.tsx:685 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:708 🔬 Experiment 5/12: exp_1755267447987_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:722 💭 Running inference for exp_1755267447987_Qwen2.5_Q8_0_512_technical_explanation_1...
PerfettoLLMTracer.js:169 📊 TRACE: Inference started - Model: Qwen2.5-0.5B-Instruct, Context: 512
EventBus.js:193 📡 EventBus: Published inference:started to 1 listeners
PerfettoLLMTracer.js:275 📊 TRACE: Prefill started - Tokens: 15
EventBus.js:195 📡 EventBus: Published phase:prefill:started (no listeners)
AcademicSessionManager.js:903 🔬 Academic session tracking inference: Qwen2.5-0.5B-Instruct_1755267448010
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448264}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267448293}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267448293, validationTimestamp: 1755267448244}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448302}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267448307}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267448307, validationTimestamp: 1755267448300}
PerfettoLLMTracer.js:310 📊 TRACE: Prefill ended - 15 tokens in 286ms (52.45 tok/s)
EventBus.js:193 📡 EventBus: Published phase:prefill:completed to 1 listeners
PerfettoLLMTracer.js:343 📊 TRACE: Decode started
EventBus.js:195 📡 EventBus: Published phase:decode:started (no listeners)
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267448320}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1680000, activeCores: 8, approximateCpu: 67.2}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267448331}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267448331, validationTimestamp: 1755267448318}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for prefill phase: {avgFreq: 1584000, activeCores: 8, tokens: 15, duration: 286}
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1728000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1872000, activeCores: 8, timestamp: 1755267448343}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1872000, activeCores: 8, approximateCpu: 74.88}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448348}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448348, validationTimestamp: 1755267448341}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1968000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1632000, activeCores: 8, timestamp: 1755267448391}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1632000, activeCores: 8, approximateCpu: 65.28}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1755267448395}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1755267448395, validationTimestamp: 1755267448389}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2064000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1755267448442}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2064000, activeCores: 8, approximateCpu: 82.56}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267448448}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267448448, validationTimestamp: 1755267448440}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:846 🌡️ Thermal throttling detected: 25.6% frequency drop (decode phase)
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
_detectThermalThrottling @ AcademicSessionManager.js:846
collectDVFSForPhase @ AcademicSessionManager.js:791
handleTokenGenerated @ AcademicSessionManager.js:1012
anonymous @ AcademicSessionManager.js:65
?anon_0_ @ EventBus.js:62
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:56
anonymous @ EventBus.js:179
anonymous @ EventBus.js:177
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
EventBus.js:195 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1536000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1920000, activeCores: 8, timestamp: 1755267448494}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1920000, activeCores: 8, approximateCpu: 76.8}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448498}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448498, validationTimestamp: 1755267448493}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1968000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267448544}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448549}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448549, validationTimestamp: 1755267448542}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2201000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267448594}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1776000, activeCores: 8, approximateCpu: 71.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267448598}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267448598, validationTimestamp: 1755267448592}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:846 🌡️ Thermal throttling detected: 19.3% frequency drop (decode phase)
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
_detectThermalThrottling @ AcademicSessionManager.js:846
collectDVFSForPhase @ AcademicSessionManager.js:791
handleTokenGenerated @ AcademicSessionManager.js:1012
anonymous @ AcademicSessionManager.js:65
?anon_0_ @ EventBus.js:62
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:56
anonymous @ EventBus.js:179
anonymous @ EventBus.js:177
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
EventBus.js:195 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1776000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448648}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1872000, activeCores: 8, timestamp: 1755267448654}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1872000, activeCores: 8, timestamp: 1755267448654, validationTimestamp: 1755267448640}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1872000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267448694}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1680000, activeCores: 8, approximateCpu: 67.2}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267448697}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267448697, validationTimestamp: 1755267448692}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1680000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267448740}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1728000, activeCores: 8, approximateCpu: 69.12}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267448744}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267448744, validationTimestamp: 1755267448739}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:432 📊 TRACE: Token 10 generated - Process CPU: 69.1%, Process MEM: 1044.3MB
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1728000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267448759}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267448764}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267448764, validationTimestamp: 1755267448758}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448801}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1968000, activeCores: 8, approximateCpu: 78.72}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448804}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267448804, validationTimestamp: 1755267448799}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1968000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448849}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448852}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448852, validationTimestamp: 1755267448847}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2016000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448897}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448901}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267448901, validationTimestamp: 1755267448896}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2016000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2112000, activeCores: 8, timestamp: 1755267448948}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2112000, activeCores: 8, approximateCpu: 84.48}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448954}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267448954, validationTimestamp: 1755267448943}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2201000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267448992}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267448995}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267448995, validationTimestamp: 1755267448989}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:846 🌡️ Thermal throttling detected: 17.1% frequency drop (decode phase)
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
_detectThermalThrottling @ AcademicSessionManager.js:846
collectDVFSForPhase @ AcademicSessionManager.js:791
handleTokenGenerated @ AcademicSessionManager.js:1012
anonymous @ AcademicSessionManager.js:65
?anon_0_ @ EventBus.js:62
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:56
anonymous @ EventBus.js:179
anonymous @ EventBus.js:177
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
EventBus.js:195 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1824000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449041}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449044}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449044, validationTimestamp: 1755267449039}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1824000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449088}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267449091}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267449091, validationTimestamp: 1755267449086}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1776000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449135}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449138}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449138, validationTimestamp: 1755267449133}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2201000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267449183}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1776000, activeCores: 8, approximateCpu: 71.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267449186}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1776000, activeCores: 8, timestamp: 1755267449186, validationTimestamp: 1755267449181}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:846 🌡️ Thermal throttling detected: 19.3% frequency drop (decode phase)
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
_detectThermalThrottling @ AcademicSessionManager.js:846
collectDVFSForPhase @ AcademicSessionManager.js:791
handleTokenGenerated @ AcademicSessionManager.js:1012
anonymous @ AcademicSessionManager.js:65
?anon_0_ @ EventBus.js:62
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
wrappedListener @ EventBus.js:56
anonymous @ EventBus.js:179
anonymous @ EventBus.js:177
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
EventBus.js:195 📡 EventBus: Published system:error (no listeners)
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1776000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449232}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449235}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449235, validationTimestamp: 1755267449230}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:432 📊 TRACE: Token 20 generated - Process CPU: 73.0%, Process MEM: 1035.1MB
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1824000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267449278}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1680000, activeCores: 8, approximateCpu: 67.2}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449282}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449282, validationTimestamp: 1755267449276}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449289}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449292}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449292, validationTimestamp: 1755267449287}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2201000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449337}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1755267449340}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2064000, activeCores: 8, timestamp: 1755267449340, validationTimestamp: 1755267449335}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2064000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449383}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449387}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449387, validationTimestamp: 1755267449382}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2016000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267449431}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1968000, activeCores: 8, approximateCpu: 78.72}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267449434}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1968000, activeCores: 8, timestamp: 1755267449434, validationTimestamp: 1755267449429}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 1968000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1920000, activeCores: 8, timestamp: 1755267449478}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1920000, activeCores: 8, approximateCpu: 76.8}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449482}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267449482, validationTimestamp: 1755267449477}
EventBus.js:193 📡 EventBus: Published token:generated to 1 listeners
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2201000, activeCores: 8, tokens: 1, duration: undefined}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267449488}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449492}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267449492, validationTimestamp: 1755267449487}
PerfettoLLMTracer.js:377 📊 TRACE: Decode ended - 25 tokens in 1172ms (21.33 tok/s)
EventBus.js:193 📡 EventBus: Published phase:decode:completed to 1 listeners
PerfettoLLMTracer.js:206 📊 TRACE: Inference completed - 25 tokens in 1.48s (16.85 tok/s)
EventBus.js:193 📡 EventBus: Published inference:completed to 1 listeners
PerfettoLLMTracer.js:224 📊 TRACE: Inference ended
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267449520}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1680000, activeCores: 8, approximateCpu: 67.2}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449525}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267449525, validationTimestamp: 1755267449518}
AcademicSessionManager.js:867 📊 Recording inference for academic session: exp_1755267447987_Qwen2.5_Q8_0_512_technical_explanation_1
AcademicSessionManager.js:884 ✅ Inference recorded - Total: 1
AcademicSessionManager.js:802 📊 DVFS data collected for decode phase: {avgFreq: 2016000, activeCores: 8, tokens: 25, duration: 1172}
App.tsx:795 ✅ Experiment completed: exp_1755267447987_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:708 🔬 Experiment 6/12: exp_1755267449531_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:722 💭 Running inference for exp_1755267449531_Qwen2.5_Q8_0_512_technical_explanation_2...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267449784}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1536000, activeCores: 8, approximateCpu: 61.44}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267449787}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267449787, validationTimestamp: 1755267449782}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267450301}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1584000, activeCores: 8, approximateCpu: 63.36}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267450305}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1584000, activeCores: 8, timestamp: 1755267450305, validationTimestamp: 1755267450300}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1632000, activeCores: 8, timestamp: 1755267450608}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1632000, activeCores: 8, approximateCpu: 65.28}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1632000, activeCores: 8, timestamp: 1755267450611}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1632000, activeCores: 8, timestamp: 1755267450611, validationTimestamp: 1755267450606}
AcademicSessionManager.js:867 📊 Recording inference for academic session: exp_1755267449531_Qwen2.5_Q8_0_512_technical_explanation_2
AcademicSessionManager.js:884 ✅ Inference recorded - Total: 3
App.tsx:795 ✅ Experiment completed: exp_1755267449531_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:859 
🔄 Testing model: Llama-3.2-1B-Instruct
App.tsx:871 ⚠️ Model Llama-3.2-1B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:871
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
App.tsx:871 ⚠️ Model Llama-3.2-1B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:871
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
App.tsx:876 📋 Testing quantization: Q8_0.gguf
App.tsx:667 🧪 Running simplified experiments for Llama-3.2-1B-Instruct with Q8_0.gguf
App.tsx:671 🦙 Loading Llama-3.2-1B-Instruct-Q8_0.gguf...
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:518 🧹 Starting memory cleanup before model load...
App.tsx:455 🧹 Starting aggressive memory cleanup...
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:479 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:483 🗑️ Running garbage collection...
PerformanceMonitor.js:223 🗑️ Forcing garbage collection...
PerformanceMonitor.js:225 ✅ Garbage collection completed
PerformanceMonitor.js:164 📊 Memory event recorded: GARBAGE_COLLECTION_FORCED 
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_LOAD_START for Llama-3.2-1B-Instruct-Q8_0.gguf
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: CLEANUP_START 
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: GARBAGE_COLLECTION_FORCED 
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 672000, activeCores: 8, timestamp: 1755267450835}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 672000, activeCores: 8, approximateCpu: 26.88}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1392000, activeCores: 8, timestamp: 1755267450843}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1392000, activeCores: 8, timestamp: 1755267450843, validationTimestamp: 1755267450829}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1130500, activeCores: 8, timestamp: 1755267451353}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1130500, activeCores: 8, approximateCpu: 45.22}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267451366}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267451366, validationTimestamp: 1755267451337}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:494 ✅ Memory cleanup completed
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: CLEANUP_COMPLETE 
App.tsx:521 🦙 Loading model: Llama-3.2-1B-Instruct-Q8_0.gguf
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_INIT_START for Llama-3.2-1B-Instruct-Q8_0.gguf
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267451852}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1536000, activeCores: 8, approximateCpu: 61.44}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267451857}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267451857, validationTimestamp: 1755267451849}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267452368}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2201000, activeCores: 8, approximateCpu: 88.04}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267452372}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267452372, validationTimestamp: 1755267452366}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
EventBus.js:195 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:193 📡 EventBus: Published memory:event to 1 listeners
App.tsx:550 🦙 Model loaded successfully: Llama-3.2-1B-Instruct-Q8_0.gguf
PerformanceMonitor.js:47 📊 Memory event stored from EventBus: MODEL_LOAD_SUCCESS for Llama-3.2-1B-Instruct-Q8_0.gguf
App.tsx:679 ✅ Model Llama-3.2-1B-Instruct-Q8_0.gguf loaded and ready
App.tsx:685 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:708 🔬 Experiment 11/12: exp_1755267452626_Llama_Q8_0_512_technical_explanation_1
App.tsx:722 💭 Running inference for exp_1755267452626_Llama_Q8_0_512_technical_explanation_1...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1755267452881}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1755267452886}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1755267452886, validationTimestamp: 1755267452875}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1418500, activeCores: 8, timestamp: 1755267453385}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1418500, activeCores: 8, approximateCpu: 56.74}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267453389}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267453389, validationTimestamp: 1755267453384}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267453906}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2016000, activeCores: 8, approximateCpu: 80.64}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267453914}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1680000, activeCores: 8, timestamp: 1755267453914, validationTimestamp: 1755267453901}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454411}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1488000, activeCores: 8, approximateCpu: 59.52}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454416}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454416, validationTimestamp: 1755267454409}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454927}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1488000, activeCores: 8, approximateCpu: 59.52}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454930}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267454930, validationTimestamp: 1755267454925}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267455361}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1488000, activeCores: 8, approximateCpu: 59.52}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267455364}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1488000, activeCores: 8, timestamp: 1755267455364, validationTimestamp: 1755267455359}
AcademicSessionManager.js:867 📊 Recording inference for academic session: exp_1755267452626_Llama_Q8_0_512_technical_explanation_1
AcademicSessionManager.js:884 ✅ Inference recorded - Total: 4
App.tsx:795 ✅ Experiment completed: exp_1755267452626_Llama_Q8_0_512_technical_explanation_1
App.tsx:708 🔬 Experiment 12/12: exp_1755267455368_Llama_Q8_0_512_technical_explanation_2
App.tsx:722 💭 Running inference for exp_1755267455368_Llama_Q8_0_512_technical_explanation_2...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267455435}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1824000, activeCores: 8, approximateCpu: 72.96}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267455439}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1824000, activeCores: 8, timestamp: 1755267455439, validationTimestamp: 1755267455433}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1608000, activeCores: 8, timestamp: 1755267455947}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1608000, activeCores: 8, approximateCpu: 64.32}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267455960}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1728000, activeCores: 8, timestamp: 1755267455960, validationTimestamp: 1755267455943}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267456446}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1440000, activeCores: 8, approximateCpu: 57.6}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267456450}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267456450, validationTimestamp: 1755267456444}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2105000, activeCores: 8, timestamp: 1755267456969}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 2105000, activeCores: 8, approximateCpu: 84.2}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267456978}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2016000, activeCores: 8, timestamp: 1755267456978, validationTimestamp: 1755267456960}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457478}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1440000, activeCores: 8, approximateCpu: 57.6}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457481}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457481, validationTimestamp: 1755267457476}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457701}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1440000, activeCores: 8, approximateCpu: 57.6}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457705}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 1440000, activeCores: 8, timestamp: 1755267457705, validationTimestamp: 1755267457699}
AcademicSessionManager.js:867 📊 Recording inference for academic session: exp_1755267455368_Llama_Q8_0_512_technical_explanation_2
AcademicSessionManager.js:884 ✅ Inference recorded - Total: 5
App.tsx:795 ✅ Experiment completed: exp_1755267455368_Llama_Q8_0_512_technical_explanation_2
App.tsx:901 📊 Exporting experiment results...
AcademicSessionManager.js:285 📤 Exporting academic session: academic_experiment_1755267446161
AcademicSessionManager.js:481 📊 DVFS Academic Analysis: {frequencyAnalysis: {…}, thermalAnalysis: {…}, scalingEfficiency: {…}, phaseComparison: {…}, academicInsights: Array(3)}
AcademicSessionManager.js:298 📁 Academic data saved to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1755267446161_2025-08-15T14-17-37-716Z.json
EventBus.js:193 📡 EventBus: Published session:exported to 1 listeners
AcademicSessionManager.js:226 🛑 Stopping academic session: academic_experiment_1755267446161 (exported)
AcademicSessionManager.js:233 🛑 Stopping continuous metrics collection...
App.tsx:218 📊 Academic session exported: /data/user/0/com.smartva/files/academic_session_academic_experiment_1755267446161_2025-08-15T14-17-37-716Z.json
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1755267457993}
PerfettoNativeInterface.js:507 🔄 CPU usage derived from DVFS data: {avgFrequency: 1466500, activeCores: 8, approximateCpu: 58.66}
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267457997}
SystemMetricsCollector.js:436 ✅ DVFS validation passed on attempt 1: {coreCount: 8, frequencyCount: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267457997, validationTimestamp: 1755267457991}
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1036 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:140 🛑 SystemMetricsCollector: Stopped continuous metrics collection
EventBus.js:193 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:1039 📊 Academic session collecting metrics for correlation (no metrics data)
PerfettoNativeInterface.js:740 📊 Stopped continuous monitoring
AcademicSessionManager.js:245 ✅ Continuous metrics collection stopped
EventBus.js:193 📡 EventBus: Published session:stopped to 1 listeners
AcademicSessionManager.js:273 ✅ Academic session stopped: academic_experiment_1755267446161
PerfettoLLMTracer.js:38 🎓 PerfettoLLMTracer: Academic session stopped - academic_experiment_1755267446161
PerfettoLLMTracer.js:41 🛑 PerfettoLLMTracer: Stopping metrics collection for ended session
SystemMetricsCollector.js:130 📊 SystemMetricsCollector: Already stopped
PerfettoNativeInterface.js:740 📊 Stopped continuous monitoring
PerfettoLLMTracer.js:51 ✅ PerfettoLLMTracer: Metrics collection stopped
AcademicSessionManager.js:315 ✅ Academic session exported successfully
App.tsx:925 🎉 Academic experiment completed successfully
App.tsx:921 