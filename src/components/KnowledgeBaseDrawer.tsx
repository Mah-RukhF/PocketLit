/**
 * KnowledgeBaseDrawer.tsx
 * Slide-out drawer for managing the Knowledge Base (documents)
 * Includes internal view switching for document list and add document views
 */

import React, { useRef, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Animated,
  Dimensions,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getTheme, ThemeColors } from '../utils/Theme';
import { pick, types, isErrorWithCode, errorCodes } from '@react-native-documents/picker';
import RAGService from '../services/RAGService';
import DocumentProcessor from '../utils/DocumentProcessor';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.85, 360);

interface Document {
  id: string;
  title: string;
  contentLength: number;
  timestamp: string;
  type?: string;
}

interface KnowledgeBaseDrawerProps {
  visible: boolean;
  onClose: () => void;
  ragEnabled: boolean;
  onToggleRAG: () => void;
  documents: Document[];
  onDocumentAdded: () => void;
  onRemoveDocument: (docId: string) => void;
  baseDocumentCount?: number;
  isDarkMode?: boolean;
}

type ActiveView = 'list' | 'add';

export const KnowledgeBaseDrawer: React.FC<KnowledgeBaseDrawerProps> = ({
  visible,
  onClose,
  ragEnabled,
  onToggleRAG,
  documents,
  onDocumentAdded,
  onRemoveDocument,
  baseDocumentCount = 0,
  isDarkMode = true,
}) => {
  const slideAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Internal view state
  const [activeView, setActiveView] = useState<ActiveView>('list');
  const [isLoading, setIsLoading] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');

  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      // Reset to list view when drawer closes
      setTimeout(() => {
        setActiveView('list');
        setShowTextInput(false);
        setTextTitle('');
        setTextContent('');
      }, 200);
    }
  }, [visible, slideAnim, fadeAnim]);

  const formatCharCount = (count: number): string => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}k chars`;
    }
    return `${count} chars`;
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const handleRemoveDocument = (docId: string) => {
    onRemoveDocument(docId);
  };

  const handlePickDocument = async () => {
    try {
      setIsLoading(true);

      const result = await pick({
        type: [
          types.plainText,
          types.json,
          types.csv,
          types.xls,
          types.xlsx
        ],
        mode: 'import',
      });

      if (result && result.length > 0) {
        const file = result[0];

        // Validate file size
        try {
          DocumentProcessor.validateFileSize(file.size);
        } catch (error: any) {
          Alert.alert('File Too Large', error.message);
          return;
        }

        // Process the document
        const processedDoc = await DocumentProcessor.processDocument(
          file.localUri || file.uri,
          file.type,
          file.name
        );

        // Add to RAG system
        const addResult = await RAGService.addDocument(processedDoc);

        if (addResult.success) {
          Alert.alert(
            'Document Added',
            `Successfully added "${processedDoc.title}" to your knowledge base.`,
            [{
              text: 'OK',
              onPress: () => {
                onDocumentAdded();
                setActiveView('list');
              }
            }]
          );
        }
      }
    } catch (error: any) {
      if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
        // User cancelled, do nothing
      } else {
        console.error('Document picker error:', error);
        Alert.alert('Error', `Failed to process document: ${error.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTextDocument = async () => {
    if (!textTitle.trim() || !textContent.trim()) {
      Alert.alert('Missing Information', 'Please provide both title and content.');
      return;
    }

    try {
      setIsLoading(true);

      const documentData = {
        title: textTitle.trim(),
        content: textContent.trim(),
        type: 'text/plain',
        source: 'manual_input'
      };

      const result = await RAGService.addDocument(documentData);

      if (result.success) {
        Alert.alert(
          'Document Added',
          `Successfully added "${documentData.title}" to your knowledge base.`,
          [{
            text: 'OK',
            onPress: () => {
              setTextTitle('');
              setTextContent('');
              setShowTextInput(false);
              onDocumentAdded();
              setActiveView('list');
            }
          }]
        );
      }
    } catch (error: any) {
      console.error('Failed to add text document:', error);
      Alert.alert('Error', `Failed to add document: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackFromAdd = () => {
    setActiveView('list');
    setShowTextInput(false);
    setTextTitle('');
    setTextContent('');
  };

  if (!visible) return null;

  // Render Add Document View
  const renderAddDocumentView = () => (
    <>
      {/* Header */}
      <View style={themedStyles.header}>
        <TouchableOpacity onPress={handleBackFromAdd} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={themedStyles.title}>Add Document</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.addDocumentContent} showsVerticalScrollIndicator={false}>
        {/* Pick File Button */}
        <TouchableOpacity
          style={themedStyles.primaryButton}
          onPress={handlePickDocument}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          <Icon name="file" size={20} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Pick File</Text>
        </TouchableOpacity>

        {/* Add Text Button */}
        <TouchableOpacity
          style={themedStyles.secondaryButton}
          onPress={() => setShowTextInput(!showTextInput)}
          disabled={isLoading}
          activeOpacity={0.7}
        >
          <Icon name="edit-2" size={20} color={theme.primary} />
          <Text style={[styles.secondaryButtonText, { color: theme.primary }]}>
            {showTextInput ? 'Hide Text Input' : 'Add Text'}
          </Text>
        </TouchableOpacity>

        {/* Text Input Section */}
        {showTextInput && (
          <View style={themedStyles.textInputSection}>
            <TextInput
              style={themedStyles.titleInput}
              placeholder="Document title..."
              placeholderTextColor={theme.placeholder}
              value={textTitle}
              onChangeText={setTextTitle}
            />
            <TextInput
              style={themedStyles.contentInput}
              placeholder="Document content..."
              placeholderTextColor={theme.placeholder}
              value={textContent}
              onChangeText={setTextContent}
              multiline
              textAlignVertical="top"
            />
            <View style={styles.textInputButtons}>
              <TouchableOpacity
                style={styles.cancelTextButton}
                onPress={() => {
                  setShowTextInput(false);
                  setTextTitle('');
                  setTextContent('');
                }}
              >
                <Text style={[styles.cancelTextButtonText, { color: theme.textSecondary }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={themedStyles.addTextButton}
                onPress={handleAddTextDocument}
                disabled={isLoading || !textTitle.trim() || !textContent.trim()}
              >
                <Text style={styles.addTextButtonText}>Add Document</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Supported Formats */}
        <View style={themedStyles.supportedFormatsContainer}>
          <Text style={themedStyles.supportedFormatsTitle}>Supported Formats</Text>
          <Text style={themedStyles.supportedFormatsText}>
            • Plain text (.txt, .md, .log){'\n'}
            • JSON files (.json){'\n'}
            • CSV files (.csv){'\n'}
            • Excel files (.xlsx, .xls){'\n'}
            • Manual text input
          </Text>
        </View>
      </ScrollView>

      {/* Loading Overlay */}
      {isLoading && (
        <View style={themedStyles.loadingOverlay}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={themedStyles.loadingText}>Processing document...</Text>
        </View>
      )}
    </>
  );

  // Render Document List View
  const renderListView = () => (
    <>
      {/* Header */}
      <View style={themedStyles.header}>
        <TouchableOpacity onPress={onClose} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={themedStyles.title}>Knowledge Base</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Toggle */}
      <View style={themedStyles.toggleContainer}>
        <Text style={themedStyles.toggleLabel}>Use in conversations</Text>
        <Switch
          value={ragEnabled}
          onValueChange={onToggleRAG}
          trackColor={{ false: theme.border, true: '#93C5FD' }}
          thumbColor={ragEnabled ? '#3B82F6' : '#FFFFFF'}
          ios_backgroundColor={theme.border}
        />
      </View>

      <View style={themedStyles.divider} />

      {/* Base Knowledge Base Indicator */}
      {baseDocumentCount > 0 && (
        <View style={themedStyles.baseKnowledgeContainer}>
          <View style={themedStyles.baseKnowledgeIcon}>
            <Icon name="database" size={16} color={theme.primary} />
          </View>
          <View style={styles.baseKnowledgeInfo}>
            <Text style={themedStyles.baseKnowledgeTitle}>Built-in Knowledge</Text>
            <Text style={themedStyles.baseKnowledgeDescription}>
              {baseDocumentCount.toLocaleString()} documents available for retrieval
            </Text>
          </View>
        </View>
      )}

      <View style={themedStyles.divider} />

      {/* Documents Section */}
      <View style={styles.sectionHeader}>
        <Text style={themedStyles.sectionTitle}>YOUR DOCUMENTS</Text>
        <Text style={themedStyles.documentCount}>{documents.length}</Text>
      </View>

      <ScrollView style={styles.documentList} showsVerticalScrollIndicator={false}>
        {documents.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={themedStyles.emptyTitle}>No documents yet</Text>
            <Text style={themedStyles.emptyDescription}>
              Add files or text to build your Knowledge Base
            </Text>
          </View>
        ) : (
          documents.map((doc) => (
            <View key={doc.id} style={themedStyles.documentCard}>
              <View style={styles.documentInfo}>
                <Text style={themedStyles.documentTitle} numberOfLines={1}>
                  {doc.title}
                </Text>
                <View style={styles.documentMeta}>
                  <Text style={themedStyles.documentMetaText}>
                    {formatCharCount(doc.contentLength)}
                  </Text>
                  <Text style={themedStyles.metaSeparator}>·</Text>
                  <Text style={themedStyles.documentMetaText}>
                    {formatTimestamp(doc.timestamp)}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleRemoveDocument(doc.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.deleteButtonText}>×</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Document Button */}
      <View style={themedStyles.footer}>
        <TouchableOpacity
          style={themedStyles.addButton}
          onPress={() => setActiveView('add')}
          activeOpacity={0.7}
        >
          <Text style={themedStyles.addButtonIcon}>+</Text>
          <Text style={themedStyles.addButtonText}>Add Document</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <Pressable style={styles.overlayPressable} onPress={onClose} />

        <Animated.View
          style={[
            themedStyles.drawer,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          {activeView === 'list' ? renderListView() : renderAddDocumentView()}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  overlayPressable: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  baseKnowledgeInfo: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  documentList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  documentInfo: {
    flex: 1,
    marginRight: 12,
  },
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    fontSize: 18,
    color: '#EF4444',
    fontWeight: '600',
    lineHeight: 20,
  },
  // Add Document View styles
  addDocumentContent: {
    flex: 1,
    padding: 20,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  textInputButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 12,
  },
  cancelTextButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelTextButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  addTextButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    drawer: {
      width: DRAWER_WIDTH,
      backgroundColor: theme.background,
      height: '100%',
      shadowColor: '#000',
      shadowOffset: { width: -2, height: 0 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: 60,
      paddingBottom: 16,
      backgroundColor: theme.surface,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.textPrimary,
      flex: 1,
      textAlign: 'center',
    },
    baseKnowledgeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 14,
      backgroundColor: theme.primaryLight,
    },
    baseKnowledgeIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    baseKnowledgeTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.primary,
      marginBottom: 2,
    },
    baseKnowledgeDescription: {
      fontSize: 12,
      color: theme.textSecondary,
    },
    toggleContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      backgroundColor: theme.surface,
    },
    toggleLabel: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.textPrimary,
    },
    divider: {
      height: 1,
      backgroundColor: theme.border,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
      letterSpacing: 0.5,
    },
    documentCount: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textTertiary,
      backgroundColor: theme.surfaceSecondary,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
      overflow: 'hidden',
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 8,
    },
    emptyDescription: {
      fontSize: 14,
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
    },
    documentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    documentTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 4,
    },
    documentMetaText: {
      fontSize: 12,
      color: theme.textSecondary,
    },
    metaSeparator: {
      fontSize: 12,
      color: theme.textTertiary,
      marginHorizontal: 6,
    },
    footer: {
      padding: 16,
      paddingBottom: 32,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryLight,
      borderRadius: 12,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: theme.primary,
      borderStyle: 'dashed',
    },
    addButtonIcon: {
      fontSize: 20,
      color: theme.primary,
      fontWeight: '600',
      marginRight: 8,
    },
    addButtonText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.primary,
    },
    // Add Document View themed styles
    primaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#3B82F6',
      borderRadius: 12,
      paddingVertical: 14,
      marginBottom: 12,
    },
    secondaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
      borderRadius: 12,
      paddingVertical: 14,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.primary,
    },
    textInputSection: {
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
    },
    titleInput: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      color: theme.textPrimary,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      marginBottom: 12,
    },
    contentInput: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      color: theme.textPrimary,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      minHeight: 150,
    },
    addTextButton: {
      backgroundColor: '#3B82F6',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 8,
    },
    supportedFormatsContainer: {
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 12,
      padding: 16,
    },
    supportedFormatsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 8,
    },
    supportedFormatsText: {
      fontSize: 13,
      color: theme.textSecondary,
      lineHeight: 20,
    },
    loadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.background + 'F0',
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      marginTop: 12,
      fontSize: 16,
      color: theme.textSecondary,
    },
  });

export default KnowledgeBaseDrawer;
