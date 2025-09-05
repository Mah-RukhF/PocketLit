🎓 Starting simplified academic experiment (synchronous approach)...
App.tsx:1137 🔬 Starting academic performance session...
AcademicSessionManager.js:134 📊 Starting academic session: academic_experiment_1756976687599 (experiment)
AcademicSessionManager.js:137 📊 Validating global CPU baseline availability...
AcademicSessionManager.js:154 ✅ Global CPU baselines are ready for academic session
AcademicSessionManager.js:156 📊 Using baseline - Process CPU: 19.45%, Measurements: 5
EventBus.js:249 📡 EventBus: Published system:initialized (no listeners)
AcademicSessionManager.js:172 📊 CPU baseline validation completed - proceeding with academic session
EventBus.js:247 📡 EventBus: Published session:started to 2 listeners
AcademicSessionManager.js:218 ✅ Academic session started: academic_experiment_1756976687599 (experiment)
PerfettoLLMTracer.js:30 🎓 PerfettoLLMTracer: Academic session started - academic_experiment_1756976687599
PerfettoNativeInterface.js:220 ✅ Perfetto trace started with categories: llm,llm.prefill,llm.decode,llm.memory,llm.system,llm.performance,llm.academic
App.tsx:408 🎓 Academic session started: academic_experiment_1756976687599
App.tsx:1147 📊 Simple experiment plan: 2 models × 3 quantizations × 2 repetitions = 12 tests
App.tsx:1157 
🔄 Testing model: Qwen2.5-0.5B-Instruct
App.tsx:1169 ⚠️ Model Qwen2.5-0.5B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1169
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
App.tsx:1169 ⚠️ Model Qwen2.5-0.5B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1169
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
App.tsx:1174 📋 Testing quantization: Q8_0.gguf
App.tsx:998 🧪 Running simplified experiments for Qwen2.5-0.5B-Instruct with Q8_0.gguf
App.tsx:1005 🦙 Loading Qwen2.5-0.5B-Instruct-Q8_0.gguf for experiment...
App.tsx:877 🦙 Loading model for experiment: Qwen2.5-0.5B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:659 🧹 Starting memory cleanup before model load...
App.tsx:595 🧹 Starting aggressive memory cleanup...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:619 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:623 🗑️ Running garbage collection...
App.tsx:625 ✅ Garbage collection completed
PerfettoLLMTracer.js:121 🎓 Academic trace session started
SystemMetricsCollector.js:128 📊 Starting continuous metrics collection (500ms interval)
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976688177, systemMemory: 3164.04296875, processMemory: 499.4140625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (30ms): {timestamp: 1756976688177, systemMemory: 3164.04296875, processMemory: 499.4140625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:635 ✅ Memory cleanup completed
App.tsx:662 🦙 Loading model: Qwen2.5-0.5B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976688685, systemMemory: 3164.0390625, processMemory: 496.7109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (34ms): {timestamp: 1756976688685, systemMemory: 3164.0390625, processMemory: 496.7109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689181, systemMemory: 3209.48828125, processMemory: 762.41015625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (17ms): {timestamp: 1756976689181, systemMemory: 3209.48828125, processMemory: 762.41015625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
EventBus.js:249 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:691 🦙 Model loaded successfully: Qwen2.5-0.5B-Instruct-Q8_0.gguf
App.tsx:887 ✅ Model Qwen2.5-0.5B-Instruct-Q8_0.gguf loaded successfully for experiment
App.tsx:1008 🔍 DEBUG: About to start experiment logic for Qwen2.5-0.5B-Instruct-Q8_0.gguf
App.tsx:1014 🔍 DEBUG: About to start experiment logic for Qwen2.5-0.5B-Instruct-Q8_0.gguf
App.tsx:1022 ✅ Model Qwen2.5-0.5B-Instruct-Q8_0.gguf loaded and ready for experiments
App.tsx:1028 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:1051 🔬 Experiment 5/12: exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:915 💭 Running inference for exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1...
PerfettoLLMTracer.js:170 📊 TRACE: Inference started - Model: Qwen2.5-0.5B-Instruct, Context: 512
EventBus.js:247 📡 EventBus: Published inference:started to 1 listeners
PerfettoLLMTracer.js:274 📊 TRACE: Prefill started - Tokens: 15
EventBus.js:249 📡 EventBus: Published phase:prefill:started (no listeners)
AcademicSessionManager.js:423 🔬 Academic session tracking inference: exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689571, systemMemory: 3229.55859375, processMemory: 1064.1328125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
PerfettoLLMTracer.js:309 📊 TRACE: Prefill ended - 15 tokens in 248ms (60.48 tok/s)
EventBus.js:247 📡 EventBus: Published phase:prefill:completed to 1 listeners
AcademicSessionManager.js:480 📊 Prefill completed: 15 tokens in 248ms (60.48 t/s)
PerfettoLLMTracer.js:342 📊 TRACE: Decode started
EventBus.js:249 📡 EventBus: Published phase:decode:started (no listeners)
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689601, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689602, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689650, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689694, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689698, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (35ms): {timestamp: 1756976689698, systemMemory: 3229.8046875, processMemory: 1064.984375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689744, systemMemory: 3229.8046875, processMemory: 1064.828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689783, systemMemory: 3229.8046875, processMemory: 1064.48828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689826, systemMemory: 3229.8046875, processMemory: 1059.88671875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689870, systemMemory: 3228.3046875, processMemory: 1052.2109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689913, systemMemory: 3228.3046875, processMemory: 1052.2109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976689956, systemMemory: 3228.3046875, processMemory: 1052.21484375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:431 📊 TRACE: Token 10 generated - Process CPU: N/A, Process MEM: 1052.2MB
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690000, systemMemory: 3228.3046875, processMemory: 1052.12109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690044, systemMemory: 3228.13671875, processMemory: 1051.4375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690087, systemMemory: 3228.13671875, processMemory: 1050.53125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690130, systemMemory: 3228.13671875, processMemory: 1050.53125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690175, systemMemory: 3228.13671875, processMemory: 1050.93359375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690198, systemMemory: 3228.13671875, processMemory: 1050.93359375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (11ms): {timestamp: 1756976690198, systemMemory: 3228.13671875, processMemory: 1050.93359375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690226, systemMemory: 3228.13671875, processMemory: 1043.19921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690269, systemMemory: 3228.13671875, processMemory: 1043.19921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690314, systemMemory: 3228.13671875, processMemory: 1043.2109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690359, systemMemory: 3228.13671875, processMemory: 1043.2109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690403, systemMemory: 3228.13671875, processMemory: 1043.2109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
PerfettoLLMTracer.js:431 📊 TRACE: Token 20 generated - Process CPU: N/A, Process MEM: 1043.2MB
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690447, systemMemory: 3228.13671875, processMemory: 1043.21484375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690491, systemMemory: 3228.13671875, processMemory: 1043.20703125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690534, systemMemory: 3228.37109375, processMemory: 1043.20703125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690578, systemMemory: 3228.6171875, processMemory: 1043.20703125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690621, systemMemory: 3228.6171875, processMemory: 1043.46484375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published token:generated to 1 listeners
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690625, systemMemory: 3228.6171875, processMemory: 1043.46484375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
PerfettoLLMTracer.js:376 📊 TRACE: Decode ended - 25 tokens in 1026ms (24.37 tok/s)
EventBus.js:247 📡 EventBus: Published phase:decode:completed to 1 listeners
AcademicSessionManager.js:493 📊 Decode completed: 25 tokens in 1026ms (24.37 t/s)
PerfettoLLMTracer.js:208 📊 TRACE: Inference completed - 25 tokens in 1.32s (18.88 tok/s)
EventBus.js:247 📡 EventBus: Published inference:completed to 1 listeners
PerfettoLLMTracer.js:223 📊 TRACE: Inference ended
App.tsx:964 ✅ Inference completed directly for exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1
AcademicSessionManager.js:454 ✅ Completed tracking inference: exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1 (1 total)
App.tsx:1080 ✅ Experiment completed: exp_1756976689287_Qwen2.5_Q8_0_512_technical_explanation_1
App.tsx:1051 🔬 Experiment 6/12: exp_1756976690830_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:915 💭 Running inference for exp_1756976690830_Qwen2.5_Q8_0_512_technical_explanation_2...
PerfettoLLMTracer.js:149 ⚠️ Tracing inference not started
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
traceInferenceStart @ PerfettoLLMTracer.js:149
?anon_0_ @ App.tsx:925
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
runExperimentInference @ App.tsx:908
?anon_0_ @ App.tsx:1060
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
Show 19 more frames
Show less
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976690855, systemMemory: 3228.6171875, processMemory: 1043.56640625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (18ms): {timestamp: 1756976690855, systemMemory: 3228.6171875, processMemory: 1043.56640625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976691199, systemMemory: 3228.61328125, processMemory: 1044.71875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (12ms): {timestamp: 1756976691199, systemMemory: 3228.61328125, processMemory: 1044.71875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976691710, systemMemory: 3228.859375, processMemory: 1043.94921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (15ms): {timestamp: 1756976691710, systemMemory: 3228.859375, processMemory: 1043.94921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
App.tsx:964 ✅ Inference completed directly for exp_1756976690830_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:1080 ✅ Experiment completed: exp_1756976690830_Qwen2.5_Q8_0_512_technical_explanation_2
App.tsx:1104 🧹 Cleaning up after experiments for Qwen2.5-0.5B-Instruct-Q8_0.gguf...
App.tsx:1157 
🔄 Testing model: Llama-3.2-1B-Instruct
App.tsx:1169 ⚠️ Model Llama-3.2-1B-Instruct-Q4_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1169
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
App.tsx:1169 ⚠️ Model Llama-3.2-1B-Instruct-Q5_K_M.gguf not downloaded, skipping...
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
?anon_0_ @ App.tsx:1169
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
App.tsx:1174 📋 Testing quantization: Q8_0.gguf
App.tsx:998 🧪 Running simplified experiments for Llama-3.2-1B-Instruct with Q8_0.gguf
App.tsx:1005 🦙 Loading Llama-3.2-1B-Instruct-Q8_0.gguf for experiment...
App.tsx:877 🦙 Loading model for experiment: Llama-3.2-1B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:659 🧹 Starting memory cleanup before model load...
App.tsx:595 🧹 Starting aggressive memory cleanup...
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:619 🧠 Keeping RAG/ONNX models loaded as requested
App.tsx:623 🗑️ Running garbage collection...
App.tsx:625 ✅ Garbage collection completed
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976692215, systemMemory: 3225.515625, processMemory: 1041.8359375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (37ms): {timestamp: 1756976692215, systemMemory: 3225.515625, processMemory: 1041.8359375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976692717, systemMemory: 3225.75, processMemory: 1041.98828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (38ms): {timestamp: 1756976692717, systemMemory: 3225.75, processMemory: 1041.98828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:635 ✅ Memory cleanup completed
App.tsx:662 🦙 Loading model: Llama-3.2-1B-Instruct-Q8_0.gguf
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976693215, systemMemory: 3267.08203125, processMemory: 1091.23046875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (17ms): {timestamp: 1756976693215, systemMemory: 3267.08203125, processMemory: 1091.23046875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976693716, systemMemory: 3357.1640625, processMemory: 2443.5546875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (26ms): {timestamp: 1756976693716, systemMemory: 3357.1640625, processMemory: 2443.5546875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
EventBus.js:249 📡 EventBus: Published model:loaded (no listeners)
EventBus.js:249 📡 EventBus: Published memory:event (no listeners)
App.tsx:691 🦙 Model loaded successfully: Llama-3.2-1B-Instruct-Q8_0.gguf
App.tsx:887 ✅ Model Llama-3.2-1B-Instruct-Q8_0.gguf loaded successfully for experiment
App.tsx:1008 🔍 DEBUG: About to start experiment logic for Llama-3.2-1B-Instruct-Q8_0.gguf
App.tsx:1014 🔍 DEBUG: About to start experiment logic for Llama-3.2-1B-Instruct-Q8_0.gguf
App.tsx:1022 ✅ Model Llama-3.2-1B-Instruct-Q8_0.gguf loaded and ready for experiments
App.tsx:1028 📏 Testing context: 512, query: "What is artificial intelligenc..."
App.tsx:1051 🔬 Experiment 11/12: exp_1756976693843_Llama_Q8_0_512_technical_explanation_1
App.tsx:915 💭 Running inference for exp_1756976693843_Llama_Q8_0_512_technical_explanation_1...
PerfettoLLMTracer.js:149 ⚠️ Tracing inference not started
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
traceInferenceStart @ PerfettoLLMTracer.js:149
?anon_0_ @ App.tsx:925
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
runExperimentInference @ App.tsx:908
?anon_0_ @ App.tsx:1060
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
Show 19 more frames
Show less
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976694231, systemMemory: 3325.8203125, processMemory: 2420.5, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (15ms): {timestamp: 1756976694231, systemMemory: 3325.8203125, processMemory: 2420.5, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976694740, systemMemory: 3326.875, processMemory: 2410.46875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (26ms): {timestamp: 1756976694740, systemMemory: 3326.875, processMemory: 2410.46875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976695241, systemMemory: 3327.12109375, processMemory: 2410.48828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (30ms): {timestamp: 1756976695241, systemMemory: 3327.12109375, processMemory: 2410.48828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976695740, systemMemory: 3327.3671875, processMemory: 2410.4921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (17ms): {timestamp: 1756976695740, systemMemory: 3327.3671875, processMemory: 2410.4921875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976696240, systemMemory: 3327.8515625, processMemory: 2410.2421875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (26ms): {timestamp: 1756976696240, systemMemory: 3327.8515625, processMemory: 2410.2421875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
App.tsx:964 ✅ Inference completed directly for exp_1756976693843_Llama_Q8_0_512_technical_explanation_1
App.tsx:1080 ✅ Experiment completed: exp_1756976693843_Llama_Q8_0_512_technical_explanation_1
App.tsx:1051 🔬 Experiment 12/12: exp_1756976696549_Llama_Q8_0_512_technical_explanation_2
App.tsx:915 💭 Running inference for exp_1756976696549_Llama_Q8_0_512_technical_explanation_2...
PerfettoLLMTracer.js:149 ⚠️ Tracing inference not started
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
traceInferenceStart @ PerfettoLLMTracer.js:149
?anon_0_ @ App.tsx:925
asyncGeneratorStep @ asyncToGenerator.js:3
_next @ asyncToGenerator.js:17
anonymous @ asyncToGenerator.js:22
anonymous @ asyncToGenerator.js:14
runExperimentInference @ App.tsx:908
?anon_0_ @ App.tsx:1060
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
Show 19 more frames
Show less
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976696741, systemMemory: 3328.33203125, processMemory: 2413.12109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (21ms): {timestamp: 1756976696741, systemMemory: 3328.33203125, processMemory: 2413.12109375, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976697242, systemMemory: 3328.140625, processMemory: 2412.56640625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (17ms): {timestamp: 1756976697242, systemMemory: 3328.140625, processMemory: 2412.56640625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:528 ⚠️ Academic session received metrics with null/NaN values: {hasNullValues: true, hasNaNValues: false, nullFields: Array(1), nanFields: Array(0), validFields: Array(7), totalFields: 8, validPercentage: 88, powerDataQuality: {…}}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
handleSystemMetrics @ AcademicSessionManager.js:528
anonymous @ AcademicSessionManager.js:108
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
invokeCallbackAndReturnFlushedQueue @ MessageQueue.js:127
Show 17 more frames
Show less
AcademicSessionManager.js:661 ⚠️ NULL/NaN VALUE REPORT: {
  "timestamp": 1756976697263,
  "sessionId": "academic_experiment_1756976687599",
  "sessionType": "experiment",
  "qualityReport": {
    "hasNullValues": true,
    "hasNaNValues": false,
    "nullFields": [
      "battery.powerConsumption"
    ],
    "nanFields": [],
    "validFields": [
      "systemMemory",
      "processMemory",
      "battery.level",
      "battery.currentDraw",
      "battery.voltage",
      "battery.charge",
      "battery.status"
    ],
    "totalFields": 8,
    "validPercentage": 88,
    "powerDataQuality": {
      "hasPowerData": true,
      "batteryFieldsValid": 5,
      "batteryFieldsTotal": 6,
      "missingBatteryFields": [
        "powerConsumption"
      ],
      "powerCalculationValid": null
    }
  },
  "debugInfo": {
    "source": "SystemMetricsCollector",
    "metricsTimestamp": 1756976697242,
    "hasDebugData": true
  }
}
anonymous @ console.js:614
overrideMethod @ backend.js:17621
registerWarning @ LogBox.js:162
anonymous @ LogBox.js:83
logNullValueReport @ AcademicSessionManager.js:661
handleSystemMetrics @ AcademicSessionManager.js:531
anonymous @ AcademicSessionManager.js:108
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
invokeCallbackAndReturnFlushedQueue @ MessageQueue.js:127
Show 17 more frames
Show less
EventBus.js:249 📡 EventBus: Published system:error (no listeners)
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976697756, systemMemory: 3328.140625, processMemory: 2412.4296875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (12ms): {timestamp: 1756976697756, systemMemory: 3328.140625, processMemory: 2412.4296875, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976698266, systemMemory: 3328.38671875, processMemory: 2412.515625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (15ms): {timestamp: 1756976698266, systemMemory: 3328.38671875, processMemory: 2412.515625, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
SystemMetricsCollector.js:290 🔍 Collect system metrics: {timestamp: 1756976698769, systemMemory: 3328.87890625, processMemory: 2412.73828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
SystemMetricsCollector.js:592 Published Metrics (20ms): {timestamp: 1756976698769, systemMemory: 3328.87890625, processMemory: 2412.73828125, dvfs: null, battery: {…}, thermal: {…}, valid: true, debug: {…}}
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:533 📊 Academic session collecting valid metrics for correlation
App.tsx:964 ✅ Inference completed directly for exp_1756976696549_Llama_Q8_0_512_technical_explanation_2
App.tsx:1080 ✅ Experiment completed: exp_1756976696549_Llama_Q8_0_512_technical_explanation_2
App.tsx:1104 🧹 Cleaning up after experiments for Llama-3.2-1B-Instruct-Q8_0.gguf...
App.tsx:1208 📊 Exporting experiment results...
AcademicSessionManager.js:291 📤 Exporting academic session: academic_experiment_1756976687599
AcademicSessionManager.js:303 📁 Attempting to write file to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756976687599_2025-09-04T09-04-58-879Z.json
AcademicSessionManager.js:305 📁 Academic data saved successfully to: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756976687599_2025-09-04T09-04-58-879Z.json
AcademicSessionManager.js:309 📁 File exists after write: true
EventBus.js:247 📡 EventBus: Published session:exported to 1 listeners
AcademicSessionManager.js:232 🛑 Stopping academic session: academic_experiment_1756976687599 (exported)
AcademicSessionManager.js:239 🛑 Stopping continuous metrics collection...
App.tsx:413 📊 Academic session exported: /data/user/0/com.smartva/files/academic_session_academic_experiment_1756976687599_2025-09-04T09-04-58-879Z.json
SystemMetricsCollector.js:175 🛑 SystemMetricsCollector: Stopped continuous metrics collection
EventBus.js:247 📡 EventBus: Published metrics:collected to 1 listeners
AcademicSessionManager.js:537 📊 Academic session collecting metrics for correlation (no metrics data)
PerfettoNativeInterface.js:687 📊 Stopped continuous monitoring
AcademicSessionManager.js:251 ✅ Continuous metrics collection stopped
EventBus.js:247 📡 EventBus: Published session:stopped to 1 listeners
AcademicSessionManager.js:279 ✅ Academic session stopped: academic_experiment_1756976687599
PerfettoLLMTracer.js:38 🎓 PerfettoLLMTracer: Academic session stopped - academic_experiment_1756976687599
PerfettoLLMTracer.js:41 🛑 PerfettoLLMTracer: Stopping metrics collection for ended session
SystemMetricsCollector.js:140 📊 SystemMetricsCollector: Already stopped
PerfettoNativeInterface.js:687 📊 Stopped continuous monitoring
PerfettoLLMTracer.js:51 ✅ PerfettoLLMTracer: Metrics collection stopped
AcademicSessionManager.js:327 ✅ Academic session exported successfully
App.tsx:1210 📊 Export result received: {sessionInfo: {…}, inferences: Array(1), exportMetadata: {…}, filename: 'academic_session_academic_experiment_1756976687599_2025-09-04T09-04-58-879Z.json', path: '/data/user/0/com.smartva/files/academic_session_academic_experiment_1756976687599_2025-09-04T09-04-58-879Z.json'}
App.tsx:1213 🧹 Performing final cleanup after successful export...
App.tsx:796 🧹 Starting experiment cleanup - reset only PerfettoLLMTracer inference state
App.tsx:806 🔄 Resetting PerfettoLLMTracer inference state...
App.tsx:816 ✅ Experiment cleanup completed - inference state reset, all monitoring preserved
App.tsx:1216 ✅ Final cleanup completed
App.tsx:1242 🎉 Academic experiment completed successfully