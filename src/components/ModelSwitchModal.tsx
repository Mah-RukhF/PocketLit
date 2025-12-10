/**
 * ModelSwitchModal.tsx
 * Confirmation modal for switching models when there's an existing conversation
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { getTheme, ThemeColors } from '../utils/Theme';

interface ModelSwitchModalProps {
  visible: boolean;
  onClose: () => void;
  newModelName: string;
  hasExistingConversation: boolean;
  contextWarning: string | null;
  onKeepConversation: () => void;
  onStartFresh: () => void;
  isDarkMode?: boolean;
}

type ConversationChoice = 'keep' | 'fresh';

export const ModelSwitchModal: React.FC<ModelSwitchModalProps> = ({
  visible,
  onClose,
  newModelName,
  hasExistingConversation,
  contextWarning,
  onKeepConversation,
  onStartFresh,
  isDarkMode = true,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<ConversationChoice>('keep');

  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  const handleSwitch = () => {
    if (selectedChoice === 'keep') {
      onKeepConversation();
    } else {
      onStartFresh();
    }
  };

  const getDisplayName = (modelName: string): string => {
    // Extract friendly name from GGUF filename
    return modelName
      .replace(/-Q[0-9].*\.gguf$/i, '')
      .replace(/\.gguf$/i, '')
      .replace(/-/g, ' ')
      .replace(/Instruct/i, '')
      .trim();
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
          <Text style={themedStyles.title}>Switch to {getDisplayName(newModelName)}?</Text>

          {hasExistingConversation && (
            <View style={styles.choicesContainer}>
              <TouchableOpacity
                style={[
                  themedStyles.choiceOption,
                  selectedChoice === 'keep' && themedStyles.choiceOptionSelected,
                ]}
                onPress={() => setSelectedChoice('keep')}
                activeOpacity={0.7}
              >
                <View style={styles.radioContainer}>
                  <View
                    style={[
                      themedStyles.radioOuter,
                      selectedChoice === 'keep' && themedStyles.radioOuterSelected,
                    ]}
                  >
                    {selectedChoice === 'keep' && <View style={themedStyles.radioInner} />}
                  </View>
                  <Text style={themedStyles.choiceLabel}>Keep current conversation</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  themedStyles.choiceOption,
                  selectedChoice === 'fresh' && themedStyles.choiceOptionSelected,
                ]}
                onPress={() => setSelectedChoice('fresh')}
                activeOpacity={0.7}
              >
                <View style={styles.radioContainer}>
                  <View
                    style={[
                      themedStyles.radioOuter,
                      selectedChoice === 'fresh' && themedStyles.radioOuterSelected,
                    ]}
                  >
                    {selectedChoice === 'fresh' && <View style={themedStyles.radioInner} />}
                  </View>
                  <Text style={themedStyles.choiceLabel}>Start fresh</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}

          {contextWarning && (
            <View style={themedStyles.warningContainer}>
              <Text style={themedStyles.warningText}>{contextWarning}</Text>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={themedStyles.cancelButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={themedStyles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={themedStyles.switchButton}
              onPress={handleSwitch}
              activeOpacity={0.7}
            >
              <Text style={styles.switchButtonText}>Switch</Text>
            </TouchableOpacity>
          </View>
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
    padding: 24,
  },
  choicesContainer: {
    marginBottom: 16,
  },
  radioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  switchButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

// Dynamic styles based on theme
const createThemedStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    modalContainer: {
      backgroundColor: theme.background,
      borderRadius: 16,
      padding: 24,
      width: '100%',
      maxWidth: 340,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 8,
    },
    title: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 20,
      textAlign: 'center',
    },
    choiceOption: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 10,
      marginBottom: 8,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
    },
    choiceOptionSelected: {
      backgroundColor: theme.primaryLight,
      borderColor: theme.primary,
    },
    radioOuter: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    radioOuterSelected: {
      borderColor: theme.primary,
    },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.primary,
    },
    choiceLabel: {
      fontSize: 15,
      color: theme.textPrimary,
      fontWeight: '500',
    },
    warningContainer: {
      backgroundColor: theme.warning + '20',
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
      borderLeftWidth: 3,
      borderLeftColor: theme.warning,
    },
    warningText: {
      fontSize: 13,
      color: theme.warning,
      lineHeight: 18,
    },
    cancelButton: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 10,
      backgroundColor: theme.surfaceSecondary,
    },
    cancelButtonText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    switchButton: {
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 10,
      backgroundColor: theme.primary,
    },
  });

export default ModelSwitchModal;
