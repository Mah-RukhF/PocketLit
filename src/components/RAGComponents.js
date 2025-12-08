// src/components/RAGComponents.js
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Platform,
  Modal,
  Animated,
} from 'react-native';
import Markdown from 'react-native-markdown-display';
import { getOptimalChunkCount } from '../config/ModelConfig';
import { getTheme } from '../utils/Theme';

// Animated status text with shimmer/wave effect
const ShimmerText = ({ text, isDarkMode = false }) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: false, // We need this for color interpolation
      })
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  // Create animated opacity that pulses
  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 1, 0.5],
  });

  return (
    <View style={shimmerStyles.container}>
      <Animated.Text
        style={[
          shimmerStyles.text,
          {
            color: theme.textSecondary,
            opacity: opacity,
          },
        ]}
      >
        {text}
      </Animated.Text>
    </View>
  );
};

// Generation status indicator with phase-aware text
const GenerationIndicator = ({ generationPhase, isDarkMode = false }) => {
  const text = generationPhase === 'decode' ? 'Responding...' : 'Thinking...';
  return <ShimmerText text={text} isDarkMode={isDarkMode} />;
};

const shimmerStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
  },
});

// Helper function to format message timestamps (12-hour format)
const formatMessageTime = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
};

// MetricTooltip component for showing metric explanations
const MetricTooltip = ({ visible, onClose, metric, isDarkMode = false }) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const getMetricExplanation = (metric) => {
    switch (metric) {
      case 'tps':
        return {
          title: 'TPS (Tokens Per Second)',
          explanation: 'Measures the speed at which the AI model generates text. Higher values indicate faster response generation. Typical range: 5-50 tokens/s on mobile devices.'
        };
      case 'ttft':
        return {
          title: 'TTFT (Time To First Token)',
          explanation: 'Time from when you send a message until the model starts generating its response. Lower values mean faster initial response. Measured in seconds.'
        };
      case 'rag':
        return {
          title: 'RAG (Retrieval Time)',
          explanation: 'Time spent searching through your documents to find relevant information before generating a response. Lower values indicate faster document retrieval.'
        };
      case 'tokens':
        return {
          title: 'Total Tokens',
          explanation: 'Total number of words/tokens generated in the response. Each word or word piece counts as one token.'
        };
      case 'prefill':
        return {
          title: 'Prefill Phase',
          explanation: 'Processing time for input tokens and context before generating the response. This includes understanding your question and RAG context.'
        };
      case 'decode':
        return {
          title: 'Decode Phase',
          explanation: 'Time spent generating output tokens. This is the actual response generation phase after processing your input.'
        };
      default:
        return {
          title: 'Performance Metric',
          explanation: 'Performance measurement for the AI model.'
        };
    }
  };

  const { title, explanation } = getMetricExplanation(metric);

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.tooltipOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={[styles.tooltipContainer, { backgroundColor: theme.surface }]}>
          <View style={styles.tooltipContent}>
            <Text style={[styles.tooltipTitle, { color: theme.textPrimary }]}>{title}</Text>
            <Text style={[styles.tooltipText, { color: theme.textSecondary }]}>{explanation}</Text>
            <TouchableOpacity
              style={styles.tooltipCloseButton}
              onPress={onClose}
            >
              <Text style={styles.tooltipCloseText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

// InfoButton component for showing info icon
const InfoButton = ({ onPress, style }) => {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.infoButton, style]}>
      <Text style={styles.infoButtonText}>ⓘ</Text>
    </TouchableOpacity>
  );
};

// Enhanced message bubble with simplified RAG context
export const EnhancedMessageBubble = ({
  message,
  index,
  tokensPerSecond,
  onToggleContext,
  onToggleThought,
  userBubbleStyle,
  llamaBubbleStyle,
  isDarkMode = false,
  showMetrics = true,
  isGenerating = false,
  generationPhase = null,
}) => {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [activeMetric, setActiveMetric] = useState('');
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);

  // Animation values for fade-in and slide-up
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(10)).current;

  // Run entrance animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const showTooltip = (metric) => {
    setActiveMetric(metric);
    setTooltipVisible(true);
  };

  const hideTooltip = () => {
    setTooltipVisible(false);
    setActiveMetric('');
  };
  return (
    <Animated.View style={[
      styles.messageWrapper,
      message.role === "user" ? styles.userMessageWrapper : styles.assistantMessageWrapper,
      {
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      },
    ]}>
      <View
        style={[
          styles.messageBubble,
          message.role === "user" ? userBubbleStyle : llamaBubbleStyle,
        ]}
      >
        {/* RAG Context Toggle */}
        {message.context && (
          <TouchableOpacity
            onPress={() => onToggleContext(index)}
            style={styles.toggleButton}
          >
            <Text style={styles.ragToggleText}>
              {message.showContext
                ? "▼ Hide Retrieved Context"
                : `▶ Show Retrieved Context (${message.retrievedDocs?.length || 0} docs)`}
            </Text>
          </TouchableOpacity>
        )}

        {/* Simplified Context Display */}
        {message.showContext && message.context && (
          <View style={[styles.contextContainer, { backgroundColor: theme.primaryLight, borderLeftColor: theme.primary }]}>
            <Text style={[styles.contextTitle, { color: theme.primary }]}>
              📚 Retrieved Knowledge ({message.retrievedDocs?.length || 0} documents):
            </Text>

            {/* Show individual document sources */}
            {message.retrievedDocs?.map((doc, idx) => (
              <View key={idx} style={[styles.contextDocItem, { borderBottomColor: theme.border }]}>
                <Text style={[styles.contextDocHeader, { color: theme.primary }]}>
                  📄 Doc {idx + 1}: {doc.metadata?.source || 'Unknown'}
                  {doc.distance && ` (${(1/(1+parseFloat(doc.distance))*100).toFixed(1)}% match)`}
                </Text>
                <Text style={[styles.contextDocPreview, { color: theme.textSecondary }]}>
                  {doc.content.substring(0, 200)}...
                </Text>
              </View>
            )) || (
              <Text style={[styles.contextText, { color: theme.textPrimary }]}>{message.context}</Text>
            )}
          </View>
        )}

        {/* Thought Toggle */}
        {message.thought && (
          <TouchableOpacity
            onPress={() => onToggleThought(index)}
            style={styles.toggleButton}
          >
            <Text style={styles.toggleText}>
              {message.showThought ? "▼ Hide Thought" : "▶ Show Thought"}
            </Text>
          </TouchableOpacity>
        )}

        {message.showThought && message.thought && (
          <View style={styles.thoughtContainer}>
            <Text style={styles.thoughtTitle}>🤔 Model's Reasoning:</Text>
            <Text style={styles.thoughtText}>{message.thought}</Text>
          </View>
        )}

        {/* Main message content */}
        <Markdown
          style={{
            body: {
              color: message.role === "user" ? "#FFFFFF" : (isDarkMode ? "#E2E8F0" : "#334155"),
              fontSize: 16,
            },
            paragraph: {
              color: message.role === "user" ? "#FFFFFF" : (isDarkMode ? "#E2E8F0" : "#334155"),
              fontSize: 16,
              marginTop: 0,
              marginBottom: 8,
            },
            text: {
              color: message.role === "user" ? "#FFFFFF" : (isDarkMode ? "#E2E8F0" : "#334155"),
              fontSize: 16,
            }
          }}
        >
          {message.content}
        </Markdown>
      </View>

      {/* Timestamp for user messages - right aligned */}
      {message.role === "user" && message.timestamp && (
        <View style={styles.userTimestampContainer}>
          <Text style={[styles.timestamp, { color: theme.textTertiary }]}>
            {formatMessageTime(message.timestamp)}
          </Text>
        </View>
      )}

      {/* Generating indicator - shimmer text for assistant messages being generated */}
      {message.role === "assistant" && isGenerating && (
        <View style={styles.generationIndicatorContainer}>
          <GenerationIndicator generationPhase={generationPhase} isDarkMode={isDarkMode} />
        </View>
      )}

      {/* Timestamp for assistant messages - only show after generation complete */}
      {message.role === "assistant" && !isGenerating && message.timestamp && (
        <View style={styles.assistantMetaContainer}>
          <Text style={[styles.timestamp, { color: theme.textTertiary }]}>
            {formatMessageTime(message.timestamp)}
          </Text>
        </View>
      )}

      {/* Fixed metrics display - only show when showMetrics is true */}
      {showMetrics && message.role === "assistant" && !isGenerating && (
        <View style={styles.messageStatsContainer}>
          {(() => {
            // Calculate the correct index for performance data
            // Since conversation.slice(1) removes system message and index is passed as index + 1,
            // we need to adjust: assistant messages are at odd indices (1, 3, 5...)
            // Performance data index should be: (index - 1) / 2
            const performanceIndex = Math.floor((index - 1) / 2);
            const performanceData = tokensPerSecond[performanceIndex];

            if (!performanceData) {
              return null;
            }

            // Handle both old format (number) and new format (object)
            if (typeof performanceData === 'number') {
              return (
                <Text style={styles.tokenInfo}>
                  {performanceData} tokens/s
                  {message.queryTime && ` • RAG: ${message.queryTime}ms`}
                </Text>
              );
            }

            // New object format
            const {
              tokensPerSecond: tps,
              ttft,
              ragTime,
              totalTokens,
              prefillMetrics,
              decodeMetrics
            } = performanceData;

            const hasPhaseMetrics = prefillMetrics && decodeMetrics;
            const formatThroughput = (tps) => {
              if (tps >= 1000) return `${(tps / 1000).toFixed(1)}K t/s`;
              return `${tps.toFixed(1)} t/s`;
            };

            return (
              <View style={styles.tokenInfoContainer}>
                {hasPhaseMetrics ? (
                  // Show prefill/decode metrics when available
                  <View style={styles.metricRow}>
                    <Text style={[styles.tokenInfo, styles.prefillMetric]}>Prefill: {formatThroughput(prefillMetrics.tokensPerSecond)}</Text>
                    <InfoButton onPress={() => showTooltip('prefill')} />
                    <Text style={[styles.tokenInfo, styles.decodeMetric]}>   Decode: {formatThroughput(decodeMetrics.tokensPerSecond)}</Text>
                    <InfoButton onPress={() => showTooltip('decode')} />
                  </View>
            
                ) : (
                  // Fallback to overall tokens/s when phase metrics not available
                  <View style={styles.metricRow}>
                    <Text style={styles.tokenInfo}>{tps} tokens/s</Text>
                    <InfoButton onPress={() => showTooltip('tps')} />
                  </View>
                )}
                <View style={styles.metricRow}>
                  <Text style={styles.tokenInfo}>TTFT: {ttft}s</Text>
                  <InfoButton onPress={() => showTooltip('ttft')} />
                </View>
                {ragTime > 0 && (
                  <View style={styles.metricRow}>
                    <Text style={styles.tokenInfo}>RAG: {ragTime}s</Text>
                    <InfoButton onPress={() => showTooltip('rag')} />
                  </View>
                )}
                {totalTokens && (
                  <View style={styles.metricRow}>
                    <Text style={styles.tokenInfo}>{totalTokens} tokens</Text>
                    <InfoButton onPress={() => showTooltip('tokens')} />
                  </View>
                )}
              </View>
            );
          })()}
        </View>
      )}
      
      <MetricTooltip
        visible={tooltipVisible}
        onClose={hideTooltip}
        metric={activeMetric}
        isDarkMode={isDarkMode}
      />
    </Animated.View>
  );
};

// Simplified RAG status bar
export const RAGStatusBar = ({
  ragEnabled,
  onToggleRAG,
  ragStats,
  docCount
}) => {
  if (!ragStats?.isInitialized) return null;

  return (
    <View style={styles.ragStatusRow}>
      <View style={styles.ragStatusLeft}>
        <Text style={styles.ragLabel}>RAG</Text>
        <Switch
          value={ragEnabled}
          onValueChange={onToggleRAG}
          trackColor={{ false: "#767577", true: "#3B82F6" }}
          thumbColor={ragEnabled ? "#FFFFFF" : "#f4f3f4"}
        />
      </View>

      <View style={styles.ragStatusRight}>
        <Text style={styles.ragStatusText}>
          {ragStats.totalDocuments.toLocaleString()} docs available
          {docCount && ` • ${docCount} per query`}
        </Text>
      </View>
    </View>
  );
};

// Enhanced debug panel with collapsible functionality
export const DebugPanel = ({
  ragStats,
  onRunDiagnostics,
  onClearCaches,
  docCount,
  onDocCountChange,
  selectedModel,
  onTestTerm
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Always show the header, but only show content when expanded
  return (
    <View style={styles.debugContainer}>
      <TouchableOpacity
        onPress={() => setIsExpanded(!isExpanded)}
        style={styles.debugHeader}
      >
        <Text style={styles.debugTitle}>
          {isExpanded ? '🔽' : '▶️'} Debug Panel {__DEV__ ? '(Dev)' : ''}
        </Text>
      </TouchableOpacity>

      {isExpanded && (
        <View style={styles.debugContent}>
          {/* RAG Statistics */}
          <Text style={styles.debugText}>
            Platform: {Platform.OS}{'\n'}
            RAG Initialized: {ragStats?.isInitialized ? '✅' : '❌'}{'\n'}
            Total Documents: {ragStats?.totalDocuments?.toLocaleString() || 0}{'\n'}
            Cached Chunks: {ragStats?.cachedChunks || 0}{'\n'}
            Cache Hit Rate: {ragStats?.cacheHitRate || 0}%{'\n'}
            Memory Usage: {ragStats?.memoryEstimate || 'N/A'}{'\n'}
            Current Doc Count: {docCount} {docCount !== getOptimalChunkCount(selectedModel) ? '(Custom)' : '(Auto)'}
          </Text>

          {/* Document Count Selector */}
          <View style={styles.docCountContainer}>
            <View style={styles.docCountHeader}>
              <Text style={styles.docCountLabel}>Documents per query:</Text>
              <TouchableOpacity
                onPress={() => onDocCountChange(null)}
                style={styles.resetButton}
              >
                <Text style={styles.resetButtonText}>Auto</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.docCountSelector}>
              {[3, 5, 8, 10, 15, 20, 25].map((count) => (
                <TouchableOpacity
                  key={count}
                  style={[
                    styles.docCountButton,
                    docCount === count && styles.docCountButtonSelected
                  ]}
                  onPress={() => onDocCountChange(count)}
                >
                  <Text style={[
                    styles.docCountButtonText,
                    docCount === count && styles.docCountButtonTextSelected
                  ]}>
                    {count}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.debugActions}>
            <TouchableOpacity
              onPress={onRunDiagnostics}
              style={styles.debugButton}
            >
              <Text style={styles.debugButtonText}>Run Diagnostics</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onClearCaches}
              style={[styles.debugButton, styles.clearCacheButton]}
            >
              <Text style={styles.debugButtonText}>Clear Cache</Text>
            </TouchableOpacity>
          </View>

          {/* Test Term Buttons */}
          {onTestTerm && (
            <View style={styles.testTermContainer}>
              <TouchableOpacity
                onPress={() => onTestTerm('cryptoasset')}
                style={[styles.debugButton, styles.testTermButton]}
              >
                <Text style={styles.debugButtonText}>Test "cryptoasset"</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onTestTerm('financial')}
                style={[styles.debugButton, styles.testTermButton2]}
              >
                <Text style={styles.debugButtonText}>Test "financial"</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  messageWrapper: {
    marginBottom: 16,
  },
  userMessageWrapper: {
    alignItems: 'flex-end',
  },
  assistantMessageWrapper: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 12,
    maxWidth: "80%",
    overflow: 'hidden',
  },
  userTimestampContainer: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  assistantMetaContainer: {
    alignItems: 'flex-start',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 11,
  },
  generationIndicatorContainer: {
    alignItems: 'flex-start',
    marginTop: 4,
  },
  messageStatsContainer: {
    marginTop: 4,
  },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  generatingText: {
    fontSize: 13,
  },
  tokenInfoContainer: {
    alignItems: 'flex-start',
    gap: 2,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tokenInfo: {
    fontSize: 12,
    color: "#94A3B8",
  },
  prefillMetric: {
    color: "#10B981", // Green for prefill
    fontWeight: '500',
  },
  decodeMetric: {
    color: "#3B82F6", // Blue for decode
    fontWeight: '500',
  },
  infoButton: {
    padding: 2,
    borderRadius: 8,
  },
  infoButtonText: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  tooltipOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tooltipContainer: {
    borderRadius: 12,
    padding: 0,
    margin: 20,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tooltipContent: {
    padding: 20,
  },
  tooltipTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  tooltipText: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 16,
  },
  tooltipCloseButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'center',
  },
  tooltipCloseText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleButton: {
    marginBottom: 8,
    paddingVertical: 4,
  },
  ragToggleText: {
    color: "#3B82F6",
    fontSize: 12,
    fontWeight: "500",
  },
  toggleText: {
    color: "#3B82F6",
    fontSize: 12,
    fontWeight: "500",
  },
  contextContainer: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#3B82F6",
  },
  contextTitle: {
    color: "#3B82F6",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  contextText: {
    color: "#334155",
    fontSize: 12,
    lineHeight: 16,
  },
  contextDocItem: {
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  contextDocHeader: {
    color: "#1E40AF",
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  contextDocPreview: {
    color: "#475569",
    fontSize: 11,
    lineHeight: 14,
    fontStyle: "italic",
  },
  thoughtContainer: {
    marginBottom: 12,
    padding: 10,
    backgroundColor: "#F1F5F9",
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#94A3B8",
  },
  thoughtTitle: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  thoughtText: {
    color: "#475569",
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 16,
  },
  ragStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  ragStatusLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  ragStatusRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  ragLabel: {
    marginRight: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
  },
  ragStatusText: {
    fontSize: 12,
    color: "#64748B",
  },
  debugContainer: {
    backgroundColor: "#FEF3C7",
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  debugHeader: {
    paddingVertical: 4,
  },
  debugTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#92400E",
  },
  debugContent: {
    marginTop: 8,
  },
  debugText: {
    fontSize: 10,
    color: "#92400E",
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 12,
    marginBottom: 12,
  },
  docCountContainer: {
    marginBottom: 12,
  },
  docCountHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  docCountLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#92400E",
  },
  resetButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  resetButtonText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  docCountSelector: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  docCountButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D97706",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 32,
    alignItems: "center",
  },
  docCountButtonSelected: {
    backgroundColor: "#D97706",
  },
  docCountButtonText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#D97706",
  },
  docCountButtonTextSelected: {
    color: "#FFFFFF",
  },
  debugActions: {
    flexDirection: "row",
    gap: 8,
  },
  debugButton: {
    backgroundColor: "#8B5CF6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    flex: 1,
    alignItems: "center",
  },
  clearCacheButton: {
    backgroundColor: "#EF4444",
  },
  testTermContainer: {
    marginTop: 8,
    gap: 4,
  },
  testTermButton: {
    backgroundColor: "#F59E0B",
  },
  testTermButton2: {
    backgroundColor: "#10B981",
  },
  debugButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
});