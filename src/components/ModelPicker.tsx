/**
 * ModelPicker.tsx
 * Modal dropdown for selecting models with inline quality sliders
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { QualitySlider } from './QualitySlider';
import {
  QualityLevel,
  getDownloadedQualities,
  buildGGUFFilename,
  extractModelBaseName,
} from '../utils/QualityMapping';
import { MODEL_FORMATS, MODEL_CONFIGS } from '../config/ModelConfig';
import { getTheme, ThemeColors } from '../utils/Theme';

interface ModelPickerProps {
  visible: boolean;
  onClose: () => void;
  selectedModel: string | null;
  selectedQuality: QualityLevel;
  downloadedModels: string[];
  onModelSelect: (modelBaseName: string, quality: QualityLevel) => void;
  onDeleteModel: (modelFilename: string) => void;
  isDownloading: boolean;
  downloadProgress: number;
  currentlyDownloadingModel: string | null;
  isModelLoading: boolean;
  currentlyLoadingModel: string | null;
  onCancelDownload: () => void;
  isDarkMode?: boolean;
}

interface ModelState {
  [modelLabel: string]: QualityLevel;
}

// Helper function to compute initial quality states
const computeInitialQualities = (downloadedModels: string[]): ModelState => {
  const initialStates: ModelState = {};
  MODEL_FORMATS.forEach((model) => {
    const downloadedQualities = getDownloadedQualities(model.label, downloadedModels);
    // Default to the highest downloaded quality, or 'quality' if nothing downloaded
    if (downloadedQualities.includes('quality')) {
      initialStates[model.label] = 'quality';
    } else if (downloadedQualities.includes('balanced')) {
      initialStates[model.label] = 'balanced';
    } else if (downloadedQualities.includes('speed')) {
      initialStates[model.label] = 'speed';
    } else {
      initialStates[model.label] = 'quality'; // Default for undownloaded
    }
  });
  return initialStates;
};

export const ModelPicker: React.FC<ModelPickerProps> = ({
  visible,
  onClose,
  selectedModel,
  selectedQuality,
  downloadedModels,
  onModelSelect,
  onDeleteModel,
  isDownloading,
  downloadProgress,
  currentlyDownloadingModel,
  isModelLoading,
  currentlyLoadingModel,
  onCancelDownload,
  isDarkMode = true,
}) => {
  // Track quality selection per model - initialize synchronously to avoid layout jump
  const [modelQualities, setModelQualities] = useState<ModelState>(() =>
    computeInitialQualities(downloadedModels)
  );

  // Get window dimensions for fixed height calculation
  const { height: windowHeight } = useWindowDimensions();
  const modalHeight = windowHeight * 0.8; // 80% of screen height

  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme, modalHeight), [theme, modalHeight]);

  // Update quality states when downloadedModels changes (but not on mount)
  useEffect(() => {
    // Only update if downloadedModels actually changes after initial mount
    setModelQualities(computeInitialQualities(downloadedModels));
  }, [downloadedModels]);

  const handleQualityChange = (modelLabel: string, quality: QualityLevel) => {
    setModelQualities((prev) => ({
      ...prev,
      [modelLabel]: quality,
    }));
  };

  const handleModelPress = (modelLabel: string) => {
    const quality = modelQualities[modelLabel] || 'quality';
    onModelSelect(modelLabel, quality);
  };

  const isModelLoaded = (modelLabel: string): boolean => {
    if (!selectedModel) return false;
    const currentBase = extractModelBaseName(selectedModel);
    // Use exact match on the full model label to avoid "Gemma-3" matching both Gemma models
    return currentBase.toLowerCase() === modelLabel.toLowerCase();
  };

  const isQualityLoaded = (modelLabel: string, quality: QualityLevel): boolean => {
    if (!isModelLoaded(modelLabel)) return false;
    return selectedQuality === quality;
  };

  const handleDeletePress = (modelLabel: string, quality: QualityLevel) => {
    const filename = buildGGUFFilename(modelLabel, quality);
    const isLoaded = isQualityLoaded(modelLabel, quality);

    Alert.alert(
      'Delete Model',
      `Are you sure you want to delete this model?\n\n${modelLabel} (${quality})${isLoaded ? '\n\nThis model is currently loaded and will be unloaded.' : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteModel(filename),
        },
      ]
    );
  };

  const isModelDownloading = (modelLabel: string): boolean => {
    if (!currentlyDownloadingModel || !isDownloading) return false;
    const downloadingBase = extractModelBaseName(currentlyDownloadingModel);
    return downloadingBase.toLowerCase() === modelLabel.toLowerCase();
  };

  const isModelBeingLoaded = (modelLabel: string): boolean => {
    if (!currentlyLoadingModel || !isModelLoading) return false;
    const loadingBase = extractModelBaseName(currentlyLoadingModel);
    return loadingBase.toLowerCase() === modelLabel.toLowerCase();
  };

  const getModelSize = (modelLabel: string): string => {
    // Extract size from model name
    const match = modelLabel.match(/(\d+\.?\d*)[BM]/i);
    if (match) {
      return match[0].toUpperCase();
    }
    return '';
  };

  const getContextWindow = (modelLabel: string): string => {
    const config = MODEL_CONFIGS[modelLabel];
    if (config) {
      const ctx = config.contextWindow;
      if (ctx >= 100000) return `${Math.round(ctx / 1000)}K`;
      if (ctx >= 1000) return `${Math.round(ctx / 1000)}K`;
      return `${ctx}`;
    }
    return '';
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={themedStyles.modalContainer} onPress={(e) => e.stopPropagation()}>
          <View style={themedStyles.header}>
            <Text style={themedStyles.title}>Select Model</Text>
            <TouchableOpacity onPress={onClose} style={themedStyles.closeButton}>
              <Text style={themedStyles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modelList}
            contentContainerStyle={styles.modelListContent}
            showsVerticalScrollIndicator={false}
          >
            {MODEL_FORMATS.map((model) => {
              const quality = modelQualities[model.label] || 'quality';
              const downloadedQualities = getDownloadedQualities(model.label, downloadedModels);
              const isCurrentQualityDownloaded = downloadedQualities.includes(quality);
              const loaded = isModelLoaded(model.label);
              const qualityLoaded = isQualityLoaded(model.label, quality);
              const downloading = isModelDownloading(model.label);
              const loading = isModelBeingLoaded(model.label);
              const size = getModelSize(model.label);
              const context = getContextWindow(model.label);

              return (
                <View key={model.label} style={styles.modelCard}>
                  <TouchableOpacity
                    style={[
                      themedStyles.modelCardContent,
                      loaded && themedStyles.modelCardLoaded,
                    ]}
                    onPress={() => handleModelPress(model.label)}
                    disabled={downloading || loading}
                    activeOpacity={0.7}
                  >
                    <View style={styles.modelHeader}>
                      <View style={styles.modelTitleRow}>
                        <Text style={themedStyles.modelName}>{model.label}</Text>
                        {model.recommended && (
                          <View style={styles.recommendedBadge}>
                            <Text style={styles.recommendedText}>Recommended</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.statusIndicators}>
                        {loaded && !loading && (
                          <View style={styles.loadedIndicator}>
                            <Text style={styles.loadedText}>✓</Text>
                          </View>
                        )}
                        {downloading && (
                          <View style={styles.downloadingContainer}>
                            <ActivityIndicator size="small" color={theme.primary} />
                            <Text style={themedStyles.downloadingText}>
                              {Math.round(downloadProgress)}%
                            </Text>
                          </View>
                        )}
                        {loading && !downloading && (
                          <View style={styles.downloadingContainer}>
                            <ActivityIndicator size="small" color={theme.primary} />
                            <Text style={themedStyles.loadingText}>Loading...</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.modelMeta}>
                      {size && <Text style={themedStyles.metaText}>{size}</Text>}
                      {size && context && <Text style={themedStyles.metaSeparator}>·</Text>}
                      {context && <Text style={themedStyles.metaText}>{context} context</Text>}
                    </View>

                    <Text style={themedStyles.modelDescription}>{model.description}</Text>

                    <View style={styles.qualityRow}>
                      <QualitySlider
                        value={quality}
                        onChange={(q) => handleQualityChange(model.label, q)}
                        disabled={downloading}
                        downloadedQualities={downloadedQualities}
                        showDownloadIndicators={true}
                        isDarkMode={isDarkMode}
                      />
                    </View>

                    <View style={styles.actionRow}>
                      {downloading ? (
                        <>
                          <Text style={themedStyles.downloadingStatusText}>
                            Downloading... {Math.round(downloadProgress)}%
                          </Text>
                          <TouchableOpacity
                            style={styles.cancelDownloadButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              onCancelDownload();
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.cancelDownloadText}>Cancel</Text>
                          </TouchableOpacity>
                        </>
                      ) : isCurrentQualityDownloaded ? (
                        <>
                          <Text style={qualityLoaded ? themedStyles.readyText : themedStyles.switchQualityText}>
                            {qualityLoaded
                              ? 'Currently loaded'
                              : loaded
                                ? 'Tap to switch quality'
                                : 'Tap to load'}
                          </Text>
                          <TouchableOpacity
                            style={themedStyles.deleteButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              handleDeletePress(model.label, quality);
                            }}
                            activeOpacity={0.7}
                          >
                            <Icon name="trash-2" size={16} color={theme.error} />
                          </TouchableOpacity>
                        </>
                      ) : (
                        <Text style={themedStyles.downloadText}>
                          Tap to download & load
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modelList: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  modelListContent: {
    paddingBottom: 24,
  },
  modelCard: {
    marginBottom: 12,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  modelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    flex: 1,
    gap: 8,
  },
  recommendedBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  recommendedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16A34A',
    textTransform: 'uppercase',
  },
  statusIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadedIndicator: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadedText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  downloadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modelMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  qualityRow: {
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cancelDownloadButton: {
    backgroundColor: '#EF4444',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  cancelDownloadText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors, modalHeight: number) =>
  StyleSheet.create({
    modalContainer: {
      backgroundColor: theme.background,
      borderRadius: 20,
      width: '100%',
      maxWidth: 400,
      height: modalHeight,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeButtonText: {
      fontSize: 24,
      color: theme.textSecondary,
      lineHeight: 28,
    },
    modelCardContent: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    modelCardLoaded: {
      backgroundColor: theme.primaryLight,
      borderColor: theme.primary,
    },
    modelName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    downloadingText: {
      fontSize: 12,
      color: theme.primary,
      fontWeight: '600',
    },
    loadingText: {
      fontSize: 12,
      color: theme.primary,
      fontWeight: '600',
    },
    metaText: {
      fontSize: 12,
      color: theme.textSecondary,
      fontWeight: '500',
    },
    metaSeparator: {
      fontSize: 12,
      color: theme.textTertiary,
      marginHorizontal: 6,
    },
    modelDescription: {
      fontSize: 13,
      color: theme.textSecondary,
      marginBottom: 12,
    },
    readyText: {
      fontSize: 13,
      color: theme.success,
      fontWeight: '500',
    },
    switchQualityText: {
      fontSize: 13,
      color: theme.warning,
      fontWeight: '500',
    },
    downloadText: {
      fontSize: 13,
      color: theme.primary,
      fontWeight: '500',
    },
    downloadingStatusText: {
      fontSize: 13,
      color: theme.primary,
      fontWeight: '500',
    },
    deleteButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

export default ModelPicker;
