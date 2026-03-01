/**
 * ExperimentConfigScreen.tsx
 * Configure experiment parameters before running Performance or Quality experiments
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  TextInput,
  Modal,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { getTheme, ThemeColors } from '../utils/Theme';
import {
  experimentConfigService,
  AVAILABLE_MODELS,
  AVAILABLE_QUANTIZATIONS,
  RAG_CONFIGS,
} from '../services/ExperimentConfigService';

type ExperimentType = 'performance' | 'quality';

interface ExperimentConfigScreenProps {
  onClose: () => void;
  isDarkMode: boolean;
  downloadedModels: string[];
  onStartExperiment: (type: ExperimentType) => void;
  initialExperimentType?: ExperimentType;
}

interface QuestionItem {
  id: string;
  query: string;
  pisaLevel: number;
  category: string;
  selected: boolean;
  inDefaultSet: boolean;
}

export const ExperimentConfigScreen: React.FC<ExperimentConfigScreenProps> = ({
  onClose,
  isDarkMode,
  downloadedModels,
  onStartExperiment,
  initialExperimentType = 'performance',
}) => {
  const theme = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const themedStyles = useMemo(() => createThemedStyles(theme), [theme]);

  // State - use initialExperimentType to set the starting tab
  // iOS only supports quality experiments (no Perfetto/system metrics access)
  const [experimentType, setExperimentType] = useState<ExperimentType>(
    Platform.OS === 'ios' ? 'quality' : initialExperimentType
  );
  // For performance: single model/quant (stored as first element of array for compatibility)
  // For quality: multi-select arrays
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [selectedQuants, setSelectedQuants] = useState<string[]>([]);
  const [selectedRAGConfigs, setSelectedRAGConfigs] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [batteryThreshold, setBatteryThreshold] = useState(30);
  const [thermalThreshold, setThermalThreshold] = useState(50);
  const [repetitions, setRepetitions] = useState(3);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['models', 'rag', 'thresholds', 'repetitions']));

  // Preset values for segmented button controls
  // 98% option for quick testing during development
  const batteryOptions = [20, 25, 30, 35, 40, 45, 50, 98];
  const thermalOptions = [40, 45, 50, 55];
  const repetitionOptions = [1, 2, 3, 5, 7, 10];

  // Helper: is this performance mode (single-select for model/quant)?
  const isSingleSelectMode = experimentType === 'performance';

  // Initialize service and load current config with defaults for initial experiment type
  useEffect(() => {
    const initService = async () => {
      await experimentConfigService.initialize();
      // Reset queries to defaults for the initial experiment type
      experimentConfigService.resetQueriesToDefaults(initialExperimentType);
      loadCurrentConfig();
    };
    initService();
  }, []);

  // Reset queries to defaults and reload config when experiment type changes (tab switch)
  useEffect(() => {
    experimentConfigService.resetQueriesToDefaults(experimentType);
    loadCurrentConfig();
  }, [experimentType]);

  // Parse downloaded models into a Map of model -> Set of quants
  // e.g., "Llama-3.2-1B-Instruct-Q8_0.gguf" -> Map("Llama-3.2-1B-Instruct" -> Set(["Q8_0"]))
  const downloadedCombinations = useMemo(() => {
    const combinations = new Map<string, Set<string>>();

    for (const filename of downloadedModels) {
      // Parse "ModelName-QuantSuffix.gguf" - handle Q4_K_M, Q5_K_M, Q8_0
      // Pattern: match Q followed by digit, then _K_M or _0
      const match = filename.match(/^(.+)-(Q[45]_K_M|Q8_0)\.gguf$/i);
      if (match) {
        const [, modelId, quant] = match;
        if (!combinations.has(modelId)) {
          combinations.set(modelId, new Set());
        }
        combinations.get(modelId)!.add(quant.toUpperCase());
      }
    }
    return combinations;
  }, [downloadedModels]);

  // Check if model has ANY of the selected quants (for filtering)
  const isModelAvailableForSelectedQuants = useCallback((modelId: string) => {
    if (selectedQuants.length === 0) {
      // No quant selected - check if model has any quant at all
      return downloadedCombinations.has(modelId);
    }

    const modelQuants = downloadedCombinations.get(modelId);
    if (!modelQuants) return false;

    // In quality mode with multiple quants, model must have ALL selected quants
    // In performance mode (single quant), model must have that quant
    return selectedQuants.every(qId => {
      const quantSuffix = qId.replace('.gguf', '').toUpperCase();
      return modelQuants.has(quantSuffix);
    });
  }, [downloadedCombinations, selectedQuants]);

  // Get count of available models for current quant selection
  const availableModelCount = useMemo(() => {
    return AVAILABLE_MODELS.filter(m => isModelAvailableForSelectedQuants(m.id)).length;
  }, [isModelAvailableForSelectedQuants]);

  // Legacy helper for backwards compatibility
  const checkModelDownloaded = useCallback((modelId: string) => {
    return downloadedCombinations.has(modelId);
  }, [downloadedCombinations]);

  const loadCurrentConfig = useCallback(() => {
    const config = experimentType === 'performance'
      ? experimentConfigService.getPerformanceConfig()
      : experimentConfigService.getQualityConfig();

    // Filter models to only those that exist in AVAILABLE_MODELS AND are downloaded
    const validModelIds = AVAILABLE_MODELS.map(m => m.id);
    const downloadedModelIds = AVAILABLE_MODELS
      .filter(m => checkModelDownloaded(m.id))
      .map(m => m.id);

    // Only include models that are both valid and downloaded
    const filteredModels = config.models.filter(id =>
      validModelIds.includes(id) && downloadedModelIds.includes(id)
    );

    // If no valid models, default to first downloaded model (if any)
    const modelsToSet = filteredModels.length > 0
      ? filteredModels
      : downloadedModelIds.slice(0, 1);

    setSelectedModels(modelsToSet);
    setSelectedQuants(config.quantizationLevels);
    setSelectedRAGConfigs(config.contextLengths.map(c => c.label));

    const allQuestions = experimentConfigService.getQuestionsForSelection(experimentType);
    setQuestions(allQuestions);

    if (experimentType === 'performance') {
      const perfConfig = experimentConfigService.getPerformanceConfig();
      setBatteryThreshold(perfConfig.batteryStopThreshold);
      setThermalThreshold(perfConfig.thermalPauseThreshold);
    } else {
      const qualConfig = experimentConfigService.getQualityConfig();
      setRepetitions(qualConfig.repetitionsPerConfig);
    }
  }, [experimentType, checkModelDownloaded]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const toggleModel = async (modelId: string) => {
    let newSelection: string[];

    if (isSingleSelectMode) {
      // Performance mode: single select (radio button behavior)
      newSelection = [modelId];
    } else {
      // Quality mode: multi-select (checkbox behavior)
      newSelection = selectedModels.includes(modelId)
        ? selectedModels.filter(m => m !== modelId)
        : [...selectedModels, modelId];

      if (newSelection.length === 0) {
        Alert.alert('Selection Required', 'At least one model must be selected.');
        return;
      }
    }

    setSelectedModels(newSelection);
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceModels(newSelection);
      } else {
        await experimentConfigService.setQualityModels(newSelection);
      }
    } catch (error) {
      console.error('Failed to update models:', error);
    }
  };

  const toggleQuant = async (quantId: string) => {
    // Always single-select (radio button behavior) - quant acts as a filter
    const newQuantSelection = [quantId];

    // Check which currently selected models are still available with new quant
    const quantSuffix = quantId.replace('.gguf', '').toUpperCase();
    const stillAvailableModels = selectedModels.filter(modelId => {
      const modelQuants = downloadedCombinations.get(modelId);
      if (!modelQuants) return false;
      return modelQuants.has(quantSuffix);
    });

    // If some models were deselected, notify the user
    const deselectedCount = selectedModels.length - stillAvailableModels.length;
    if (deselectedCount > 0) {
      const quantName = quantId.replace('.gguf', '');
      Alert.alert(
        'Models Updated',
        `${deselectedCount} model${deselectedCount > 1 ? 's' : ''} deselected (not available in ${quantName})`
      );
    }

    // Update local state (allow empty model selection for filtering UI)
    setSelectedQuants(newQuantSelection);
    if (stillAvailableModels.length !== selectedModels.length) {
      setSelectedModels(stillAvailableModels);
    }

    // Persist to service (only if we have valid selections)
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceQuantizations(newQuantSelection);
        // Only update models in service if there are still models selected
        if (stillAvailableModels.length > 0 && stillAvailableModels.length !== selectedModels.length) {
          await experimentConfigService.setPerformanceModels(stillAvailableModels);
        }
      } else {
        await experimentConfigService.setQualityQuantizations(newQuantSelection);
        // Only update models in service if there are still models selected
        if (stillAvailableModels.length > 0 && stillAvailableModels.length !== selectedModels.length) {
          await experimentConfigService.setQualityModels(stillAvailableModels);
        }
      }
    } catch (error) {
      console.error('Failed to update quantizations:', error);
    }
  };

  const toggleRAGConfig = async (label: string) => {
    const newSelection = selectedRAGConfigs.includes(label)
      ? selectedRAGConfigs.filter(r => r !== label)
      : [...selectedRAGConfigs, label];

    if (newSelection.length === 0) {
      Alert.alert('Selection Required', 'At least one RAG configuration must be selected.');
      return;
    }

    setSelectedRAGConfigs(newSelection);
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceRAGConfigs(newSelection);
      } else {
        await experimentConfigService.setQualityRAGConfigs(newSelection);
      }
    } catch (error) {
      console.error('Failed to update RAG configs:', error);
    }
  };

  const toggleQuestion = async (questionId: string) => {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;

    const newQuestions = questions.map(q =>
      q.id === questionId ? { ...q, selected: !q.selected } : q
    );

    const selectedIds = newQuestions.filter(q => q.selected).map(q => q.id);
    if (selectedIds.length === 0) {
      Alert.alert('Selection Required', 'At least one question must be selected.');
      return;
    }

    setQuestions(newQuestions);
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceQueries(selectedIds);
      } else {
        await experimentConfigService.setQualityQueries(selectedIds);
      }
    } catch (error) {
      console.error('Failed to update questions:', error);
    }
  };

  const selectAllQuestions = async () => {
    const allIds = questions.map(q => q.id);
    const newQuestions = questions.map(q => ({ ...q, selected: true }));
    setQuestions(newQuestions);
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceQueries(allIds);
      } else {
        await experimentConfigService.setQualityQueries(allIds);
      }
    } catch (error) {
      console.error('Failed to select all questions:', error);
    }
  };

  const selectDefaultQuestions = async () => {
    const defaultIds = questions.filter(q => q.inDefaultSet).map(q => q.id);
    const newQuestions = questions.map(q => ({ ...q, selected: q.inDefaultSet }));
    setQuestions(newQuestions);
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceQueries(defaultIds);
      } else {
        await experimentConfigService.setQualityQueries(defaultIds);
      }
    } catch (error) {
      console.error('Failed to reset questions:', error);
    }
  };

  const handleBatteryThresholdChange = async (value: number) => {
    setBatteryThreshold(value);
    try {
      await experimentConfigService.setBatteryStopThreshold(value);
    } catch (error) {
      console.error('Failed to update battery threshold:', error);
    }
  };

  const handleThermalThresholdChange = async (value: number) => {
    setThermalThreshold(value);
    try {
      await experimentConfigService.setThermalPauseThreshold(value);
    } catch (error) {
      console.error('Failed to update thermal threshold:', error);
    }
  };

  const handleRepetitionsChange = async (value: number) => {
    setRepetitions(value);
    try {
      await experimentConfigService.setQualityRepetitions(value);
    } catch (error) {
      console.error('Failed to update repetitions:', error);
    }
  };

  const handleSavePreset = async () => {
    if (!presetName.trim()) {
      Alert.alert('Name Required', 'Please enter a name for this preset.');
      return;
    }

    try {
      await experimentConfigService.savePreset(presetName.trim(), experimentType);
      setPresetModalVisible(false);
      setPresetName('');
      Alert.alert('Success', 'Preset saved successfully.');
    } catch (error) {
      Alert.alert('Error', 'Failed to save preset.');
    }
  };

  const handleLoadPreset = async () => {
    const presets = experimentConfigService.getPresets() as Record<string, { name: string; experimentType: string }>;
    const relevantPresets = Object.entries(presets)
      .filter(([_, p]) => p.experimentType === experimentType)
      .map(([key, p]) => ({ key, name: p.name }));

    if (relevantPresets.length === 0) {
      Alert.alert('No Presets', `No saved ${experimentType} presets found.`);
      return;
    }

    Alert.alert(
      'Load Preset',
      'Select a preset to load:',
      [
        ...relevantPresets.map(p => ({
          text: p.name,
          onPress: async () => {
            try {
              await experimentConfigService.loadPreset(p.key);
              loadCurrentConfig();
              Alert.alert('Success', 'Preset loaded successfully.');
            } catch (error) {
              Alert.alert('Error', 'Failed to load preset.');
            }
          },
        })),
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleResetToDefaults = async () => {
    Alert.alert(
      'Reset to Defaults',
      'This will reset all settings to their default values.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await experimentConfigService.resetToDefaults();
            loadCurrentConfig();
          },
        },
      ]
    );
  };

  const handleStartExperiment = async () => {
    const selectedQuestionCount = questions.filter(q => q.selected).length;

    // Sync current selections to config before starting
    // This ensures the runner uses exactly what the user selected in the UI
    try {
      if (experimentType === 'performance') {
        await experimentConfigService.setPerformanceModels(selectedModels);
        await experimentConfigService.setPerformanceQuantizations(selectedQuants);
      } else {
        await experimentConfigService.setQualityModels(selectedModels);
        await experimentConfigService.setQualityQuantizations(selectedQuants);
      }
    } catch (error) {
      console.error('Failed to sync config before experiment:', error);
    }

    if (experimentType === 'performance') {
      // Performance: single model per charge cycle
      if (selectedModels.length === 0) {
        Alert.alert('Model Required', 'Please select a model for the experiment.');
        return;
      }
      if (selectedQuants.length === 0) {
        Alert.alert('Quantization Required', 'Please select a quantization level.');
        return;
      }

      const modelName = AVAILABLE_MODELS.find(m => m.id === selectedModels[0])?.name || selectedModels[0];
      const quantName = AVAILABLE_QUANTIZATIONS.find(q => q.id === selectedQuants[0])?.name || selectedQuants[0];
      const inferencesPerSession = selectedQuestionCount * selectedRAGConfigs.length;

      Alert.alert(
        'Start Performance Experiment',
        `One Model Per Charge Cycle\n\n` +
        `Model: ${modelName}\n` +
        `Quantization: ${quantName}\n` +
        `RAG Configs: ${selectedRAGConfigs.length}\n` +
        `Questions: ${selectedQuestionCount}\n` +
        `Inferences/Session: ${inferencesPerSession}\n` +
        `Battery: 100% → ${batteryThreshold}%\n\n` +
        `Latin Square rotates RAG order each session. Export after each session.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Start',
            onPress: () => {
              onClose();
              onStartExperiment(experimentType);
            },
          },
        ]
      );
    } else {
      // Quality: multi-model comparison
      const summary = experimentConfigService.getQualityExperimentSummary();

      Alert.alert(
        'Start Quality Experiment',
        `Configuration:\n` +
        `- Models: ${selectedModels.length}\n` +
        `- Quantizations: ${selectedQuants.length}\n` +
        `- RAG Configs: ${selectedRAGConfigs.length}\n` +
        `- Questions: ${selectedQuestionCount}\n` +
        `- Total inferences: ${summary.totalInferences}`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Start',
            onPress: () => {
              onClose();
              onStartExperiment(experimentType);
            },
          },
        ]
      );
    }
  };

  // Group questions by PISA level
  const questionsByLevel = useMemo(() => {
    const grouped: Record<number, QuestionItem[]> = {};
    questions.forEach(q => {
      if (!grouped[q.pisaLevel]) {
        grouped[q.pisaLevel] = [];
      }
      grouped[q.pisaLevel].push(q);
    });
    return grouped;
  }, [questions]);

  const pisaLevelLabels: Record<number, string> = {
    2: 'Level 2 - Baseline',
    3: 'Level 3 - Application',
    4: 'Level 4 - Analysis',
    5: 'Level 5 - Complex',
  };

  const selectedQuestionCount = questions.filter(q => q.selected).length;
  const totalQuestionCount = questions.length;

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
        <Text style={themedStyles.headerTitle}>Experiment Config</Text>
        <TouchableOpacity
          style={styles.headerAction}
          onPress={() => setPresetModalVisible(true)}
          activeOpacity={0.7}
        >
          <Icon name="save" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Experiment Type Toggle - Only show on Android (iOS only supports Quality) */}
        {Platform.OS === 'android' && (
          <View style={styles.section}>
            <View style={themedStyles.typeToggle}>
              <TouchableOpacity
                style={[
                  themedStyles.typeButton,
                  experimentType === 'performance' && themedStyles.typeButtonActive,
                ]}
                onPress={() => setExperimentType('performance')}
              >
                <Icon
                  name="activity"
                  size={16}
                  color={experimentType === 'performance' ? theme.primary : theme.textTertiary}
                />
                <Text
                  style={[
                    themedStyles.typeButtonText,
                    experimentType === 'performance' && themedStyles.typeButtonTextActive,
                  ]}
                >
                  Performance
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  themedStyles.typeButton,
                  experimentType === 'quality' && themedStyles.typeButtonActive,
                ]}
                onPress={() => setExperimentType('quality')}
              >
                <Icon
                  name="check-circle"
                  size={16}
                  color={experimentType === 'quality' ? theme.primary : theme.textTertiary}
                />
                <Text
                  style={[
                    themedStyles.typeButtonText,
                    experimentType === 'quality' && themedStyles.typeButtonTextActive,
                  ]}
                >
                  Quality
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Models Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => toggleSection('models')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionHeaderLeft}>
              <Text style={themedStyles.sectionTitle}>
                {isSingleSelectMode ? 'MODEL (select one)' : 'MODELS'}
              </Text>
              <View style={themedStyles.badge}>
                <Text style={themedStyles.badgeText}>
                  {selectedQuants.length > 0
                    ? `${availableModelCount}/${AVAILABLE_MODELS.length}`
                    : selectedModels.length}
                </Text>
              </View>
            </View>
            <Icon
              name={expandedSections.has('models') ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>

          {expandedSections.has('models') && (
            <View style={themedStyles.sectionContent}>
              {AVAILABLE_MODELS.map((model, index) => {
                const isSelected = selectedModels.includes(model.id);
                const hasAnyDownload = downloadedCombinations.has(model.id);
                const isAvailable = isModelAvailableForSelectedQuants(model.id);
                const modelQuants = downloadedCombinations.get(model.id);

                // Determine description text
                let description = `${model.params} params`;
                if (!hasAnyDownload) {
                  description += ' (not downloaded)';
                } else if (!isAvailable && selectedQuants.length > 0) {
                  const selectedQuantNames = selectedQuants.map(q => q.replace('.gguf', '')).join(', ');
                  description += ` (not in ${selectedQuantNames})`;
                } else if (modelQuants && modelQuants.size > 0) {
                  description += ` • ${[...modelQuants].join(', ')}`;
                }

                return (
                  <React.Fragment key={model.id}>
                    {index > 0 && <View style={themedStyles.divider} />}
                    <TouchableOpacity
                      style={[
                        styles.optionRow,
                        !isAvailable && styles.optionRowDisabled,
                      ]}
                      onPress={() => isAvailable && toggleModel(model.id)}
                      disabled={!isAvailable}
                      activeOpacity={0.7}
                    >
                      <View style={styles.optionInfo}>
                        <Text style={[
                          themedStyles.optionLabel,
                          !isAvailable && themedStyles.optionLabelDisabled,
                        ]}>
                          {model.name}
                        </Text>
                        <Text style={[
                          themedStyles.optionDescription,
                          !isAvailable && themedStyles.optionDescriptionDisabled,
                        ]}>
                          {description}
                        </Text>
                      </View>
                      {isSingleSelectMode ? (
                        // Radio button for performance mode
                        <View style={[
                          themedStyles.radioButton,
                          !isAvailable && themedStyles.radioButtonDisabled,
                        ]}>
                          {isSelected && <View style={themedStyles.radioButtonInner} />}
                        </View>
                      ) : (
                        // Checkbox for quality mode
                        <View style={[
                          themedStyles.checkbox,
                          isSelected && themedStyles.checkboxSelected,
                          !isAvailable && themedStyles.checkboxDisabled,
                        ]}>
                          {isSelected && <Icon name="check" size={14} color="#FFF" />}
                        </View>
                      )}
                    </TouchableOpacity>
                  </React.Fragment>
                );
              })}
            </View>
          )}
        </View>

        {/* Quantization Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => toggleSection('quant')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionHeaderLeft}>
              <Text style={themedStyles.sectionTitle}>
                QUANTIZATION (filter)
              </Text>
              <View style={themedStyles.badge}>
                <Text style={themedStyles.badgeText}>{selectedQuants.length}</Text>
              </View>
            </View>
            <Icon
              name={expandedSections.has('quant') ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>

          {expandedSections.has('quant') && (
            <View style={themedStyles.sectionContent}>
              {AVAILABLE_QUANTIZATIONS.map((quant, index) => {
                const isSelected = selectedQuants.includes(quant.id);
                return (
                  <React.Fragment key={quant.id}>
                    {index > 0 && <View style={themedStyles.divider} />}
                    <TouchableOpacity
                      style={styles.optionRow}
                      onPress={() => toggleQuant(quant.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.optionInfo}>
                        <Text style={themedStyles.optionLabel}>{quant.name}</Text>
                        <Text style={themedStyles.optionDescription}>{quant.description}</Text>
                      </View>
                      <View style={themedStyles.radioButton}>
                        {isSelected && <View style={themedStyles.radioButtonInner} />}
                      </View>
                    </TouchableOpacity>
                  </React.Fragment>
                );
              })}
            </View>
          )}
        </View>

        {/* RAG Configuration Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => toggleSection('rag')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionHeaderLeft}>
              <Text style={themedStyles.sectionTitle}>RAG CONFIGURATIONS</Text>
              <View style={themedStyles.badge}>
                <Text style={themedStyles.badgeText}>{selectedRAGConfigs.length}</Text>
              </View>
            </View>
            <Icon
              name={expandedSections.has('rag') ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>

          {expandedSections.has('rag') && (
            <View style={themedStyles.sectionContent}>
              {RAG_CONFIGS.map((config, index) => {
                const isSelected = selectedRAGConfigs.includes(config.label);
                return (
                  <React.Fragment key={config.label}>
                    {index > 0 && <View style={themedStyles.divider} />}
                    <TouchableOpacity
                      style={styles.optionRow}
                      onPress={() => toggleRAGConfig(config.label)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.optionInfo}>
                        <Text style={themedStyles.optionLabel}>
                          {config.label.replace('_', ' ').toUpperCase()}
                        </Text>
                        <Text style={themedStyles.optionDescription}>
                          {config.description} ({config.tokens} tokens)
                        </Text>
                      </View>
                      <View style={[
                        themedStyles.checkbox,
                        isSelected && themedStyles.checkboxSelected,
                      ]}>
                        {isSelected && <Icon name="check" size={14} color="#FFF" />}
                      </View>
                    </TouchableOpacity>
                  </React.Fragment>
                );
              })}
            </View>
          )}
        </View>

        {/* Questions Section */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => toggleSection('questions')}
            activeOpacity={0.7}
          >
            <View style={styles.sectionHeaderLeft}>
              <Text style={themedStyles.sectionTitle}>QUESTIONS</Text>
              <View style={themedStyles.badge}>
                <Text style={themedStyles.badgeText}>
                  {selectedQuestionCount}/{totalQuestionCount}
                </Text>
              </View>
            </View>
            <Icon
              name={expandedSections.has('questions') ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>

          {expandedSections.has('questions') && (
            <View style={themedStyles.sectionContent}>
              {/* Quick actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity
                  style={themedStyles.quickActionButton}
                  onPress={selectAllQuestions}
                >
                  <Text style={themedStyles.quickActionText}>Select All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={themedStyles.quickActionButton}
                  onPress={selectDefaultQuestions}
                >
                  <Text style={themedStyles.quickActionText}>Default Set</Text>
                </TouchableOpacity>
              </View>

              <View style={themedStyles.divider} />

              {/* Questions grouped by PISA level */}
              {Object.entries(questionsByLevel)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([level, levelQuestions]) => (
                  <View key={level}>
                    <View style={styles.levelHeader}>
                      <Text style={themedStyles.levelTitle}>
                        {pisaLevelLabels[Number(level)] || `Level ${level}`}
                      </Text>
                      <Text style={themedStyles.levelCount}>
                        {levelQuestions.filter(q => q.selected).length}/{levelQuestions.length}
                      </Text>
                    </View>
                    {levelQuestions.map((question) => (
                      <TouchableOpacity
                        key={question.id}
                        style={styles.questionRow}
                        onPress={() => toggleQuestion(question.id)}
                        activeOpacity={0.7}
                      >
                        <View style={[
                          themedStyles.checkbox,
                          themedStyles.checkboxSmall,
                          question.selected && themedStyles.checkboxSelected,
                        ]}>
                          {question.selected && <Icon name="check" size={12} color="#FFF" />}
                        </View>
                        <View style={styles.questionInfo}>
                          <Text style={themedStyles.questionId}>
                            {question.id}
                            {question.inDefaultSet && (
                              <Text style={themedStyles.defaultBadge}> (default)</Text>
                            )}
                          </Text>
                          <Text
                            style={themedStyles.questionText}
                            numberOfLines={2}
                          >
                            {question.query}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
            </View>
          )}
        </View>

        {/* Thresholds Section (Performance only) */}
        {experimentType === 'performance' && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('thresholds')}
              activeOpacity={0.7}
            >
              <Text style={themedStyles.sectionTitle}>STOPPING THRESHOLDS</Text>
              <Icon
                name={expandedSections.has('thresholds') ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={theme.textTertiary}
              />
            </TouchableOpacity>

            {expandedSections.has('thresholds') && (
              <View style={themedStyles.sectionContent}>
                <View style={styles.segmentedSection}>
                  <Text style={themedStyles.segmentedLabel}>Battery Stop Level</Text>
                  <Text style={themedStyles.segmentedDescription}>
                    Stop experiment when battery drops below this level
                  </Text>
                  <View style={styles.segmentedContainer}>
                    {batteryOptions.map((value) => (
                      <TouchableOpacity
                        key={value}
                        style={[
                          themedStyles.segmentedButton,
                          batteryThreshold === value && themedStyles.segmentedButtonActive,
                        ]}
                        onPress={() => handleBatteryThresholdChange(value)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            themedStyles.segmentedButtonText,
                            batteryThreshold === value && themedStyles.segmentedButtonTextActive,
                          ]}
                        >
                          {value}%
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={themedStyles.divider} />

                <View style={styles.segmentedSection}>
                  <Text style={themedStyles.segmentedLabel}>Thermal Pause Level</Text>
                  <Text style={themedStyles.segmentedDescription}>
                    Pause experiment if temperature exceeds this level
                  </Text>
                  <View style={styles.segmentedContainer}>
                    {thermalOptions.map((value) => (
                      <TouchableOpacity
                        key={value}
                        style={[
                          themedStyles.segmentedButton,
                          themedStyles.segmentedButtonWide,
                          thermalThreshold === value && themedStyles.segmentedButtonActiveWarning,
                        ]}
                        onPress={() => handleThermalThresholdChange(value)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            themedStyles.segmentedButtonText,
                            thermalThreshold === value && themedStyles.segmentedButtonTextActive,
                          ]}
                        >
                          {value}°C
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Repetitions Section (Quality only) */}
        {experimentType === 'quality' && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('repetitions')}
              activeOpacity={0.7}
            >
              <Text style={themedStyles.sectionTitle}>REPETITIONS</Text>
              <Icon
                name={expandedSections.has('repetitions') ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={theme.textTertiary}
              />
            </TouchableOpacity>

            {expandedSections.has('repetitions') && (
              <View style={themedStyles.sectionContent}>
                <View style={styles.segmentedSection}>
                  <Text style={themedStyles.segmentedLabel}>Repetitions per Config</Text>
                  <Text style={themedStyles.segmentedDescription}>
                    Number of times to run each query/config combination
                  </Text>
                  <View style={styles.segmentedContainer}>
                    {repetitionOptions.map((value) => (
                      <TouchableOpacity
                        key={value}
                        style={[
                          themedStyles.segmentedButton,
                          themedStyles.segmentedButtonWide,
                          repetitions === value && themedStyles.segmentedButtonActiveSuccess,
                        ]}
                        onPress={() => handleRepetitionsChange(value)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            themedStyles.segmentedButtonText,
                            repetitions === value && themedStyles.segmentedButtonTextActive,
                          ]}
                        >
                          {value}x
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.section}>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={themedStyles.secondaryButton}
              onPress={handleLoadPreset}
              activeOpacity={0.7}
            >
              <Icon name="folder" size={18} color={theme.primary} />
              <Text style={themedStyles.secondaryButtonText}>Load Preset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={themedStyles.secondaryButton}
              onPress={handleResetToDefaults}
              activeOpacity={0.7}
            >
              <Icon name="refresh-cw" size={18} color={theme.error} />
              <Text style={[themedStyles.secondaryButtonText, { color: theme.error }]}>
                Reset
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Start Button */}
        <TouchableOpacity
          style={themedStyles.startButton}
          onPress={handleStartExperiment}
          activeOpacity={0.8}
        >
          <Icon name="play" size={20} color="#FFF" />
          <Text style={styles.startButtonText}>
            Start {experimentType === 'performance' ? 'Performance' : 'Quality'} Experiment
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Save Preset Modal */}
      <Modal
        visible={presetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPresetModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={themedStyles.modalContent}>
            <Text style={themedStyles.modalTitle}>Save Preset</Text>
            <TextInput
              style={themedStyles.modalInput}
              placeholder="Preset name..."
              placeholderTextColor={theme.placeholder}
              value={presetName}
              onChangeText={setPresetName}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[themedStyles.modalButton, themedStyles.modalButtonCancel]}
                onPress={() => {
                  setPresetModalVisible(false);
                  setPresetName('');
                }}
              >
                <Text style={themedStyles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[themedStyles.modalButton, themedStyles.modalButtonSave]}
                onPress={handleSavePreset}
              >
                <Text style={styles.modalButtonSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Static styles
const styles = StyleSheet.create({
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAction: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionRowDisabled: {
    opacity: 0.5,
  },
  optionInfo: {
    flex: 1,
    marginRight: 12,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  questionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  segmentedSection: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  segmentedContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalButtonSaveText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFF',
  },
});

// Themed styles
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
    typeToggle: {
      flexDirection: 'row',
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 12,
      padding: 4,
    },
    typeButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      borderRadius: 10,
      gap: 6,
    },
    typeButtonActive: {
      backgroundColor: theme.surface,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    typeButtonText: {
      fontSize: 15,
      fontWeight: '500',
      color: theme.textTertiary,
    },
    typeButtonTextActive: {
      color: theme.primary,
      fontWeight: '600',
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.textSecondary,
      letterSpacing: 0.5,
    },
    sectionContent: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.border,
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
    divider: {
      height: 1,
      backgroundColor: theme.border,
      marginLeft: 16,
    },
    optionLabel: {
      fontSize: 15,
      fontWeight: '500',
      color: theme.textPrimary,
    },
    optionLabelDisabled: {
      color: theme.textTertiary,
    },
    optionDescription: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 2,
    },
    optionDescriptionDisabled: {
      color: theme.textTertiary,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: theme.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxSmall: {
      width: 20,
      height: 20,
      borderRadius: 5,
    },
    checkboxSelected: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    checkboxDisabled: {
      borderColor: theme.borderLight,
    },
    radioButton: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioButtonInner: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: theme.primary,
    },
    radioButtonDisabled: {
      borderColor: theme.borderLight,
    },
    quickActionButton: {
      flex: 1,
      backgroundColor: theme.primaryLight,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: 'center',
    },
    quickActionText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.primary,
    },
    levelTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    levelCount: {
      fontSize: 12,
      color: theme.textSecondary,
    },
    questionId: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.primary,
    },
    defaultBadge: {
      fontSize: 11,
      fontWeight: '400',
      color: theme.textTertiary,
    },
    questionText: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 2,
      lineHeight: 18,
    },
    segmentedLabel: {
      fontSize: 15,
      fontWeight: '500',
      color: theme.textPrimary,
    },
    segmentedDescription: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 4,
    },
    segmentedButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.surfaceSecondary,
      minWidth: 44,
      alignItems: 'center',
    },
    segmentedButtonWide: {
      flex: 1,
      minWidth: 50,
    },
    segmentedButtonActive: {
      backgroundColor: theme.primary,
    },
    segmentedButtonActiveWarning: {
      backgroundColor: theme.warning,
    },
    segmentedButtonActiveSuccess: {
      backgroundColor: theme.success,
    },
    segmentedButtonText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    segmentedButtonTextActive: {
      color: '#FFF',
      fontWeight: '600',
    },
    secondaryButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surface,
      paddingVertical: 12,
      borderRadius: 12,
      gap: 8,
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.primary,
    },
    startButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.accent,
      paddingVertical: 16,
      borderRadius: 14,
      gap: 8,
      marginTop: 8,
      shadowColor: theme.accent,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },
    modalContent: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 20,
      width: '100%',
      maxWidth: 320,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.textPrimary,
      marginBottom: 16,
      textAlign: 'center',
    },
    modalInput: {
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: theme.textPrimary,
      borderWidth: 1,
      borderColor: theme.border,
    },
    modalButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: 'center',
    },
    modalButtonCancel: {
      backgroundColor: theme.surfaceSecondary,
    },
    modalButtonCancelText: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    modalButtonSave: {
      backgroundColor: theme.primary,
    },
  });

export default ExperimentConfigScreen;
