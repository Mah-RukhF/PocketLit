📡 EventBus initialized
PerfettoNativeInterface.js:22 🔧 PerfettoNativeInterface created
CPUBaselineManager.js:50 📊 CPUBaselineManager: Initialized singleton instance (DVFS-enabled)
SystemMetricsCollector.js:23 📊 SystemMetricsCollector initialized
EventBus.js:139 📡 EventBus: Subscribed to session:started (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to session:stopped (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to inference:started (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to inference:completed (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to phase:prefill:completed (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to phase:decode:completed (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to token:generated (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to metrics:collected (1 listeners)
AcademicSessionManager.js:43 🎓 AcademicSessionManager initialized
console.js:614 Running "SmartVA" with {"rootTag":11}
App.tsx:143 🚀 Setting up JSI ready flag polling...
App.tsx:251 🚀 Setting up event-driven initialization chain...
AcademicSessionManager.js:2013 🔄 Force resetting academic tracking state
AcademicSessionManager.js:2040 ✅ Academic tracking state reset complete
EventBus.js:139 📡 EventBus: Subscribed to native:perfetto:ready (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to rag:ready (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to rag:test:complete (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to cpu:baseline:ready (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to system:collector:ready (1 listeners)
EventBus.js:139 📡 EventBus: Subscribed to session:started (2 listeners)
EventBus.js:139 📡 EventBus: Subscribed to session:exported (1 listeners)
App.tsx:217 🎯 JSI_READY flag detected from native code after 200 ms
PerfettoLLMTracer.js:60 🔧 Initializing PerfettoLLMTracer via unified interface...
PerfettoNativeInterface.js:41 🔧 PerfettoNativeInterface: Starting initialization...
PerfettoNativeInterface.js:77 🔧 Initialization attempt 1/3
PerfettoNativeInterface.js:98 🔗 Accessing JSI global object...
PerfettoNativeInterface.js:112 ✅ JSI global object accessed and validated
PerfettoNativeInterface.js:121 🧪 Testing native functionality...
PerfettoNativeInterface.js:194 🧪 Perfetto availability test result: Object
PerfettoNativeInterface.js:129 🎯 Initializing native tracer...
PerfettoNativeInterface.js:137 🧪 Testing DVFS data collection during initialization...
PerfettoNativeInterface.js:759 🧪 Testing DVFS data collection during startup...
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:764 ✅ DVFS capability test passed
PerfettoNativeInterface.js:457 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:771 ✅ Core count test passed: 8 cores
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: Object
PerfettoNativeInterface.js:775 ✅ DVFS metrics test passed: Object
PerfettoNativeInterface.js:787 ✅ DVFS to CPU conversion test passed: 58.66%
PerfettoNativeInterface.js:789 🎉 All DVFS startup tests passed successfully
PerfettoNativeInterface.js:140 ✅ DVFS data collection validated during initialization
PerfettoNativeInterface.js:147 ✅ PerfettoNativeInterface initialized successfully with DVFS support
EventBus.js:249 📡 EventBus: Published native:initialized (no listeners)
PerfettoLLMTracer.js:66 ✅ PerfettoLLMTracer initialized successfully via unified interface
EventBus.js:249 📡 EventBus: Published system:initialized (no listeners)
App.tsx:148 ✅ Perfetto initialized: true
PerfettoNativeInterface.js:194 🧪 Perfetto availability test result: Object
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:457 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: Object
EventBus.js:247 📡 EventBus: Published native:perfetto:ready to 1 listeners
EventBus.js:249 📡 EventBus: Published native:jsi:ready (no listeners)
PerfettoNativeInterface.js:194 🧪 Perfetto availability test result: Object
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:457 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: Object
App.tsx:167 📊 Perfetto status after JSI flag detection: Object
App.tsx:260 🔧 Perfetto ready, starting RAG initialization with full tracing...
App.tsx:456 🚀 Initializing RAG system...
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
PerfettoNativeInterface.js:220 ✅ Perfetto trace started with categories: llm,test
App.tsx:173 ✅ Test trace started: true
PerfettoLLMTracer.js:169 📊 TRACE: Inference started - Model: test_model, Context: 512
EventBus.js:247 📡 EventBus: Published inference:started to 1 listeners
PerfettoLLMTracer.js:275 📊 TRACE: Prefill started - Tokens: 10
EventBus.js:249 📡 EventBus: Published phase:prefill:started (no listeners)
SystemMetricsCollector.js:157 ⚠️ SystemMetricsCollector: Cannot collect metrics - not initialized
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
collectSystemMetrics @ SystemMetricsCollector.js:157
tracePrefillEnd @ PerfettoLLMTracer.js:308
?anon_0_ @ App.tsx:178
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
PerfettoLLMTracer.js:310 📊 TRACE: Prefill ended - 10 tokens in 3ms (3333.33 tok/s)
EventBus.js:247 📡 EventBus: Published phase:prefill:completed to 1 listeners
PerfettoLLMTracer.js:206 📊 TRACE: Inference completed - 0 tokens in 0.01s (0.00 tok/s)
EventBus.js:247 📡 EventBus: Published inference:completed to 1 listeners
PerfettoLLMTracer.js:224 📊 TRACE: Inference ended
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
App.tsx:460 ✅ RAG system initialized successfully
App.tsx:464 ⏳ Waiting for RAG preloading to complete...
RAGService.js:658 🔍 waitForPreloadingComplete called, promise exists: true
RAGService.js:660 ⏳ Waiting for preloading promise to resolve...
PerfettoNativeInterface.js:245 ✅ Perfetto trace stopped successfully
SystemMetricsCollector.js:130 📊 SystemMetricsCollector: Already stopped
PerfettoLLMTracer.js:135 📊 Check Android logs with: adb logcat | grep -E "(TRACE|PerfettoLLMTracer)"
App.tsx:183 ✅ Test trace stopped: true
RAGService.js:620 🚀 Preloading popular chunks...
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0000.json
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0001.json
RAGService.js:645 ✅ Preloaded 50 chunks from metadata_0002.json
RAGService.js:651 ✅ Preloading complete: 150 chunks cached
RAGService.js:62 🎯 RAG preloading promise resolved
RAGService.js:663 ✅ Preloading promise resolved successfully
App.tsx:466 ✅ RAG preloading complete
EventBus.js:247 📡 EventBus: Published rag:ready to 1 listeners
App.tsx:294 🧪 RAG ready, starting RAG system test...
App.tsx:496 🧪 Testing RAG system...
RAGService.js:863 🔍 Querying unified index for: "test query" (k=3)
App.tsx:266 ✅ RAG initialization completed with Perfetto tracing active
Welcome to React Native DevTools
Debugger integration: Android Bridge (ReactInstanceManagerInspectorTarget)
RAGService.js:916 ✅ Found 3 documents in 392ms
App.tsx:499 ✅ Search test completed: 3 docs retrieved
EventBus.js:247 📡 EventBus: Published rag:test:complete to 1 listeners
App.tsx:316 🔥 RAG test complete, initializing CPU baselines...
CPUBaselineManager.js:85 📊 CPUBaselineManager: Starting DVFS baseline establishment...
CPUBaselineManager.js:460 ⏳ CPUBaselineManager: Waiting for PerfettoNativeInterface (JSI-aware timing)...
EventBus.js:139 📡 EventBus: Subscribed to native:initialized (1 listeners)
CPUBaselineManager.js:476 ✅ CPUBaselineManager: PerfettoNativeInterface is ready
EventBus.js:146 📡 EventBus: Unsubscribed from native:initialized (0 listeners)
CPUBaselineManager.js:104 📊 CPUBaselineManager: DVFS baseline establishment attempt 1/21
CPUBaselineManager.js:184 📊 CPUBaselineManager: Taking 5 DVFS baseline measurements...
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145918237}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 1536.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 986500, activeCores: 8, timestamp: 1756145918349}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 986.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1536000, activeCores: 8, timestamp: 1756145918463}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1536.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 890500, activeCores: 8, timestamp: 1756145918580}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 890.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 533000, activeCores: 8, timestamp: 1756145918706}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 533.0MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1096.4MHz, StdDev: 389.5MHz, Stable: false
CPUBaselineManager.js:256 ❌ CPUBaselineManager: DVFS baselines not stable enough - StdDev: 389.5MHz > 50.0MHz threshold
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
CPUBaselineManager.js:113 ❌ CPUBaselineManager: DVFS baseline establishment error on attempt 1: DVFS baselines not stable enough - StdDev: 389.5MHz > 50.0MHz threshold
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
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 2201000, activeCores: 8, timestamp: 1756145919061}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 2201.0MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1226500, activeCores: 8, timestamp: 1756145919196}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 1226.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1756145919334}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1267.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1756145919461}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 1178.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1756145919598}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 1178.5MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1410.4MHz, StdDev: 396.7MHz, Stable: false
CPUBaselineManager.js:256 ❌ CPUBaselineManager: DVFS baselines not stable enough - StdDev: 396.7MHz > 50.0MHz threshold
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
CPUBaselineManager.js:113 ❌ CPUBaselineManager: DVFS baseline establishment error on attempt 2: DVFS baselines not stable enough - StdDev: 396.7MHz > 50.0MHz threshold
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
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
CPUBaselineManager.js:189 ✅ CPUBaselineManager: DVFS capability validated before baseline establishment
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1756145920257}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 1: Avg Freq = 1267.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1178500, activeCores: 8, timestamp: 1756145920394}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 2: Avg Freq = 1178.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1233250, activeCores: 8, timestamp: 1756145920527}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 3: Avg Freq = 1233.3MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1226500, activeCores: 8, timestamp: 1756145920660}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 4: Avg Freq = 1226.5MHz, Active Cores = 8/8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1267500, activeCores: 8, timestamp: 1756145920797}
CPUBaselineManager.js:223 📊 CPUBaselineManager: Measurement 5: Avg Freq = 1267.5MHz, Active Cores = 8/8
CPUBaselineManager.js:252 📊 CPUBaselineManager: DVFS baseline analysis - Avg Freq: 1234.7MHz, StdDev: 32.8MHz, Stable: true
CPUBaselineManager.js:109 ✅ CPUBaselineManager: DVFS baselines established successfully on attempt 3
EventBus.js:249 📡 EventBus: Published system:initialized (no listeners)
CPUBaselineManager.js:147 ✅ CPUBaselineManager: Global DVFS baselines established and ready
CPUBaselineManager.js:148 📊 CPUBaselineManager: DVFS baseline summary: {baselineType: 'DVFS', avgFrequencyMHz: '1234.7', frequencyStdDevMHz: '32.8', activeCores: '8/8', compatibilityCpuBaseline: '39.51', measurementCount: 5, establishmentDuration: 569, timestamp: '2025-08-25T18:18:40.805Z'}
PerfettoNativeInterface.js:706 ✅ Global CPU baseline set to: 39.51%
CPUBaselineManager.js:358 ✅ CPUBaselineManager: DVFS-derived CPU baseline set in native interface: {cpuBaseline: '39.51%', avgFrequency: '1234.7MHz', activeCores: '8/8', baselineType: 'DVFS'}
App.tsx:323 ✅ CPU baselines established successfully
App.tsx:324 📊 CPU baseline summary: {dvfsBaselines: {…}, processCpuBaseline: 39.51, systemCpuBaseline: null, averageProcessCpu: 39.51, standardDeviation: 1.0496562701813335, measurementCount: 5, timestamp: 1756145920805, validationResults: Array(5), establishmentDuration: 569, baselineType: 'DVFS', …}
EventBus.js:247 📡 EventBus: Published cpu:baseline:ready to 1 listeners
App.tsx:350 🔧 CPU baselines ready, initializing SystemMetricsCollector...
SystemMetricsCollector.js:34 📊 SystemMetricsCollector initializing with native interface: true
SystemMetricsCollector.js:38 ⏳ SystemMetricsCollector: Waiting for CPU baselines...
SystemMetricsCollector.js:61 ⏳ SystemMetricsCollector: Waiting for CPU baselines (JSI-aware)...
EventBus.js:139 📡 EventBus: Subscribed to native:initialized (1 listeners)
SystemMetricsCollector.js:75 ✅ SystemMetricsCollector: CPU baselines became ready
EventBus.js:146 📡 EventBus: Unsubscribed from native:initialized (0 listeners)
SystemMetricsCollector.js:42 ✅ SystemMetricsCollector initialized - global CPU baselines are ready
SystemMetricsCollector.js:49 📊 SystemMetricsCollector initialization complete: true
App.tsx:356 ✅ SystemMetricsCollector initialized with stable baselines
EventBus.js:247 📡 EventBus: Published system:collector:ready to 1 listeners
App.tsx:382 🎯 All systems initialized, publishing SYSTEM_FULLY_READY...
PerfettoNativeInterface.js:194 🧪 Perfetto availability test result: {available: true, perfettoOnly: true, snapshotFallback: false, status: 'PERFETTO_AVAILABLE'}
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:457 ✅ CPU core count detected: 8
PerfettoNativeInterface.js:375 ✅ DVFS capability validated successfully
PerfettoNativeInterface.js:421 ✅ DVFS metrics collected successfully: {coreCount: 8, activeFrequencies: 8, avgFrequency: 1466500, activeCores: 8, timestamp: 1756145920843}
EventBus.js:249 📡 EventBus: Published system:fully:ready (no listeners)
EventBus.js:249 📡 EventBus: Published system:initialized (no listeners)