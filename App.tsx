// App.tsx - Simplified and Clean
import React, { useState, useRef, useEffect } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import Icon from 'react-native-vector-icons/FontAwesome';

import { initLlama, releaseAllLlama } from "llama.rn";
import { downloadModel } from "./src/api/model";
import ProgressBar from "./src/components/ProgressBar";
import RNFS from "react-native-fs";
import axios from 'axios/dist/browser/axios.cjs';

// Import our modular components and services
import RAGService from './src/services/RAGService';
import PerfettoLLMTracer from './src/services/PerfettoLLMTracer';
import ConversationPage from './src/components/ConversationPage';
import ModelSelectionPage from './src/components/ModelSelectionPage';
import {
  HF_TO_GGUF,
  getOptimalChunkCount,
} from './src/config/ModelConfig';
import RAGUtils from './src/utils/RAGUtils';
import PerformanceMonitor from './src/services/PerformanceMonitor';
import ACADEMIC_EXPERIMENT_CONFIG, {
  getTotalExperiments,
  generateExperimentId,
  validateExperimentConfig
} from './src/config/ExperimentConfig';

type Message = {
  role: "user" | "assistant" | "system";
  content: string;
  thought?: string;
  showThought?: boolean;
  context?: string;
  showContext?: boolean;
  retrievedDocs?: any[];
  queryTime?: number;
  cacheHits?: number;
  totalChunks?: number;
};

const INITIAL_CONVERSATION: Message[] = [
  {
    role: "system",
    content: "This is a conversation between user and assistant, a friendly chatbot. The assistant has access to a knowledge base and will use it to provide accurate information when available.",
  },
];

function App(): React.JSX.Element {
  // Core app state
  const [context, setContext] = useState<any>(null);
  const [conversation, setConversation] = useState<Message[]>(INITIAL_CONVERSATION);
  const [userInput, setUserInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);

  // Model management state
  const [selectedModelFormat, setSelectedModelFormat] = useState<string>("");
  const [selectedGGUF, setSelectedGGUF] = useState<string | null>(null);
  const [availableGGUFs, setAvailableGGUFs] = useState<string[]>([]);
  const [downloadedModels, setDownloadedModels] = useState<string[]>([]);
  const [progress, setProgress] = useState<number>(0);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isFetching, setIsFetching] = useState<boolean>(false);

  // Performance tracking
  const [tokensPerSecond, setTokensPerSecond] = useState<Array<{
    tokensPerSecond: number;
    ttft: number;
    ragTime: number;
    totalTokens: number;
    prefillMetrics?: {
      tokensPerSecond: number;
      duration: number;
      tokenCount: number;
      cpuDelta?: number;
      memoryDelta?: number;
    };
    decodeMetrics?: {
      tokensPerSecond: number;
      duration: number;
      tokenCount: number;
      cpuDelta?: number;
      memoryDelta?: number;
    };
  } | number>>([]);

  // Navigation state
  const [currentPage, setCurrentPage] = useState<"modelSelection" | "conversation">("modelSelection");

  // RAG state
  const [ragEnabled, setRagEnabled] = useState<boolean>(true);
  const [isLoadingRAG, setIsLoadingRAG] = useState<boolean>(false);
  const [ragStats, setRagStats] = useState(RAGService.getStats());
  const [customDocCount, setCustomDocCount] = useState<number | null>(null);

  // Document manager state
  const [showDocumentManager, setShowDocumentManager] = useState<boolean>(false);

  // Academic experiment state
  const [isExperimentRunning, setIsExperimentRunning] = useState<boolean>(false);
  const [experimentCancelled, setExperimentCancelled] = useState<boolean>(false);
  const [experimentProgress, setExperimentProgress] = useState<{
    current: number;
    total: number;
    percentage: number;
    currentModel?: string;
    currentConfig?: string;
    currentQuery?: string;
    estimatedTimeRemaining?: string;
  } | null>(null);
  const [experimentResults, setExperimentResults] = useState<any[]>([]);

  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollPositionRef = useRef(0);
  const contentHeightRef = useRef(0);

  // Initialize Perfetto on app start
  useEffect(() => {
    const initializePerfetto = async () => {
      console.log('🔧 Testing Perfetto foundation...');
      
      // Wait for React Native to be fully ready
      setTimeout(async () => {
        try {
          const status = PerfettoLLMTracer.getStatus();
          console.log('📊 Initial Perfetto status:', status);
          
          const initialized = await PerfettoLLMTracer.initialize();
          console.log('✅ Perfetto initialized:', initialized);
          
          if (initialized) {
            const finalStatus = PerfettoLLMTracer.getStatus();
            console.log('📊 Final Perfetto status:', finalStatus);
            
            // Quick test
            const traceStarted = await PerfettoLLMTracer.startTrace(['llm', 'test']);
            console.log('✅ Trace started:', traceStarted);
            
            if (traceStarted) {
              PerfettoLLMTracer.traceInferenceStart('test_model', 512);
              PerfettoLLMTracer.tracePrefillStart(10);
              PerfettoLLMTracer.tracePrefillEnd();
              PerfettoLLMTracer.traceInferenceEnd();
              
              setTimeout(async () => {
                const traceStopped = await PerfettoLLMTracer.stopTrace();
                console.log('✅ Trace stopped:', traceStopped);
              }, 1000);
            }
          }
        } catch (error) {
          console.error('❌ Error testing Perfetto:', error);
        }
      }, 2000);
    };
    
    initializePerfetto();
  }, []);

  // Initialize app
  useEffect(() => {
    // Reset academic tracking state on app start to prevent stale sessions
    PerformanceMonitor.resetAcademicTracking();
    initializeApp();
    return () => {
      if (context) {
        releaseAllLlama();
      }
      RAGService.clearCaches();
    };
  }, []);

  // Update RAG stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setRagStats(RAGService.getStats());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Check downloaded models when page changes
  useEffect(() => {
    if (currentPage === "modelSelection") {
      checkDownloadedModels();
    }
  }, [currentPage]);

  const initializeApp = async () => {
    await checkDownloadedModels();

    if (ragEnabled) {
      await initializeRAG();
    }
  };

  const initializeRAG = async () => {
    setIsLoadingRAG(true);
    try {
      console.log("🚀 Initializing RAG system...");
      const success = await RAGService.initialize();
      
      if (success) {
        console.log("✅ RAG system initialized successfully");
        setRagStats(RAGService.getStats());
        
        // Test the system
        setTimeout(async () => {
          try {
            await testRAGSystem();
          } catch (error) {
            console.warn("RAG test failed:", error);
          }
        }, 1000);
      } else {
        throw new Error("RAG initialization returned false");
      }
    } catch (error) {
      console.error("❌ RAG initialization failed:", error);
      Alert.alert(
        "RAG System Error",
        `Failed to initialize RAG system: ${(error as Error).message}\n\nYou can still use the chat without RAG features.`,
        [
          { text: "Disable RAG", onPress: () => setRagEnabled(false), style: "destructive" },
          { text: "Keep Trying", style: "default" }
        ]
      );
    } finally {
      setIsLoadingRAG(false);
    }
  };

  const testRAGSystem = async () => {
    try {
      console.log("🧪 Testing RAG system...");
      const testQuery = "test query";
      const results = await RAGService.querySimilarDocuments(testQuery, 3);
      console.log(`✅ Search test completed: ${results.documents.length} docs retrieved`);
    } catch (error) {
      console.warn("⚠️ RAG test failed:", error);
    }
  };

  const checkDownloadedModels = async () => {
    try {
      const files = await RNFS.readDir(RNFS.DocumentDirectoryPath);
      const ggufFiles = files
        .filter((file) => file.name.endsWith(".gguf"))
        .map((file) => file.name);
      setDownloadedModels(ggufFiles);
    } catch (error) {
      console.error("Error checking downloaded models:", error);
    }
  };

  const handleFormatSelection = (format: string) => {
    setSelectedModelFormat(format);
    setAvailableGGUFs([]);
    fetchAvailableGGUFs(format);
  };

  const fetchAvailableGGUFs = async (modelFormat: string) => {
    setIsFetching(true);
    try {
      const repoPath = HF_TO_GGUF[modelFormat as keyof typeof HF_TO_GGUF];
      const response = await axios.get(`https://huggingface.co/api/models/${repoPath}`);
      const files = response.data.siblings.filter((file: any) =>
        file.rfilename.endsWith(".gguf")
      );
      setAvailableGGUFs(files.map((file: any) => file.rfilename));
    } catch (error) {
      Alert.alert("Error", "Failed to fetch .gguf files from Hugging Face API.");
    } finally {
      setIsFetching(false);
    }
  };

  const handleGGUFSelection = (file: string) => {
    setSelectedGGUF(file);
    Alert.alert(
      "Confirm Download",
      `Do you want to download ${file}?`,
      [
        { text: "No", onPress: () => setSelectedGGUF(null), style: "cancel" },
        { text: "Yes", onPress: () => handleDownloadAndNavigate(file) },
      ]
    );
  };

  const handleLoadModel = async (file: string) => {
    const result = await loadModel(file);
    if (result.success) {
      setCurrentPage("conversation");
      setSelectedGGUF(file);
    }
    // Error handling already done in loadModel
  };

  const handleDownloadAndNavigate = async (file: string) => {
    await handleDownloadModel(file);
    setCurrentPage("conversation");
  };

  const handleDownloadModel = async (file: string) => {
    const downloadUrl = `https://huggingface.co/${HF_TO_GGUF[selectedModelFormat as keyof typeof HF_TO_GGUF]}/resolve/main/${file}`;
    setIsDownloading(true);
    setProgress(0);

    const destPath = `${RNFS.DocumentDirectoryPath}/${file}`;
    
    if (await RNFS.exists(destPath)) {
      const result = await loadModel(file);
      if (result.success) {
        Alert.alert("Info", `File ${file} already exists, loading it directly.`);
        setIsDownloading(false);
        return;
      }
    }

    try {
      await downloadModel(file, downloadUrl, (progress) => setProgress(progress));
      Alert.alert("Success", `Model downloaded successfully`);
      await loadModel(file);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      Alert.alert("Error", `Download failed: ${errorMessage}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const forceMemoryCleanup = async () => {
    try {
      console.log("🧹 Starting aggressive memory cleanup...");
      PerformanceMonitor.recordMemoryEvent('CLEANUP_START');

      // 1. Release all Llama contexts
      if (context) {
        console.log("🦙 Releasing Llama context...");
        PerformanceMonitor.recordMemoryEvent('LLAMA_RELEASE_START');
        await releaseAllLlama();
        setContext(null);
        setConversation(INITIAL_CONVERSATION);
        PerformanceMonitor.recordMemoryEvent('LLAMA_RELEASE_COMPLETE');

        const releaseDelta = PerformanceMonitor.getMemoryEventDelta(-2, -1);
        if (releaseDelta) {
          console.log(`🦙 Llama release freed: ${releaseDelta.processChange}`);
        }
      }

      // 2. Don't clear RAG caches as requested - keep ONNX model loaded
      console.log("🧠 Keeping RAG/ONNX models loaded as requested");

      // 3. Force garbage collection if available
      if (global.gc) {
        console.log("🗑️ Running garbage collection...");
        await PerformanceMonitor.forceGarbageCollection();
      }

      // 4. Small delay to allow cleanup to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      PerformanceMonitor.recordMemoryEvent('CLEANUP_COMPLETE');
      console.log("✅ Memory cleanup completed");
    } catch (error) {
      console.warn("⚠️ Error during memory cleanup:", error);
      PerformanceMonitor.recordMemoryEvent('CLEANUP_ERROR', null, { error: error.message });
    }
  };

  // Modified loadModel function - returns context directly
  const loadModel = async (modelName: string, silentMode: boolean = false) => {
    try {
      const destPath = `${RNFS.DocumentDirectoryPath}/${modelName}`;

      // Record memory before any operations
      PerformanceMonitor.recordMemoryEvent('MODEL_LOAD_START', modelName);

      // Aggressive memory cleanup before loading new model
      console.log('🧹 Starting memory cleanup before model load...');
      await forceMemoryCleanup();

      // Record memory after cleanup
      PerformanceMonitor.recordMemoryEvent('CLEANUP_COMPLETE', modelName);
      const cleanupDelta = PerformanceMonitor.getMemoryEventDelta(-2, -1);
      if (cleanupDelta) {
        console.log(`🧹 Cleanup freed: ${cleanupDelta.processChange} process memory`);
      }

      console.log(`🦙 Loading model: ${modelName}`);
      PerformanceMonitor.recordMemoryEvent('MODEL_INIT_START', modelName);

      const llamaContext = await initLlama({
        model: destPath,
        use_mlock: true,
        n_ctx: 2048,
        n_gpu_layers: 1,
      });

      // Set state AND return context
      setContext(llamaContext);

      // Record successful load and show memory impact
      PerformanceMonitor.recordMemoryEvent('MODEL_LOAD_SUCCESS', modelName);
      const loadDelta = PerformanceMonitor.getMemoryEventDelta(-2, -1);
      if (loadDelta) {
        console.log(`🦙 Model load used: ${loadDelta.processChange} process memory`);
      }

      // Show total memory usage for this load cycle
      const totalDelta = PerformanceMonitor.getMemoryEventDelta(-4, -1); // From start to success
      if (totalDelta) {
        console.log(`📊 Total memory change: ${totalDelta.processChange} (${totalDelta.timeElapsed})`);
      }

      // Only show popup in normal usage, not during academic experiments
      if (!silentMode) {
        Alert.alert("Model Loaded", `${modelName} loaded successfully.`);
      }
      
      // Return the actual context object
      return { success: true, context: llamaContext };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      PerformanceMonitor.recordMemoryEvent('MODEL_LOAD_ERROR', modelName, { error: errorMessage });
      
      // Only show popup in normal usage, not during academic experiments
      if (!silentMode) {
        Alert.alert("Error Loading Model", errorMessage);
      } else {
        console.error(`❌ Silent model load failed: ${modelName} - ${errorMessage}`);
      }
      return { success: false, context: null, error: errorMessage };
    }
  };

  const handleBackToModelSelection = () => {
    console.log("🔙 Releasing model and navigating back");

    try {
      const modelName = selectedGGUF || 'unknown_model';
      
      // Record memory before release
      PerformanceMonitor.recordMemoryEvent("MODEL_UNLOAD_START", modelName);

      // 1. Release model with proper async handling
      console.log("🦙 Calling releaseAllLlama()...");
      releaseAllLlama(); // Make it async
      setContext(null);

      // Record memory after release and GC
      PerformanceMonitor.recordMemoryEvent("MODEL_UNLOAD_SUCCESS", modelName);

      const delta = PerformanceMonitor.getMemoryEventDelta(-2, -1);
      console.log("🧠 Memory freed by model unload:", delta?.processChange);

      if (delta && Math.abs(parseFloat(delta.processChange)) > 50) {
        console.log("✅ Model memory released successfully:", delta.processChange);
      } else {
        console.warn("⚠️ Limited memory released:", delta?.processChange || "0 MB");
        console.warn("   This could indicate:");
        console.warn("   - Model is still cached in llama.rn");
        console.warn("   - Memory fragmentation");
        console.warn("   - OS not reporting freed memory immediately");
      }

      // 5. Get total memory usage analysis
      const memoryAnalysis = PerformanceMonitor.getMemoryLeakAnalysis();
      if (memoryAnalysis.leakSuspected) {
        console.warn("⚠️ Memory leak detected:", memoryAnalysis.recommendation);
      }

    } catch (err) {
      console.error("❌ Error during model release:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      PerformanceMonitor.recordMemoryEvent("MODEL_UNLOAD_ERROR", selectedGGUF || 'unknown_model', { error: errorMessage });
    }

    // Reset UI state
    setConversation(INITIAL_CONVERSATION);
    setSelectedGGUF(null);
    setTokensPerSecond([]);
    setCustomDocCount(null);
    setCurrentPage("modelSelection");
  };

  const toggleRAG = () => {
    setRagEnabled(previous => !previous);
    if (!ragEnabled && !RAGService.getStats().isInitialized) {
      setTimeout(initializeRAG, 100);
    }
  };

  // Cancel academic experiment
  const cancelAcademicExperiment = () => {
    console.log('🛑 User cancelled academic experiment');
    setExperimentCancelled(true);
  };

  // Updated experiment logic to use returned context
  const runSimplifiedExperiments = async (
    model: string, 
    quantLevel: string, 
    config: any, 
    startingCount: number, 
    totalExperiments: number, 
    startTime: number,
    checkCancelled: () => boolean = () => false
  ) => {
    const experiments: any[] = [];
    let completedCount = startingCount;
    let currentContext = null; // Store context locally for experiments

    console.log(`🧪 Running simplified experiments for ${model} with ${quantLevel}`);

    // Load model and get context directly
    const modelFile = `${model}-${quantLevel}`;
    console.log(`🦙 Loading ${modelFile}...`);
    const loadResult = await loadModel(modelFile, true); // silent mode = true
    
    if (!loadResult.success || !loadResult.context) {
      throw new Error(`Model load failed: ${modelFile} - ${loadResult.error || 'Context is null'}`);
    }

    currentContext = loadResult.context; // Use returned context directly
    console.log(`✅ Model ${modelFile} loaded and ready`);

    // Just test one context length and one query to keep it simple
    const contextLength = config.contextLengths[0]; // Use first context length only
    const testQuery = config.testQueries[0]; // Use first query only
    
    console.log(`📏 Testing context: ${contextLength}, query: "${testQuery.query.substring(0, 30)}..."`);

    // Run only 2 repetitions for speed (user wants synchronous, simple approach)
    for (let rep = 1; rep <= 2; rep++) {
      // Check if experiment was cancelled before each rep
      if (checkCancelled()) {
        console.log('🛑 Inner experiment cancelled');
        throw new Error('Experiment cancelled by user');
      }
      
      const experimentId = generateExperimentId(model, quantLevel, contextLength, testQuery.id, rep);
      completedCount++;
      
      // Update progress synchronously
      setExperimentProgress({
        current: completedCount,
        total: totalExperiments,
        percentage: (completedCount / totalExperiments) * 100,
        currentModel: model,
        currentConfig: `${quantLevel}`,
        currentQuery: testQuery.query.substring(0, 30) + "...",
      });

      console.log(`🔬 Experiment ${completedCount}/${totalExperiments}: ${experimentId}`);

      try {
        // Use the local context directly (not state)
        if (!currentContext) {
          throw new Error(`Context not available for ${model}`);
        }

        // Simple inference test
        const testMessages = [
          { role: "system", content: "You are a helpful assistant." },
          { role: "user", content: testQuery.query }
        ];

        console.log(`💭 Running inference for ${experimentId}...`);
        
        // Start comprehensive academic tracing
        PerfettoLLMTracer.traceInferenceStart(model, contextLength);
        
        // Start prefill phase tracing (estimate context tokens)
        const estimatedPrefillTokens = testMessages.reduce((acc, msg) => 
          acc + (msg.content?.length || 0), 0) / 4; // Rough token estimate
        PerfettoLLMTracer.tracePrefillStart(Math.floor(estimatedPrefillTokens));
        
        const inferenceStartTime = Date.now();
        let firstToken = true;
        
        // Run inference with token-level streaming for academic research
        const inference = await currentContext.completion({
          messages: testMessages,
          n_predict: 25, // Keep responses short for speed
          temperature: 0.1
        }, (tokenData: any) => {
          // On first token, end prefill and start decode phase
          if (firstToken) {
            PerfettoLLMTracer.tracePrefillEnd();
            PerfettoLLMTracer.traceDecodeStart();
            firstToken = false;
          }
          
          // Token callback for real-time tracing during decode phase
          PerfettoLLMTracer.traceTokenGenerated(tokenData.token || '', -1);
        });
        
        // End decode phase after completion
        PerfettoLLMTracer.traceDecodeEnd();
        
        const inferenceEndTime = Date.now();
        const inferenceDuration = inferenceEndTime - inferenceStartTime;
        
        // End inference tracing
        PerfettoLLMTracer.traceInferenceEnd();
        
        // Get fresh system metrics at end of inference
        const endSystemMetrics = PerfettoLLMTracer.getSystemStats();
        
        // Record comprehensive inference data for academic analysis
        await PerformanceMonitor.recordInference({
          experimentId,
          model,
          quantLevel,
          contextLength,
          duration: inferenceDuration,
          tokens: inference.timings?.predicted_n || 25,
          prefillTokens: Math.floor(estimatedPrefillTokens),
          decodeTokens: inference.timings?.predicted_n || 25,
          systemMetrics: endSystemMetrics
        });

        // Record successful experiment
        const experimentResult = {
          experimentId,
          model,
          quantLevel,
          contextLength,
          query: testQuery,
          repetition: rep,
          timestamp: Date.now(),
          success: true,
          result: {
            text: inference.text || '',
            tokens: inference.timings?.predicted_n || 0,
            timings: inference.timings || {}
          }
        };

        experiments.push(experimentResult);
        console.log(`✅ Experiment completed: ${experimentId}`);

      } catch (error) {
        // Record failed experiment
        const experimentResult = {
          experimentId,
          model,
          quantLevel,
          contextLength,
          query: testQuery,
          repetition: rep,
          timestamp: Date.now(),
          success: false,
          error: error instanceof Error ? error.message : String(error)
        };
        experiments.push(experimentResult);
        console.error(`❌ Experiment failed: ${experimentId} - ${error}`);
      }

      // No timeout - let each experiment run as long as needed
    }

    return {
      experiments,
      completedCount
    };
  };

  // Simplified synchronous experiment runner - matches real-world usage patterns  
  const startAcademicExperiment = async () => {
    console.log('🎓 Starting simplified academic experiment (synchronous approach)...');
    
    // Quick validation
    const validation = validateExperimentConfig();
    if (!validation.valid) {
      Alert.alert('Configuration Error', validation.issues.join('\n'), [{ text: 'OK' }]);
      return;
    }

    setIsExperimentRunning(true);
    setExperimentResults([]);
    setExperimentCancelled(false); // Reset cancel flag
    
    try {
      // Start academic session
      console.log('🔬 Starting academic performance session...');
      await PerformanceMonitor.startAcademicSession(
        `academic_experiment_${Date.now()}`,
        'experiment'
      );

      const config = ACADEMIC_EXPERIMENT_CONFIG;
      const results: any[] = [];
      let completedExperiments = 0;
      const totalExperiments = config.models.length * config.quantizationLevels.length * 2; // 2 reps per config
      const startTime = Date.now();

      console.log(`📊 Simple experiment plan: ${config.models.length} models × ${config.quantizationLevels.length} quantizations × 2 repetitions = ${totalExperiments} tests`);

      // Simple sequential processing - one model at a time (real-world usage)
      for (const model of config.models) {
        // Check if experiment was cancelled
        if (experimentCancelled) {
          console.log('🛑 Experiment cancelled by user');
          throw new Error('Experiment cancelled by user');
        }
        
        console.log(`\n🔄 Testing model: ${model}`);

        for (const quantLevel of config.quantizationLevels) {
          // Check if experiment was cancelled
          if (experimentCancelled) {
            console.log('🛑 Experiment cancelled by user');
            throw new Error('Experiment cancelled by user');
          }
          const modelFile = `${model}-${quantLevel}`;
          
          // Check if model exists
          if (!downloadedModels.includes(modelFile)) {
            console.warn(`⚠️ Model ${modelFile} not downloaded, skipping...`);
            completedExperiments += 2; // Skip 2 repetitions
            continue;
          }

          console.log(`📋 Testing quantization: ${quantLevel}`);
          
          try {
            // Run simplified experiments for this model/quantization combo
            const modelResults = await runSimplifiedExperiments(
              model, 
              quantLevel, 
              config, 
              completedExperiments, 
              totalExperiments, 
              startTime,
              () => experimentCancelled // Pass cancellation check function
            );
            
            results.push(...modelResults.experiments);
            completedExperiments = modelResults.completedCount;

          } catch (modelError) {
            console.error(`❌ Failed to test model ${modelFile}:`, modelError);
            // Skip 2 repetitions for this config
            completedExperiments += 2;
          }
        }
      }

      // Export comprehensive results
      console.log('📊 Exporting experiment results...');
      const exportResult = await PerformanceMonitor.exportAcademicSession();
      
      setExperimentResults(results);
      setIsExperimentRunning(false);
      setExperimentProgress(null);

      const successfulExperiments = results.filter((r: any) => r.success).length;
      const failedExperiments = results.filter((r: any) => !r.success).length;

      Alert.alert(
        '🎓 Academic Experiment Complete!',
        `Completed ${completedExperiments} experiments:\n` +
        `• Successful: ${successfulExperiments}\n` +
        `• Failed: ${failedExperiments}\n` +
        `• Models tested: ${config.models.length}\n` +
        `\n📊 Results exported to:\n${exportResult?.filename || 'N/A'}\n` +
        `📁 Location: Documents folder\n` +
        `Full path: ${exportResult?.path || 'N/A'}`,
        [
          { text: 'OK', onPress: () => console.log('📋 Experiment results saved to:', exportResult?.path) }
        ]
      );

      console.log('🎉 Academic experiment completed successfully');

    } catch (error) {
      console.error('❌ Academic experiment failed:', error);
      setIsExperimentRunning(false);
      setExperimentProgress(null);
      
      Alert.alert(
        'Experiment Failed',
        `Error: ${error instanceof Error ? error.message : String(error)}`,
        [{ text: 'OK' }]
      );
    }
  };

  const toggleContext = (messageIndex: number) => {
    setConversation((prev) =>
      prev.map((msg, index) =>
        index === messageIndex ? { ...msg, showContext: !msg.showContext } : msg
      )
    );
  };

  const toggleThought = (messageIndex: number) => {
    setConversation((prev) =>
      prev.map((msg, index) =>
        index === messageIndex ? { ...msg, showThought: !msg.showThought } : msg
      )
    );
  };

  const handleSendMessage = async () => {
    if (!context) {
      Alert.alert("Model Not Loaded", "Please load the model first.");
      return;
    }
    if (!userInput.trim()) {
      Alert.alert("Input Error", "Please enter a message.");
      return;
    }

    const newConversation: Message[] = [
      ...conversation,
      { role: "user", content: userInput },
    ];
    setConversation(newConversation);
    setUserInput("");
    setIsLoading(true);
    setIsGenerating(true);
    setAutoScrollEnabled(true);

    try {
      // **PERFETTO: Start comprehensive academic inference tracing**
      const modelName = selectedGGUF || 'unknown_model';
      const contextLength = newConversation.length;
      
      // Initialize academic tracing if not already active
      if (!PerfettoLLMTracer.isTracing()) {
        console.log('🎓 Starting academic trace session...');
        await PerfettoLLMTracer.startAcademicTrace();
      }
      
      PerfettoLLMTracer.traceInferenceStart(modelName, contextLength);

      // Enhanced RAG retrieval
      let retrievedContext = "";
      let retrievedDocs = [];
      let ragTiming = null;

      if (ragEnabled && RAGService.getStats().isInitialized) {
        try {
          console.log("🔍 Starting RAG retrieval...");

          const baseChunkCount = getOptimalChunkCount(selectedGGUF);
          const adaptiveChunkCount = customDocCount || RAGUtils.getAdaptiveChunkCount(userInput, baseChunkCount);

          const ragResults = await RAGService.querySimilarDocuments(userInput, adaptiveChunkCount);
          retrievedDocs = ragResults.documents;

          ragTiming = {
            queryTime: ragResults.queryTime,
            cacheHits: ragResults.cacheStats.hits,
            totalChunks: ragResults.cacheStats.hits + ragResults.cacheStats.misses
          };

          if (retrievedDocs.length > 0) {
            const rankedDocs = RAGUtils.rankDocumentsByRelevance(userInput, retrievedDocs);
            retrievedDocs = rankedDocs;
            retrievedContext = RAGUtils.formatRetrievedContext(retrievedDocs);
            console.log(`✅ RAG retrieval: ${retrievedDocs.length} docs in ${(ragTiming.queryTime / 1000).toFixed(2)}s`);
            setTimeout(() => RAGUtils.smartPrefetch(newConversation), 1000);
          } else {
            console.log("⚠️ RAG retrieval returned no relevant documents");
          }

        } catch (ragError) {
          console.error("❌ RAG retrieval failed:", ragError);
          retrievedContext = "";
          retrievedDocs = [];
        }
      }

      const stopWords = [
        "</s>", "<|end|>", "user:", "assistant:", "<|im_end|>", 
        "<|eot_id|>", "<|end▁of▁sentence|>", "<|end_of_text|>", 
        "<｜end▁of▁sentence｜>"
      ];
      
      let chat = [...newConversation];

      if (retrievedContext && ragEnabled) {
        const enhancedSystemMessage = RAGUtils.createEnhancedSystemMessage(
          conversation[0].content, 
          retrievedContext
        );
        chat[0] = enhancedSystemMessage;
      }

      setConversation((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "",
          thought: undefined,
          showThought: false,
          context: retrievedContext,
          showContext: false,
          retrievedDocs: retrievedDocs,
          queryTime: ragTiming?.queryTime,
          cacheHits: ragTiming?.cacheHits,
          totalChunks: ragTiming?.totalChunks,
        },
      ]);

      // **PERFETTO: Enhanced inference with detailed tracing**
      let currentAssistantMessage = "";
      let currentThought = "";
      let inThinkBlock = false;
      let firstTokenTime: number | null = null;
      let tokenCount = 0;
      let prefillComplete = false;
      const generationStartTime = Date.now();

      interface CompletionData {
        token: string;
      }

      interface CompletionResult {
        timings: {
          prompt_n: number;
          prompt_ms: number;
          prompt_per_token_ms: number;
          prompt_per_second: number;
          predicted_n: number;
          predicted_ms: number;
          predicted_per_token_ms: number;
          predicted_per_second: number;
        };
      }

      // **PERFETTO: Start prefill phase tracing**
      const inputTokenCount = chat.reduce((sum, msg) => sum + (msg.content?.length || 0) / 4, 0);
      PerfettoLLMTracer.tracePrefillStart(Math.round(inputTokenCount));

      const result: CompletionResult = await context.completion(
        {
          messages: chat,
          n_predict: 10000,
          stop: stopWords,
        },
        async (data: CompletionData) => {
          const token = data.token;
          tokenCount++;

          // **PERFETTO: Detect prefill completion (first token)**
          if (firstTokenTime === null) {
            firstTokenTime = Date.now();
            
            // **PERFETTO: End prefill phase, start decode phase**
            PerfettoLLMTracer.tracePrefillEnd();
            PerfettoLLMTracer.traceDecodeStart();
            prefillComplete = true;
          }

          // **PERFETTO: Enhanced academic token tracing (every token)**
          PerfettoLLMTracer.traceTokenGenerated(token, tokenCount);

          currentAssistantMessage += token;

          if (token.includes("<think>")) {
            inThinkBlock = true;
            currentThought = token.replace("<think>", "");
          } else if (token.includes("</think>")) {
            inThinkBlock = false;
            const finalThought = currentThought.replace("</think>", "").trim();

            setConversation((prev) => {
              const lastIndex = prev.length - 1;
              const updated = [...prev];
              updated[lastIndex] = {
                ...updated[lastIndex],
                content: updated[lastIndex].content.replace(
                  `<think>${finalThought}</think>`,
                  ""
                ),
                thought: finalThought,
              };
              return updated;
            });

            currentThought = "";
          } else if (inThinkBlock) {
            currentThought += token;
          }

          const visibleContent = currentAssistantMessage
            .replace(/<think>.*?<\/think>/g, "")
            .trim();

          setConversation((prev) => {
            const lastIndex = prev.length - 1;
            const updated = [...prev];
            updated[lastIndex].content = visibleContent;
            return updated;
          });

          if (autoScrollEnabled && scrollViewRef.current) {
            requestAnimationFrame(() => {
              scrollViewRef.current?.scrollToEnd({ animated: false });
            });
          }
        }
      );

      // **PERFETTO: End decode phase**
      if (prefillComplete) {
        PerfettoLLMTracer.traceDecodeEnd();
      }

      // **PERFETTO: End overall inference**
      PerfettoLLMTracer.traceInferenceEnd();

      // Calculate performance metrics
      const totalTime = Date.now() - generationStartTime;
      const ttft = firstTokenTime ? (firstTokenTime - generationStartTime) / 1000 : 0;
      const actualTokensPerSecond = tokenCount > 0 ? tokenCount / (totalTime / 1000) : 0;

      const timings = result.timings;
      const prefillMetrics = timings ? {
        tokensPerSecond: timings.prompt_per_second || 0,
        duration: timings.prompt_ms || 0,
        tokenCount: timings.prompt_n || 0,
      } : undefined;
      
      const decodeMetrics = timings ? {
        tokensPerSecond: timings.predicted_per_second || 0,
        duration: timings.predicted_ms || 0,
        tokenCount: timings.predicted_n || 0,
      } : undefined;

      // **PERFETTO: Enhanced performance logging with trace correlation**
      console.log('🔍 Enhanced Inference Performance (Perfetto Traced):', {
        tokensPerSecond: actualTokensPerSecond,
        ttft: ttft,
        totalTime: totalTime,
        totalTokens: tokenCount,
        prefill: {
          duration: `${timings?.prompt_ms || 0}ms`,
          tokensPerSecond: timings?.prompt_per_second || 0,
          tokenCount: timings?.prompt_n || 0
        },
        decode: {
          duration: `${timings?.predicted_ms || 0}ms`,
          tokensPerSecond: timings?.predicted_per_second || 0,
          tokenCount: timings?.predicted_n || 0
        },
        perfettoTraceActive: PerfettoLLMTracer.isTracing()
      });

      setTokensPerSecond((prev) => [
        ...prev,
        {
          tokensPerSecond: parseFloat(actualTokensPerSecond.toFixed(2)),
          ttft: parseFloat(ttft.toFixed(2)),
          ragTime: ragTiming ? parseFloat((ragTiming.queryTime / 1000).toFixed(2)) : 0,
          totalTokens: tokenCount,
          prefillMetrics,
          decodeMetrics
        }
      ]);

      setRagStats(RAGService.getStats());

    } catch (error) {
      // **PERFETTO: Trace inference error**
      PerfettoLLMTracer.traceInferenceEnd();
      
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      Alert.alert("Error During Inference", errorMessage);
    } finally {
      setIsLoading(false);
      setIsGenerating(false);
    }
  };

  const stopGeneration = async () => {
    try {
      await context.stopCompletion();
      setIsGenerating(false);
      setIsLoading(false);

      setConversation((prev) => {
        const lastMessage = prev[prev.length - 1];
        if (lastMessage.role === "assistant") {
          return [
            ...prev.slice(0, -1),
            {
              ...lastMessage,
              content: lastMessage.content + "\n\n*Generation stopped by user*",
            },
          ];
        }
        return prev;
      });
    } catch (error) {
      console.error("Error stopping completion:", error);
    }
  };

  const handleScroll = (event: any) => {
    const currentPosition = event.nativeEvent.contentOffset.y;
    const contentHeight = event.nativeEvent.contentSize.height;
    const scrollViewHeight = event.nativeEvent.layoutMeasurement.height;

    scrollPositionRef.current = currentPosition;
    contentHeightRef.current = contentHeight;

    const distanceFromBottom = contentHeight - scrollViewHeight - currentPosition;
    setAutoScrollEnabled(distanceFromBottom < 100);
  };

  const runDiagnostics = async () => {
    try {
      const diagnostics = await RAGService.runDiagnostics();
      
      const failedTests = Object.values(diagnostics.results).filter(r => 
        typeof r === 'string' && r.includes('FAILED')
      ).length;
      const totalTests = Object.keys(diagnostics.results).length;
      
      Alert.alert(
        "RAG Diagnostics",
        `${totalTests - failedTests}/${totalTests} tests passed\n\nCheck console for detailed results.`,
        [{ text: "OK" }]
      );
    } catch (error) {
      Alert.alert("Diagnostics Error", (error as Error).message);
    }
  };

  const clearCaches = () => {
    RAGService.clearCaches();
    setRagStats(RAGService.getStats());
    Alert.alert("Cache Cleared", "All RAG caches have been cleared.");
  };

  const handleDocCountChange = (count: number | null) => {
    setCustomDocCount(count);
    if (count === null) {
      console.log(`📊 Document count reset to auto mode`);
    } else {
      console.log(`📊 Custom document count set to: ${count}`);
    }
  };

  const clearChat = () => {
    setConversation(INITIAL_CONVERSATION);
    setTokensPerSecond([]);
    console.log('🧹 Chat cleared');
  };

  const testTerm = async (term: string) => {
    try {
      const result = await RAGService.testTermEmbedding(term);
      console.log(`🔍 Term test result for "${term}":`, result);
      Alert.alert(
        "Term Test Results",
        `Platform: ${result.platform}\nTokenizer: ${result.tokenizerType}\nSearch Results: ${result.searchResultCount} docs\nEmbedding Dims: ${result.embeddingDimensions}`,
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error('❌ Term test failed:', error);
      Alert.alert("Test Failed", (error as Error).message);
    }
  };

  const handleDocumentAdded = () => {
    setRagStats(RAGService.getStats());
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scrollView}
          ref={scrollViewRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <Text style={styles.title}>{`SmartVA: 🔪\nEverything on Edge`}</Text>

          {/* Model Selection Page */}
          {currentPage === "modelSelection" && !isDownloading && (
            <ModelSelectionPage
              selectedModelFormat={selectedModelFormat}
              availableGGUFs={availableGGUFs}
              downloadedModels={downloadedModels}
              selectedGGUF={selectedGGUF}
              isFetching={isFetching}
              onFormatSelection={handleFormatSelection}
              onGGUFSelection={handleGGUFSelection}
              onLoadModel={handleLoadModel}
              isExperimentRunning={isExperimentRunning}
              experimentProgress={experimentProgress}
              onStartAcademicExperiment={startAcademicExperiment}
              onCancelAcademicExperiment={cancelAcademicExperiment}
            />
          )}

          {/* Conversation Page */}
          {currentPage === "conversation" && !isDownloading && (
            <ConversationPage
              selectedGGUF={selectedGGUF}
              ragEnabled={ragEnabled}
              onToggleRAG={toggleRAG}
              ragStats={ragStats}
              customDocCount={customDocCount}
              conversation={conversation}
              tokensPerSecond={tokensPerSecond}
              onToggleContext={toggleContext}
              onToggleThought={toggleThought}
              userBubbleStyle={styles.userBubble}
              llamaBubbleStyle={styles.llamaBubble}
              onRunDiagnostics={runDiagnostics}
              onClearCaches={clearCaches}
              onDocCountChange={handleDocCountChange}
              onTestTerm={testTerm}
              showDocumentManager={showDocumentManager}
              setShowDocumentManager={setShowDocumentManager}
              onDocumentAdded={handleDocumentAdded}
            />
          )}

          {/* Download Progress */}
          {isDownloading && (
            <View style={styles.card}>
              <Text style={styles.subtitle}>Downloading: {selectedGGUF}</Text>
              <ProgressBar progress={progress} />
            </View>
          )}

          {/* RAG Loading */}
          {isLoadingRAG && (
            <View style={styles.ragLoadingCard}>
              <Text style={styles.subtitle}>Initializing RAG system...</Text>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          )}
        </ScrollView>

        {/* Bottom Input Area */}
        <View style={styles.bottomContainer}>
          {currentPage === "conversation" && (
            <>
              <View style={styles.inputContainer}>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    placeholder="Type your message..."
                    placeholderTextColor="#94A3B8"
                    value={userInput}
                    onChangeText={setUserInput}
                    multiline
                  />
                  {isGenerating ? (
                    <TouchableOpacity
                      style={styles.stopButton}
                      onPress={stopGeneration}
                    >
                      <Text style={styles.buttonText}>□ Stop</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.sendButton}
                      onPress={handleSendMessage}
                      disabled={isLoading}
                    >
                      <Text style={styles.buttonText}>
                        {isLoading ? "Sending..." : "Send"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              <View style={styles.inputContainer}>
                <View style={styles.inputRow}>
                  <TouchableOpacity
                   style={styles.backButton}
                   onPress={handleBackToModelSelection}
                  >
                   <Text style={styles.backButtonText}>
                    ← Back to Model Selection
                   </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                   style={styles.clearChatButton}
                   onPress={clearChat}
                  >
                   <Icon name="trash-o" size={20} color="#FFFFFF" />
                   <Text style={styles.clearChatButtonText}>Chat</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#1E293B",
    marginVertical: 24,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    margin: 16,
    shadowColor: "#475569",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 16,
    marginTop: 16,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#3B82F6",
  },
  llamaBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  bottomContainer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingBottom: Platform.OS === "ios" ? 20 : 10,
  },
  inputContainer: {
    padding: 16,
    backgroundColor: "#FFFFFF",
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#334155",
    minHeight: 50,
    maxHeight: 120,
  },
  sendButton: {
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
    alignSelf: "stretch",
    justifyContent: "center",
  },
  stopButton: {
    backgroundColor: "#FF3B30",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignSelf: "stretch",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  backButton: {
    backgroundColor: "#3B82F6",
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  backButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  monitorButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    justifyContent: "center",
    alignSelf: "stretch",
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  monitorButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  clearChatButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    justifyContent: "center",
    alignSelf: "stretch",
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  clearChatButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  ragLoadingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    margin: 16,
    shadowColor: "#475569",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: "center",
  },
});

export default App;