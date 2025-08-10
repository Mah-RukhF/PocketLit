#ifndef PERFETTO_LLM_INTEGRATION_H
#define PERFETTO_LLM_INTEGRATION_H

#include <string>
#include <atomic>
#include <chrono>
#include <thread>
#include <memory>
#include <vector>
#include <perfetto.h>

class PerfettoLLMTracer {
public:
    static PerfettoLLMTracer& getInstance();
    
    // Core tracing operations
    bool initialize();
    bool startTrace(const std::string& categories);
    bool stopTrace();
    bool isTracing() const;
    
    // LLM-specific trace events (Option 1 & 2 compatible)
    void traceInferenceStart(const std::string& model_name, int context_length);
    void traceInferenceEnd();
    void tracePrefillStart(int token_count);
    void tracePrefillEnd();
    void traceDecodeStart();
    void traceDecodeEnd();
    void traceTokenGenerated(const std::string& token, int token_id);
    
    // System metrics (for academic analysis)
    void recordCpuUsage(double cpu_percent);
    void recordMemoryUsage(long memory_bytes);
    void recordSystemMetrics();

    // Enhanced monitoring methods
    double getCurrentCpuUsage();
    double getProcessCpuUsage();
    long getCurrentMemoryUsage();
    long getProcessMemoryUsage();
    long getProcessVmSize();
    void startContinuousMonitoring();
    void stopContinuousMonitoring();
    
    // Additional system info methods for academic research
    int getProcessId();
    int getCpuCoreCount();
    long getClockTicksPerSecond();
    double getSystemUptime();
    
    // Enhanced system metrics (Perfetto-based)
    struct EnhancedCpuMetrics {
        double overall_usage;
        double process_usage;
        int cores;
        uint64_t frequency_khz;  // Current CPU frequency
        
        // Detailed CPU timing (in nanoseconds, converted from ticks)
        uint64_t user_ns;
        uint64_t system_ns;
        uint64_t idle_ns;
        uint64_t iowait_ns;
        uint64_t irq_ns;
        uint64_t softirq_ns;
        
        // Per-core CPU metrics (Perfetto-compatible)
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
        
        // Advanced CPU analysis
        double load_average_1min;
        double load_average_5min;
        double load_average_15min;
        uint32_t context_switches;
        uint32_t processes_running;
        uint32_t processes_blocked;
        
        // CPU architecture info
        std::string cpu_architecture;
        std::string cpu_implementer;
        std::string cpu_variant;
        int cpu_revision;
        
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedBatteryMetrics {
        float capacity_percent;     // Battery level 0-100%
        int64_t current_ua;         // Current draw in microamps
        int64_t charge_uah;         // Charge in microamp-hours
        uint64_t voltage_uv;        // Voltage in microvolts
        std::string status;         // charging, discharging, full, etc.
        
        // Enhanced battery health and state info
        float health_percent;           // Battery health 0-100%
        std::string technology;         // Li-ion, Li-poly, etc.
        int32_t cycle_count;           // Battery cycle count (if available)
        float temp_celsius;            // Battery temperature
        int32_t design_capacity_uah;   // Original design capacity
        bool present;                  // Battery physically present
        std::string charge_type;       // fast, trickle, wireless, etc.
        
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedProcessMetrics {
        int32_t pid;
        std::string name;
        uint32_t num_threads;
        int64_t oom_score_adj;      // OOM killer priority
        uint64_t timestamp;
        bool valid;
    };
    
    struct EnhancedThermalMetrics {
        std::string zone_name;          // thermal zone name
        float temperature;              // in Celsius
        std::string thermal_state;      // normal, warning, critical
        
        // Enhanced thermal monitoring
        float max_temperature;          // Maximum recorded temperature
        float throttling_threshold;     // Temperature threshold for throttling
        int32_t throttling_count;       // Number of throttling events
        std::string cooling_device;     // Associated cooling device
        int32_t cooling_level;         // Current cooling level (0-N)
        
        // Multi-zone monitoring
        std::vector<std::pair<std::string, float>> all_zones; // All thermal zones
        
        uint64_t timestamp;
        bool valid;
    };
    
    // Enhanced metric retrieval methods
    EnhancedCpuMetrics getEnhancedCpuMetrics();
    EnhancedBatteryMetrics getEnhancedBatteryMetrics();
    EnhancedProcessMetrics getEnhancedProcessMetrics();
    EnhancedThermalMetrics getEnhancedThermalMetrics();
    
private:
    PerfettoLLMTracer() = default;
    ~PerfettoLLMTracer() = default;
    PerfettoLLMTracer(const PerfettoLLMTracer&) = delete;
    PerfettoLLMTracer& operator=(const PerfettoLLMTracer&) = delete;

    std::atomic<bool> is_tracing{false};
    std::atomic<bool> continuous_monitoring{false};
    std::unique_ptr<std::thread> monitoring_thread;
    std::unique_ptr<perfetto::TracingSession> tracing_session;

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

    CpuState prev_system_cpu;
    CpuState prev_process_cpu;

    void continuousMonitoringLoop();
    bool readSystemCpuStats(CpuState& state);
    bool readProcessCpuStats(CpuState& state);
};

#endif // PERFETTO_LLM_INTEGRATION_H