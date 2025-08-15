📡 EventBus initialized
PerfettoNativeInterface.js:22 🔧 PerfettoNativeInterface created
CPUBaselineManager.js:50 📊 CPUBaselineManager: Initialized singleton instance (DVFS-enabled)
SystemMetricsCollector.js:23 📊 SystemMetricsCollector initialized
EventBus.js:85 📡 EventBus: Subscribed to session:started (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to session:stopped (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to memory:event (1 listeners)
PerformanceMonitor.js:27 📋 PerformanceMonitor subscribed to EventBus memory events
PerformanceMonitor.js:18 📋 PerformanceMonitor initialized - academic sessions handled by AcademicSessionManager
EventBus.js:85 📡 EventBus: Subscribed to inference:started (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to inference:completed (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to phase:prefill:completed (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to phase:decode:completed (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to token:generated (1 listeners)
EventBus.js:85 📡 EventBus: Subscribed to metrics:collected (1 listeners)
AcademicSessionManager.js:43 🎓 AcademicSessionManager initialized
console.js:614 Running "SmartVA" with {"rootTag":11}
App.tsx:142 🔧 Perfetto initialization with JSI timing safety...
AcademicSessionManager.js:1231 🔄 Force resetting academic tracking state
AcademicSessionManager.js:1274 ✅ Academic tracking state reset complete
EventBus.js:85 📡 EventBus: Subscribed to session:started (2 listeners)
EventBus.js:85 📡 EventBus: Subscribed to session:exported (1 listeners)
App.tsx:260 🚀 Initializing RAG system...
RAGService.js:37 🚀 Initializing RAG Service...
RAGService.js:466 📦 Copying metadata chunks...
RAGService.js:501 📦 Found 19 metadata chunk files to copy
RAGService.js:542 ✅ Metadata chunks copy complete: 0 copied, 19 already existed
RAGService.js:557 🧠 Initializing embedding model...
RAGService.js:569 ✅ Embedding model initialized successfully
RAGService.js:578 🔤 Initializing tokenizer...
LocalTokenizer.js:20 🔤 Loading local tokenizer from assets...
LocalTokenizer.js:44 File already exists at: /data/user/0/com.smartva/files/vocab.json
LocalTokenizer.js:44 File already exists at: /data/user/0/com.smartva/files/tokenizer_config_rn.json
LocalTokenizer.js:44 File already exists at: /data/user/0/com.smartva/files/test_example.json
LocalTokenizer.js:67 📖 Loading vocabulary from: /data/user/0/com.smartva/files/vocab.json
LocalTokenizer.js:77 ✅ Vocabulary loaded: 30522 tokens
LocalTokenizer.js:80 ⚙️ Loading config from: /data/user/0/com.smartva/files/tokenizer_config_rn.json
LocalTokenizer.js:83 ✅ Config loaded
LocalTokenizer.js:86 🧪 Loading test example from: /data/user/0/com.smartva/files/test_example.json
LocalTokenizer.js:89 ✅ Test example loaded
LocalTokenizer.js:100 ✅ Tokenizer verification successful - matches Python output!
LocalTokenizer.js:106 ✅ Local tokenizer loaded successfully
LocalTokenizer.js:107 📊 Vocabulary size: 30522
LocalTokenizer.js:108 🔧 Special tokens: Object
RAGService.js:584 ✅ LocalTokenizer initialized successfully
RAGService.js:599 📂 Loading metadata index...
RAGService.js:611 ✅ Metadata index loaded: 18828 documents, 19 files
RAGService.js:123 📄 Loaded 0 user documents
RAGService.js:173 🔢 Next document ID set to: 19828 (current index has 18828 docs)
RAGService.js:55 ✅ RAG Service initialized successfully
App.tsx:264 ✅ RAG system initialized successfully
App.tsx:269 ⏳ Waiting for RAG preloading to complete...
RAGService.js:658 🔍 waitForPreloadingComplete called, promise exists: true
RAGService.js:660 ⏳ Waiting for preloading promise to resolve...
App.tsx:148 🚀 JSI runtime ready, initializing PerfettoNativeInterface...
PerfettoLLMTracer.js:60 🔧 Initializing PerfettoLLMTracer via unified interface...
PerfettoNativeInterface.js:41 🔧 PerfettoNativeInterface: Starting initialization...
PerfettoNativeInterface.js:76 🔧 Initialization attempt 1/3
PerfettoNativeInterface.js:80 📦 Installing JSI bindings...
PerfettoNativeInterface.js:84 ✅ JSI bindings installed successfully
PerfettoNativeInterface.js:97 🔗 Accessing JSI global object...
PerfettoNativeInterface.js:111 ✅ JSI global object accessed and validated
PerfettoNativeInterface.js:120 🧪 Testing native functionality...
PerfettoNativeInterface.js:193 🧪 Perfetto availability test result: Object
PerfettoNativeInterface.js:128 🎯 Initializing native tracer...
PerfettoNativeInterface.js:136 🧪 Testing DVFS data collection during initialization...
PerfettoNativeInterface.js:758 🧪 Testing DVFS data collection during startup...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:763 ✅ DVFS capability test passed
PerfettoNativeInterface.js:456 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:770 ✅ Core count test passed: 8 cores
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: Object
PerfettoNativeInterface.js:774 ✅ DVFS metrics test passed: Object
PerfettoNativeInterface.js:786 ✅ DVFS to CPU conversion test passed: 88.04%
PerfettoNativeInterface.js:788 🎉 All DVFS startup tests passed successfully
PerfettoNativeInterface.js:139 ✅ DVFS data collection validated during initialization
PerfettoNativeInterface.js:146 ✅ PerfettoNativeInterface initialized successfully with DVFS support
EventBus.js:195 📡 EventBus: Published native:initialized (no listeners)
PerfettoLLMTracer.js:66 ✅ PerfettoLLMTracer initialized successfully via unified interface
EventBus.js:195 📡 EventBus: Published system:initialized (no listeners)
App.tsx:151 ✅ Perfetto initialized: true
EventBus.js:195 📡 EventBus: Published native:initialized (no listeners)
PerfettoNativeInterface.js:193 🧪 Perfetto availability test result: Object
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:456 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: Object
App.tsx:162 📊 Perfetto status after JSI-safe initialization: Object
PerfettoNativeInterface.js:219 ✅ Perfetto trace started with categories: llm,test
App.tsx:168 ✅ Test trace started: true
PerfettoLLMTracer.js:169 📊 TRACE: Inference started - Model: test_model, Context: 512
EventBus.js:193 📡 EventBus: Published inference:started to 1 listeners
PerfettoLLMTracer.js:275 📊 TRACE: Prefill started - Tokens: 10
EventBus.js:195 📡 EventBus: Published phase:prefill:started (no listeners)
SystemMetricsCollector.js:157 ⚠️ SystemMetricsCollector: Cannot collect metrics - not initialized
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
collectSystemMetrics @ SystemMetricsCollector.js:157
tracePrefillEnd @ PerfettoLLMTracer.js:308
?anon_0_ @ App.tsx:173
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
PerfettoLLMTracer.js:310 📊 TRACE: Prefill ended - 10 tokens in 11ms (909.09 tok/s)
EventBus.js:193 📡 EventBus: Published phase:prefill:completed to 1 listeners
PerfettoLLMTracer.js:206 📊 TRACE: Inference completed - 0 tokens in 0.04s (0.00 tok/s)
EventBus.js:193 📡 EventBus: Published inference:completed to 1 listeners
PerfettoLLMTracer.js:224 📊 TRACE: Inference ended
RAGService.js:620 🚀 Preloading popular chunks...
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0000.json
PerfettoNativeInterface.js:244 ✅ Perfetto trace stopped successfully
SystemMetricsCollector.js:130 📊 SystemMetricsCollector: Already stopped
PerfettoLLMTracer.js:135 📊 Check Android logs with: adb logcat | grep -E "(TRACE|PerfettoLLMTracer)"
App.tsx:178 ✅ Test trace stopped: true
Welcome to React Native DevTools
Debugger integration: Android Bridge (ReactInstanceManagerInspectorTarget)
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0001.json
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0002.json
RAGService.js:651 ✅ Preloading complete: 150 chunks cached
RAGService.js:62 🎯 RAG preloading promise resolved
RAGService.js:663 ✅ Preloading promise resolved successfully
App.tsx:271 ✅ RAG preloading complete - now initializing CPU baselines...
App.tsx:356 🧪 Testing RAG system...
RAGService.js:863 🔍 Querying unified index for: "test query" (k=3)
RAGService.js:916 ✅ Found 3 documents in 371ms
App.tsx:359 ✅ Search test completed: 3 docs retrieved
App.tsx:281 🔥 Initializing CPU baselines after RAG system completion...
CPUBaselineManager.js:85 📊 CPUBaselineManager: Starting DVFS baseline establishment...
CPUBaselineManager.js:460 ⏳ CPUBaselineManager: Waiting for PerfettoNativeInterface (JSI-aware timing)...
EventBus.js:85 📡 EventBus: Subscribed to native:initialized (1 listeners)
CPUBaselineManager.js:476 ✅ CPUBaselineManager: PerfettoNativeInterface is ready
EventBus.js:92 📡 EventBus: Unsubscribed from native:initialized (0 listeners)
CPUBaselineManager.js:104 📊 CPUBaselineManager: DVFS baseline establishment attempt 1/21
CPUBaselineManager.js:184 📊 CPUBaselineManager: Taking 5 DVFS baseline measurements...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2160000, activeCores: 8, timestamp: 1755267435681}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 2160.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1577000, activeCores: 8, timestamp: 1755267435795}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 1577.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1337000, activeCores: 8, timestamp: 1755267435915}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1337.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1226500, activeCores: 8, timestamp: 1755267436044}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 1226.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1130500, activeCores: 8, timestamp: 1755267436185}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 1130.5MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1486.2MHz, StdDev: 368.4MHz, Stable: false
CPUBaselineManager.js:256 ❌ CPUBaselineManager: DVFS baselines not stable enough - StdDev: 368.4MHz > 50.0MHz threshold
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0_ @ CPUBaselineManager.js:256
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
Show 16 more frames
Show less
CPUBaselineManager.js:113 ❌ CPUBaselineManager: DVFS baseline establishment error on attempt 1: DVFS baselines not stable enough - StdDev: 368.4MHz > 50.0MHz threshold
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0__loop @ CPUBaselineManager.js:113
?anon_0_ @ CPUBaselineManager.js:103
asyncGeneratorStep @ asyncToGenerator.js:3
_throw @ asyncToGenerator.js:20
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 16 more frames
Show less
CPUBaselineManager.js:123 🔄 CPUBaselineManager: Retrying DVFS baseline establishment in 300ms...
CPUBaselineManager.js:104 📊 CPUBaselineManager: DVFS baseline establishment attempt 2/21
CPUBaselineManager.js:184 📊 CPUBaselineManager: Taking 5 DVFS baseline measurements...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1755267436536}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 2201.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267436674}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 1267.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1755267436809}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1536.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 650500, activeCores: 8, timestamp: 1755267436924}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 650.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1755267437052}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 1178.5MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1366.7MHz, StdDev: 506.5MHz, Stable: false
CPUBaselineManager.js:256 ❌ CPUBaselineManager: DVFS baselines not stable enough - StdDev: 506.5MHz > 50.0MHz threshold
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0_ @ CPUBaselineManager.js:256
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
Show 16 more frames
Show less
CPUBaselineManager.js:113 ❌ CPUBaselineManager: DVFS baseline establishment error on attempt 2: DVFS baselines not stable enough - StdDev: 506.5MHz > 50.0MHz threshold
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0__loop @ CPUBaselineManager.js:113
?anon_0_ @ CPUBaselineManager.js:103
asyncGeneratorStep @ asyncToGenerator.js:3
_throw @ asyncToGenerator.js:20
anonymous @ JSTimers.js:247
_callTimer @ JSTimers.js:111
_callReactNativeMicrotasksPass @ JSTimers.js:161
callReactNativeMicrotasks @ JSTimers.js:415
__callReactNativeMicrotasks @ MessageQueue.js:393
anonymous @ MessageQueue.js:132
__guard @ MessageQueue.js:368
flushedQueue @ MessageQueue.js:131
callFunctionReturnFlushedQueue @ MessageQueue.js:116
Show 16 more frames
Show less
CPUBaselineManager.js:123 🔄 CPUBaselineManager: Retrying DVFS baseline establishment in 600ms...
CPUBaselineManager.js:104 📊 CPUBaselineManager: DVFS baseline establishment attempt 3/21
CPUBaselineManager.js:184 📊 CPUBaselineManager: Taking 5 DVFS baseline measurements...
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1755267437714}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 1267.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1755267437852}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 1178.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1151000, activeCores: 8, timestamp: 1755267437985}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1151.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1755267438120}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 1178.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:374 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:420 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1209250, activeCores: 8, timestamp: 1755267438254}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 1209.3MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1197.0MHz, StdDev: 39.8MHz, Stable: true
CPUBaselineManager.js:109 ✅ CPUBaselineManager: DVFS baselines established successfully on attempt 3
EventBus.js:195 📡 EventBus: Published system:initialized (no listeners)
CPUBaselineManager.js:147 ✅ CPUBaselineManager: Global DVFS baselines established and ready
CPUBaselineManager.js:148 📊 CPUBaselineManager: DVFS baseline summary: {baselineType: 'DVFS', avgFrequencyMHz: '1197.0', frequencyStdDevMHz: '39.8', activeCores: '8/8', compatibilityCpuBaseline: '38.30', measurementCount: 5, establishmentDuration: 568, timestamp: '2025-08-15T14:17:18.261Z'}
PerfettoNativeInterface.js:705 ✅ Global CPU baseline set to: 38.30%
CPUBaselineManager.js:358 ✅ CPUBaselineManager: DVFS-derived CPU baseline set in native interface: {cpuBaseline: '38.30%', avgFrequency: '1197.0MHz', activeCores: '8/8', baselineType: 'DVFS'}
App.tsx:288 ✅ CPU baselines established successfully after RAG initialization
App.tsx:289 📊 CPU baseline summary: {dvfsBaselines: {…}, processCpuBaseline: 38.3, systemCpuBaseline: null, averageProcessCpu: 38.3, standardDeviation: 1.2735684344375289, measurementCount: 5, timestamp: 1755267438261, validationResults: Array(5), establishmentDuration: 568, baselineType: 'DVFS', …}
App.tsx:292 🔧 Initializing SystemMetricsCollector with ready baselines...
SystemMetricsCollector.js:34 📊 SystemMetricsCollector initializing with native interface: true
SystemMetricsCollector.js:38 ⏳ SystemMetricsCollector: Waiting for CPU baselines...
SystemMetricsCollector.js:61 ⏳ SystemMetricsCollector: Waiting for CPU baselines (JSI-aware)...
EventBus.js:85 📡 EventBus: Subscribed to native:initialized (1 listeners)
SystemMetricsCollector.js:75 ✅ SystemMetricsCollector: CPU baselines became ready
EventBus.js:92 📡 EventBus: Unsubscribed from native:initialized (0 listeners)
SystemMetricsCollector.js:42 ✅ SystemMetricsCollector initialized - global CPU baselines are ready
SystemMetricsCollector.js:49 📊 SystemMetricsCollector initialization complete: true
App.tsx:296 ✅ SystemMetricsCollector initialized with stable baselines
EventBus.js:195 📡 EventBus: Published system:initialized (no listeners)
App.tsx:825 🎓 Starting simplified academic experiment (synchronous approach)...
App.tsx:839 🔬 Starting academic performance session...
AcademicSessionManager.js:95 📊 Starting academic session: academic_experiment_1755267446161 (experiment)
AcademicSessionManager.js:98 📊 Validating global CPU baseline availability...
AcademicSessionManager.js:115 ✅ Global CPU baselines are ready for academic session
AcademicSessionManager.js:117 📊 Using baseline - Process CPU: 38.3%, Measurements: 5
EventBus.js:195 📡 EventBus: Published system:initialized (no listeners)
AcademicSessionManager.js:133 📊 CPU baseline validation completed - proceeding with academic session
EventBus.js:193 📡 EventBus: Published session:started to 2 listeners