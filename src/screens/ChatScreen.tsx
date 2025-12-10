/**
 * ChatScreen.tsx
 * Main conversation screen with new header layout
 */

import React, { useMemo, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

// App logo asset
const AppLogo = require('../assets/logo.png');
import { EnhancedMessageBubble } from '../components/RAGComponents';
import { extractModelBaseName } from '../utils/QualityMapping';
import { getTheme, ThemeColors } from '../utils/Theme';
import { hapticTap, hapticImpact, hapticWarning } from '../utils/Haptics';

// Animated empty state component
const EmptyState = ({
  onTapModelSelector,
  theme
}: {
  onTapModelSelector: () => void;
  theme: ThemeColors;
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Subtle pulse animation
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    // Gentle bounce on the chevron
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    bounce.start();

    return () => {
      pulse.stop();
      bounce.stop();
    };
  }, [pulseAnim, bounceAnim]);

  return (
    <View style={emptyStateStyles.container}>
      <Animated.View
        style={[
          emptyStateStyles.logoContainer,
          {
            transform: [{ scale: pulseAnim }],
          }
        ]}
      >
        <Image
          source={AppLogo}
          style={emptyStateStyles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      <Text style={[emptyStateStyles.title, { color: theme.textPrimary }]}>
        No model loaded
      </Text>

      <Text style={[emptyStateStyles.description, { color: theme.textSecondary }]}>
        Load a model to start your conversation
      </Text>

      <TouchableOpacity
        style={[emptyStateStyles.ctaButton, { backgroundColor: theme.primary }]}
        onPress={onTapModelSelector}
        activeOpacity={0.8}
      >
        <Text style={emptyStateStyles.ctaText}>Select Model</Text>
        <Animated.View style={{ transform: [{ translateY: bounceAnim }] }}>
          <Icon name="chevron-right" size={18} color="#FFFFFF" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

const emptyStateStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

interface Message {
  role: 'user' | 'assistant' | 'system';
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
}

interface ChatScreenProps {
  // Model state
  context: any;
  selectedGGUF: string | null;
  isModelLoading: boolean;

  // Conversation state
  conversation: Message[];
  userInput: string;
  onUserInputChange: (text: string) => void;
  onSendMessage: () => void;
  isGenerating: boolean;
  onStopGeneration: () => void;
  tokensPerSecond: any[];

  // Generation phase tracking
  generationPhase?: 'rag' | 'prefill' | 'decode' | null;

  // Stop requested during prefill (will stop when decode starts)
  stopRequested?: boolean;

  // RAG state
  ragEnabled: boolean;

  // Navigation callbacks
  onOpenModelPicker: () => void;
  onOpenKnowledgeBase: () => void;
  onOpenSettings: () => void;
  onClearConversation: () => void;

  // Message callbacks
  onToggleContext: (index: number) => void;
  onToggleThought: (index: number) => void;

  // Scroll ref
  scrollViewRef?: React.RefObject<ScrollView>;
  onScroll?: (event: any) => void;
  onContentSizeChange?: () => void;

  // Theme
  isDarkMode?: boolean;

  // Research mode - controls metrics visibility
  showMetrics?: boolean;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  context,
  selectedGGUF,
  isModelLoading,
  conversation,
  userInput,
  onUserInputChange,
  onSendMessage,
  isGenerating,
  onStopGeneration,
  tokensPerSecond,
  generationPhase,
  stopRequested = false,
  ragEnabled,
  onOpenModelPicker,
  onOpenKnowledgeBase,
  onOpenSettings,
  onClearConversation,
  onToggleContext,
  onToggleThought,
  scrollViewRef,
  onScroll,
  onContentSizeChange,
  isDarkMode = true,
  showMetrics = false,
}) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const getDisplayModelName = (): string => {
    if (!selectedGGUF) return 'No model loaded';
    const baseName = extractModelBaseName(selectedGGUF);
    // Make it more friendly
    return baseName
      .replace(/-/g, ' ')
      .replace(/Instruct/i, '')
      .replace(/it$/i, '')
      .trim();
  };

  const handleSend = () => {
    if (userInput.trim() && context && !isGenerating) {
      hapticImpact();
      onSendMessage();
    }
  };

  const handleStop = () => {
    hapticWarning();
    onStopGeneration();
  };

  const handleModelPickerOpen = () => {
    hapticTap();
    onOpenModelPicker();
  };

  const handleKnowledgeBaseOpen = () => {
    hapticTap();
    onOpenKnowledgeBase();
  };

  const handleSettingsOpen = () => {
    hapticTap();
    onOpenSettings();
  };

  const handleClearConversation = () => {
    hapticWarning();
    onClearConversation();
  };

  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  return (
    <View style={themedStyles.container}>
      {/* Header */}
      <View style={themedStyles.header}>
        <TouchableOpacity
          style={themedStyles.modelSelector}
          onPress={handleModelPickerOpen}
          activeOpacity={0.7}
        >
          <Text style={themedStyles.modelName} numberOfLines={1}>
            {getDisplayModelName()}
          </Text>
          <Icon name="chevron-down" size={16} color={theme.textSecondary} />
          {isModelLoading && (
            <ActivityIndicator
              size="small"
              color={theme.primary}
              style={styles.loadingIndicator}
            />
          )}
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={themedStyles.headerButton}
            onPress={handleKnowledgeBaseOpen}
            activeOpacity={0.7}
          >
            <Icon
              name="book-open"
              size={20}
              color={ragEnabled ? theme.primary : theme.textTertiary}
            />
            {ragEnabled && <View style={themedStyles.activeDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={themedStyles.headerButton}
            onPress={handleSettingsOpen}
            activeOpacity={0.7}
          >
            <Icon name="settings" size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Chat Messages Area with Watermark */}
      <View style={styles.chatAreaContainer}>
        {/* Watermark - only show when model is loaded */}
        {context && (
          <View style={styles.watermarkContainer}>
            <Image
              source={AppLogo}
              style={styles.watermark}
              resizeMode="contain"
            />
          </View>
        )}

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          onContentSizeChange={onContentSizeChange}
          scrollEventThrottle={16}
        >
          {!context ? (
            <EmptyState
              onTapModelSelector={handleModelPickerOpen}
              theme={theme}
            />
          ) : (
          <>
            <Text style={themedStyles.greetingText}>
              Welcome! The model is ready to chat
              {ragEnabled ? ' with your Knowledge Base' : ''}. Ask away!
            </Text>

            {conversation.slice(1).map((msg, index, arr) => (
              <EnhancedMessageBubble
                key={index}
                message={msg}
                index={index + 1}
                tokensPerSecond={tokensPerSecond}
                onToggleContext={onToggleContext}
                onToggleThought={onToggleThought}
                userBubbleStyle={themedStyles.userBubble}
                llamaBubbleStyle={themedStyles.assistantBubble}
                isDarkMode={isDarkMode}
                showMetrics={showMetrics}
                isGenerating={isGenerating && index === arr.length - 1 && msg.role === 'assistant'}
                generationPhase={generationPhase}
              />
            ))}

            {/* RAG retrieval indicator - shows before assistant message appears */}
            {generationPhase === 'rag' && (
              <View style={themedStyles.ragIndicator}>
                <ActivityIndicator size="small" color={theme.primary} />
                <Text style={themedStyles.ragIndicatorText}>
                  Retrieving context...
                </Text>
              </View>
            )}
          </>
        )}
        </ScrollView>
      </View>

      {/* Input Area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={themedStyles.inputContainer}>
          {/* Clear chat button - only show when there's a conversation and not generating */}
          {conversation.length > 1 && !isGenerating && (
            <TouchableOpacity
              style={themedStyles.clearChatButton}
              onPress={handleClearConversation}
              activeOpacity={0.7}
            >
              <Icon name="trash-2" size={18} color={theme.error} />
            </TouchableOpacity>
          )}
          <View style={[
            themedStyles.inputWrapper,
            isInputFocused && themedStyles.inputWrapperFocused,
          ]}>
            <TextInput
              style={themedStyles.input}
              placeholder={context ? 'Type a message...' : 'Load a model to start chatting'}
              placeholderTextColor={theme.placeholder}
              value={userInput}
              onChangeText={onUserInputChange}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              multiline
              maxLength={4096}
              editable={!!context && !isModelLoading}
            />
          </View>
          {isGenerating ? (
            <TouchableOpacity
              style={[
                styles.stopButton,
                stopRequested && styles.stopButtonPending,
              ]}
              onPress={handleStop}
              activeOpacity={0.7}
              disabled={stopRequested}
            >
              {stopRequested ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Icon name="square" size={18} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!userInput.trim() || !context) && themedStyles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!userInput.trim() || !context || isGenerating}
              activeOpacity={0.7}
            >
              <Icon
                name="send"
                size={18}
                color={userInput.trim() && context ? '#FFFFFF' : theme.textTertiary}
              />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  loadingIndicator: {
    marginLeft: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatAreaContainer: {
    flex: 1,
    position: 'relative',
  },
  watermarkContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 0,
  },
  watermark: {
    width: '35%',
    height: '35%',
    opacity: 0.04,
  },
  messagesContainer: {
    flex: 1,
    zIndex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 24,
  },
  noModelState: {
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  noModelIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopButtonPending: {
    backgroundColor: '#F59E0B', // Orange/amber to indicate "stopping soon"
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.headerBorder,
      backgroundColor: theme.headerBackground,
    },
    modelSelector: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.surface,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.border,
      flex: 1,
      marginRight: 12,
      maxWidth: '60%',
    },
    modelName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textPrimary,
      marginRight: 6,
      flex: 1,
    },
    headerButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.border,
      position: 'relative',
    },
    activeDot: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.success,
      borderWidth: 1.5,
      borderColor: theme.surface,
    },
    noModelTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 8,
    },
    noModelDescription: {
      fontSize: 15,
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
    },
    greetingText: {
      fontSize: 14,
      color: theme.textSecondary,
      textAlign: 'center',
      marginBottom: 20,
      paddingHorizontal: 16,
      lineHeight: 20,
    },
    ragIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 8,
      marginTop: 8,
    },
    ragIndicatorText: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      paddingHorizontal: 12,
      paddingVertical: 12,
      paddingBottom: Platform.OS === 'ios' ? 24 : 12,
      borderTopWidth: 1,
      borderTopColor: theme.headerBorder,
      backgroundColor: theme.background,
      gap: 8,
    },
    clearChatButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.errorLight,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-end',
      marginBottom: 2,
      borderWidth: 1,
      borderColor: theme.error + '30',
    },
    inputWrapper: {
      flex: 1,
      backgroundColor: theme.inputBackground,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: theme.inputBorder,
      overflow: 'hidden',
      maxHeight: 120,
    },
    inputWrapperFocused: {
      borderColor: theme.primary,
    },
    input: {
      backgroundColor: 'transparent',
      paddingHorizontal: 18,
      paddingVertical: 12,
      fontSize: 16,
      color: theme.inputText,
      textAlignVertical: 'top',
      minHeight: 44,
    },
    sendButtonDisabled: {
      backgroundColor: theme.buttonDisabled,
    },
    userBubble: {
      backgroundColor: theme.userBubble,
      borderRadius: 18,
      borderBottomRightRadius: 6,
      padding: 14,
      marginBottom: 12,
      maxWidth: '80%',
      alignSelf: 'flex-end',
    },
    assistantBubble: {
      backgroundColor: theme.assistantBubble,
      borderRadius: 18,
      borderBottomLeftRadius: 6,
      padding: 14,
      marginBottom: 12,
      maxWidth: '80%',
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: theme.assistantBubbleBorder,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
  });

export default ChatScreen;
