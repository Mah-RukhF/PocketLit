#ifndef PERFETTO_DVFS_CONTROLLER_H
#define PERFETTO_DVFS_CONTROLLER_H

#include <perfetto.h>
#include <memory>
#include <string>
#include <vector>
#include <map>
#include <atomic>
#include <chrono>
#include <thread>
#include <jni.h>

// Forward declarations for Perfetto - definitions in .cpp file

// All data structures consolidated from academic_perfetto_controller.h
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

class PerfettoDVFSController {
private:
    // From both controllers
    std::unique_ptr<perfetto::TracingSession> session_;
    std::atomic<bool> is_tracing{false};
    std::atomic<bool> continuous_monitoring{false};
    std::atomic<bool> is_academic_mode{false};
    std::string session_id_;

    // Monitoring thread
    std::unique_ptr<std::thread> monitoring_thread;

    // Performance tracking
    std::chrono::steady_clock::time_point inference_start_time;
    std::chrono::steady_clock::time_point prefill_start_time;
    std::chrono::steady_clock::time_point decode_start_time;

    // CPU tracking state
    struct CpuState {
        long total_time = 0;
        long idle_time = 0;
        long process_utime = 0;
        long process_stime = 0;
        std::chrono::steady_clock::time_point timestamp;
        bool valid = false;
    };

    CpuState prev_process_cpu;
    
    // Global baseline values set during app startup
    struct {
        double process_cpu_baseline = 0.0;
        bool is_set = false;
        uint64_t timestamp = 0;
    } global_baseline;
    
    // Cache for latest battery values (direct filesystem reads)
    struct {
        float capacity_percent = 0.0f;
        int64_t current_ua = 0;
        uint64_t voltage_uv = 0;
        int64_t charge_uah = 0;
        uint64_t last_trace_timestamp = 0;
        bool has_valid_data = false;
        std::string status = "Unknown";
    } latest_battery_data;

    // Private constructor for singleton
    PerfettoDVFSController() = default;
    ~PerfettoDVFSController() = default;
    PerfettoDVFSController(const PerfettoDVFSController&) = delete;
    PerfettoDVFSController& operator=(const PerfettoDVFSController&) = delete;

    // Private helper methods
    void continuousMonitoringLoop();
    bool readProcessCpuStats(CpuState& state);
    
    // NOTE: Removed obsolete trace-based battery methods - using direct filesystem reads only
    
    // Direct filesystem battery data collection - no tracing dependency
    void updateLatestBatteryDataDirect();
    
    // Inline configuration setup (from perfetto_config.h)
    void initializePerfetto();
    std::unique_ptr<perfetto::TracingSession> startAcademicTrace();
    
    // Inline trace parsing logic (from perfetto_trace_parser.h/cpp)
    AcademicExportData parseAcademicDVFSTrace(const std::vector<char>& trace_data);

public:
    // Singleton
    static PerfettoDVFSController& getInstance();

    // Core tracing (from PerfettoLLMTracer)
    bool initialize();
    bool startTrace(const std::string& categories);
    bool stopTrace();
    bool isTracing() const;

    // Academic session (from AcademicPerfettoController)
    bool startAcademicDVFSSession(const std::string& session_id);
    bool stopAcademicDVFSSession();
    AcademicExportData exportAcademicDVFSData();
    void markInferencePhaseForDVFS(const std::string& phase, 
                                  const std::string& model_name,
                                  int token_count,
                                  double timestamp);

    // All metric collection (System CPU removed due to app permissions)
    struct EnhancedCpuMetrics {
        double process_usage;
        int cores;
        uint64_t frequency_khz;
        
        uint64_t user_ns;
        uint64_t system_ns;
        uint64_t idle_ns;
        uint64_t iowait_ns;
        uint64_t irq_ns;
        uint64_t softirq_ns;
        
        struct CoreMetrics {
            int core_id;
            double usage_percent;
            uint64_t frequency_khz;
            uint64_t user_ns;
            uint64_t system_ns;
            uint64_t idle_ns;
            std::string governor;
            uint64_t min_freq_khz;
            uint64_t max_freq_khz;
            uint64_t scaling_freq_khz;
            bool online;
        };
        std::vector<CoreMetrics> per_core_metrics;
        
        double load_average_1min;
        double load_average_5min;
        double load_average_15min;
        uint32_t context_switches;
        uint32_t processes_running;
        uint32_t processes_blocked;
        
        std::string cpu_architecture;
        std::string cpu_implementer;
        std::string cpu_variant;
        int cpu_revision;
        
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedBatteryMetrics {
        float capacity_percent;
        int64_t current_ua;
        int64_t charge_uah;
        uint64_t voltage_uv;
        std::string status;
        
        float health_percent;
        std::string technology;
        int32_t cycle_count;
        float temp_celsius;
        int32_t design_capacity_uah;
        bool present;
        std::string charge_type;
        
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedProcessMetrics {
        int32_t pid;
        std::string name;
        uint32_t num_threads;
        int64_t oom_score_adj;
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedThermalMetrics {
        std::string zone_name;
        float temperature;
        std::string thermal_state;
        
        float max_temperature;
        float throttling_threshold;
        int32_t throttling_count;
        std::string cooling_device;
        int32_t cooling_level;
        
        std::vector<std::pair<std::string, float>> all_zones;
        
        uint64_t timestamp;
        bool valid;
    };

    EnhancedCpuMetrics getEnhancedCpuMetrics();
    EnhancedBatteryMetrics getEnhancedBatteryMetrics();
    EnhancedProcessMetrics getEnhancedProcessMetrics();
    EnhancedThermalMetrics getEnhancedThermalMetrics();

    // Real-time metrics (System CPU removed due to app permission restrictions)
    double getProcessCpuUsage();
    long getCurrentMemoryUsage();
    long getProcessMemoryUsage();
    long getProcessVmSize();

    // Inference tracking
    void traceInferenceStart(const std::string& model, int context);
    void traceInferenceEnd();
    void tracePrefillStart(int tokens);
    void tracePrefillEnd();
    void traceDecodeStart();
    void traceDecodeEnd();
    void traceTokenGenerated(const std::string& token, int id);

    // System metrics recording
    void recordCpuUsage(double cpu_percent);
    void recordMemoryUsage(long memory_bytes);
    void recordSystemMetrics();
    
    // EVENT-DRIVEN METRICS COLLECTION - Addresses timing issues and improves reliability
    void recordSystemMetricsEventDriven(const std::string& phase);
    
    // CPU BASELINE PRE-WARMING - Eliminates race conditions by establishing CPU baselines early
    bool warmupCpuBaselines(); // Deprecated - kept for backward compatibility during transition
    
    // GLOBAL CPU BASELINE MANAGEMENT - New approach for global baseline values
    bool setGlobalCpuBaseline(double processCpuBaseline);

    // Additional system info methods for academic research
    int getProcessId();
    int getCpuCoreCount();
    long getClockTicksPerSecond();
    double getSystemUptime();

    // DVFS CPU Data Collection Methods - Critical for Mobile AI Research
    // Only raw data - all computed metrics moved to Python analysis scripts
    struct DVFSCpuData {
        std::vector<uint64_t> frequencies_khz;  // Raw frequency per core (compute metrics in Python)
        uint64_t timestamp;
        bool valid;
        std::string error_message;
    };

    // Battery metrics structure
    struct BatteryMetrics {
        int capacity_percent;
        long current_ua;
        long voltage_uv;
        long charge_uah;
        double temperature_celsius;
        std::string status;
        uint64_t timestamp;
        bool valid;
    };

    // Thermal metrics structure
    struct ThermalMetrics {
        std::string device_status;
        bool throttling_active;
        uint64_t timestamp;
        bool valid;
    };

    // Core DVFS methods - fail fast if DVFS data unavailable
    int getCpuCoreCountDynamic();  // Read from /sys/devices/system/cpu/possible
    std::vector<uint64_t> getCpuFrequencies();  // Read current frequencies for all cores
    DVFSCpuData getDVFSMetrics();  // Return comprehensive DVFS data structure
    bool validateDVFSCapability();  // Verify DVFS data accessibility - fail fast

    // Battery and thermal metrics (via JNI to Java Android APIs)
    BatteryMetrics getBatteryMetrics();  // Synchronous battery data collection
    ThermalMetrics getThermalMetrics();  // Synchronous thermal data collection

    // Continuous monitoring
    void startContinuousMonitoring();
    void stopContinuousMonitoring();

    // Academic mode utilities
    SystemSnapshot getCurrentPerfettoSnapshot();
    bool isSessionActive() const { return is_academic_mode.load() && session_ != nullptr; }
    std::string getCurrentSessionId() const { return session_id_; }
    void cleanup();
    
    // JSON export (needed by JSI bridge)
    std::string exportToJSON(const AcademicExportData& export_data);
};

// JNI helper function for BatteryManager integration
void setBatteryManagerJNIContext(JNIEnv* env, jobject moduleInstance);

#endif // PERFETTO_DVFS_CONTROLLER_H