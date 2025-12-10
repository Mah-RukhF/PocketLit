/**
 * SettingsScreen.tsx
 * Settings screen with grouped sections
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const AppLogo = require('../assets/logo.png');
import { DebugPanel } from '../components/RAGComponents';
import {
  RetrievalAmount,
  RETRIEVAL_LABELS,
  RETRIEVAL_DESCRIPTIONS,
  extractModelBaseName,
} from '../utils/QualityMapping';
import { getTheme, ThemeColors } from '../utils/Theme';

interface SettingsScreenProps {
  onClose: () => void;

  // Chat
  selectedModel: string | null;
  onClearConversation: () => void;

  // Appearance
  isDarkMode: boolean;
  onToggleDarkMode: () => void;

  // Knowledge Base
  retrievalAmount: RetrievalAmount;
  onRetrievalAmountChange: (amount: RetrievalAmount) => void;
  onManageDocuments: () => void;
  documentCount: number;

  // Research
  researchModeEnabled: boolean;
  onToggleResearchMode: () => void;
  isExperimentRunning: boolean;
  experimentProgress: {
    current: number;
    total: number;
    percentage: number;
    currentModel?: string;
    currentConfig?: string;
    currentQuery?: string;
    estimatedTimeRemaining?: string;
  } | null;
  onStartPerformanceExperiment: () => void;
  onCancelExperiment: () => void;
  onStartQualityExperiment: () => void;
  isRunningQualityExperiments: boolean;

  // Debug
  ragStats: any;
  onRunDiagnostics: () => void;
  onClearCaches: () => void;
  customDocCount: number | null;
  onDocCountChange: (count: number | null) => void;
  onTestTerm: (term: string) => void;
}

const RETRIEVAL_OPTIONS: RetrievalAmount[] = ['light', 'medium', 'heavy'];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onClose,
  selectedModel,
  onClearConversation,
  isDarkMode,
  onToggleDarkMode,
  retrievalAmount,
  onRetrievalAmountChange,
  onManageDocuments,
  documentCount,
  researchModeEnabled,
  onToggleResearchMode,
  isExperimentRunning,
  experimentProgress,
  onStartPerformanceExperiment,
  onCancelExperiment,
  onStartQualityExperiment,
  isRunningQualityExperiments,
  ragStats,
  onRunDiagnostics,
  onClearCaches,
  customDocCount,
  onDocCountChange,
  onTestTerm,
}) => {
  const [versionTapCount, setVersionTapCount] = useState(0);

  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  const getDisplayModelName = (): string => {
    if (!selectedModel) return 'None';
    const baseName = extractModelBaseName(selectedModel);
    return baseName.replace(/-/g, ' ').replace(/Instruct/i, '').trim();
  };

  const handleClearConversation = () => {
    Alert.alert(
      'Clear Conversation',
      'Are you sure you want to clear the current conversation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: onClearConversation,
        },
      ]
    );
  };

  const handleVersionTap = () => {
    const newCount = versionTapCount + 1;
    if (newCount >= 7) {
      // Toggle research mode (which includes metrics and experiments)
      onToggleResearchMode();
      setVersionTapCount(0);
    } else {
      setVersionTapCount(newCount);
    }
  };

  const handleStartPerformance = () => {
    Alert.alert(
      'Start Performance Experiment',
      'This will run a comprehensive performance test across multiple models and configurations. This may take 30-60 minutes.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start', onPress: onStartPerformanceExperiment },
      ]
    );
  };

  const handleStartQuality = () => {
    Alert.alert(
      'Start Quality Experiment',
      'This will run quality evaluation tests. This may take 15-30 minutes.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start', onPress: onStartQualityExperiment },
      ]
    );
  };

  return (
    <SafeAreaView style={themedStyles.container}>
      {/* Header */}
      <View style={themedStyles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Icon name="arrow-left" size={24} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={themedStyles.headerTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* App Logo Header */}
        <View style={styles.logoHeader}>
          <Image
            source={AppLogo}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={themedStyles.appName}>GoLLM</Text>
          <Text style={themedStyles.appTagline}>On-device AI, your way</Text>
        </View>

        {/* CHAT Section */}
        <View style={styles.section}>
          <Text style={themedStyles.sectionTitle}>CHAT</Text>
          <View style={themedStyles.sectionContent}>
            <View style={styles.settingRow}>
              <Text style={themedStyles.settingLabel}>Current Model</Text>
              <Text style={themedStyles.settingValue}>{getDisplayModelName()}</Text>
            </View>
            <View style={themedStyles.divider} />
            <TouchableOpacity
              style={styles.settingRowButton}
              onPress={handleClearConversation}
              activeOpacity={0.7}
            >
              <Text style={themedStyles.settingLabel}>Clear Conversation</Text>
              <View style={themedStyles.clearButton}>
                <Text style={styles.clearButtonText}>Clear</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* APPEARANCE Section */}
        <View style={styles.section}>
          <Text style={themedStyles.sectionTitle}>APPEARANCE</Text>
          <View style={themedStyles.sectionContent}>
            <View style={styles.settingRowSwitch}>
              <View>
                <Text style={themedStyles.settingLabel}>Dark Mode</Text>
                <Text style={themedStyles.settingDescription}>
                  {isDarkMode ? 'Dark theme enabled' : 'Light theme enabled'}
                </Text>
              </View>
              <Switch
                value={isDarkMode}
                onValueChange={onToggleDarkMode}
                trackColor={{ false: '#E2E8F0', true: '#93C5FD' }}
                thumbColor={isDarkMode ? '#3B82F6' : '#FFFFFF'}
                ios_backgroundColor="#E2E8F0"
              />
            </View>
          </View>
        </View>

        {/* KNOWLEDGE BASE Section */}
        <View style={styles.section}>
          <Text style={themedStyles.sectionTitle}>KNOWLEDGE BASE</Text>
          <View style={themedStyles.sectionContent}>
            <View style={styles.settingRowVertical}>
              <Text style={themedStyles.settingLabel}>Retrieval Amount</Text>
              <Text style={themedStyles.settingDescription}>
                {RETRIEVAL_DESCRIPTIONS[retrievalAmount]}
              </Text>
              <View style={styles.retrievalOptions}>
                {RETRIEVAL_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      themedStyles.retrievalOption,
                      retrievalAmount === option && themedStyles.retrievalOptionSelected,
                    ]}
                    onPress={() => onRetrievalAmountChange(option)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        themedStyles.retrievalOptionText,
                        retrievalAmount === option && themedStyles.retrievalOptionTextSelected,
                      ]}
                    >
                      {RETRIEVAL_LABELS[option]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={themedStyles.divider} />
            <TouchableOpacity
              style={styles.settingRowButton}
              onPress={onManageDocuments}
              activeOpacity={0.7}
            >
              <View style={styles.settingLabelRow}>
                <Text style={themedStyles.settingLabel}>Manage Documents</Text>
                <View style={themedStyles.badge}>
                  <Text style={themedStyles.badgeText}>{documentCount}</Text>
                </View>
              </View>
              <Icon name="chevron-right" size={20} color={theme.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* RESEARCH Section - Only visible when research mode enabled via 7-tap */}
        {researchModeEnabled && (
          <View style={styles.section}>
            <Text style={themedStyles.sectionTitle}>RESEARCH</Text>
            <View style={themedStyles.sectionContent}>
              <View style={styles.experimentSection}>
                <Text style={themedStyles.experimentTitle}>EXPERIMENTS</Text>

                {isExperimentRunning || isRunningQualityExperiments ? (
                  <View style={themedStyles.experimentRunning}>
                    <View style={styles.experimentProgress}>
                      <ActivityIndicator size="small" color={theme.primary} />
                      <Text style={themedStyles.experimentProgressText}>
                        {experimentProgress
                          ? `${experimentProgress.current}/${experimentProgress.total} (${Math.round(experimentProgress.percentage)}%)`
                          : 'Running...'}
                      </Text>
                    </View>
                    {experimentProgress?.currentModel && (
                      <Text style={themedStyles.experimentDetail}>
                        Model: {experimentProgress.currentModel}
                      </Text>
                    )}
                    {experimentProgress?.estimatedTimeRemaining && (
                      <Text style={themedStyles.experimentDetail}>
                        ETA: {experimentProgress.estimatedTimeRemaining}
                      </Text>
                    )}
                    <TouchableOpacity
                      style={themedStyles.cancelExperimentButton}
                      onPress={onCancelExperiment}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelExperimentText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.experimentButtons}>
                    {/* Performance experiments require Android-only features (Perfetto, system metrics) */}
                    {Platform.OS === 'android' && (
                      <TouchableOpacity
                        style={themedStyles.experimentButton}
                        onPress={handleStartPerformance}
                        activeOpacity={0.7}
                      >
                        <Icon name="activity" size={18} color={theme.accent} />
                        <Text style={themedStyles.experimentButtonText}>Performance</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[
                        themedStyles.experimentButton,
                        Platform.OS === 'ios' && styles.experimentButtonFull,
                      ]}
                      onPress={handleStartQuality}
                      activeOpacity={0.7}
                    >
                      <Icon name="check-circle" size={18} color={theme.accent} />
                      <Text style={themedStyles.experimentButtonText}>Quality</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Disable Research Mode Button */}
              <View style={themedStyles.divider} />
              <TouchableOpacity
                style={styles.settingRowButton}
                onPress={onToggleResearchMode}
                activeOpacity={0.7}
              >
                <Text style={themedStyles.settingLabel}>Disable Research Mode</Text>
                <View style={themedStyles.clearButton}>
                  <Text style={styles.clearButtonText}>Disable</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ABOUT Section */}
        <View style={styles.section}>
          <Text style={themedStyles.sectionTitle}>ABOUT</Text>
          <View style={themedStyles.sectionContent}>
            <TouchableOpacity
              style={styles.settingRow}
              onPress={handleVersionTap}
              activeOpacity={1}
            >
              <Text style={themedStyles.settingLabel}>Version</Text>
              <Text style={themedStyles.settingValue}>1.0.0</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Debug Panel - visible when research mode enabled */}
        {researchModeEnabled && (
          <View style={styles.section}>
            <Text style={themedStyles.sectionTitle}>DEBUG</Text>
            <View style={themedStyles.debugPanelContainer}>
              <DebugPanel
                ragStats={ragStats}
                onRunDiagnostics={onRunDiagnostics}
                onClearCaches={onClearCaches}
                docCount={customDocCount || 5}
                onDocCountChange={onDocCountChange}
                selectedModel={selectedModel}
                onTestTerm={onTestTerm}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  logoHeader: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 8,
  },
  logoImage: {
    width: 72,
    height: 72,
    borderRadius: 16,
    marginBottom: 12,
  },
  section: {
    marginBottom: 24,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingRowButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingRowSwitch: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingRowVertical: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  settingLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
  retrievalOptions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  experimentSection: {
    padding: 16,
  },
  experimentButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  experimentButtonFull: {
    flex: undefined,
    width: '100%',
  },
  experimentProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  cancelExperimentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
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
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.headerBackground,
      borderBottomWidth: 1,
      borderBottomColor: theme.headerBorder,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    appName: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.textPrimary,
      marginBottom: 4,
    },
    appTagline: {
      fontSize: 14,
      color: theme.textSecondary,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 8,
      marginLeft: 4,
    },
    sectionContent: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
    },
    settingLabel: {
      fontSize: 16,
      color: theme.textPrimary,
    },
    settingValue: {
      fontSize: 16,
      color: theme.textSecondary,
    },
    settingDescription: {
      fontSize: 13,
      color: theme.textTertiary,
      marginTop: 2,
    },
    divider: {
      height: 1,
      backgroundColor: theme.border,
      marginLeft: 16,
    },
    clearButton: {
      backgroundColor: theme.errorLight,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 8,
    },
    badge: {
      backgroundColor: theme.primaryLight,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 10,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    retrievalOption: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: theme.surfaceSecondary,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.border,
    },
    retrievalOptionSelected: {
      backgroundColor: theme.primaryLight,
      borderColor: theme.primary,
    },
    retrievalOptionText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    retrievalOptionTextSelected: {
      color: theme.primary,
      fontWeight: '600',
    },
    experimentTitle: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.textTertiary,
      letterSpacing: 0.5,
      marginBottom: 12,
    },
    experimentButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.accentLight,
      paddingVertical: 14,
      borderRadius: 12,
      gap: 8,
      borderWidth: 1,
      borderColor: theme.accent,
    },
    experimentButtonText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.accent,
    },
    experimentRunning: {
      alignItems: 'center',
      padding: 16,
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 12,
    },
    experimentProgressText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.primary,
    },
    experimentDetail: {
      fontSize: 13,
      color: theme.textSecondary,
      marginBottom: 4,
    },
    cancelExperimentButton: {
      marginTop: 12,
      paddingVertical: 10,
      paddingHorizontal: 24,
      backgroundColor: theme.errorLight,
      borderRadius: 10,
    },
    debugPanelContainer: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
    },
  });

export default SettingsScreen;
