#ifndef ACADEMIC_PERFETTO_CONTROLLER_H
#define ACADEMIC_PERFETTO_CONTROLLER_H

#include <perfetto.h>
#include <memory>
#include <string>
#include <vector>
#include <map>

// Supporting data structures - must be defined before usage

struct BatteryState {
    double capacity_percent;
    double current_ua;
    double charge_uah;
    double voltage_uv;
    std::string status;
    double health_percent;
    double temp_celsius;
    uint64_t timestamp;
};

struct MemoryState {
    double system_used_mb;
    double process_used_mb;
    double available_mb;
    double total_mb;
    uint64_t timestamp;
};

struct DVFSCorrelationData {
    std::map<std::string, std::vector<double>> cpu_dvfs_by_phase;
    std::map<std::string, std::vector<double>> thermal_by_phase;
    std::map<std::string, std::vector<double>> power_by_phase;
    std::map<std::string, std::vector<double>> memory_by_phase;
    std::map<std::string, std::vector<double>> frequency_by_phase;
};

struct SystemAnalysis {
    struct {
        double dvfs_correlation_analysis;
        double thermal_analysis;
        double power_analysis;
        double frequency_scaling_analysis;
    } correlations;
    
    struct {
        int total_inferences;
        int total_tokens;
        uint64_t total_processing_time_ms;
        double avg_prefill_tokens_per_second;
        double avg_decode_tokens_per_second;
        
        struct {
            int dvfs_cpu_samples;
            int dvfs_thermal_samples;
            int dvfs_memory_samples;
            int dvfs_power_samples;
        } data_points;
    } summary;
};

struct DVFSPhaseMetrics {
    // CPU DVFS data during phase
    std::vector<uint64_t> cpu_frequencies_khz;
    std::vector<uint64_t> cpu_timestamps;
    
    // GPU DVFS data during phase  
    std::vector<uint64_t> gpu_frequencies_khz;
    std::vector<uint64_t> gpu_timestamps;
    
    // Thermal DVFS correlation
    std::vector<double> thermal_temps_c;
    std::vector<uint64_t> thermal_timestamps;
    
    // Battery/Power DVFS correlation
    std::vector<BatteryState> battery_states;
    
    // Memory DVFS correlation
    std::vector<MemoryState> memory_states;
    
    // Phase timing
    uint64_t phase_start_timestamp;
    uint64_t phase_end_timestamp;
    uint64_t phase_duration_ns;
    
    // DVFS correlation metrics
    double frequency_variance;
    double thermal_correlation;
    double power_efficiency_tokens_per_watt;
};

struct InferenceData {
    std::string experiment_id;
    std::string model_name;
    std::string quant_level;
    int context_length;
    
    uint64_t total_duration_ms;
    int total_tokens;
    int prefill_tokens;
    int decode_tokens;
    double tokens_per_second;
    
    uint64_t prefill_duration_ms;
    uint64_t decode_duration_ms;
    double prefill_tokens_per_second;
    double decode_tokens_per_second;
    
    DVFSPhaseMetrics prefill_dvfs;
    DVFSPhaseMetrics decode_dvfs;
    
    uint64_t timestamp;
};

struct SystemSnapshot {
    uint64_t timestamp;
    
    struct {
        double usage;
        double process_usage;
        std::vector<double> frequencies_khz;
        int cores;
    } cpu;
    
    struct {
        double used_mb;
        double available_mb;
        double total_mb;
        double process_mb;
    } memory;
    
    struct {
        double level_percent;
        double temp_celsius;
        double current_ua;
        std::string status;
    } battery;
    
    struct {
        double temperature;
        std::string state;
        std::string zone;
    } thermal;
};

// Academic export structure - PERFETTO DATA ONLY
struct AcademicExportData {
    // Session info from PERFETTO traces
    struct {
        std::string session_id;
        uint64_t start_timestamp;
        uint64_t end_timestamp;
        uint64_t duration_ns;
    } session_info;
    
    // Inference data with PERFETTO DVFS correlation
    std::vector<InferenceData> inferences;
    
    // PERFETTO ONLY system metrics
    struct {
        std::vector<double> cpu_frequencies_khz;
        std::vector<double> thermal_temperatures_c;
        std::vector<BatteryState> battery_states;
        std::vector<MemoryState> memory_states;
        DVFSCorrelationData dvfs_correlation;
    } perfetto_metrics;
    
    // Analysis based on PERFETTO data only
    SystemAnalysis system_analysis;
};

// PERFETTO ONLY - NO SNAPSHOT FALLBACKS
class AcademicPerfettoController {
private:
    std::unique_ptr<perfetto::TracingSession> session_;
    bool is_academic_mode_ = false;
    std::string session_id_;
    
    // NO SNAPSHOT COLLECTION - PERFETTO ONLY
    
    // Private constructor for singleton
    AcademicPerfettoController() = default;
    
public:
    // Singleton instance getter
    static AcademicPerfettoController& getInstance();
    // Start PERFETTO ONLY academic tracing session
    bool startAcademicSession(const std::string& session_id);
    
    // Stop and parse PERFETTO ONLY trace data  
    AcademicExportData stopAndExport();
    
    // Get PERFETTO ONLY real-time metrics during inference
    SystemSnapshot getCurrentPerfettoSnapshot();
    
    // Phase-aware PERFETTO ONLY tracing
    void markInferencePhase(const std::string& phase, 
                           const std::string& model_name,
                           int token_count,
                           double timestamp);
    
    // NO FALLBACK METHODS - PERFETTO OR FAIL
    bool isSessionActive() const { return is_academic_mode_ && session_ != nullptr; }
    std::string getCurrentSessionId() const { return session_id_; }
    
    // Cleanup
    void cleanup();
};

#endif // ACADEMIC_PERFETTO_CONTROLLER_H