// App.tsx - Event-driven architecture with PerformanceExperimentRunner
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

import { initLlama, LlamaContext } from "llama.rn";
import { downloadModel } from "./src/api/model";
import ProgressBar from "./src/components/ProgressBar";
import RNFS from "react-native-fs";
import axios from 'axios/dist/browser/axios.cjs';
import { activateKeepAwake, deactivateKeepAwake } from '@sayem314/react-native-keep-awake';

// Import our modular components and services
import RAGService from './src/services/RAGService';
import PerfettoLLMTracer from './src/services/PerfettoLLMTracer';
import SystemMetricsCollector from './src/services/SystemMetricsCollector';
import ConversationPage from './src/components/ConversationPage';
import ModelSelectionPage from './src/components/ModelSelectionPage';
import {
  HF_TO_GGUF,
  getOptimalChunkCount,
} from './src/config/ModelConfig';
import RAGUtils from './src/utils/RAGUtils';
import PERFORMANCE_EXPERIMENT_CONFIG, {
  getTotalExperiments,
  generateExperimentId,
  validateExperimentConfig,
  getCooldownTime,
  getCollectionFrequency
} from './src/config/PerformanceExperimentConfig';

// Import new event-driven architecture services
import EventBus from './src/services/EventBus';
import PerformanceExperimentRunner from './src/services/PerformanceExperimentRunner';
import { EventTypes } from './src/types/events';
import CPUBaselineManager from './src/services/CPUBaselineManager';

// Import quality experiment runner
import QualityExperimentRunner from './src/services/QualityExperimentRunner';
import { QUALITY_EXPERIMENT_CONFIG } from './src/config/QualityExperimentConfig';

// Expose EventBus globally so native code can access it
(global as any).EventBus = EventBus;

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
  const [isInitializingBaseline, setIsInitializingBaseline] = useState<boolean>(false);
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

  // Quality experiment state
  const [isRunningQualityExperiments, setIsRunningQualityExperiments] = useState<boolean>(false);

  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollPositionRef = useRef(0);
  const contentHeightRef = useRef(0);

  // RAG stats update callback
  const updateRagStats = () => {
    setRagStats(RAGService.getStats());
  };

  // Poll for JSI ready flag from native code (Android only - iOS doesn't have Perfetto)
  useEffect(() => {
    // iOS: Skip Perfetto initialization and proceed directly to RAG
    if (Platform.OS === 'ios') {
      console.log('🍎 iOS detected: Skipping Perfetto initialization, proceeding to RAG...');

      // Delay publishing PERFETTO_READY to ensure event listeners are set up first
      const timer = setTimeout(() => {
        console.log('📡 iOS: Publishing PERFETTO_READY event after listener setup...');
        EventBus.publish(EventTypes.PERFETTO_READY, {
          initialized: false,
          platform: 'ios',
          perfettoSkipped: true,
          timestamp: Date.now()
        });
      }, 100); // Small delay to let other useEffects run

      return () => clearTimeout(timer);
    }

    // Android: Continue with JSI polling and Perfetto initialization
    console.log('🚀 Android detected: Setting up JSI ready flag polling...');

    const initializePerfettoAfterJSI = async () => {
      try {
        const initialized = await PerfettoLLMTracer.initialize();
        console.log('✅ Perfetto initialized:', initialized);

        if (initialized) {
          // Publish Perfetto ready event
          EventBus.publish(EventTypes.PERFETTO_READY, {
            initialized: true,
            timestamp: Date.now(),
            status: PerfettoLLMTracer.getStatus(),
            bindingsInstalled: true
          });

          // Also publish JSI_READY event now that we know JSI is working
          EventBus.publish(EventTypes.JSI_READY, {
            timestamp: Date.now(),
            jsiBridge: true,
            turboModules: true
          });

          const finalStatus = PerfettoLLMTracer.getStatus();
          console.log('📊 Perfetto status after JSI flag detection:', finalStatus);

          // Quick verification test
          setTimeout(async () => {
            try {
              const traceStarted = await PerfettoLLMTracer.startTrace(['llm', 'test']);
              console.log('✅ Test trace started:', traceStarted);

              if (traceStarted) {
                PerfettoLLMTracer.traceInferenceStart('test_model', 512);
                PerfettoLLMTracer.tracePrefillStart(10);
                await PerfettoLLMTracer.tracePrefillEnd();
                PerfettoLLMTracer.traceInferenceEnd();

                setTimeout(async () => {
                  const traceStopped = await PerfettoLLMTracer.stopTrace();
                  console.log('✅ Test trace stopped:', traceStopped);
                }, 1000);
              }
            } catch (testError) {
              console.warn('⚠️ Perfetto test failed (non-critical):', testError);
            }
          }, 500);

        } else {
          throw new Error('PerfettoLLMTracer initialization returned false');
        }

      } catch (error) {
        console.error('❌ Perfetto initialization failed after JSI flag detection:', error);

        // Publish failure event
        EventBus.publish(EventTypes.NATIVE_ERROR, {
          source: 'App_JSIFlagPolling',
          timestamp: Date.now(),
          error: (error as Error).message
        });
      }
    };

    // Poll for the __JSI_READY__ flag set by native code
    let pollInterval: NodeJS.Timeout;
    let pollCount = 0;
    const maxPolls = 50; // Poll for max 5 seconds (50 * 100ms)

    const pollForJSIReady = () => {
      pollCount++;

      // Check if global flag exists
      if ((globalThis as any).__JSI_READY__) {
        console.log('🎯 JSI_READY flag detected from native code after', pollCount * 100, 'ms');
        clearInterval(pollInterval);
        initializePerfettoAfterJSI();
        return;
      }

      if (pollCount >= maxPolls) {
        console.warn('⚠️ JSI_READY flag not detected after 5 seconds, timing out');
        clearInterval(pollInterval);

        // Publish timeout event
        EventBus.publish(EventTypes.NATIVE_ERROR, {
          source: 'App_JSIFlagPolling',
          timestamp: Date.now(),
          error: 'JSI_READY flag polling timeout'
        });
      }
    };

    // Start polling every 100ms
    pollInterval = setInterval(pollForJSIReady, 100);
    
    // Initial check in case flag is already set
    pollForJSIReady();
    
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, []);

  // Setup event-driven system initialization chain
  useEffect(() => {
    console.log('🚀 Setting up event-driven initialization chain...');
    
    // Reset academic tracking state using PerformanceExperimentRunner (event-driven)
    PerformanceExperimentRunner.resetAcademicTracking();
    
    const unsubscribers: (() => void)[] = [];
    
    // 1. RAG Initialization Chain: PERFETTO_READY → RAG init → RAG_READY
    const unsubscribePerfettoReady = EventBus.subscribe(EventTypes.PERFETTO_READY, async () => {
      console.log('🔧 Perfetto ready, starting RAG initialization with full tracing...');
      
      // Now that Perfetto is ready, we can trace the entire RAG initialization
      try {
        if (ragEnabled) {
          await initializeRAG();
          console.log('✅ RAG initialization completed with Perfetto tracing active');
        } else {
          console.log('⚠️ RAG disabled, skipping RAG initialization');
          // Still publish RAG_READY for chain continuation
          EventBus.publish(EventTypes.RAG_READY, {
            initialized: false,
            timestamp: Date.now(),
            ragStats: { isInitialized: false },
            documentCount: 0,
            disabled: true
          });
        }
      } catch (error) {
        console.error('❌ RAG initialization failed:', error);
        // Publish RAG failure event if needed
        EventBus.publish(EventTypes.SYSTEM_ERROR, {
          type: 'rag_initialization_failed',
          service: 'AppStartup_RAG',
          message: 'RAG initialization failed after Perfetto ready',
          error: (error as Error).message,
          timestamp: Date.now()
        });
      }
    });
    unsubscribers.push(unsubscribePerfettoReady);
    
    // 2. RAG Test Chain: RAG_READY → test → RAG_TEST_COMPLETE
    const unsubscribeRAGReady = EventBus.subscribe(EventTypes.RAG_READY, async () => {
      console.log('🧪 RAG ready, starting RAG system test...');
      try {
        await testRAGSystem();
        EventBus.publish(EventTypes.RAG_TEST_COMPLETE, {
          testResults: 'success',
          timestamp: Date.now(),
          documentsRetrieved: 3,
          queryTime: Date.now()
        });
      } catch (error) {
        console.error('❌ RAG test failed:', error);
        EventBus.publish(EventTypes.RAG_TEST_FAILED, {
          error: (error as Error).message,
          timestamp: Date.now(),
          testQuery: 'test query'
        });
      }
    });
    unsubscribers.push(unsubscribeRAGReady);
    
    // 3. CPU Baseline Chain: RAG_TEST_COMPLETE → CPU baselines → CPU_BASELINE_READY (Android only)
    const unsubscribeRAGTestComplete = EventBus.subscribe(EventTypes.RAG_TEST_COMPLETE, async () => {
      // iOS: Skip CPU baseline (requires Perfetto native interface)
      if (Platform.OS === 'ios') {
        console.log('🍎 iOS: Skipping CPU baseline initialization (Android-only feature)');
        // Publish mock CPU_BASELINE_READY to continue initialization chain
        EventBus.publish(EventTypes.CPU_BASELINE_READY, {
          baselines: false,
          platform: 'ios',
          skipped: true,
          timestamp: Date.now()
        });
        return;
      }

      // Android: Continue with CPU baseline initialization
      console.log('🔥 RAG test complete, initializing CPU baselines...');
      setIsInitializingBaseline(true);

      try {
        const baselineSuccess = await CPUBaselineManager.initialize();

        if (baselineSuccess) {
          console.log('✅ CPU baselines established successfully');
          console.log('📊 CPU baseline summary:', CPUBaselineManager.getBaselineValues());

          EventBus.publish(EventTypes.CPU_BASELINE_READY, {
            baselines: true,
            timestamp: Date.now(),
            baselineValues: CPUBaselineManager.getBaselineValues(),
            dvfsEnabled: true
          });
        } else {
          throw new Error('CPU baseline establishment failed');
        }
      } catch (baselineError) {
        console.error('❌ Error during CPU baseline initialization:', baselineError);
        EventBus.publish(EventTypes.CPU_BASELINE_FAILED, {
          error: (baselineError as Error).message,
          timestamp: Date.now(),
          reason: 'Initialization failed'
        });
      } finally {
        setIsInitializingBaseline(false);
      }
    });
    unsubscribers.push(unsubscribeRAGTestComplete);
    
    // 4. System Collector Chain: CPU_BASELINE_READY → SystemCollector → SYSTEM_COLLECTOR_READY (Android only)
    const unsubscribeCPUBaselineReady = EventBus.subscribe(EventTypes.CPU_BASELINE_READY, async () => {
      // iOS: Skip SystemMetricsCollector (requires Perfetto native interface)
      if (Platform.OS === 'ios') {
        console.log('🍎 iOS: Skipping SystemMetricsCollector initialization (Android-only feature)');
        // Publish mock SYSTEM_COLLECTOR_READY to continue initialization chain
        EventBus.publish(EventTypes.SYSTEM_COLLECTOR_READY, {
          initialized: false,
          platform: 'ios',
          skipped: true,
          timestamp: Date.now()
        });
        return;
      }

      // Android: Continue with SystemMetricsCollector initialization
      console.log('🔧 CPU baselines ready, initializing SystemMetricsCollector...');

      try {
        const metricsSuccess = await SystemMetricsCollector.initialize(PerfettoLLMTracer.nativeInterface);

        if (metricsSuccess) {
          console.log('✅ SystemMetricsCollector initialized with stable baselines');

          EventBus.publish(EventTypes.SYSTEM_COLLECTOR_READY, {
            initialized: true,
            timestamp: Date.now(),
            nativeInterface: !!PerfettoLLMTracer.nativeInterface,
            baselineAvailable: true
          });
        } else {
          throw new Error('SystemMetricsCollector initialization failed');
        }
      } catch (error) {
        console.error('❌ SystemMetricsCollector initialization failed:', error);
        // Continue anyway, publish ready but with warning
        EventBus.publish(EventTypes.SYSTEM_COLLECTOR_READY, {
          initialized: false,
          timestamp: Date.now(),
          nativeInterface: !!PerfettoLLMTracer.nativeInterface,
          baselineAvailable: true
        });
      }
    });
    unsubscribers.push(unsubscribeCPUBaselineReady);
    
    // 5. Final System Ready: SYSTEM_COLLECTOR_READY → SYSTEM_FULLY_READY
    const unsubscribeSystemCollectorReady = EventBus.subscribe(EventTypes.SYSTEM_COLLECTOR_READY, async () => {
      console.log('🎯 All systems initialized, publishing SYSTEM_FULLY_READY...');
      
      EventBus.publish(EventTypes.SYSTEM_FULLY_READY, {
        allSystemsOnline: true,
        timestamp: Date.now(),
        systemSummary: {
          perfettoReady: PerfettoLLMTracer.getStatus().nativeInterface?.isInitialized || false,
          ragReady: RAGService.getStats().isInitialized,
          cpuBaselinesReady: true,
          systemCollectorReady: true
        }
      });
      
      // Also publish legacy SYSTEM_INITIALIZED for compatibility
      EventBus.publish(EventTypes.SYSTEM_INITIALIZED, {
        service: 'AppStartup_EventDriven',
        cpuBaselinesEstablished: true,
        ragInitialized: true,
        metricsCollectorReady: true,
        timestamp: Date.now()
      });
    });
    unsubscribers.push(unsubscribeSystemCollectorReady);
    
    // Setup academic session event listeners
    const unsubscribeSessionStarted = EventBus.subscribe(EventTypes.SESSION_STARTED, (data: any) => {
      console.log('🎓 Academic session started:', data.sessionId);
    });
    unsubscribers.push(unsubscribeSessionStarted);
    
    const unsubscribeSessionExported = EventBus.subscribe(EventTypes.SESSION_EXPORTED, (data: any) => {
      console.log('📊 Academic session exported:', data.exportPath);
    });
    unsubscribers.push(unsubscribeSessionExported);
    
    // Start basic app initialization (models check only - RAG waits for Perfetto)
    checkDownloadedModels();
    
    return () => {
      // Cleanup all event listeners
      unsubscribers.forEach(unsubscribe => unsubscribe());
      
      if (context) {
        context.release();
      }
      RAGService.clearCaches();
      EventBus.destroy();
    };
  }, []);

  // Check downloaded models when page changes
  useEffect(() => {
    if (currentPage === "modelSelection") {
      checkDownloadedModels();
    }
  }, [currentPage]);

  const initializeApp = async () => {
    await checkDownloadedModels();
    // Note: RAG initialization now waits for PERFETTO_READY event
    // This prevents JSI conflicts and enables full tracing during RAG init
  };

  const initializeRAG = async () => {
    setIsLoadingRAG(true);
    try {
      console.log("🚀 Initializing RAG system...");
      const success = await RAGService.initialize();
      
      if (success) {
        console.log("✅ RAG system initialized successfully");
        setRagStats(RAGService.getStats());
        
        // Wait for RAG preloading to complete before publishing ready event
        console.log("⏳ Waiting for RAG preloading to complete...");
        await RAGService.waitForPreloadingComplete();
        console.log("✅ RAG preloading complete");
        
        // Publish RAG ready event
        EventBus.publish(EventTypes.RAG_READY, {
          initialized: true,
          timestamp: Date.now(),
          ragStats: RAGService.getStats(),
          documentCount: RAGService.getStats().totalDocuments
        });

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
      // Publish memory event to EventBus for academic correlation
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'CLEANUP_START',
        timestamp: Date.now()
      });

      // 1. Release all Llama contexts
      if (context) {
        console.log("🦙 Releasing Llama context...");
        EventBus.publish(EventTypes.MEMORY_EVENT, {
          eventType: 'LLAMA_RELEASE_START',
          timestamp: Date.now()
        });
        await context.release();
        setContext(null);
        setConversation(INITIAL_CONVERSATION);
        EventBus.publish(EventTypes.MEMORY_EVENT, {
          eventType: 'LLAMA_RELEASE_COMPLETE',
          timestamp: Date.now()
        });
      }

      // 2. Don't clear RAG caches as requested - keep ONNX model loaded
      console.log("🧠 Keeping RAG/ONNX models loaded as requested");

      // 3. Force garbage collection if available
      if (global.gc) {
        console.log("🗑️ Running garbage collection...");
        global.gc();
        console.log("✅ Garbage collection completed");
      }

      // 4. Small delay to allow cleanup to complete
      await new Promise(resolve => setTimeout(resolve, 1000));

      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'CLEANUP_COMPLETE',
        timestamp: Date.now()
      });
      console.log("✅ Memory cleanup completed");
    } catch (error) {
      console.warn("⚠️ Error during memory cleanup:", error);
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'CLEANUP_ERROR',
        timestamp: Date.now(),
        additionalData: { error: (error as Error).message }
      });
    }
  };

  // Modified loadModel function - returns context directly
  const loadModel = async (modelName: string, silentMode: boolean = false) => {
    try {
      const destPath = `${RNFS.DocumentDirectoryPath}/${modelName}`;

      // Record memory before any operations
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'MODEL_LOAD_START',
        modelName,
        timestamp: Date.now()
      });

      // Aggressive memory cleanup before loading new model
      console.log('🧹 Starting memory cleanup before model load...');
      await forceMemoryCleanup();

      console.log(`🦙 Loading model: ${modelName}`);
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'MODEL_INIT_START',
        modelName,
        timestamp: Date.now()
      });

      const llamaContext = await initLlama({
        model: destPath,
        use_mlock: true,
        n_ctx: 4096,  // Increased from 2048 to support experiments up to ~3500 tokens
        n_gpu_layers: 1,
      });

      // Set state AND return context
      setContext(llamaContext);

      // Record successful load
      EventBus.publish(EventTypes.MODEL_LOADED, {
        modelName,
        timestamp: Date.now()
      });
      
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'MODEL_LOAD_SUCCESS',
        modelName,
        timestamp: Date.now()
      });
      
      console.log(`🦙 Model loaded successfully: ${modelName}`);

      // Only show popup in normal usage, not during academic experiments
      if (!silentMode) {
        Alert.alert("Model Loaded", `${modelName} loaded successfully.`);
      }
      
      // Return the actual context object
      return { success: true, context: llamaContext };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: 'MODEL_LOAD_ERROR',
        modelName,
        timestamp: Date.now(),
        additionalData: { error: errorMessage }
      });
      
      EventBus.publish(EventTypes.MODEL_ERROR, {
        modelName,
        timestamp: Date.now(),
        error: errorMessage
      });
      
      // Only show popup in normal usage, not during academic experiments
      if (!silentMode) {
        Alert.alert("Error Loading Model", errorMessage);
      } else {
        console.error(`❌ Silent model load failed: ${modelName} - ${errorMessage}`);
      }
      return { success: false, context: null, error: errorMessage };
    }
  };

  const handleBackToModelSelection = async () => {
    console.log("🔙 Releasing model and navigating back");

    try {
      const modelName = selectedGGUF || 'unknown_model';

      // Record memory before release
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: "MODEL_UNLOAD_START",
        modelName,
        timestamp: Date.now()
      });

      // 1. Release model with proper async handling (same as academic experiments)
      if (context) {
        console.log("🦙 Releasing context directly...");
        await context.release();
        setContext(null);
      } else {
        console.log("⚠️ No context to release");
      }

      // Record memory after release
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: "MODEL_UNLOAD_SUCCESS",
        modelName,
        timestamp: Date.now()
      });
      
      EventBus.publish(EventTypes.MODEL_UNLOADED, {
        modelName,
        timestamp: Date.now()
      });
      
      console.log("✅ Model unloaded successfully:", modelName);

    } catch (err) {
      console.error("❌ Error during model release:", err);
      const errorMessage = err instanceof Error ? err.message : String(err);
      EventBus.publish(EventTypes.MEMORY_EVENT, {
        eventType: "MODEL_UNLOAD_ERROR",
        modelName: selectedGGUF || 'unknown_model',
        timestamp: Date.now(),
        additionalData: { error: errorMessage }
      });
      
      EventBus.publish(EventTypes.MODEL_ERROR, {
        modelName: selectedGGUF || 'unknown_model',
        timestamp: Date.now(),
        error: errorMessage
      });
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

  // Phase 2: App.tsx cleanup functions for experiment runner fix
  
  /**
   * Light cleanup between experiments to reset only inference state
   * Preserves academic session, continuous monitoring, and tracing for sequential experiments
   */
  const experimentCleanup = async () => {
    console.log('🧹 Starting experiment cleanup - reset only PerfettoLLMTracer inference state');
    
    try {
      // Import only PerfettoLLMTracer 
      const { default: PerfettoLLMTracer } = await import('./src/services/PerfettoLLMTracer.js');
      
      // SURGICAL FIX: Reset only PerfettoLLMTracer inference tracking state
      // This clears currentInference/tokenCount so next experiment can start fresh
      // But preserves: academic session, continuous monitoring, event listeners, traces
      
      console.log('🔄 Resetting PerfettoLLMTracer inference state...');
      
      // Manual reset of just the inference tracking state
      PerfettoLLMTracer.currentInference = null;
      PerfettoLLMTracer.tokenCount = 0;
      PerfettoLLMTracer.phaseMetrics = {
        prefill: { tokens: 0, startTime: null, endTime: null },
        decode: { tokens: 0, startTime: null, endTime: null }
      };
      
      console.log('✅ Experiment cleanup completed - inference state reset, all monitoring preserved');
      
    } catch (error) {
      const errorMessage = `Experiment cleanup failed: ${error instanceof Error ? error.message : String(error)}`;
      console.error('❌', errorMessage);
      throw new Error(errorMessage);
    }
  };

  /**
   * Load model with experiment-specific validation using global context management
   * Returns loaded context and verifies successful load (fast-fail strategy)
   */
  const loadModelForExperiment = async (modelFile: string) => {
    console.log(`🦙 Loading model for experiment: ${modelFile}`);
    
    try {
      // Use existing loadModel function but return local context directly
      const loadResult = await loadModel(modelFile, true); // silent mode = true
      
      if (!loadResult.success || !loadResult.context) {
        throw new Error(`Model load failed: ${modelFile} - ${loadResult.error || 'Context is null'}`);
      }
      
      console.log(`✅ Model ${modelFile} loaded successfully for experiment`);
      
      // Always return the local context directly - no global state dependency
      return {
        success: true,
        context: loadResult.context, // Return the actual loaded context
        modelFile
      };
      
    } catch (error) {
      const errorMessage = `Experiment model load failed: ${error instanceof Error ? error.message : String(error)}`;
      console.error('❌', errorMessage);
      throw new Error(errorMessage);
    }
  };

  /**
   * Run single experiment inference using local context consistently
   * Uses direct service calls with no global state dependency
   * Returns immediately when inference completes or throws on failure
   */
  const runExperimentInference = async (
    localContext: LlamaContext,
    preparedData: { messages: any[], actualPrefillTokens: number, totalChars: number },
    experimentId: string,
    model: string,
    contextConfig: { tokens: number, freqCollection: number, label: string }
  ) => {
    console.log(`💭 Running inference for ${experimentId}...`);

    try {
      // Use pre-computed messages and token count
      const testMessages = preparedData.messages;
      const actualPrefillTokens = preparedData.actualPrefillTokens;

      // Start comprehensive academic tracing
      PerfettoLLMTracer.traceInferenceStart(model, contextConfig.tokens, experimentId, testMessages);

      // Use pre-computed token count (no need to tokenize again!)
      console.log(`📊 Prefill: ${actualPrefillTokens} tokens from ${preparedData.totalChars} chars (target: ${contextConfig.tokens})`);

      // Use model-specific collection frequency (falls back to context default if not specified)
      const collectionFreq = getCollectionFrequency(contextConfig, model);
      PerfettoLLMTracer.tracePrefillStart(actualPrefillTokens, collectionFreq);

      const inferenceStartTime = Date.now();
      let firstToken = true;
      let currentAssistantMessage = "";

      // Run inference with token-level streaming for academic research
      const inference = await localContext.completion({
        messages: testMessages,
        n_predict: PERFORMANCE_EXPERIMENT_CONFIG.maxTokensPerInference,
        temperature: 0.1
      }, async (tokenData: any) => {
        // On first token, end prefill and start decode phase
        if (firstToken) {
          await PerfettoLLMTracer.tracePrefillEnd();
          PerfettoLLMTracer.traceDecodeStart();
          firstToken = false;
        }
        
        // Token callback for real-time tracing during decode phase
        await PerfettoLLMTracer.traceTokenGenerated(tokenData.token || '', -1);
        currentAssistantMessage += tokenData.token;
      });
      
      // End decode phase after completion
      await PerfettoLLMTracer.traceDecodeEnd();
      
      const inferenceEndTime = Date.now();
      const inferenceDuration = inferenceEndTime - inferenceStartTime;
      
      // End inference tracing
      PerfettoLLMTracer.traceInferenceEnd(currentAssistantMessage);
      
      // Phase 3.3: No async EventBus waiting - return results immediately
      console.log(`✅ Inference completed directly for ${experimentId}`);
      
      return {
        text: inference.text || currentAssistantMessage,
        tokens: inference.timings?.predicted_n || 0,
        timings: inference.timings || {},
        duration: inferenceDuration
      };
      
    } catch (error) {
      console.error(`❌ Inference failed for ${experimentId}:`, error);
      throw error;
    }
  };

  // Cancel academic experiment
  const cancelAcademicExperiment = () => {
    console.log('🛑 User cancelled academic experiment');
    setExperimentCancelled(true);
  };

  // Fixed: Use consistent local context only - no global context dependency
  const runSimplifiedExperiments = async (
    model: string,
    quantLevel: string,
    config: any,
    startingCount: number,
    totalExperiments: number,
    checkCancelled: () => boolean = () => false
  ): Promise<{experiments: any[], completedCount: number, exportedFiles: string[]}> => {
    const experiments: any[] = [];
    let completedCount = startingCount;
    const modelFile = `${model}-${quantLevel}`;
    const exportedFiles: string[] = []; // Track exported files for summary

    console.log(`🧪 Running simplified experiments for ${model} with ${quantLevel}`);

    // Use local context consistently - no global context dependency
    let localContext: LlamaContext;

    try {
      // Load model and get local context
      console.log(`🦙 Loading ${modelFile} for experiment...`);
      const loadResult = await loadModelForExperiment(modelFile);
      
      if (!loadResult.success) {
        throw new Error(`Model load failed: ${modelFile}`);
      }
      
      console.log(`🔍 DEBUG: About to start experiment logic for ${modelFile}`);

      // Use the returned local context consistently
      localContext = loadResult.context;
      if (!localContext) {
        throw new Error(`Local context not available after loading ${modelFile}`);
      }
      
      console.log(`✅ Model ${modelFile} loaded and ready for experiments`);

      /**
       * Pre-compute RAG and tokenize messages once per (context, query) combination
       * Returns prepared messages and actual token count for academic tracking
       */
      const prepareExperimentMessages = async (contextConfig, testQuery) => {
        const baseSystemMsg = "You are a helpful financial assistant. Provide concise responses.";
        const userQuery = testQuery.query;
        let preparedMessages = null;

        if (contextConfig.label === 'no_rag') {
          // No RAG needed - just base messages
          preparedMessages = [
            { role: "system", content: baseSystemMsg },
            { role: "user", content: userQuery }
          ];
        } else {
          console.log(`\n🔍 Pre-computing RAG for ${contextConfig.label} + "${testQuery.query.substring(0, 40)}..."`);

          try {
            // Base messages
            const baseSystemMsg = "You are a helpful financial assistant. Provide concise responses.";
            const userQuery = testQuery.query;

            // Step 1: Get candidate documents
            const candidateDocs = await RAGService.querySimilarDocuments(testQuery.query, 20, updateRagStats);
            if (!candidateDocs.documents || candidateDocs.documents.length === 0) {
              throw new Error(`RAG failed to retrieve candidate documents`);
            }

            // Step 2: Rank by relevance
            const rankedDocs = RAGUtils.rankDocumentsByRelevance(testQuery.query, candidateDocs.documents, null, true);
            console.log(`📚 ${rankedDocs.length} candidates retrieved and ranked`);

            // Step 3: Measure base overhead using model's tokenizer
            const baseMessages = [
              { role: "system", content: baseSystemMsg },
              { role: "user", content: userQuery }
            ];
            const baseFormatted = await localContext.getFormattedChat(baseMessages);
            const baseTokens = await localContext.tokenize(baseFormatted.prompt);
            const baseOverhead = baseTokens.tokens.length;
            console.log(`📊 Base overhead: ${baseOverhead} tokens`);

            // Step 4: Calculate RAG budget
            const ragTokenBudget = Math.max(100, contextConfig.tokens - baseOverhead);
            console.log(`🎯 RAG token budget: ${ragTokenBudget} tokens (target: ${contextConfig.tokens})`);

            // Step 5: Select documents using model's tokenizer
            const selectedDocs = [];
            let totalRAGTokens = 0;
            const ragSelectionStart = Date.now();

            for (const doc of rankedDocs) {
              const testContext = RAGUtils.formatRetrievedContext([...selectedDocs, doc]);
              const testSystemMessage = RAGUtils.createEnhancedSystemMessage(baseSystemMsg, testContext);
              const testMessages = [testSystemMessage, { role: "user", content: userQuery }];

              const testFormatted = await localContext.getFormattedChat(testMessages);
              const testTokens = await localContext.tokenize(testFormatted.prompt);
              const testTotalTokens = testTokens.tokens.length;
              const testRAGTokens = testTotalTokens - baseOverhead;

              if (testRAGTokens > ragTokenBudget && selectedDocs.length > 0) {
                console.log(`🛑 Stopping at ${totalRAGTokens} RAG tokens`);
                break;
              }

              selectedDocs.push(doc);
              totalRAGTokens = testRAGTokens;

              if (totalRAGTokens >= ragTokenBudget) {
                console.log(`✅ Reached RAG budget: ${totalRAGTokens} tokens with ${selectedDocs.length} chunks`);
                break;
              }
            }

            const ragSelectionTime = Date.now() - ragSelectionStart;
            console.log(`⏱️ RAG selection: ${ragSelectionTime}ms for ${selectedDocs.length} docs`);

            // Step 6: Build final messages
            const ragContext = RAGUtils.formatRetrievedContext(selectedDocs);
            const enhancedSystemMessage = RAGUtils.createEnhancedSystemMessage(baseSystemMsg, ragContext);

            preparedMessages = [
              enhancedSystemMessage,
              { role: "user", content: userQuery }
            ];

            console.log(`💾 Prepared: ${selectedDocs.length} docs, ${totalRAGTokens} RAG tokens, ${ragContext.length} chars`);

          } catch (ragError) {
            console.error(`❌ RAG pre-computation failed:`, ragError);
            throw new Error(`RAG pre-computation failed: ${ragError instanceof Error ? ragError.message : String(ragError)}`);
          }
        }

        // Tokenize final messages ONCE to get actual token count
        const finalFormatted = await localContext.getFormattedChat(preparedMessages);
        const finalTokens = await localContext.tokenize(finalFormatted.prompt);
        const actualPrefillTokens = finalTokens.tokens.length;

        const totalChars = preparedMessages.reduce((acc, msg) => acc + (msg.content?.length || 0), 0);
        console.log(`📊 Final prefill: ${actualPrefillTokens} tokens from ${totalChars} chars (target: ${contextConfig.tokens}, ratio: ${(totalChars / actualPrefillTokens).toFixed(2)} chars/token)\n`);

        return {
          messages: preparedMessages,
          actualPrefillTokens,
          totalChars
        };
      };

      // Generate session timestamp for consistent file naming across all RAG configs
      const sessionTimestamp = Date.now();

      // Test all contexts, queries, and repetitions as specified in config
      for (const contextConfig of config.contextLengths) {
        for (const testQuery of config.testQueries) {
          // ========== PRE-COMPUTE RAG AND TOKEN COUNT ONCE ==========
          let preparedData = null;

          try {
            preparedData = await prepareExperimentMessages(contextConfig, testQuery);
          } catch (prepError) {
            console.error(`❌ Message preparation failed:`, prepError);
            throw new Error(`Message preparation failed: ${prepError instanceof Error ? prepError.message : String(prepError)}`);
          }

          // ========== RUN REPETITIONS WITH PREPARED DATA ==========
          for (let rep = 1; rep <= config.repetitionsPerConfig; rep++) {
            // Check if experiment was cancelled before each experiment
            if (checkCancelled()) {
              console.log('🛑 Inner experiment cancelled');
              throw new Error('Experiment cancelled by user');
            }

            const experimentId = generateExperimentId(model, quantLevel, contextConfig, testQuery.id, rep);
            completedCount++;

            // Update progress synchronously
            setExperimentProgress({
              current: completedCount,
              total: totalExperiments,
              percentage: (completedCount / totalExperiments) * 100,
              currentModel: model,
              currentConfig: `${quantLevel} | ${contextConfig.label}`,
              currentQuery: testQuery.query.substring(0, 30) + "...",
            });

            console.log(`🔬 Experiment ${completedCount}/${totalExperiments}: ${experimentId}`);
            console.log(`📏 Testing context: ${contextConfig.label} (${contextConfig.tokens} tokens, ${contextConfig.ragChunks} RAG chunks)`);

            try {
              // ========== ENSURE COLD START FOR EVERY REPETITION ==========
              // For ALL reps (including rep 1), clear KV-cache and apply cooldown before inference
              // This is necessary because the context was used during RAG preparation (tokenization)
              // and needs to be reset to ensure consistent cold-start measurements

              console.log(`🧹 Preparing cold start for rep ${rep}/${config.repetitionsPerConfig}...`);

              // Release and reload context to clear any state from RAG preparation
              await localContext.release();
              console.log('✓ Context released - cleared state from RAG tokenization');

              const reloadResult = await loadModelForExperiment(modelFile);
              if (!reloadResult.success || !reloadResult.context) {
                throw new Error(`Failed to reload model for rep ${rep}: ${reloadResult.error}`);
              }

              localContext = reloadResult.context;
              console.log('✓ Model reloaded - fresh context ready');

              // Apply thermal recovery cooldown for ALL reps (model-specific)
              const cooldownTime = getCooldownTime(contextConfig, model);
              if (cooldownTime > 0) {
                const cooldownSeconds = Math.round(cooldownTime / 1000);
                console.log(`⏱️ Cooling down for ${cooldownSeconds}s (${model} / ${contextConfig.label})...`);
                await new Promise(resolve => setTimeout(resolve, cooldownTime));
                console.log(`✓ Cooldown complete - system at baseline`);
              }

              // Run experiment inference with prepared data
              const experimentResult = await runExperimentInference(
                localContext,
                preparedData,
                experimentId,
                model,
                contextConfig
              );
              
              experiments.push({
                experimentId,
                model,
                quantLevel,
                contextConfig,
                query: testQuery,
                repetition: rep,
                timestamp: Date.now(),
                success: true,
                result: experimentResult
              });

              console.log(`✅ Experiment completed: ${experimentId}`);

            } catch (error) {
              // Record failed experiment - fast fail, no graceful handling
              const experimentResult = {
                experimentId,
                model,
                quantLevel,
                contextConfig,
                query: testQuery,
                repetition: rep,
                timestamp: Date.now(),
                success: false,
                error: error instanceof Error ? error.message : String(error)
              };
              experiments.push(experimentResult);
              console.error(`❌ Experiment failed: ${experimentId} - ${error}`);
              throw error; // Fast fail - stop all experiments for this model
            }
          }
        }

        // MEMORY OPTIMIZATION: Export and clear after each RAG configuration to prevent heap exhaustion
        console.log(`\n📊 Exporting results for ${modelFile} - ${contextConfig.label} (${config.testQueries.length * config.repetitionsPerConfig} inferences)...`);
        try {
          // CRITICAL: Clear EventBus history BEFORE export to reduce peak memory during JSON stringification
          // EventBus METRICS_COLLECTED events accumulate to ~10-15 MB and aren't needed for export
          console.log(`🧹 Pre-export: Clearing EventBus history to reduce stringification memory...`);
          EventBus.clearHistory(EventTypes.INFERENCE_STARTED);
          EventBus.clearHistory(EventTypes.INFERENCE_COMPLETED);
          EventBus.clearHistory(EventTypes.PREFILL_COMPLETED);
          EventBus.clearHistory(EventTypes.DECODE_COMPLETED);
          EventBus.clearHistory(EventTypes.TOKEN_GENERATED);
          EventBus.clearHistory(EventTypes.METRICS_COLLECTED); // This is the big one!
          console.log(`✓ EventBus history cleared`);

          // Use consistent timestamp for all files from this experiment run
          // keepSessionActive: true prevents session from stopping (needed for incremental exports)
          const contextExportResult = await PerformanceExperimentRunner.exportAcademicSession(
            `${model}_${quantLevel}_${contextConfig.label}_${sessionTimestamp}`,
            true // keepSessionActive: true for incremental exports
          );
          exportedFiles.push(contextExportResult?.filename || 'unknown');
          console.log(`✅ Exported ${contextConfig.label}: ${contextExportResult?.filename || 'N/A'}`);

          // Clear session data after successful export to free memory for next RAG config
          console.log(`🧹 Post-export: Clearing session data to free memory...`);
          await PerformanceExperimentRunner.clearSessionData();
          console.log(`✓ Memory cleared`);

          // Brief cooldown after export to allow CPU/disk to return to baseline
          // This is shorter than inference cooldown since export is less intensive
          const exportCooldown = 5000; // 5 seconds
          console.log(`⏱️ Post-export cooldown: ${exportCooldown/1000}s...`);
          await new Promise(resolve => setTimeout(resolve, exportCooldown));
          console.log(`✓ Ready for next RAG configuration\n`);
        } catch (exportError) {
          console.error(`❌ Export failed for ${contextConfig.label}:`, exportError);
          throw new Error(`Export failed: ${exportError instanceof Error ? exportError.message : String(exportError)}`);
        }
      }

    } finally {
      // Phase 3.2: Use experimentCleanup for proper service reset
      console.log(`🧹 Cleaning up after experiments for ${modelFile}...`);
      try {
        //await experimentCleanup();
        //console.log(`✅ Experiment cleanup completed for ${modelFile}`);
      } catch (cleanupError) {
        console.error(`❌ Experiment cleanup failed for ${modelFile}:`, cleanupError);
        // Continue anyway - let next experiment attempt with dirty state to fail fast
      }
    }

    return {
      experiments,
      completedCount,
      exportedFiles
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
    setExperimentCancelled(false); // Reset cancel flag

    // Keep device awake during experiments
    // This ensures consistent screen-on state for all experiments
    // Screen power is a controlled variable that can be statistically modeled
    activateKeepAwake();

    try {

      // Start academic session using PerformanceExperimentRunner (event-driven architecture)
      console.log('🔬 Starting academic performance session...');
      await PerformanceExperimentRunner.startAcademicSession(
        `academic_experiment_${Date.now()}`,
        'experiment'
      );

      const config = PERFORMANCE_EXPERIMENT_CONFIG;
      const results: any[] = [];
      const allExportedFiles: string[] = [];
      let completedExperiments = 0;
      const totalExperiments = getTotalExperiments();
      console.log(`📊 Full RAG experiment plan: ${config.models.length} models × ${config.quantizationLevels.length} quantizations × ${config.contextLengths.length} contexts × ${config.testQueries.length} queries × ${config.repetitionsPerConfig} repetitions = ${totalExperiments} tests`);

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
            const skippedCount = config.contextLengths.length * config.testQueries.length * config.repetitionsPerConfig;
            completedExperiments += skippedCount;
            console.warn(`⚠️ Skipping ${skippedCount} experiments for unavailable model ${modelFile}`);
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
              () => experimentCancelled // Pass cancellation check function
            );
            
            results.push(...modelResults.experiments);
            completedExperiments = modelResults.completedCount;
            allExportedFiles.push(...(modelResults.exportedFiles || []));

          } catch (modelError) {
            console.error(`❌ Failed to test model ${modelFile}:`, modelError);
            // Skip all experiments for this model/quantization combination
            const skippedCount = config.contextLengths.length * config.testQueries.length * config.repetitionsPerConfig;
            completedExperiments += skippedCount;
            console.error(`❌ Skipping ${skippedCount} experiments due to model failure: ${modelFile}`);
            
            // Phase 3.2: Cleanup after failure to prevent state pollution
            try {
              console.log('🧹 Cleaning up after model failure...');
              await experimentCleanup();
            } catch (cleanupError) {
              console.error('❌ Cleanup after failure also failed:', cleanupError);
              // Continue - let next experiment fail fast if state is dirty
            }
          }
        }
      }

      // Final cleanup after all experiments
      console.log('🧹 Performing final cleanup...');
      try {
        await experimentCleanup();
        console.log('✅ Final cleanup completed');
      } catch (cleanupError) {
        console.warn('⚠️ Final cleanup failed (non-critical):', cleanupError);
      }

      // Results are handled by PerformanceExperimentRunner via EventBus architecture
      setIsExperimentRunning(false);
      setExperimentProgress(null);

      // Deactivate keep awake
      deactivateKeepAwake();

      const successfulExperiments = results.filter((r: any) => r.success).length;
      const failedExperiments = results.filter((r: any) => !r.success).length;

      Alert.alert(
        '🎓 Academic Experiment Complete!',
        `Completed ${completedExperiments} experiments:\n` +
        `• Successful: ${successfulExperiments}\n` +
        `• Failed: ${failedExperiments}\n` +
        `• Models tested: ${config.models.length}\n` +
        `\n📊 Results exported to ${allExportedFiles.length} files:\n` +
        `${allExportedFiles.slice(0, 3).join('\n')}\n` +
        `${allExportedFiles.length > 3 ? `... and ${allExportedFiles.length - 3} more\n` : ''}` +
        `📁 Location: Documents folder`,
        [
          { text: 'OK', onPress: () => console.log('📋 Experiment results saved:', allExportedFiles) }
        ]
      );

      console.log('🎉 Academic experiment completed successfully');

    } catch (error) {
      console.error('❌ Academic experiment failed:', error);
      setIsExperimentRunning(false);
      setExperimentProgress(null);

      // Deactivate keep awake
      deactivateKeepAwake();

      Alert.alert(
        'Experiment Failed',
        `Error: ${error instanceof Error ? error.message : String(error)}`,
        [{ text: 'OK' }]
      );
    }
  };

  // Quality Experiments - Output quality evaluation (NO hardware metrics)
  const startQualityExperiments = async () => {
    console.log('🔬 Starting Quality Evaluation Experiments');

    // Validate not running other experiments
    if (isRunningQualityExperiments) {
      Alert.alert('Quality Experiments Running', 'Quality experiments already in progress');
      return;
    }

    if (isExperimentRunning) {
      Alert.alert('Experiments Conflict', 'Performance experiments are running. Please wait.');
      return;
    }

    const config = QUALITY_EXPERIMENT_CONFIG;

    // Calculate total experiments
    const totalExperiments =
      config.models.length *
      config.quantizationLevels.length *
      config.contextLengths.length *
      config.evaluationQueries.length *
      config.repetitionsPerConfig;

    // Confirm with user
    const summary = `Quality Experiments:
• Models: ${config.models.length}
• RAG Configs: ${config.contextLengths.length}
• Queries: ${config.evaluationQueries.length}
• Repetitions: ${config.repetitionsPerConfig}
• Total: ${totalExperiments} experiments

Estimated time: ~${Math.ceil(totalExperiments * 35 / 60)} minutes

NO hardware metrics will be collected.
Token limit: ${config.generationSettings.maxTokens} (full responses)`;

    Alert.alert(
      'Start Quality Experiments?',
      summary,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            setIsRunningQualityExperiments(true);

            try {
              // Create app context object for runner
              const appContext = {
                loadModel: loadModel,
                loadModelForExperiment: async (modelFile: string) => {
                  const result = await loadModel(modelFile, true);
                  return {
                    success: result.success,
                    context: result.context || context,
                    modelFile
                  };
                }
              };

              // Create runner and execute
              const runner = new QualityExperimentRunner(appContext);
              const result = await runner.runQualityExperiments();

              // Success
              if (result.success) {
                Alert.alert(
                  'Quality Experiments Complete! ✅',
                  `Collected ${result.responsesCollected} responses.\n\n` +
                  `File exported to Documents folder:\n` +
                  `${result.exportPath}\n\n` +
                  `Next steps:\n` +
                  `1. Transfer file to desktop\n` +
                  `2. Run: python evaluate_financial_quality.py --input <file>`,
                  [{ text: 'OK' }]
                );
              } else {
                throw new Error(result.error || 'Unknown error');
              }

            } catch (error) {
              console.error('❌ Quality experiments failed:', error);
              Alert.alert(
                'Quality Experiments Failed',
                `Error: ${error instanceof Error ? error.message : String(error)}\n\nCheck console logs for details.`,
                [{ text: 'OK' }]
              );
            } finally {
              setIsRunningQualityExperiments(false);
            }
          }
        }
      ]
    );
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
      // Enhanced RAG retrieval
      let retrievedContext = "";
      let retrievedDocs = [];
      let ragTiming = null;

      if (ragEnabled && RAGService.getStats().isInitialized) {
        try {
          console.log("🔍 Starting RAG retrieval...");

          const baseChunkCount = getOptimalChunkCount(selectedGGUF);
          const adaptiveChunkCount = customDocCount || RAGUtils.getAdaptiveChunkCount(userInput, baseChunkCount);

          const ragResults = await RAGService.querySimilarDocuments(userInput, adaptiveChunkCount, updateRagStats);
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

      // Inference with streaming
      let currentAssistantMessage = "";
      let currentThought = "";
      let inThinkBlock = false;
      let firstTokenTime: number | null = null;
      let tokenCount = 0;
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

      const result: CompletionResult = await context.completion(
        {
          messages: chat,
          n_predict: 50000,
          stop: stopWords,
        },
        async (data: CompletionData) => {
          const token = data.token;
          tokenCount++;

          // Track first token time for TTFT calculation
          if (firstTokenTime === null) {
            firstTokenTime = Date.now();
          }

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

      // Log performance metrics
      console.log('🔍 Inference Performance:', {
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
        }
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
      
      if (!diagnostics || !('tests' in diagnostics) || !diagnostics.tests) {
        throw new Error('Diagnostics failed to return test results');
      }
      
      const failedTests = Object.values(diagnostics.tests).filter(r => 
        r === null || (typeof r === 'object' && !r)
      ).length;
      const totalTests = Object.keys(diagnostics.tests).length;
      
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
    RAGService.clearCaches(() => {
      setRagStats(RAGService.getStats());
    });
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
        `Term: ${result.term}\nSuccess: ${result.success}\nSearch Results: ${result.searchResults?.length || 0} docs\nEmbedding Dims: ${result.embeddingDimensions}`,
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
          <Text style={styles.title}>{`GoLLM: 🔪\nEverything on Edge`}</Text>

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
              isExperimentRunning={isExperimentRunning || isRunningQualityExperiments}
              experimentProgress={experimentProgress}
              onStartAcademicExperiment={startAcademicExperiment}
              onCancelAcademicExperiment={cancelAcademicExperiment}
              onStartQualityExperiment={startQualityExperiments}
              isRunningQualityExperiments={isRunningQualityExperiments}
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

          {isInitializingBaseline && (
            <View style={styles.ragLoadingCard}>
              <Text style={styles.subtitle}>Establishing DVFS-based CPU baselines...</Text>
              <Text style={styles.caption}>Preparing advanced frequency monitoring for academic research accuracy</Text>
              <ActivityIndicator size="large" color="#16A34A" />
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
  caption: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 12,
    textAlign: "center",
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
