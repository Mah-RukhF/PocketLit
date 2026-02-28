/**
 * ExperimentRunningScreen.tsx
 * Displays experiment progress and locks user into this screen until complete/cancelled
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getTheme, ThemeColors } from '../utils/Theme';

type ExperimentType = 'performance' | 'quality';

interface ExperimentProgress {
  current: number;
  total: number | null;
  percentage: number | null;
  currentModel?: string;
  currentConfig?: string;
  currentQuery?: string;
  estimatedTimeRemaining?: string;
  sessionsCompleted?: number;
  batteryLevel?: number;
  thermalTemperature?: number;
  currentSession?: number;
  battery?: number;
  temperature?: number;
}

interface ExperimentRunningScreenProps {
  experimentType: ExperimentType;
  progress: ExperimentProgress | null;
  onCancel: () => void;
  isDarkMode: boolean;
}

export const ExperimentRunningScreen: React.FC<ExperimentRunningScreenProps> = ({
  experimentType,
  progress,
  onCancel,
  isDarkMode,
}) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  const title = experimentType === 'performance'
    ? 'Performance Experiment'
    : 'Quality Experiment';

  return (
    <SafeAreaView style={themedStyles.container}>
      {/* Header */}
      <View style={themedStyles.header}>
        <View style={styles.headerPlaceholder} />
        <Text style={themedStyles.headerTitle}>{title}</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Status Icon */}
        <View style={themedStyles.statusContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={themedStyles.statusText}>Running...</Text>
        </View>

        {/* Progress Info */}
        {progress && (
          <View style={themedStyles.progressCard}>
            {/* Progress Bar - Quality experiments only (when percentage available) */}
            {experimentType === 'quality' && progress.percentage != null && (
              <View style={styles.progressBarContainer}>
                <View style={themedStyles.progressBarBackground}>
                  <View
                    style={[
                      themedStyles.progressBarFill,
                      { width: `${Math.min(progress.percentage, 100)}%` },
                    ]}
                  />
                </View>
                <Text style={themedStyles.progressPercentage}>
                  {Math.round(progress.percentage)}%
                </Text>
              </View>
            )}

            {/* Progress Details */}
            <View style={styles.progressDetails}>
              {/* Quality experiment progress */}
              {experimentType === 'quality' && (
                <>
                  <View style={styles.progressRow}>
                    <Icon name="layers" size={16} color={theme.textSecondary} />
                    <Text style={themedStyles.progressLabel}>Progress:</Text>
                    <Text style={themedStyles.progressValue}>
                      {progress.current} / {progress.total}
                    </Text>
                  </View>

                  {progress.currentModel && (
                    <View style={styles.progressRow}>
                      <Icon name="cpu" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Model:</Text>
                      <Text style={themedStyles.progressValue} numberOfLines={1}>
                        {progress.currentModel}
                      </Text>
                    </View>
                  )}

                  {progress.currentConfig && (
                    <View style={styles.progressRow}>
                      <Icon name="settings" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Config:</Text>
                      <Text style={themedStyles.progressValue}>
                        {progress.currentConfig}
                      </Text>
                    </View>
                  )}

                  {progress.currentQuery && (
                    <View style={styles.progressRow}>
                      <Icon name="message-circle" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Query:</Text>
                      <Text style={themedStyles.progressValue} numberOfLines={1}>
                        {progress.currentQuery.substring(0, 30)}...
                      </Text>
                    </View>
                  )}
                </>
              )}

              {/* Performance experiment info - battery-driven, shows session and inference count */}
              {experimentType === 'performance' && (
                <>
                  <View style={styles.progressRow}>
                    <Icon name="layers" size={16} color={theme.textSecondary} />
                    <Text style={themedStyles.progressLabel}>Inference:</Text>
                    <Text style={themedStyles.progressValue}>
                      {progress.current}
                    </Text>
                  </View>

                  {(progress.currentSession ?? progress.sessionsCompleted) !== undefined && (
                    <View style={styles.progressRow}>
                      <Icon name="repeat" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Session:</Text>
                      <Text style={themedStyles.progressValue}>
                        {progress.currentSession ?? progress.sessionsCompleted}
                      </Text>
                    </View>
                  )}

                  {(progress.battery ?? progress.batteryLevel) !== undefined && (
                    <View style={styles.progressRow}>
                      <Icon name="battery" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Battery:</Text>
                      <Text style={themedStyles.progressValue}>
                        {progress.battery ?? progress.batteryLevel}%
                      </Text>
                    </View>
                  )}

                  {(progress.temperature ?? progress.thermalTemperature) !== undefined && (
                    <View style={styles.progressRow}>
                      <Icon name="thermometer" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Temp:</Text>
                      <Text style={themedStyles.progressValue}>
                        {progress.temperature ?? progress.thermalTemperature}°C
                      </Text>
                    </View>
                  )}

                  {progress.currentModel && (
                    <View style={styles.progressRow}>
                      <Icon name="cpu" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Model:</Text>
                      <Text style={themedStyles.progressValue} numberOfLines={1}>
                        {progress.currentModel}
                      </Text>
                    </View>
                  )}

                  {progress.currentConfig && (
                    <View style={styles.progressRow}>
                      <Icon name="settings" size={16} color={theme.textSecondary} />
                      <Text style={themedStyles.progressLabel}>Config:</Text>
                      <Text style={themedStyles.progressValue}>
                        {progress.currentConfig}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          </View>
        )}

        {/* Warning Message */}
        <View style={themedStyles.warningCard}>
          <Icon name="alert-triangle" size={20} color={theme.warning} />
          <Text style={themedStyles.warningText}>
            Keep the app open and device awake. Do not navigate away or the experiment may be interrupted.
          </Text>
        </View>

        {/* Cancel Button */}
        <TouchableOpacity
          style={themedStyles.cancelButton}
          onPress={onCancel}
          activeOpacity={0.7}
        >
          <Icon name="x-circle" size={20} color="#FFF" />
          <Text style={styles.cancelButtonText}>Cancel Experiment</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  headerPlaceholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  progressDetails: {
    width: '100%',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  cancelButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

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
      paddingVertical: 16,
      backgroundColor: theme.headerBackground,
      borderBottomWidth: 1,
      borderBottomColor: theme.headerBorder,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    statusContainer: {
      alignItems: 'center',
      marginBottom: 30,
    },
    statusText: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.primary,
      marginTop: 12,
    },
    progressCard: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.border,
    },
    progressBarBackground: {
      flex: 1,
      height: 8,
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 4,
      overflow: 'hidden',
      marginRight: 12,
    },
    progressBarFill: {
      height: '100%',
      backgroundColor: theme.primary,
      borderRadius: 4,
    },
    progressPercentage: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.primary,
      width: 45,
      textAlign: 'right',
    },
    progressLabel: {
      fontSize: 14,
      color: theme.textSecondary,
      flex: 1,
    },
    progressValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.textPrimary,
      flex: 2,
      textAlign: 'right',
    },
    warningCard: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.warningLight || 'rgba(245, 158, 11, 0.1)',
      borderRadius: 12,
      padding: 16,
      marginBottom: 30,
      gap: 12,
    },
    warningText: {
      flex: 1,
      fontSize: 13,
      color: theme.warning || '#F59E0B',
      lineHeight: 18,
    },
    cancelButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.error || '#EF4444',
      paddingVertical: 14,
      paddingHorizontal: 24,
      borderRadius: 12,
      gap: 8,
      width: '100%',
    },
  });

export default ExperimentRunningScreen;
