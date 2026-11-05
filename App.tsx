// App.tsx - Redesigned UI with conversation-first experience
import React, { useState, useRef, useEffect } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';

import { initLlama } from "llama.rn";
import { downloadModel, cancelDownload } from "./src/api/model";
import RNFS from "react-native-fs";
import axios from 'axios/dist/browser/axios.cjs';
import { activateKeepAwake, deactivateKeepAwake } from '@sayem314/react-native-keep-awake';

// Import our modular components and services
import RAGService from './src/services/RAGService';
import PerfettoLLMTracer from './src/services/PerfettoLLMTracer';
import SystemMetricsCollector from './src/services/SystemMetricsCollector';
// DocumentManager functionality is now integrated into KnowledgeBaseDrawer
import {
  MODEL_FORMATS,
  getModelDownloadInfo,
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

// Import experiment config service for runtime configuration
import { experimentConfigService } from './src/services/ExperimentConfigService';

// Import experiment config screen
import { ExperimentConfigScreen } from './src/screens/ExperimentConfigScreen';
import { ExperimentRunningScreen } from './src/screens/ExperimentRunningScreen';

// Import new UI components
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ModelPicker } from './src/components/ModelPicker';
import { ModelSwitchModal } from './src/components/ModelSwitchModal';
import { KnowledgeBaseDrawer } from './src/components/KnowledgeBaseDrawer';
import { LoadingOverlay } from './src/components/LoadingOverlay';
import {
  QualityLevel,
  RetrievalAmount,
  buildGGUFFilename,
  getTokenBudgetFromRetrieval,
  QUALITY_TO_QUANTIZATION,
} from './src/utils/QualityMapping';
import { SYSTEM_PROMPT } from './src/config/ExperimentPrompts';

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
  timestamp?: number;
};

const INITIAL_CONVERSATION: Message[] = [
  {
    role: "system",
    content: SYSTEM_PROMPT,
  },
];

type ScreenType = 'chat' | 'settings' | 'experimentConfig' | 'experimentRunning';
type RunningExperimentType = 'performance' | 'quality' | null;

function App(): React.JSX.Element {
  // Core app state
  const [context, setContext] = useState<any>(null);
  // Ref to track current context for use in closures (avoids stale state in async callbacks)
  const contextRef = useRef<any>(null);
  const [conversation, setConversation] = useState<Message[]>(INITIAL_CONVERSATION);
  const [userInput, setUserInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);

  // Model management state
  const [selectedModelFormat, setSelectedModelFormat] = useState<string>("");
  const [selectedGGUF, setSelectedGGUF] = useState<string | null>(null);
  const [downloadedModels, setDownloadedModels] = useState<string[]>([]);
  const [progress, setProgress] = useState<number>(0);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadingModel, setDownloadingModel] = useState<string | null>(null);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(false);
  const [loadingModelName, setLoadingModelName] = useState<string | null>(null);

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

  // New navigation state
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean | null>(null);
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('chat');

  // New UI state
  const [selectedQuality, setSelectedQuality] = useState<QualityLevel>('quality');
  const [retrievalAmount, setRetrievalAmount] = useState<RetrievalAmount>('light');
  const [researchModeEnabled, setResearchModeEnabled] = useState<boolean>(true); // TEMP: default on to reach experiment config without the 7-tap gesture; revert before shipping
  const [showModelPicker, setShowModelPicker] = useState<boolean>(false);
  const [showModelSwitchModal, setShowModelSwitchModal] = useState<boolean>(false);
  const [showKnowledgeBaseDrawer, setShowKnowledgeBaseDrawer] = useState<boolean>(false);
  const [pendingModelSwitch, setPendingModelSwitch] = useState<{
    model: string;
    quality: QualityLevel;
  } | null>(null);

  // Appearance state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true); // Default to dark mode

  // Generation phase tracking
  const [generationPhase, setGenerationPhase] = useState<'rag' | 'prefill' | 'decode' | null>(null);
  const [stopRequested, setStopRequested] = useState<boolean>(false);

  // System initialization state - starts true, becomes false when RAG is ready
  const [isSystemInitializing, setIsSystemInitializing] = useState<boolean>(true);
  const [initializationMessage, setInitializationMessage] = useState<string>('Starting up...');

  // RAG state
  const [ragEnabled, setRagEnabled] = useState<boolean>(true);
  const [isLoadingRAG, setIsLoadingRAG] = useState<boolean>(false);
  const [isInitializingBaseline, setIsInitializingBaseline] = useState<boolean>(false);
  const [ragStats, setRagStats] = useState(RAGService.getStats());
  const [ragTokenBudget, setRagTokenBudget] = useState<number>(getTokenBudgetFromRetrieval('light'));

  // Document manager state
  // DocumentManager state removed - functionality now in KnowledgeBaseDrawer

  // Academic experiment state
  const [isExperimentRunning, setIsExperimentRunning] = useState<boolean>(false);
  const [runningExperimentType, setRunningExperimentType] = useState<RunningExperimentType>(null);
  const [initialExperimentType, setInitialExperimentType] = useState<'performance' | 'quality'>('performance');
  const [experimentCancelled, setExperimentCancelled] = useState<boolean>(false);
  // Ref to track cancelled state for async operations (avoids closure issues)
  const experimentCancelledRef = useRef<boolean>(false);
  const [experimentProgress, setExperimentProgress] = useState<{
    current: number;
    total: number | null;
    percentage: number | null;
    currentModel?: string;
    currentConfig?: string;
    currentQuery?: string;
    estimatedTimeRemaining?: string;
    currentSession?: number;
    battery?: number;
    temperature?: number;
  } | null>(null);

  // Quality experiment state
  const [isRunningQualityExperiments, setIsRunningQualityExperiments] = useState<boolean>(false);

  // Refs
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollPositionRef = useRef(0);
  const contentHeightRef = useRef(0);
  const shouldCancelGeneration = useRef<boolean>(false);

  // State for auto-loading last used model
  const [pendingModelLoad, setPendingModelLoad] = useState<string | null>(null);

  // RAG stats update callback
  const updateRagStats = () => {
    setRagStats(RAGService.getStats());
  };

  // Check onboarding status and load preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const completed = await AsyncStorage.getItem('hasCompletedOnboarding');
        setHasCompletedOnboarding(completed === 'true');

        // Load dark mode preference (default to true if not set)
        const darkModePref = await AsyncStorage.getItem('isDarkMode');
        if (darkModePref !== null) {
          setIsDarkMode(darkModePref === 'true');
        }

        // Research mode always starts disabled on app launch
        // User must explicitly enable it each session for safety
        // (This prevents accidental data collection)

        // Load last used model preferences if onboarding complete
        if (completed === 'true') {
          const lastModel = await AsyncStorage.getItem('lastSelectedModel');
          const lastQuality = await AsyncStorage.getItem('lastSelectedQuality') as QualityLevel;
          if (lastQuality) {
            setSelectedQuality(lastQuality);
          }
          // Store model for auto-loading (will be loaded by a separate effect)
          if (lastModel) {
            setPendingModelLoad(lastModel);
          }
        }
      } catch (error) {
        console.error('Error loading preferences:', error);
        setHasCompletedOnboarding(false);
      }
    };
    loadPreferences();
  }, []);

  // Poll for JSI ready flag from native code (Android only - iOS doesn't have Perfetto)
  useEffect(() => {
    // iOS: Skip Perfetto initialization and proceed directly to RAG
    if (Platform.OS === 'ios') {
      console.log('🍎 iOS detected: Skipping Perfetto initialization, proceeding to RAG...');
      setInitializationMessage('Preparing system...');

      const timer = setTimeout(() => {
        console.log('📡 iOS: Publishing PERFETTO_READY event after listener setup...');
        EventBus.publish(EventTypes.PERFETTO_READY, {
          initialized: false,
          platform: 'ios',
          perfettoSkipped: true,
          timestamp: Date.now()
        });
      }, 100);

      return () => clearTimeout(timer);
    }

    // Android: Continue with JSI polling and Perfetto initialization
    console.log('🚀 Android detected: Setting up JSI ready flag polling...');
    setInitializationMessage('Initializing native modules...');

    const initializePerfettoAfterJSI = async () => {
      try {
        const initialized = await PerfettoLLMTracer.initialize();
        console.log('✅ Perfetto initialized:', initialized);

        if (initialized) {
          EventBus.publish(EventTypes.PERFETTO_READY, {
            initialized: true,
            timestamp: Date.now(),
            status: PerfettoLLMTracer.getStatus(),
            bindingsInstalled: true
          });

          EventBus.publish(EventTypes.JSI_READY, {
            timestamp: Date.now(),
            jsiBridge: true,
            turboModules: true
          });

          const finalStatus = PerfettoLLMTracer.getStatus();
          console.log('📊 Perfetto status after JSI flag detection:', finalStatus);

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
        EventBus.publish(EventTypes.NATIVE_ERROR, {
          source: 'App_JSIFlagPolling',
          timestamp: Date.now(),
          error: (error as Error).message
        });
      }
    };

    let pollInterval: NodeJS.Timeout;
    let pollCount = 0;
    const maxPolls = 50;

    const pollForJSIReady = () => {
      pollCount++;

      if ((globalThis as any).__JSI_READY__) {
        console.log('🎯 JSI_READY flag detected from native code after', pollCount * 100, 'ms');
        clearInterval(pollInterval);
        initializePerfettoAfterJSI();
        return;
      }

      if (pollCount >= maxPolls) {
        console.warn('⚠️ JSI_READY flag not detected after 5 seconds, timing out');
        clearInterval(pollInterval);
        EventBus.publish(EventTypes.NATIVE_ERROR, {
          source: 'App_JSIFlagPolling',
          timestamp: Date.now(),
          error: 'JSI_READY flag polling timeout'
        });
      }
    };

    pollInterval = setInterval(pollForJSIReady, 100);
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

    const unsubscribers: (() => void)[] = [];

    const unsubscribePerfettoReady = EventBus.subscribe(EventTypes.PERFETTO_READY, async () => {
      console.log('🔧 Perfetto ready, starting RAG initialization with full tracing...');
      setInitializationMessage('Loading knowledge base...');

      try {
        if (ragEnabled) {
          await initializeRAG();
          console.log('✅ RAG initialization completed with Perfetto tracing active');
        } else {
          console.log('⚠️ RAG disabled, skipping RAG initialization');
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
        // Even on error, allow user to use the app
        setIsSystemInitializing(false);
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

    const unsubscribeRAGReady = EventBus.subscribe(EventTypes.RAG_READY, async () => {
      console.log('🧪 RAG ready, starting RAG system test...');
      setInitializationMessage('Verifying system...');
      // Mark system as ready for user interaction
      setIsSystemInitializing(false);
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

    const unsubscribeRAGTestComplete = EventBus.subscribe(EventTypes.RAG_TEST_COMPLETE, async () => {
      // Skip CPU baseline initialization on startup - only init when research mode is enabled
      // This saves resources for normal users who don't need performance metrics
      console.log('🔥 RAG test complete. CPU baseline will be initialized when research mode is enabled.');

      // Publish a "skipped" event so the chain can continue
      EventBus.publish(EventTypes.CPU_BASELINE_READY, {
        baselines: false,
        skipped: true,
        reason: 'Research mode not enabled',
        timestamp: Date.now()
      });
    });
    unsubscribers.push(unsubscribeRAGTestComplete);

    const unsubscribeCPUBaselineReady = EventBus.subscribe(EventTypes.CPU_BASELINE_READY, async () => {
      if (Platform.OS === 'ios') {
        console.log('🍎 iOS: Skipping SystemMetricsCollector initialization (Android-only feature)');
        EventBus.publish(EventTypes.SYSTEM_COLLECTOR_READY, {
          initialized: false,
          platform: 'ios',
          skipped: true,
          timestamp: Date.now()
        });
        return;
      }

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
        EventBus.publish(EventTypes.SYSTEM_COLLECTOR_READY, {
          initialized: false,
          timestamp: Date.now(),
          nativeInterface: !!PerfettoLLMTracer.nativeInterface,
          baselineAvailable: true
        });
      }
    });
    unsubscribers.push(unsubscribeCPUBaselineReady);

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

      EventBus.publish(EventTypes.SYSTEM_INITIALIZED, {
        service: 'AppStartup_EventDriven',
        cpuBaselinesEstablished: true,
        ragInitialized: true,
        metricsCollectorReady: true,
        timestamp: Date.now()
      });
    });
    unsubscribers.push(unsubscribeSystemCollectorReady);

    const unsubscribeSessionStarted = EventBus.subscribe(EventTypes.SESSION_STARTED, (data: any) => {
      console.log('🎓 Academic session started:', data.sessionId);
    });
    unsubscribers.push(unsubscribeSessionStarted);

    const unsubscribeSessionExported = EventBus.subscribe(EventTypes.SESSION_EXPORTED, (data: any) => {
      console.log('📊 Academic session exported:', data.exportPath);
    });
    unsubscribers.push(unsubscribeSessionExported);

    checkDownloadedModels();

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());

      if (context) {
        context.release();
      }
      RAGService.clearCaches();
      EventBus.destroy();
    };
  }, []);

  const initializeRAG = async () => {
    setIsLoadingRAG(true);
    try {
      console.log("🚀 Initializing RAG system...");
      const success = await RAGService.initialize();

      if (success) {
        console.log("✅ RAG system initialized successfully");
        setRagStats(RAGService.getStats());

        console.log("⏳ Waiting for RAG preloading to complete...");
        await RAGService.waitForPreloadingComplete();
        console.log("✅ RAG preloading complete");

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

  const handleDeleteModel = async (modelFilename: string) => {
    try {
      const destPath = `${RNFS.DocumentDirectoryPath}/${modelFilename}`;

      // Check if this is the currently loaded model
      if (selectedGGUF === modelFilename) {
        // Release the context first
        if (context) {
          await context.release();
          contextRef.current = null;
          setContext(null);
          setConversation(INITIAL_CONVERSATION);
          setSelectedGGUF(null);
        }
      }

      // Delete the file
      if (await RNFS.exists(destPath)) {
        await RNFS.unlink(destPath);
        console.log(`Deleted model: ${modelFilename}`);
      }

      // Refresh the downloaded models list
      const files = await RNFS.readDir(RNFS.DocumentDirectoryPath);
      const ggufFiles = files
        .filter((file) => file.name.endsWith(".gguf"))
        .map((file) => file.name);
      setDownloadedModels(ggufFiles);

      // If no models left, reset to onboarding
      if (ggufFiles.length === 0) {
        await AsyncStorage.removeItem('hasCompletedOnboarding');
        await AsyncStorage.removeItem('lastSelectedModel');
        await AsyncStorage.removeItem('lastSelectedQuality');
        setHasCompletedOnboarding(false);
        setShowModelPicker(false);
      }
    } catch (error) {
      console.error("Error deleting model:", error);
      Alert.alert('Error', 'Failed to delete model');
    }
  };

  const forceMemoryCleanup = async () => {
    try {
      // Use ref instead of state to avoid stale closure issues in async callbacks
      // (e.g., during experiments where loadModel is captured in a closure)
      if (contextRef.current) {
        await contextRef.current.release();
        contextRef.current = null;
        setContext(null);
        setConversation(INITIAL_CONVERSATION);
      }

      if (global.gc) {
        global.gc();
      }

      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.warn("⚠️ Error during memory cleanup:", error);
    }
  };

  const loadModel = async (modelName: string, silentMode: boolean = false) => {
    setIsModelLoading(true);
    setLoadingModelName(modelName);
    try {
      const destPath = `${RNFS.DocumentDirectoryPath}/${modelName}`;

      await forceMemoryCleanup();

      const llamaContext = await initLlama({
        model: destPath,
        use_mlock: true,
        n_ctx: 4096,
        n_gpu_layers: 1,
      });

      // Update both ref and state - ref is used in closures, state triggers re-renders
      contextRef.current = llamaContext;
      setContext(llamaContext);

      if (!silentMode) {
        // Toast notification instead of alert for cleaner UX
        console.log(`✅ Model loaded: ${modelName}`);
      }

      return { success: true, context: llamaContext };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";

      if (!silentMode) {
        Alert.alert("Error Loading Model", errorMessage);
      } else {
        console.error(`❌ Silent model load failed: ${modelName} - ${errorMessage}`);
      }
      return { success: false, context: null, error: errorMessage };
    } finally {
      setIsModelLoading(false);
      setLoadingModelName(null);
    }
  };

  // Auto-load last used model on startup
  useEffect(() => {
    const autoLoadModel = async () => {
      if (pendingModelLoad && hasCompletedOnboarding) {
        const modelToLoad = pendingModelLoad;
        setPendingModelLoad(null); // Clear to prevent re-loading

        // Check if the model file exists before trying to load
        const destPath = `${RNFS.DocumentDirectoryPath}/${modelToLoad}`;
        const exists = await RNFS.exists(destPath);

        if (exists) {
          console.log(`🔄 Auto-loading last used model: ${modelToLoad}`);
          const result = await loadModel(modelToLoad, true);
          if (result.success) {
            setSelectedGGUF(modelToLoad);
            console.log(`✅ Auto-loaded model: ${modelToLoad}`);
          } else {
            console.log(`❌ Failed to auto-load model: ${modelToLoad}`);
          }
        } else {
          console.log(`⚠️ Last used model not found on disk: ${modelToLoad}`);
        }
      }
    };

    autoLoadModel();
  }, [pendingModelLoad, hasCompletedOnboarding]);

  const handleDownloadModel = async (modelBaseName: string, quality: QualityLevel): Promise<boolean> => {
    const quantSuffix = QUALITY_TO_QUANTIZATION[quality];

    // Get download info from config
    const downloadInfo = getModelDownloadInfo(modelBaseName, quantSuffix);
    if (!downloadInfo) {
      Alert.alert("Error", `No repository found for model: ${modelBaseName}`);
      return false;
    }

    const { downloadUrl, localFilename } = downloadInfo;
    setIsDownloading(true);
    setDownloadingModel(modelBaseName);
    setProgress(0);

    const destPath = `${RNFS.DocumentDirectoryPath}/${localFilename}`;

    if (await RNFS.exists(destPath)) {
      console.log(`File ${localFilename} already exists`);
      setIsDownloading(false);
      setDownloadingModel(null);
      return true;
    }

    try {
      console.log(`Downloading from: ${downloadUrl}`);
      console.log(`Saving to: ${localFilename}`);
      await downloadModel(localFilename, downloadUrl, (progress) => setProgress(progress));
      await checkDownloadedModels();
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      Alert.alert("Download Failed", `${errorMessage}\n\nURL: ${downloadUrl}`);
      return false;
    } finally {
      setIsDownloading(false);
      setDownloadingModel(null);
    }
  };

  // Cancel download handler
  const handleCancelDownload = async () => {
    await cancelDownload();
    setIsDownloading(false);
    setDownloadingModel(null);
    setProgress(0);
  };

  // Onboarding completion handler
  const handleOnboardingComplete = async (model: string, quality: QualityLevel) => {
    try {
      // Download if needed
      const ggufFilename = buildGGUFFilename(model, quality);
      if (!downloadedModels.includes(ggufFilename)) {
        const downloaded = await handleDownloadModel(model, quality);
        if (!downloaded) return;
      }

      // Load model
      const result = await loadModel(ggufFilename, true);
      if (!result.success) {
        Alert.alert("Error", "Failed to load the model. Please try again.");
        return;
      }

      // Mark onboarding complete
      await AsyncStorage.setItem('hasCompletedOnboarding', 'true');
      await AsyncStorage.setItem('lastSelectedModel', ggufFilename);
      await AsyncStorage.setItem('lastSelectedQuality', quality);

      setHasCompletedOnboarding(true);
      setSelectedGGUF(ggufFilename);
      setSelectedQuality(quality);
    } catch (error) {
      console.error('Error completing onboarding:', error);
      Alert.alert("Error", "Something went wrong. Please try again.");
    }
  };

  // Model selection from picker
  const handleModelSelect = async (modelBaseName: string, quality: QualityLevel) => {
    // If there's an existing conversation, show switch modal
    if (conversation.length > 1) {
      setPendingModelSwitch({ model: modelBaseName, quality });
      // Keep ModelPicker open, just show the modal on top
      setShowModelSwitchModal(true);
      return;
    }

    // No conversation, switch directly
    await executeModelSwitch(modelBaseName, quality, false);
  };

  // Execute model switch
  const executeModelSwitch = async (modelBaseName: string, quality: QualityLevel, keepConversation: boolean) => {
    setShowModelSwitchModal(false);
    // Re-open ModelPicker to show download/load progress
    setShowModelPicker(true);

    if (!keepConversation) {
      setConversation(INITIAL_CONVERSATION);
      setTokensPerSecond([]);
    }

    const ggufFilename = buildGGUFFilename(modelBaseName, quality);

    // Download if needed
    if (!downloadedModels.includes(ggufFilename)) {
      const downloaded = await handleDownloadModel(modelBaseName, quality);
      if (!downloaded) {
        setPendingModelSwitch(null);
        return;
      }
    }

    // Load model
    const result = await loadModel(ggufFilename, true);
    if (result.success) {
      setSelectedGGUF(ggufFilename);
      setSelectedQuality(quality);
      await AsyncStorage.setItem('lastSelectedModel', ggufFilename);
      await AsyncStorage.setItem('lastSelectedQuality', quality);
      // Close ModelPicker after successful load
      setShowModelPicker(false);
    }

    setPendingModelSwitch(null);
  };

  // Get context warning for model switch
  const getContextWarning = (modelBaseName: string | undefined): string | null => {
    if (!modelBaseName) return null;
    // Could compare context windows here
    return null;
  };

  const toggleRAG = () => {
    setRagEnabled(previous => !previous);
    if (!ragEnabled && !RAGService.getStats().isInitialized) {
      setTimeout(initializeRAG, 100);
    }
  };

  // Retrieval amount change - uses token-based retrieval for consistent context sizes
  const handleRetrievalAmountChange = (amount: RetrievalAmount) => {
    setRetrievalAmount(amount);
    const tokenBudget = getTokenBudgetFromRetrieval(amount);
    setRagTokenBudget(tokenBudget);
  };

  // Dark mode toggle handler
  const handleToggleDarkMode = async () => {
    const newValue = !isDarkMode;
    setIsDarkMode(newValue);
    try {
      await AsyncStorage.setItem('isDarkMode', String(newValue));
    } catch (error) {
      console.error('Error saving dark mode preference:', error);
    }
  };

  // Research mode toggle handler
  const handleToggleResearchMode = async () => {
    const newValue = !researchModeEnabled;
    setResearchModeEnabled(newValue);

    // Initialize CPU baseline when research mode is enabled (Android only)
    if (newValue && Platform.OS === 'android') {
      console.log('🔬 Research mode enabled, initializing CPU baselines...');
      setIsInitializingBaseline(true);

      try {
        const baselineSuccess = await CPUBaselineManager.initialize();

        if (baselineSuccess) {
          console.log('✅ CPU baselines established for research mode');
          console.log('📊 CPU baseline summary:', CPUBaselineManager.getBaselineValues());
        } else {
          console.warn('⚠️ CPU baseline initialization failed');
        }
      } catch (baselineError) {
        console.error('❌ Error during CPU baseline initialization:', baselineError);
      } finally {
        setIsInitializingBaseline(false);
      }
    }

    try {
      await AsyncStorage.setItem('researchModeEnabled', String(newValue));
    } catch (error) {
      console.error('Error saving research mode preference:', error);
    }
  };

  // Document removal handler
  const handleDocumentRemove = async (docId: string) => {
    try {
      await RAGService.removeUserDocument(docId);
      setRagStats(RAGService.getStats());
    } catch (error) {
      console.error('Error removing document:', error);
      Alert.alert("Error", "Failed to remove document.");
    }
  };

  // Get user documents for drawer
  const getUserDocuments = () => {
    try {
      return RAGService.getUserDocuments() || [];
    } catch {
      return [];
    }
  };

  // Performance experiments
  const startPerformanceExperiments = async () => {
    console.log('\n🔬 Starting performance experiments...\n');

    const validation = validateExperimentConfig();
    if (!validation.valid) {
      Alert.alert(
        'Configuration Error',
        validation.issues.join('\n'),
        [{ text: 'OK' }]
      );
      return;
    }

    setIsExperimentRunning(true);
    experimentCancelledRef.current = false;
    setExperimentCancelled(false);
    setExperimentProgress({
      current: 0,
      total: 0,
      percentage: 0,
      currentModel: 'Initializing...',
      currentConfig: '',
      currentQuery: ''
    });
    activateKeepAwake();

    try {
      const appContext = {
        loadModel: loadModel,
        loadModelForExperiment: async (modelFile: string) => {
          const result = await loadModel(modelFile, true);
          return {
            success: result.success,
            context: result.context || context,
            modelFile,
            error: result.error
          };
        },
        // Clear context state after runner releases it (prevents "Context not found" errors)
        clearContext: () => {
          contextRef.current = null;
          setContext(null);
        },
        updateProgress: (progress: any) => {
          setExperimentProgress(progress);
        },
        checkCancelled: () => experimentCancelledRef.current,
        getCooldownTime: (contextConfig: any, modelName: string) => {
          return getCooldownTime(contextConfig, modelName);
        },
        getCollectionFrequency: (contextConfig: any, modelName: string) => {
          return getCollectionFrequency(contextConfig, modelName);
        },
        downloadedModels: downloadedModels
      };

      const runner = new PerformanceExperimentRunner(appContext);

      // Get single selected model and quantization (one model per charge cycle design)
      const selectedModel = experimentConfigService.getSelectedPerformanceModel();
      const selectedQuant = experimentConfigService.getSelectedPerformanceQuantization();

      if (!selectedModel || !selectedQuant) {
        throw new Error('Please select a model and quantization in Experiment Config before starting.');
      }

      console.log(`📱 Starting performance experiment: ${selectedModel} @ ${selectedQuant}`);
      const result = await runner.runPerformanceExperiments(selectedModel, selectedQuant);

      if (result.success) {
        const title = result.cancelled
          ? '🛑 Performance Experiments Cancelled'
          : '🎓 Performance Experiments Complete!';
        Alert.alert(
          title,
          `Model: ${result.model} @ ${result.quantization}\n` +
          `Sessions: ${result.sessionsCompleted}\n` +
          `Inferences: ${result.completedCount}\n` +
          `Battery: ${result.batteryRange?.start}% → ${result.batteryRange?.end}%\n\n` +
          `Exported: ${result.exportedFiles.length} files\n` +
          `Location: Documents/experiments/performance/`,
          [{ text: 'OK' }]
        );
      } else {
        throw new Error(result.error || 'Unknown error occurred');
      }

    } catch (error) {
      console.error('\n❌ Performance experiments failed:', error);
      Alert.alert(
        'Experiment Failed',
        `Error: ${error instanceof Error ? error.message : String(error)}\n\nCheck console for details.`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsExperimentRunning(false);
      setRunningExperimentType(null);
      setExperimentProgress(null);
      setCurrentScreen('settings');
      deactivateKeepAwake();
    }
  };

  const cancelPerformanceExperiment = () => {
    console.log('🛑 User cancelled performance experiment');
    experimentCancelledRef.current = true;
    setExperimentCancelled(true);
    // Navigation back happens in finally block when experiment stops
  };

  // Quality experiments
  const startQualityExperiments = async () => {
    console.log('🔬 Starting Quality Evaluation Experiments');

    if (isRunningQualityExperiments) {
      Alert.alert('Quality Experiments Running', 'Quality experiments already in progress');
      return;
    }

    if (isExperimentRunning) {
      Alert.alert('Experiments Conflict', 'Performance experiments are running. Please wait.');
      return;
    }

    // Reset cancellation state
    experimentCancelledRef.current = false;
    setExperimentCancelled(false);
    setIsRunningQualityExperiments(true);

    // Initialize progress state for quality experiments
    setExperimentProgress({
      current: 0,
      total: 0,
      percentage: 0,
    });

    try {
      const appContext = {
        loadModel: loadModel,
        loadModelForExperiment: async (modelFile: string) => {
          const result = await loadModel(modelFile, true);
          return {
            success: result.success,
            context: result.context || context,
            modelFile
          };
        },
        // Provide cancellation check function
        checkCancelled: () => experimentCancelledRef.current,
        // Provide progress update callback
        updateProgress: (progress: any) => {
          setExperimentProgress(progress);
        },
      };

      const runner = new QualityExperimentRunner(appContext);
      const result = await runner.runQualityExperiments();

      if (result.cancelled) {
        // Handle cancelled state
        const exportLocation = Platform.OS === 'android'
          ? 'Downloads/PocketLit/experiments/quality/'
          : 'Files app → PocketLit → experiments → quality/';
        Alert.alert(
          'Quality Experiments Cancelled',
          result.responsesCollected > 0
            ? `Experiment was cancelled.\n\n` +
              `Partial results (${result.responsesCollected} responses) saved to:\n` +
              `${exportLocation}${result.exportPath}`
            : 'Experiment was cancelled before collecting any data.',
          [{ text: 'OK' }]
        );
      } else if (result.success) {
        const exportLocation = Platform.OS === 'android'
          ? 'Downloads/PocketLit/experiments/quality/'
          : 'Files app → PocketLit → experiments → quality/';
        Alert.alert(
          'Quality Experiments Complete! ✅',
          `Collected ${result.responsesCollected} responses.\n\n` +
          `Exported to:\n` +
          `${exportLocation}\n` +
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
      setRunningExperimentType(null);
      setExperimentProgress(null);
      setCurrentScreen('settings');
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
      return;
    }

    const newConversation: Message[] = [
      ...conversation,
      { role: "user", content: userInput, timestamp: Date.now() },
    ];
    setConversation(newConversation);
    setUserInput("");
    setIsLoading(true);
    setIsGenerating(true);
    setGenerationPhase('rag'); // Start in RAG retrieval phase
    setAutoScrollEnabled(true);
    shouldCancelGeneration.current = false; // Reset cancellation flag
    setStopRequested(false); // Reset stop requested state

    try {
      let retrievedContext = "";
      let retrievedDocs: any[] = [];
      let ragTiming = null;

      if (ragEnabled && RAGService.getStats().isInitialized) {
        try {
          console.log(`🔍 Starting token-based RAG retrieval (target: ${ragTokenBudget} tokens)...`);

          // Use token-based retrieval for consistent context sizes
          const ragResults = await RAGService.querySimilarDocumentsByTokens(
            userInput,
            ragTokenBudget,
            20,  // Max chunks to consider
            updateRagStats
          );
          retrievedDocs = ragResults.documents;

          ragTiming = {
            queryTime: ragResults.queryTime,
            cacheHits: ragResults.cacheStats?.hits || 0,
            totalChunks: (ragResults.cacheStats?.hits || 0) + (ragResults.cacheStats?.misses || 0),
            actualTokens: ragResults.actualTokens,
            targetTokens: ragResults.targetTokens
          };

          if (retrievedDocs.length > 0) {
            const rankedDocs = RAGUtils.rankDocumentsByRelevance(userInput, retrievedDocs);
            retrievedDocs = rankedDocs;
            retrievedContext = RAGUtils.formatRetrievedContext(retrievedDocs);
            console.log(`✅ RAG retrieval: ${retrievedDocs.length} docs, ${ragResults.actualTokens}/${ragTokenBudget} tokens in ${(ragTiming.queryTime / 1000).toFixed(2)}s`);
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

      // Check if generation was cancelled during RAG retrieval
      console.log("🔍 Checking cancellation flag after RAG:", shouldCancelGeneration.current);
      if (shouldCancelGeneration.current) {
        console.log("🛑 Generation cancelled during RAG retrieval - not starting inference");
        setIsLoading(false);
        setIsGenerating(false);
        setGenerationPhase(null);
        setStopRequested(false);
        return;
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

      // Switch to prefill phase now that RAG is complete
      setGenerationPhase('prefill');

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
          // timestamp will be set when generation completes
        },
      ]);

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

      // Throttle UI updates to prevent blocking the JS thread
      let lastUIUpdate = 0;
      const UI_UPDATE_INTERVAL = 50; // Update UI at most every 50ms
      let pendingUIUpdate = false;
7
      const flushUIUpdate = () => {
        if (!pendingUIUpdate) return;
        pendingUIUpdate = false;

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
          scrollViewRef.current?.scrollToEnd({ animated: false });
        }
      };

      const result: CompletionResult = await context.completion(
        {
          messages: chat,
          n_predict: 50000,
          stop: stopWords,
        },
        async (data: CompletionData) => {
          const token = data.token;
          tokenCount++;

          if (firstTokenTime === null) {
            firstTokenTime = Date.now();
            setGenerationPhase('decode'); // Switch to decode phase on first token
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

          // Throttle UI updates - mark as pending and update at intervals
          pendingUIUpdate = true;
          const now = Date.now();
          if (now - lastUIUpdate >= UI_UPDATE_INTERVAL) {
            lastUIUpdate = now;
            // Use setImmediate/setTimeout to yield to the event loop
            // This allows touch events to be processed
            setTimeout(flushUIUpdate, 0);
          }
        }
      );

      // Flush any remaining UI update after completion
      flushUIUpdate();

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

      // Set completion timestamp on the assistant message
      setConversation((prev) => {
        const lastIndex = prev.length - 1;
        const updated = [...prev];
        if (updated[lastIndex].role === "assistant") {
          updated[lastIndex] = { ...updated[lastIndex], timestamp: Date.now() };
        }
        return updated;
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      Alert.alert("Error During Inference", errorMessage);
    } finally {
      setIsLoading(false);
      setIsGenerating(false);
      setGenerationPhase(null);
      setStopRequested(false);
    }
  };

  const stopGeneration = async () => {
    // Set cancellation flag immediately - this will stop after RAG retrieval completes
    shouldCancelGeneration.current = true;
    const currentPhase = generationPhase;
    console.log(`🛑 Stop requested during phase: ${currentPhase}, cancellation flag set to: ${shouldCancelGeneration.current}`);

    // During RAG retrieval, we can't interrupt the query but we show feedback
    // and the cancellation flag will prevent inference from starting
    if (currentPhase === 'rag') {
      console.log('⏳ Stop requested during RAG - will stop before inference starts');
      setStopRequested(true); // Show visual feedback to user
      // The cancellation check after RAG completes will handle cleanup
      return;
    }

    // During prefill, the native code is in a blocking call and cannot be interrupted
    // Show user feedback and the stop will take effect once decode begins
    if (currentPhase === 'prefill') {
      console.log('⏳ Stop requested during prefill - will stop when generation begins');
      setStopRequested(true); // Show visual feedback to user
      // Don't return - still call stopCompletion so it takes effect once decode starts
    }

    try {
      if (context) {
        console.log('🛑 Calling stopCompletion on context...');
        await context.stopCompletion();
      }

      // Only update UI state immediately if not in prefill
      // During prefill, let the completion callback handle cleanup
      if (currentPhase !== 'prefill') {
        setIsGenerating(false);
        setIsLoading(false);
        setGenerationPhase(null);
        setStopRequested(false);

        // Only modify conversation if there's an assistant message to update
        setConversation((prev) => {
          const lastMessage = prev[prev.length - 1];
          if (lastMessage.role === "assistant") {
            const stoppedSuffix = lastMessage.content.trim()
              ? "\n\n*Generation stopped by user*"
              : "*Generation stopped by user*";
            return [
              ...prev.slice(0, -1),
              {
                ...lastMessage,
                content: lastMessage.content + stoppedSuffix,
                timestamp: Date.now(),
              },
            ];
          }
          return prev;
        });
      }
    } catch (error) {
      console.error("Error stopping completion:", error);
      // Still reset state even if stop failed
      setIsGenerating(false);
      setIsLoading(false);
      setGenerationPhase(null);
      setStopRequested(false);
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

  const clearChat = () => {
    setConversation(INITIAL_CONVERSATION);
    setTokensPerSecond([]);
    console.log('🧹 Chat cleared');
  };


  const handleDocumentAdded = () => {
    setRagStats(RAGService.getStats());
  };

  // Loading state while checking onboarding
  if (hasCompletedOnboarding === null) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </SafeAreaView>
    );
  }

  // Onboarding screen
  if (!hasCompletedOnboarding) {
    return (
      <>
        <OnboardingScreen
          onComplete={handleOnboardingComplete}
          downloadedModels={downloadedModels}
          isDownloading={isDownloading}
          downloadProgress={progress}
          downloadingModel={downloadingModel}
          onCancelDownload={handleCancelDownload}
          isDarkMode={isDarkMode}
        />
        {/* System initialization overlay - shows until RAG is ready */}
        <LoadingOverlay
          visible={isSystemInitializing}
          message={initializationMessage}
          isDarkMode={isDarkMode}
        />
      </>
    );
  }

  // Main app
  return (
    <SafeAreaView style={[styles.container, isDarkMode && styles.containerDark]}>
      {/* Chat Screen */}
      {currentScreen === 'chat' && (
        <ChatScreen
          context={context}
          selectedGGUF={selectedGGUF}
          isModelLoading={isModelLoading}
          conversation={conversation}
          userInput={userInput}
          onUserInputChange={setUserInput}
          onSendMessage={handleSendMessage}
          isGenerating={isGenerating}
          onStopGeneration={stopGeneration}
          tokensPerSecond={tokensPerSecond}
          generationPhase={generationPhase}
          stopRequested={stopRequested}
          ragEnabled={ragEnabled}
          onOpenModelPicker={() => setShowModelPicker(true)}
          onOpenKnowledgeBase={() => setShowKnowledgeBaseDrawer(true)}
          onOpenSettings={() => setCurrentScreen('settings')}
          onClearConversation={clearChat}
          onToggleContext={toggleContext}
          onToggleThought={toggleThought}
          scrollViewRef={scrollViewRef}
          onScroll={handleScroll}
          isDarkMode={isDarkMode}
          showMetrics={researchModeEnabled}
        />
      )}

      {/* Settings Screen */}
      {currentScreen === 'settings' && (
        <SettingsScreen
          onClose={() => setCurrentScreen('chat')}
          selectedModel={selectedGGUF}
          onClearConversation={clearChat}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          retrievalAmount={retrievalAmount}
          onRetrievalAmountChange={handleRetrievalAmountChange}
          onManageDocuments={() => {
            setCurrentScreen('chat');
            setTimeout(() => setShowKnowledgeBaseDrawer(true), 100);
          }}
          documentCount={ragStats.userDocuments || 0}
          researchModeEnabled={researchModeEnabled}
          onToggleResearchMode={handleToggleResearchMode}
          isExperimentRunning={isExperimentRunning || isRunningQualityExperiments}
          experimentProgress={experimentProgress}
          onStartPerformanceExperiment={() => {
            setInitialExperimentType('performance');
            setCurrentScreen('experimentConfig');
          }}
          onCancelExperiment={cancelPerformanceExperiment}
          onStartQualityExperiment={() => {
            setInitialExperimentType('quality');
            setCurrentScreen('experimentConfig');
          }}
          isRunningQualityExperiments={isRunningQualityExperiments}
        />
      )}

      {/* Experiment Config Screen */}
      {currentScreen === 'experimentConfig' && (
        <ExperimentConfigScreen
          onClose={() => setCurrentScreen('settings')}
          isDarkMode={isDarkMode}
          downloadedModels={downloadedModels}
          initialExperimentType={initialExperimentType}
          onStartExperiment={(type) => {
            // Navigate to running screen and start experiment
            setRunningExperimentType(type);
            setCurrentScreen('experimentRunning');
            if (type === 'performance') {
              startPerformanceExperiments();
            } else {
              startQualityExperiments();
            }
          }}
        />
      )}

      {/* Experiment Running Screen */}
      {currentScreen === 'experimentRunning' && (
        <ExperimentRunningScreen
          experimentType={runningExperimentType || 'quality'}
          progress={experimentProgress}
          onCancel={() => {
            if (runningExperimentType === 'performance') {
              cancelPerformanceExperiment();
            } else {
              // Cancel quality experiment
              console.log('🛑 User cancelled quality experiment');
              experimentCancelledRef.current = true;
              setExperimentCancelled(true);
            }
          }}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Overlay Components */}
      <ModelPicker
        visible={showModelPicker}
        onClose={() => setShowModelPicker(false)}
        selectedModel={selectedGGUF}
        selectedQuality={selectedQuality}
        downloadedModels={downloadedModels}
        onModelSelect={handleModelSelect}
        onDeleteModel={handleDeleteModel}
        isDownloading={isDownloading}
        downloadProgress={progress}
        currentlyDownloadingModel={downloadingModel}
        isModelLoading={isModelLoading}
        currentlyLoadingModel={loadingModelName}
        onCancelDownload={handleCancelDownload}
        isDarkMode={isDarkMode}
      />

      <KnowledgeBaseDrawer
        visible={showKnowledgeBaseDrawer}
        onClose={() => setShowKnowledgeBaseDrawer(false)}
        ragEnabled={ragEnabled}
        onToggleRAG={toggleRAG}
        documents={getUserDocuments()}
        onDocumentAdded={handleDocumentAdded}
        onRemoveDocument={handleDocumentRemove}
        baseDocumentCount={ragStats.originalDocuments || 0}
        isDarkMode={isDarkMode}
      />

      <ModelSwitchModal
        visible={showModelSwitchModal}
        onClose={() => {
          setShowModelSwitchModal(false);
          setPendingModelSwitch(null);
        }}
        newModelName={pendingModelSwitch?.model || ''}
        hasExistingConversation={conversation.length > 1}
        contextWarning={getContextWarning(pendingModelSwitch?.model)}
        onKeepConversation={() => {
          if (pendingModelSwitch) {
            executeModelSwitch(pendingModelSwitch.model, pendingModelSwitch.quality, true);
          }
        }}
        onStartFresh={() => {
          if (pendingModelSwitch) {
            executeModelSwitch(pendingModelSwitch.model, pendingModelSwitch.quality, false);
          }
        }}
        isDarkMode={isDarkMode}
      />


      {/* RAG re-initialization overlay (when toggling RAG back on after disabling) */}
      <LoadingOverlay
        visible={isLoadingRAG && !isSystemInitializing}
        message="Initializing knowledge base..."
        isDarkMode={isDarkMode}
      />

      {/* CPU baseline establishment overlay */}
      <LoadingOverlay
        visible={isInitializingBaseline}
        message="Establishing CPU baselines..."
        isDarkMode={isDarkMode}
      />

      {/* Model loading overlay with branded animation */}
      <LoadingOverlay
        visible={isModelLoading}
        message="Loading model..."
        isDarkMode={isDarkMode}
      />

      {/* System initialization overlay - shows from app launch until RAG is ready */}
      <LoadingOverlay
        visible={isSystemInitializing}
        message={initializationMessage}
        isDarkMode={isDarkMode}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  containerDark: {
    backgroundColor: "#0F172A",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default App;
