/**
 * KnowledgeBaseDrawer.tsx
 * Slide-out drawer for managing the Knowledge Base (documents)
 */

import React, { useRef, useEffect, useMemo } from 'react';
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
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getTheme, ThemeColors } from '../utils/Theme';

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
  onAddDocument: () => void;
  onRemoveDocument: (docId: string) => void;
  baseDocumentCount?: number;
  isDarkMode?: boolean;
}

export const KnowledgeBaseDrawer: React.FC<KnowledgeBaseDrawerProps> = ({
  visible,
  onClose,
  ragEnabled,
  onToggleRAG,
  documents,
  onAddDocument,
  onRemoveDocument,
  baseDocumentCount = 0,
  isDarkMode = true,
}) => {
  const slideAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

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

  if (!visible) return null;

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
              onPress={onAddDocument}
              activeOpacity={0.7}
            >
              <Text style={themedStyles.addButtonIcon}>+</Text>
              <Text style={themedStyles.addButtonText}>Add Document</Text>
            </TouchableOpacity>
          </View>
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
  });

export default KnowledgeBaseDrawer;
