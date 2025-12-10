/**
 * @deprecated This component has been replaced by the new UI architecture:
 * - ChatScreen.tsx - Main conversation screen with new header
 * - KnowledgeBaseDrawer.tsx - Slide-out drawer for document management
 * - SettingsScreen.tsx - Debug panel and RAG settings
 *
 * This file is kept for reference during the transition period.
 * TODO: Delete this file once the new UI is stable and tested.
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import {
  EnhancedMessageBubble,
  RAGStatusBar,
  DebugPanel
} from './RAGComponents';
import DocumentManager from './DocumentManager';
import { getOptimalChunkCount } from '../config/ModelConfig';

interface ConversationPageProps {
  selectedGGUF: string | null;
  ragEnabled: boolean;
  onToggleRAG: () => void;
  ragStats: any;
  customDocCount: number | null;
  conversation: any[];
  tokensPerSecond: any[];
  onToggleContext: (index: number) => void;
  onToggleThought: (index: number) => void;
  userBubbleStyle: any;
  llamaBubbleStyle: any;
  onRunDiagnostics: () => void;
  onClearCaches: () => void;
  onDocCountChange: (count: number | null) => void;
  onTestTerm: (term: string) => void;
  showDocumentManager: boolean;
  setShowDocumentManager: (show: boolean) => void;
  onDocumentAdded: () => void;
}

const ConversationPage: React.FC<ConversationPageProps> = ({
  selectedGGUF,
  ragEnabled,
  onToggleRAG,
  ragStats,
  customDocCount,
  conversation,
  tokensPerSecond,
  onToggleContext,
  onToggleThought,
  userBubbleStyle,
  llamaBubbleStyle,
  onRunDiagnostics,
  onClearCaches,
  onDocCountChange,
  onTestTerm,
  showDocumentManager,
  setShowDocumentManager,
  onDocumentAdded,
}) => {
  return (
    <View style={styles.chatWrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.subtitle2}>Chatting with {selectedGGUF}</Text>
      </View>

      {/* RAG Status Bar */}
      <RAGStatusBar
        ragEnabled={ragEnabled}
        onToggleRAG={onToggleRAG}
        ragStats={ragStats}
        docCount={customDocCount || getOptimalChunkCount(selectedGGUF)}
      />

      {/* Document Manager Button */}
      {ragEnabled && ragStats.isInitialized && (
        <View style={styles.documentManagerRow}>
          <TouchableOpacity
            style={styles.documentManagerButton}
            onPress={() => setShowDocumentManager(true)}
          >
            <Icon name="plus-circle" size={16} color="#3B82F6" />
            <Text style={styles.documentManagerButtonText}>
              Add Documents ({ragStats.userDocuments || 0})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Chat Container */}
      <View style={styles.chatContainer}>
        <Text style={styles.greetingText}>
          🤖 Welcome! The model is ready to chat{ragEnabled && ragStats.isInitialized ? ' with RAG enhancement' : ''}. Ask away! 🎉
        </Text>

        {conversation.slice(1).map((msg, index) => (
          <EnhancedMessageBubble
            key={index}
            message={msg}
            index={index + 1}
            tokensPerSecond={tokensPerSecond}
            onToggleContext={onToggleContext}
            onToggleThought={onToggleThought}
            userBubbleStyle={userBubbleStyle}
            llamaBubbleStyle={llamaBubbleStyle}
          />
        ))}
      </View>

      {/* Debug Panel */}
      <DebugPanel
        ragStats={ragStats}
        onRunDiagnostics={onRunDiagnostics}
        onClearCaches={onClearCaches}
        docCount={customDocCount || getOptimalChunkCount(selectedGGUF)}
        onDocCountChange={onDocCountChange}
        selectedModel={selectedGGUF}
        onTestTerm={onTestTerm}
      />

      {/* Document Manager Modal */}
      <DocumentManager
        visible={showDocumentManager}
        onClose={() => setShowDocumentManager(false)}
        onDocumentAdded={onDocumentAdded}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  chatWrapper: {
    flex: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subtitle2: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 16,
    color: "#93C5FD",
  },
  documentManagerRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  documentManagerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  documentManagerButtonText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  chatContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    marginVertical: 12,
    color: "#64748B",
  },
});

export default ConversationPage;