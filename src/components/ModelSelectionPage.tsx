/**
 * @deprecated This component has been replaced by the new UI architecture:
 * - OnboardingScreen.tsx - First-run model selection
 * - ModelPicker.tsx - Header dropdown for model switching
 * - SettingsScreen.tsx - Research mode and experiment controls
 *
 * This file is kept for reference during the transition period.
 * TODO: Delete this file once the new UI is stable and tested.
 */
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { MODEL_FORMATS } from '../config/ModelConfig';
import { getExperimentSummary } from '../config/PerformanceExperimentConfig';

interface ModelSelectionPageProps {
  selectedModelFormat: string;
  availableGGUFs: string[];
  downloadedModels: string[];
  selectedGGUF: string | null;
  isFetching: boolean;
  onFormatSelection: (format: string) => void;
  onGGUFSelection: (file: string) => void;
  onLoadModel: (file: string) => void;
  // Academic experiment props
  isExperimentRunning?: boolean;
  experimentProgress?: {
    current: number;
    total: number;
    percentage: number;
    currentModel?: string;
    currentConfig?: string;
    currentQuery?: string;
    estimatedTimeRemaining?: string;
  } | null;
  onStartAcademicExperiment?: () => void;
  onCancelAcademicExperiment?: () => void;
  // Quality experiment props
  onStartQualityExperiment?: () => void;
  isRunningQualityExperiments?: boolean;
}

const ModelSelectionPage: React.FC<ModelSelectionPageProps> = ({
  selectedModelFormat,
  availableGGUFs,
  downloadedModels,
  selectedGGUF,
  isFetching,
  onFormatSelection,
  onGGUFSelection,
  onLoadModel,
  isExperimentRunning = false,
  experimentProgress,
  onStartAcademicExperiment,
  onCancelAcademicExperiment,
  onStartQualityExperiment,
  isRunningQualityExperiments = false,
}) => {
  const experimentSummary = getExperimentSummary();
  return (
    <View style={styles.card}>
      <Text style={styles.subtitle}>Choose a model format</Text>
      {MODEL_FORMATS.map((format) => (
        <TouchableOpacity
          key={format.label}
          style={[
            styles.button,
            selectedModelFormat === format.label && styles.selectedButton,
            format.recommended && styles.recommendedButton,
          ]}
          onPress={() => onFormatSelection(format.label)}
        >
          <View style={styles.modelFormatContent}>
            <Text style={[
              styles.buttonText,
              selectedModelFormat === format.label && styles.selectedButtonText
            ]}>
              {format.label}
              {format.recommended && " ⭐"}
            </Text>
            <Text style={styles.modelDescription}>{format.description}</Text>
          </View>
        </TouchableOpacity>
      ))}

      {selectedModelFormat && (
        <View>
          <Text style={styles.subtitle}>Select a .gguf file</Text>
          {isFetching && <ActivityIndicator size="small" color="#2563EB" />}
          {availableGGUFs.map((file, index) => {
            const isDownloaded = downloadedModels.includes(file);
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.modelButton,
                  selectedGGUF === file && styles.selectedButton,
                  isDownloaded && styles.downloadedModelButton,
                ]}
                onPress={() =>
                  isDownloaded
                    ? onLoadModel(file)
                    : onGGUFSelection(file)
                }
              >
                <View style={styles.modelButtonContent}>
                  <View style={styles.modelStatusContainer}>
                    <View style={isDownloaded ? styles.downloadedIndicator : styles.notDownloadedIndicator}>
                      <Text style={isDownloaded ? styles.downloadedIcon : styles.notDownloadedIcon}>
                        {isDownloaded ? "▼" : "▽"}
                      </Text>
                    </View>
                    <Text style={[
                      styles.buttonTextGGUF,
                      selectedGGUF === file && styles.selectedButtonText,
                      isDownloaded && styles.downloadedText,
                    ]}>
                      {file.split("-").pop()}
                    </Text>
                  </View>
                  
                  {isDownloaded ? (
                    <View style={styles.loadModelIndicator}>
                      <Text style={styles.loadModelText}>TAP TO LOAD →</Text>
                    </View>
                  ) : (
                    <View style={styles.downloadIndicator}>
                      <Text style={styles.downloadText}>DOWNLOAD →</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Academic Experiment Runner Section */}
      <View style={styles.experimentSection}>
        <Text style={styles.experimentTitle}>🎓 Academic Research Mode</Text>
        <Text style={styles.experimentDescription}>
          Automated performance testing across {experimentSummary.models} models, {experimentSummary.quantizationLevels} quantization levels, and {experimentSummary.contextLengths} context lengths
        </Text>
        
        <View style={styles.experimentSummary}>
          <Text style={styles.experimentSummaryText}>
            Total experiments: {experimentSummary.totalExperiments}
          </Text>
          <Text style={styles.experimentSummaryText}>
            Estimated duration: {experimentSummary.estimatedDuration}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.experimentButton,
            isExperimentRunning && styles.experimentButtonDisabled
          ]}
          onPress={onStartAcademicExperiment}
          disabled={isExperimentRunning || !onStartAcademicExperiment}
        >
          <Text style={[
            styles.experimentButtonText,
            isExperimentRunning && styles.experimentButtonTextDisabled
          ]}>
            {isExperimentRunning ? '🔬 Experiment Running...' : '🚀 Start Academic Experiment'}
          </Text>
        </TouchableOpacity>

        {/* Quality Experiments Button */}
        {onStartQualityExperiment && (
          <View style={styles.qualityExperimentSection}>
            <TouchableOpacity
              style={[
                styles.experimentButton,
                styles.qualityExperimentButton,
                (isExperimentRunning || isRunningQualityExperiments) && styles.experimentButtonDisabled
              ]}
              onPress={onStartQualityExperiment}
              disabled={isExperimentRunning || isRunningQualityExperiments}
            >
              <Text style={[
                styles.experimentButtonText,
                (isExperimentRunning || isRunningQualityExperiments) && styles.experimentButtonTextDisabled
              ]}>
                {isRunningQualityExperiments ? '📊 Quality Experiments Running...' : '📊 Start Quality Experiments'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.qualityExperimentInfo}>
              Output quality evaluation (no hardware metrics) • ~60-90 min
            </Text>
          </View>
        )}

        {experimentProgress && (
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Experiment Progress</Text>
              <Text style={styles.progressPercent}>
                {Math.round(experimentProgress.percentage)}%
              </Text>
            </View>
            
            <View style={styles.progressBarContainer}>
              <View 
                style={[
                  styles.progressBar,
                  { width: `${experimentProgress.percentage}%` }
                ]} 
              />
            </View>
            
            <View style={styles.progressDetails}>
              <Text style={styles.progressDetailText}>
                Progress: {experimentProgress.current} / {experimentProgress.total}
              </Text>
              {experimentProgress.currentModel && (
                <Text style={styles.progressDetailText}>
                  Model: {experimentProgress.currentModel}
                </Text>
              )}
              {experimentProgress.currentConfig && (
                <Text style={styles.progressDetailText}>
                  Config: {experimentProgress.currentConfig}
                </Text>
              )}
              {experimentProgress.currentQuery && (
                <Text style={styles.progressDetailText}>
                  Query: {experimentProgress.currentQuery}
                </Text>
              )}
              {experimentProgress.estimatedTimeRemaining && (
                <Text style={styles.progressDetailText}>
                  ETA: {experimentProgress.estimatedTimeRemaining}
                </Text>
              )}
            </View>
            
            {/* Cancel button when experiment is running */}
            {isExperimentRunning && onCancelAcademicExperiment && (
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={onCancelAcademicExperiment}
              >
                <Text style={styles.cancelButtonText}>
                  🛑 Cancel Experiment
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    margin: 16,
    shadowColor: "#475569",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 16,
    marginTop: 16,
  },
  button: {
    backgroundColor: "#93C5FD",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginVertical: 6,
    shadowColor: "#93C5FD",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  recommendedButton: {
    backgroundColor: "#3B82F6",
  },
  selectedButton: {
    backgroundColor: "#2563EB",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  selectedButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  modelFormatContent: {
    alignItems: "center",
  },
  modelDescription: {
    color: "#E0E7FF",
    fontSize: 12,
    marginTop: 4,
    textAlign: "center",
  },
  modelButton: {
    backgroundColor: "#EFF6FF",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    marginVertical: 6,
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  downloadedModelButton: {
    backgroundColor: "#EFF6FF",
    borderColor: "#3B82F6",
    borderWidth: 1,
  },
  modelButtonContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modelStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  downloadedIndicator: {
    backgroundColor: "#DBEAFE",
    padding: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  notDownloadedIndicator: {
    backgroundColor: "#F1F5F9",
    padding: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  downloadedIcon: {
    color: "#3B82F6",
    fontSize: 14,
    fontWeight: "bold",
  },
  notDownloadedIcon: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "bold",
  },
  buttonTextGGUF: {
    color: "#1E40AF",
    fontSize: 14,
    fontWeight: "500",
  },
  downloadedText: {
    color: "#1E40AF",
  },
  loadModelIndicator: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  loadModelText: {
    color: "#3B82F6",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  downloadIndicator: {
    backgroundColor: "#DCF9E5",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  downloadText: {
    color: "#16A34A",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  // Academic experiment styles
  experimentSection: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  experimentTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
  },
  experimentDescription: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 20,
  },
  experimentSummary: {
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  experimentSummaryText: {
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    marginVertical: 2,
  },
  experimentButton: {
    backgroundColor: "#7C3AED",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginVertical: 8,
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  experimentButtonDisabled: {
    backgroundColor: "#94A3B8",
    shadowOpacity: 0.1,
  },
  experimentButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  experimentButtonTextDisabled: {
    color: "#E2E8F0",
  },
  qualityExperimentSection: {
    marginTop: 8,
  },
  qualityExperimentButton: {
    backgroundColor: "#10B981",
  },
  qualityExperimentInfo: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginTop: 4,
    fontStyle: "italic",
  },
  progressContainer: {
    backgroundColor: "#F1F5F9",
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1E293B",
  },
  progressPercent: {
    fontSize: 16,
    fontWeight: "700",
    color: "#7C3AED",
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 4,
    marginBottom: 12,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#7C3AED",
    borderRadius: 4,
  },
  progressDetails: {
    gap: 4,
  },
  progressDetailText: {
    fontSize: 12,
    color: "#64748B",
    lineHeight: 16,
  },
  cancelButton: {
    backgroundColor: "#EF4444",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  cancelButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});

export default ModelSelectionPage;