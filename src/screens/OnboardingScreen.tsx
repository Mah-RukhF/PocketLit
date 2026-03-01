/**
 * OnboardingScreen.tsx
 * First-run screen for selecting and downloading an initial model
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { QualitySlider } from '../components/QualitySlider';
import { QualityLevel, getDownloadedQualities } from '../utils/QualityMapping';
import { MODEL_CONFIGS } from '../config/ModelConfig';
import { getTheme, ThemeColors } from '../utils/Theme';

interface OnboardingScreenProps {
  onComplete: (model: string, quality: QualityLevel) => void;
  downloadedModels: string[];
  isDownloading: boolean;
  downloadProgress: number;
  downloadingModel: string | null;
  onCancelDownload: () => void;
  isDarkMode?: boolean;
}

interface RecommendedModel {
  label: string;
  friendlyName: string;
  description: string;
  size: string;
}

const RECOMMENDED_MODELS: RecommendedModel[] = [
  {
    label: 'Llama-3.2-1B-Instruct',
    friendlyName: 'Llama 3.2',
    description: 'Best overall balance of speed and quality',
    size: '1B',
  },
  {
    label: 'Qwen2.5-0.5B-Instruct',
    friendlyName: 'Qwen 2.5',
    description: 'Fast and efficient for quick responses',
    size: '0.5B',
  },
  {
    label: 'Gemma-3-270m-it',
    friendlyName: 'Gemma Mini',
    description: 'Ultra-compact for limited storage',
    size: '270M',
  },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onComplete,
  downloadedModels,
  isDownloading,
  downloadProgress,
  downloadingModel,
  onCancelDownload,
  isDarkMode = true,
}) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  const [selectedQualities, setSelectedQualities] = useState<Record<string, QualityLevel>>(() => {
    const initial: Record<string, QualityLevel> = {};
    RECOMMENDED_MODELS.forEach((model) => {
      initial[model.label] = 'quality'; // Default to highest quality
    });
    return initial;
  });

  const handleQualityChange = (modelLabel: string, quality: QualityLevel) => {
    setSelectedQualities((prev) => ({
      ...prev,
      [modelLabel]: quality,
    }));
  };

  const handleSelectModel = (modelLabel: string) => {
    const quality = selectedQualities[modelLabel] || 'quality';
    onComplete(modelLabel, quality);
  };

  const isModelDownloading = (modelLabel: string): boolean => {
    if (!downloadingModel || !isDownloading) return false;
    return downloadingModel.toLowerCase().includes(modelLabel.toLowerCase().split('-')[0]);
  };

  const getContextWindow = (modelLabel: string): string => {
    const config = MODEL_CONFIGS[modelLabel];
    if (config) {
      const ctx = config.contextWindow;
      if (ctx >= 100000) return `${Math.round(ctx / 1000)}K context`;
      if (ctx >= 1000) return `${Math.round(ctx / 1000)}K context`;
      return `${ctx} context`;
    }
    return '';
  };

  return (
    <SafeAreaView style={themedStyles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={themedStyles.title}>Choose a model to start</Text>
          <Text style={themedStyles.subtitle}>
            Select a model to download. You can change this later.
          </Text>
        </View>

        <View style={styles.modelList}>
          {RECOMMENDED_MODELS.map((model) => {
            const quality = selectedQualities[model.label] || 'quality';
            const downloadedQualities = getDownloadedQualities(model.label, downloadedModels);
            const isCurrentQualityDownloaded = downloadedQualities.includes(quality);
            const downloading = isModelDownloading(model.label);
            const context = getContextWindow(model.label);

            return (
              <View key={model.label} style={themedStyles.modelCard}>
                <View style={styles.modelHeader}>
                  <View style={styles.modelTitleRow}>
                    <Text style={themedStyles.modelName}>{model.friendlyName}</Text>
                    <View style={themedStyles.sizeBadge}>
                      <Text style={themedStyles.sizeText}>{model.size}</Text>
                    </View>
                  </View>
                  {context && <Text style={themedStyles.contextText}>{context}</Text>}
                </View>

                <Text style={themedStyles.modelDescription}>{model.description}</Text>

                <View style={styles.qualitySection}>
                  <Text style={themedStyles.qualityLabel}>Quality</Text>
                  <QualitySlider
                    value={quality}
                    onChange={(q) => handleQualityChange(model.label, q)}
                    disabled={downloading}
                    downloadedQualities={downloadedQualities}
                    showDownloadIndicators={true}
                    isDarkMode={isDarkMode}
                  />
                </View>

                {downloading ? (
                  <View style={styles.downloadingRow}>
                    <View style={[styles.selectButton, styles.selectButtonDownloading, styles.downloadingButton]}>
                      <View style={styles.downloadingContent}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.selectButtonText}>
                          Downloading... {Math.round(downloadProgress)}%
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={onCancelDownload}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[
                      styles.selectButton,
                      isCurrentQualityDownloaded && styles.selectButtonReady,
                    ]}
                    onPress={() => handleSelectModel(model.label)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.selectButtonText}>
                      {isCurrentQualityDownloaded ? 'Start with this model' : 'Download & Start'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={themedStyles.footerText}>
            More models available in Settings after setup
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  modelList: {
    gap: 16,
  },
  modelHeader: {
    marginBottom: 8,
  },
  modelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  qualitySection: {
    marginBottom: 16,
  },
  selectButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectButtonDownloading: {
    backgroundColor: '#60A5FA',
  },
  selectButtonReady: {
    backgroundColor: '#10B981',
  },
  downloadingRow: {
    flexDirection: 'row',
    gap: 10,
  },
  downloadingButton: {
    flex: 1,
  },
  downloadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cancelButton: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  selectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: theme.textPrimary,
      marginBottom: 8,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 16,
      color: theme.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
    },
    modelCard: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.border,
    },
    modelName: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    sizeBadge: {
      backgroundColor: theme.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 8,
    },
    sizeText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    contextText: {
      fontSize: 13,
      color: theme.textSecondary,
    },
    modelDescription: {
      fontSize: 15,
      color: theme.textSecondary,
      lineHeight: 21,
      marginBottom: 16,
    },
    qualityLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.textSecondary,
      marginBottom: 8,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    footerText: {
      fontSize: 14,
      color: theme.textTertiary,
    },
  });

export default OnboardingScreen;
