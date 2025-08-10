🔧 Testing Perfetto foundation...
PerformanceMonitor.js:411 🔄 Force resetting academic tracking state
App.tsx:214 🚀 Initializing RAG system...
RAGService.js:37 🚀 Initializing RAG Service...
RAGService.js:455 📦 Copying metadata chunks...
RAGService.js:490 📦 Found 19 metadata chunk files to copy
RAGService.js:531 ✅ Metadata chunks copy complete: 0 copied, 19 already existed
RAGService.js:546 🧠 Initializing embedding model...
RAGService.js:558 ✅ Embedding model initialized successfully
RAGService.js:567 🔤 Initializing tokenizer...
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
RAGService.js:573 ✅ LocalTokenizer initialized successfully
RAGService.js:588 📂 Loading metadata index...
RAGService.js:600 ✅ Metadata index loaded: 18828 documents, 19 files
RAGService.js:112 📄 Loaded 0 user documents
RAGService.js:162 🔢 Next document ID set to: 19828 (current index has 18828 docs)
RAGService.js:55 ✅ RAG Service initialized successfully
App.tsx:218 ✅ RAG system initialized successfully
App.tsx:141 📊 Initial Perfetto status: Object
PerfettoLLMTracer.js:33 🔧 Initializing PerfettoLLMTracer...
PerfettoLLMTracer.js:40 ✅ JSI bindings installed successfully
PerfettoLLMTracer.js:50 ✅ PerfettoLLMTracer JSI bindings found
PerfettoLLMTracer.js:61 ✅ Perfetto LLM Tracer initialized successfully
App.tsx:144 ✅ Perfetto initialized: true
App.tsx:148 📊 Final Perfetto status: Object
PerfettoLLMTracer.js:84 ✅ Perfetto trace started with categories: llm,test
App.tsx:152 ✅ Trace started: true
PerfettoLLMTracer.js:171 📊 TRACE: Academic Inference started - Model: test_model, Context: 512
PerfettoLLMTracer.js:263 📊 TRACE: Academic Prefill started - Tokens: 10
PerfettoLLMTracer.js:352 📊 TRACE: Academic Prefill ended - 10 tokens in 6ms (1666.67 tok/s)
PerfettoLLMTracer.js:197 📊 TRACE: Academic Inference completed - 0 tokens in 0.01s (0.00 tok/s)
PerfettoLLMTracer.js:201 📊 TRACE: Inference ended
PerformanceMonitor.js:27 🔧 Initializing Perfetto-Only PerformanceMonitor...
PerformanceMonitor.js:32 ✅ JSI bindings installed
PerformanceMonitor.js:43 ✅ Perfetto DVFS monitoring initialized successfully - NO FALLBACKS
PerformanceMonitor.js:82 📊 Starting Perfetto DVFS academic tracking: auto_session_1754844998867
PerformanceMonitor.js:93 ✅ Perfetto DVFS academic tracking started (auto) - NO FALLBACKS
PerformanceMonitor.js:183 🔧 Auto-started academic tracking for prefill metrics
PerformanceMonitor.js:134 📈 Prefill phase marked in Perfetto DVFS trace - NO SNAPSHOTS
App.tsx:249 🧪 Testing RAG system...
RAGService.js:836 🔍 Querying unified index for: "test query" (k=3)
PerfettoLLMTracer.js:125 ✅ Perfetto trace stopped successfully
PerfettoLLMTracer.js:126 📊 Check Android logs with: adb logcat | grep -E "(TRACE|PerfettoLLMTracer)"
App.tsx:162 ✅ Trace stopped: true
RAGService.js:609 🚀 Preloading popular chunks...
RAGService.js:634 ✅ Preloaded 50 chunks from metadata_0000.json
RAGService.js:889 ✅ Found 3 documents in 777ms
App.tsx:252 ✅ Search test completed: 3 docs retrieved
RAGService.js:634 ✅ Preloaded 50 chunks from metadata_0001.json
RAGService.js:634 ✅ Preloaded 50 chunks from metadata_0002.json
RAGService.js:640 ✅ Preloading complete: 151 chunks cached
App.tsx:687 🎓 Starting simplified academic experiment (synchronous approach)...
App.tsx:702 🔬 Starting academic performance session...
PerformanceMonitor.js:73 🔄 Auto-killing previous auto session to start new one
PerformanceMonitor.js:411 🔄 Force resetting academic tracking state
PerformanceMonitor.js:82 📊 Starting Perfetto DVFS academic tracking: academic_experiment_1754845041233
PerformanceMonitor.js:93 ✅ Perfetto DVFS academic tracking started (experiment) - NO FALLBACKS
App.tsx:714 📊 Simple experiment plan: 2 models × 3 quantizations × 2 repetitions = 12 tests
App.tsx:724 
🔄 Testing model: Qwen2.5-0.5B-Instruct
App.tsx:736 ⚠️ Model Qwen2.5-0.5B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:736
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
App.tsx:736 ⚠️ Model Qwen2.5-0.5B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:736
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
App.tsx:741 📋 Testing quantization: Q8_0.gguf
App.tsx:529 🧪 Running simplified experiments for Qwen2.5-0.5B-Instruct with Q8_0.gguf
App.tsx:533 🦙 Loading Qwen2.5-0.5B-Instruct-Q8_0.gguf...
App.tsx:759 ❌ Failed to test model Qwen2.5-0.5B-Instruct-Q8_0.gguf: TypeError: _PerformanceMonitor.default.recordMemoryEvent is not a function (it is undefined)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120244:56)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29490:14)
    at tryCallTwo (address at InternalBytecode.js:1:1222)
    at doResolve (address at InternalBytecode.js:1:2541)
    at Promise (address at InternalBytecode.js:1:1318)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29482:25)
    at apply (native)
    at loadModel (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120262:28)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120342:41)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29490:14)
    at tryCallTwo (address at InternalBytecode.js:1:1222)
    at doResolve (address at InternalBytecode.js:1:2541)
    at Promise (address at InternalBytecode.js:1:1318)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29482:25)
    at apply (native)
    at runSimplifiedExperiments (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120493:28)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120550:66)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at tryCallOne (address at InternalBytecode.js:1:1180)
    at anonymous (address at InternalBytecode.js:1:1874)
    at apply (native)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34923:26)
    at _callTimer (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34842:17)
    at _callReactNativeMicrotasksPass (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34872:17)
    at callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:35035:44)
    at __callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1938:48)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1749:45)
    at __guard (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1921:15)
    at flushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1748:21)
    at callFunctionReturnFlushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1733:33)
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0_ @ App.tsx:759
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
App.tsx:724 
🔄 Testing model: Llama-3.2-1B-Instruct
App.tsx:736 ⚠️ Model Llama-3.2-1B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:736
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
Show 15 more frames
Show less
App.tsx:736 ⚠️ Model Llama-3.2-1B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:736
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
Show 15 more frames
Show less
App.tsx:741 📋 Testing quantization: Q8_0.gguf
App.tsx:529 🧪 Running simplified experiments for Llama-3.2-1B-Instruct with Q8_0.gguf
App.tsx:533 🦙 Loading Llama-3.2-1B-Instruct-Q8_0.gguf...
App.tsx:759 ❌ Failed to test model Llama-3.2-1B-Instruct-Q8_0.gguf: TypeError: _PerformanceMonitor.default.recordMemoryEvent is not a function (it is undefined)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120244:56)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29490:14)
    at tryCallTwo (address at InternalBytecode.js:1:1222)
    at doResolve (address at InternalBytecode.js:1:2541)
    at Promise (address at InternalBytecode.js:1:1318)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29482:25)
    at apply (native)
    at loadModel (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120262:28)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120342:41)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29490:14)
    at tryCallTwo (address at InternalBytecode.js:1:1222)
    at doResolve (address at InternalBytecode.js:1:2541)
    at Promise (address at InternalBytecode.js:1:1318)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29482:25)
    at apply (native)
    at runSimplifiedExperiments (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120493:28)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:120550:66)
    at throw (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _throw (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29488:29)
    at tryCallOne (address at InternalBytecode.js:1:1180)
    at anonymous (address at InternalBytecode.js:1:1874)
    at apply (native)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34923:26)
    at _callTimer (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34842:17)
    at _callReactNativeMicrotasksPass (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34872:17)
    at callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:35035:44)
    at __callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1938:48)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1749:45)
    at __guard (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1921:15)
    at flushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1748:21)
    at callFunctionReturnFlushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1733:33)
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0_ @ App.tsx:759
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
App.tsx:767 📊 Exporting experiment results...
PerformanceMonitor.js:212 📤 Exporting Perfetto DVFS academic session: academic_experiment_1754845041233
PerformanceMonitor.js:235 ❌ Failed to export Perfetto DVFS academic session: TypeError: Cannot read property 'map' of undefined
    at formatPerfettoDVFSExport (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:132861:50)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:132821:61)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at tryCallOne (address at InternalBytecode.js:1:1180)
    at anonymous (address at InternalBytecode.js:1:1874)
    at apply (native)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34923:26)
    at _callTimer (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34842:17)
    at _callReactNativeMicrotasksPass (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34872:17)
    at callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:35035:44)
    at __callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1938:48)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1749:45)
    at __guard (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1921:15)
    at flushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1748:21)
    at callFunctionReturnFlushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1733:33)
anonymous @ console.js:614
reactConsoleErrorHandler @ ExceptionsManager.js:182
overrideMethod @ backend.js:17621
registerError @ LogBox.js:211
anonymous @ LogBox.js:79
?anon_0_ @ PerformanceMonitor.js:235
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
App.tsx:794 ❌ Academic experiment failed: TypeError: Cannot read property 'map' of undefined
    at formatPerfettoDVFSExport (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:132861:50)
    at ?anon_0_ (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:132821:61)
    at next (native)
    at asyncGeneratorStep (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29471:19)
    at _next (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:29485:29)
    at tryCallOne (address at InternalBytecode.js:1:1180)
    at anonymous (address at InternalBytecode.js:1:1874)
    at apply (native)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34923:26)
    at _callTimer (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34842:17)
    at _callReactNativeMicrotasksPass (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:34872:17)
    at callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:35035:44)
    at __callReactNativeMicrotasks (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1938:48)
    at anonymous (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1749:45)
    at __guard (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1921:15)
    at flushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1748:21)
    at callFunctionReturnFlushedQueue (http://localhost:8081/index.bundle//&platform=android&dev=true&lazy=true&minify=false&app=com.smartva&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server:1733:33)