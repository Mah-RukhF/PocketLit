/**
 * QualitySlider.tsx
 * A 3-position segmented control for selecting model quality (Speed/Balanced/Quality)
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import {
  QualityLevel,
  QUALITY_LABELS,
} from '../utils/QualityMapping';
import { getTheme, ThemeColors } from '../utils/Theme';

interface QualitySliderProps {
  value: QualityLevel;
  onChange: (value: QualityLevel) => void;
  disabled?: boolean;
  compact?: boolean;
  downloadedQualities?: QualityLevel[];
  showDownloadIndicators?: boolean;
  isDarkMode?: boolean;
}

const QUALITY_OPTIONS: QualityLevel[] = ['speed', 'balanced', 'quality'];

export const QualitySlider: React.FC<QualitySliderProps> = ({
  value,
  onChange,
  disabled = false,
  compact = false,
  downloadedQualities = [],
  showDownloadIndicators = false,
  isDarkMode = true,
}) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  const containerStyle: ViewStyle = compact
    ? themedStyles.containerCompact
    : themedStyles.container;

  return (
    <View style={[containerStyle, disabled && styles.containerDisabled]}>
      {QUALITY_OPTIONS.map((option, index) => {
        const isSelected = value === option;
        const isDownloaded = downloadedQualities.includes(option);
        const isFirst = index === 0;
        const isLast = index === QUALITY_OPTIONS.length - 1;

        return (
          <TouchableOpacity
            key={option}
            style={[
              compact ? styles.optionCompact : styles.option,
              isSelected && themedStyles.optionSelected,
              isFirst && styles.optionFirst,
              isLast && styles.optionLast,
              disabled && styles.optionDisabled,
            ]}
            onPress={() => !disabled && onChange(option)}
            disabled={disabled}
            activeOpacity={0.7}
          >
            <View style={styles.optionContent}>
              {showDownloadIndicators && (
                <View
                  style={[
                    styles.downloadIndicator,
                    isDownloaded
                      ? styles.downloadIndicatorFilled
                      : themedStyles.downloadIndicatorEmpty,
                    isSelected && styles.downloadIndicatorSelected,
                  ]}
                />
              )}
              <Text
                style={[
                  compact ? themedStyles.labelCompact : themedStyles.label,
                  isSelected && themedStyles.labelSelected,
                  disabled && themedStyles.labelDisabled,
                ]}
              >
                {compact ? QUALITY_LABELS[option].charAt(0) : QUALITY_LABELS[option]}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

// Static styles that don't change with theme
const styles = StyleSheet.create({
  containerDisabled: {
    opacity: 0.5,
  },
  option: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  optionCompact: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  optionFirst: {
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  optionLast: {
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  optionDisabled: {
    opacity: 0.6,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  downloadIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  downloadIndicatorFilled: {
    backgroundColor: '#10B981',
  },
  downloadIndicatorSelected: {
    // Keep the same color when selected
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 10,
      padding: 3,
    },
    containerCompact: {
      flexDirection: 'row',
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 8,
      padding: 2,
    },
    optionSelected: {
      backgroundColor: theme.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    downloadIndicatorEmpty: {
      backgroundColor: theme.textTertiary,
    },
    label: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    labelCompact: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    labelSelected: {
      color: theme.textPrimary,
      fontWeight: '600',
    },
    labelDisabled: {
      color: theme.textTertiary,
    },
  });

export default QualitySlider;
