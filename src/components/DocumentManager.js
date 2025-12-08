// src/components/DocumentManager.js - Document management interface
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  Platform
} from 'react-native';
import * as DocumentPicker from '@react-native-documents/picker';
import Icon from 'react-native-vector-icons/FontAwesome';
import RAGService from '../services/RAGService';
import DocumentProcessor from '../utils/DocumentProcessor';
import { getTheme } from '../utils/Theme';

const DocumentManager = ({ visible, onClose, onDocumentAdded, isDarkMode = false }) => {
  const [userDocuments, setUserDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [textTitle, setTextTitle] = useState('');
  const [textContent, setTextContent] = useState('');

  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  useEffect(() => {
    if (visible) {
      loadUserDocuments();
    }
  }, [visible]);

  const loadUserDocuments = () => {
    try {
      const docs = RAGService.getUserDocuments();
      setUserDocuments(docs);
    } catch (error) {
      console.error('Failed to load user documents:', error);
    }
  };

  const handlePickDocument = async () => {
    try {
      setIsLoading(true);
      
      console.log('🔍 Attempting to open document picker...');
      console.log('📱 Platform:', Platform.OS);
      console.log('📋 DocumentPicker available:', !!DocumentPicker);
      console.log('📋 DocumentPicker object:', DocumentPicker);
      console.log('📋 DocumentPicker.pick available:', typeof DocumentPicker.pick);
      console.log('📋 DocumentPicker.types available:', !!DocumentPicker.types);
      console.log('📋 Available methods:', Object.keys(DocumentPicker));
      
      const result = await DocumentPicker.pick({
        type: [
          DocumentPicker.types.plainText,
          DocumentPicker.types.json,
          DocumentPicker.types.csv,
          // DocumentPicker.types.pdf, // Not supported yet
          DocumentPicker.types.xls,
          DocumentPicker.types.xlsx
        ],
        copyTo: 'documentDirectory'
      });
      
      console.log('✅ Document picker result:', result);

      if (result && result.length > 0) {
        const file = result[0];
        
        // Validate file size
        try {
          DocumentProcessor.validateFileSize(file.size);
        } catch (error) {
          Alert.alert('File Too Large', error.message);
          return;
        }

        // Process the document
        const processedDoc = await DocumentProcessor.processDocument(
          file.fileCopyUri || file.uri,
          file.type,
          file.name
        );

        // Add to enhanced RAG system with native indexing
        const addResult = await RAGService.addDocument(processedDoc);
        
        if (addResult.success) {
          Alert.alert(
            'Document Added',
            `Successfully added "${processedDoc.title}" to your knowledge base.\n\nWords: ${processedDoc.wordCount}\nCharacters: ${processedDoc.characterCount}`,
            [{ text: 'OK', onPress: () => {
              loadUserDocuments();
              onDocumentAdded && onDocumentAdded();
            }}]
          );
        }
      }
    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
        console.log('Document picker cancelled');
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
          [{ text: 'OK', onPress: () => {
            setTextTitle('');
            setTextContent('');
            setShowTextInput(false);
            loadUserDocuments();
            onDocumentAdded && onDocumentAdded();
          }}]
        );
      }
    } catch (error) {
      console.error('Failed to add text document:', error);
      Alert.alert('Error', `Failed to add document: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveDocument = (docId, docTitle) => {
    Alert.alert(
      'Remove Document',
      `Are you sure you want to remove "${docTitle}" from your knowledge base?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            try {
              await RAGService.removeUserDocument(docId);
              loadUserDocuments();
              Alert.alert('Success', 'Document removed successfully.');
            } catch (error) {
              Alert.alert('Error', `Failed to remove document: ${error.message}`);
            }
          }
        }
      ]
    );
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleDateString() + ' ' + 
           new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={themedStyles.container}>
        <View style={themedStyles.header}>
          <Text style={themedStyles.title}>Document Manager</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="times" size={24} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Add Document Section */}
          <View style={styles.section}>
            <Text style={themedStyles.sectionTitle}>Add Documents</Text>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handlePickDocument}
              disabled={isLoading}
            >
              <Icon name="file-o" size={20} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Pick File</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, themedStyles.secondaryButton]}
              onPress={() => setShowTextInput(!showTextInput)}
              disabled={isLoading}
            >
              <Icon name="edit" size={20} color={theme.primary} />
              <Text style={[styles.actionButtonText, themedStyles.secondaryButtonText]}>Add Text</Text>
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
                  numberOfLines={8}
                />
                <View style={styles.textInputButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowTextInput(false);
                      setTextTitle('');
                      setTextContent('');
                    }}
                  >
                    <Text style={themedStyles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.addButton}
                    onPress={handleAddTextDocument}
                    disabled={isLoading}
                  >
                    <Text style={styles.addButtonText}>Add Document</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* Documents List */}
          <View style={styles.section}>
            <Text style={themedStyles.sectionTitle}>
              Your Documents ({userDocuments.length})
            </Text>

            {userDocuments.length === 0 ? (
              <View style={styles.emptyState}>
                <Icon name="folder-open-o" size={48} color={theme.textTertiary} />
                <Text style={themedStyles.emptyStateText}>No documents added yet</Text>
                <Text style={themedStyles.emptyStateSubtext}>
                  Add documents to enhance your AI's knowledge base
                </Text>
              </View>
            ) : (
              userDocuments.map((doc) => (
                <View key={doc.id} style={themedStyles.documentItem}>
                  <View style={styles.documentInfo}>
                    <Text style={themedStyles.documentTitle}>{doc.title}</Text>
                    <Text style={themedStyles.documentMeta}>
                      {doc.type} • {doc.contentLength} chars • {formatTimestamp(doc.timestamp)}
                    </Text>
                    <Text style={themedStyles.documentPreview}>{doc.contentPreview}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveDocument(doc.id, doc.title)}
                  >
                    <Icon name="trash-o" size={16} color={theme.error} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          {/* Supported Formats */}
          <View style={styles.section}>
            <Text style={themedStyles.sectionTitle}>Supported Formats</Text>
            <Text style={themedStyles.supportedFormats}>
              • Plain text (.txt, .md, .log)
              {'\n'}• JSON files (.json)
              {'\n'}• CSV files (.csv)
              {'\n'}• Excel files (.xlsx, .xls)
              {'\n'}• Manual text input
            </Text>
          </View>
        </ScrollView>

        {isLoading && (
          <View style={themedStyles.loadingOverlay}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={themedStyles.loadingText}>Processing document...</Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: '#3B82F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  textInputButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  documentInfo: {
    flex: 1,
  },
  removeButton: {
    padding: 8,
    alignSelf: 'flex-start',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
      backgroundColor: theme.headerBackground,
    },
    title: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 12,
    },
    secondaryButton: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.primary,
    },
    secondaryButtonText: {
      color: theme.primary,
    },
    textInputSection: {
      marginTop: 16,
      padding: 16,
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 8,
    },
    titleInput: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      color: theme.textPrimary,
      borderRadius: 6,
      padding: 12,
      fontSize: 16,
      marginBottom: 12,
    },
    contentInput: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      color: theme.textPrimary,
      borderRadius: 6,
      padding: 12,
      fontSize: 16,
      minHeight: 120,
      textAlignVertical: 'top',
      marginBottom: 12,
    },
    cancelButtonText: {
      color: theme.textSecondary,
      fontSize: 14,
      fontWeight: '500',
    },
    documentItem: {
      flexDirection: 'row',
      backgroundColor: theme.surface,
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    documentTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 4,
    },
    documentMeta: {
      fontSize: 12,
      color: theme.textSecondary,
      marginBottom: 4,
    },
    documentPreview: {
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 18,
    },
    emptyStateText: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.textSecondary,
      marginTop: 12,
    },
    emptyStateSubtext: {
      fontSize: 14,
      color: theme.textTertiary,
      textAlign: 'center',
      marginTop: 4,
    },
    supportedFormats: {
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 20,
    },
    loadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.background + 'E6', // 90% opacity
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      marginTop: 12,
      fontSize: 16,
      color: theme.textSecondary,
    },
  });

export default DocumentManager;
