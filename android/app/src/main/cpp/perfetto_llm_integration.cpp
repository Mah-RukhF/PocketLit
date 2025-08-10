#include "perfetto_llm_integration.h"
#include "perfetto_config.h"
#include "perfetto_trace_parser.h"
#include <android/log.h>
#include <chrono>
#include <fstream>
#include <sstream>
#include <thread>
#include <unistd.h>

#define LOG_TAG "PerfettoLLMTracer"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

// Remove static variables - now using instance variables

PerfettoLLMTracer& PerfettoLLMTracer::getInstance() {
    static PerfettoLLMTracer instance;
    return instance;
}

bool PerfettoLLMTracer::initialize() {
    LOGI("Initializing REAL Perfetto LLM Tracer with Perfetto SDK");

    try {
        // Initialize Perfetto for academic research
        PerfettoConfig::InitializePerfetto();

        // Initialize CPU baselines
        readSystemCpuStats(prev_system_cpu);
        readProcessCpuStats(prev_process_cpu);

        LOGI("Perfetto LLM Tracer initialized successfully with Perfetto SDK");
        return true;
    } catch (const std::exception& e) {
        LOGE("Failed to initialize Perfetto: %s", e.what());
        return false;
    }
}

bool PerfettoLLMTracer::startTrace(const std::string& categories) {
    if (is_tracing.load()) {
        LOGI("Tracing already active");
        return true;
    }
    
    LOGI("Starting real Perfetto trace with categories: %s", categories.c_str());
    
    try {
        // Start academic trace session with 100MB buffer and enhanced data sources
        tracing_session = PerfettoConfig::StartAcademicTrace();
        is_tracing.store(true);
        
        // Academic trace parser is now handled separately in AcademicPerfettoController
        // Old trace parser API removed - PERFETTO ONLY approach
        
        LOGI("Real Perfetto trace started successfully with enhanced parser integration");
        return true;
    } catch (const std::exception& e) {
        LOGE("Failed to start Perfetto trace: %s", e.what());
        return false;
    }
}

bool PerfettoLLMTracer::stopTrace() {
    if (!is_tracing.load()) {
        LOGI("No active tracing session");
        return true;
    }

    LOGI("Stopping REAL Perfetto trace with enhanced metrics extraction");
    
    try {
        stopContinuousMonitoring();
        
        // Academic metrics generation now handled by AcademicPerfettoController
        // Old trace parser API removed - PERFETTO ONLY approach
        
        if (tracing_session) {
            tracing_session->StopBlocking();
            
            // Get trace data
            std::vector<char> trace_data(tracing_session->ReadTraceBlocking());
            if (!trace_data.empty()) {
                LOGI("Collected %zu bytes of raw trace data", trace_data.size());
                // Academic analysis now handled by AcademicPerfettoController
            }
            
            tracing_session.reset();
        }
        
        is_tracing.store(false);
        LOGI("Real Perfetto trace stopped successfully with enhanced academic data");
        return true;
    } catch (const std::exception& e) {
        LOGE("Error stopping Perfetto trace: %s", e.what());
        is_tracing.store(false);
        return false;
    }
}

bool PerfettoLLMTracer::isTracing() const {
    return is_tracing.load();
}

void PerfettoLLMTracer::traceInferenceStart(const std::string& model_name, int context_length) {
    if (!is_tracing.load()) return;
    
    inference_start_time = std::chrono::steady_clock::now();
    
    // REAL Perfetto trace event
    TRACE_EVENT_BEGIN("llm_inference", "LLM_Inference", "model_name", model_name, "context_length", context_length);
    LOGI("Starting LLM inference: model=%s, context_length=%d", model_name.c_str(), context_length);
    
    LOGI("TRACE: Inference Start - Model: %s, Context Length: %d", 
         model_name.c_str(), context_length);
}

void PerfettoLLMTracer::traceInferenceEnd() {
    if (!is_tracing.load()) return;
    
    auto end_time = std::chrono::steady_clock::now();
    auto duration = std::chrono::duration_cast<std::chrono::microseconds>(
        end_time - inference_start_time).count();
    
    // End REAL Perfetto trace event
    TRACE_EVENT_END("llm_inference", "duration_us", duration);
    LOGI("Completed operation: duration_us=%lld", duration);
    
    LOGI("TRACE: Inference End - Duration: %lld μs", (long long)duration);
}

void PerfettoLLMTracer::tracePrefillStart(int token_count) {
    if (!is_tracing.load()) return;

    prefill_start_time = std::chrono::steady_clock::now();

    // REAL Perfetto trace event
    TRACE_EVENT_BEGIN("llm_inference", "LLM_Prefill_Phase", "token_count", token_count);
    LOGI("Starting prefill phase: token_count=%d", token_count);

    LOGI("TRACE: Prefill Start - Token Count: %d", token_count);
    startContinuousMonitoring();
    recordSystemMetrics();
}

void PerfettoLLMTracer::tracePrefillEnd() {
    if (!is_tracing.load()) return;
    
    auto end_time = std::chrono::steady_clock::now();
    auto duration = std::chrono::duration_cast<std::chrono::microseconds>(
        end_time - prefill_start_time).count();
    
    // End REAL Perfetto trace event
    TRACE_EVENT_END("llm_inference", "duration_us", duration);
    LOGI("Completed operation: duration_us=%lld", duration);
    
    LOGI("TRACE: Prefill End - Duration: %lld μs", (long long)duration);
    recordSystemMetrics();
}

void PerfettoLLMTracer::traceDecodeStart() {
    if (!is_tracing.load()) return;
    
    decode_start_time = std::chrono::steady_clock::now();
    
    // REAL Perfetto trace event
    TRACE_EVENT_BEGIN("llm_inference", "LLM_Decode_Phase");
    LOGI("Starting decode phase");
    
    LOGI("TRACE: Decode Start");
    recordSystemMetrics();
}

void PerfettoLLMTracer::traceDecodeEnd() {
    if (!is_tracing.load()) return;
    
    auto end_time = std::chrono::steady_clock::now();
    auto duration = std::chrono::duration_cast<std::chrono::microseconds>(
        end_time - decode_start_time).count();
    
    // End REAL Perfetto trace event
    TRACE_EVENT_END("llm_inference", "duration_us", duration);
    LOGI("Completed operation: duration_us=%lld", duration);
    
    LOGI("TRACE: Decode End - Duration: %lld μs", (long long)duration);
    recordSystemMetrics();
}

void PerfettoLLMTracer::traceTokenGenerated(const std::string& token, int token_id) {
    if (!is_tracing.load()) return;
    
    // Enhanced academic token tracing - trace every token but log selectively
    TRACE_EVENT_INSTANT("llm_inference", "Token_Generated", 
                       "token_id", token_id, 
                       "token", token,
                       "system_cpu", getCurrentCpuUsage(),
                       "process_memory_mb", getProcessMemoryUsage() / (1024 * 1024));
    LOGI("Token generated: token_id=%d, token=%s", token_id, token.c_str());
    
    // Log every 5th token for academic analysis (more frequent than before)
    if (token_id % 5 == 0) {
        LOGI("TRACE: Academic Token Generated - ID: %d, Token: %s", token_id, token.c_str());
    }
}

void PerfettoLLMTracer::recordCpuUsage(double cpu_percent) {
    if (!is_tracing.load()) return;

    // Use Perfetto counters for CPU usage
    TRACE_EVENT_INSTANT("llm_system", "CPU_Usage", "system_cpu_percent", cpu_percent);
    LOGI("CPU usage: system_cpu_percent=%.2f", cpu_percent);

    // Also record process CPU usage
    double process_cpu = getProcessCpuUsage();
    TRACE_EVENT_INSTANT("llm_system", "Process_CPU_Usage", "process_cpu_percent", process_cpu);
    LOGI("Process CPU usage: process_cpu_percent=%.2f", process_cpu);

    LOGI("TRACE: System CPU: %.2f%%, Process CPU: %.2f%%", cpu_percent, process_cpu);
}

void PerfettoLLMTracer::recordMemoryUsage(long memory_bytes) {
    if (!is_tracing.load()) return;

    long memory_mb = memory_bytes / (1024 * 1024);
    long process_memory = getProcessMemoryUsage();
    long process_mb = process_memory / (1024 * 1024);
    long process_vm = getProcessVmSize();
    long process_vm_mb = process_vm / (1024 * 1024);

    // Use Perfetto events for memory usage
    TRACE_EVENT_INSTANT("llm_memory", "System_Memory_Usage", "system_memory_mb", memory_mb);
    LOGI("System memory usage: system_memory_mb=%.2f", memory_mb);
    TRACE_EVENT_INSTANT("llm_memory", "Process_Memory_Usage", "process_rss_mb", process_mb, "process_vm_mb", process_vm_mb);
    LOGI("Process memory usage: process_rss_mb=%.2f, process_vm_mb=%.2f", process_mb, process_vm_mb);

    LOGI("TRACE: System Memory: %ld MB, Process RSS: %ld MB, Process VmSize: %ld MB",
         memory_mb, process_mb, process_vm_mb);
}

void PerfettoLLMTracer::recordSystemMetrics() {
    if (!is_tracing.load()) return;
    
    // Get real CPU usage with proper timing
    double cpuUsage = getCurrentCpuUsage();
    recordCpuUsage(cpuUsage);
    
    // Get real memory usage
    long memoryUsage = getCurrentMemoryUsage();
    recordMemoryUsage(memoryUsage);
    
    // Real-time collection now handled by AcademicPerfettoController
    // Old trace parser API removed - PERFETTO ONLY approach
}

bool PerfettoLLMTracer::readSystemCpuStats(CpuState& state) {
    try {
        std::ifstream stat_file("/proc/stat");
        if (!stat_file.is_open()) {
            return false;
        }

        std::string line;
        std::getline(stat_file, line);
        stat_file.close();

        if (line.substr(0, 4) != "cpu ") {
            return false;
        }

        // Parse CPU times: user, nice, system, idle, iowait, irq, softirq
        std::istringstream iss(line);
        std::string cpu_label;
        long user, nice, system, idle, iowait, irq, softirq;

        iss >> cpu_label >> user >> nice >> system >> idle >> iowait >> irq >> softirq;

        state.total_time = user + nice + system + idle + iowait + irq + softirq;
        state.idle_time = idle + iowait;
        state.timestamp = std::chrono::steady_clock::now();
        state.valid = true;

        return true;
    } catch (const std::exception& e) {
        LOGE("Error reading system CPU stats: %s", e.what());
        return false;
    }
}

bool PerfettoLLMTracer::readProcessCpuStats(CpuState& state) {
    try {
        std::ifstream stat_file("/proc/self/stat");
        if (!stat_file.is_open()) {
            return false;
        }

        std::string line;
        std::getline(stat_file, line);
        stat_file.close();

        // Parse /proc/self/stat - fields 14 and 15 are utime and stime
        std::istringstream iss(line);
        std::string field;
        for (int i = 0; i < 13; i++) {
            iss >> field; // Skip to field 14 (utime)
        }

        long utime, stime;
        iss >> utime >> stime;

        state.process_utime = utime;
        state.process_stime = stime;
        state.timestamp = std::chrono::steady_clock::now();
        state.valid = true;

        return true;
    } catch (const std::exception& e) {
        LOGE("Error reading process CPU stats: %s", e.what());
        return false;
    }
}

double PerfettoLLMTracer::getCurrentCpuUsage() {
    CpuState current_state;
    if (!readSystemCpuStats(current_state)) {
        return 0.0;
    }

    // If this is the first reading, just store it and return 0
    if (!prev_system_cpu.valid) {
        prev_system_cpu = current_state;
        return 0.0;
    }

    long total_diff = current_state.total_time - prev_system_cpu.total_time;
    long idle_diff = current_state.idle_time - prev_system_cpu.idle_time;

    double cpu_percent = 0.0;
    if (total_diff > 0) {
        cpu_percent = 100.0 * (total_diff - idle_diff) / total_diff;
        cpu_percent = std::max(0.0, std::min(100.0, cpu_percent));

        // Debug logging (remove after testing)
        LOGI("System CPU Debug: total_diff=%ld, idle_diff=%ld, active_diff=%ld, cpu_percent=%.2f",
             total_diff, idle_diff, (total_diff - idle_diff), cpu_percent);
    }

    prev_system_cpu = current_state;
    return cpu_percent;
}

double PerfettoLLMTracer::getProcessCpuUsage() {
    CpuState current_state;
    if (!readProcessCpuStats(current_state)) {
        return 0.0;
    }

    // If this is the first reading, just store it and return 0
    if (!prev_process_cpu.valid) {
        prev_process_cpu = current_state;
        return 0.0;
    }

    // Calculate time difference in seconds
    auto time_diff_ms = std::chrono::duration_cast<std::chrono::milliseconds>(
        current_state.timestamp - prev_process_cpu.timestamp).count();

    if (time_diff_ms <= 0) {
        prev_process_cpu = current_state;
        return 0.0;
    }

    double time_diff_sec = time_diff_ms / 1000.0;

    // Calculate CPU time difference (in clock ticks)
    long cpu_time_diff = (current_state.process_utime + current_state.process_stime) -
                        (prev_process_cpu.process_utime + prev_process_cpu.process_stime);

    // Get system clock ticks per second (usually 100 on Android)
    static long clock_ticks_per_sec = sysconf(_SC_CLK_TCK);
    if (clock_ticks_per_sec <= 0) {
        clock_ticks_per_sec = 100; // fallback
    }

    // Get number of CPU cores to normalize the percentage
    static long num_cores = sysconf(_SC_NPROCESSORS_ONLN);
    if (num_cores <= 0) {
        num_cores = 1; // fallback
    }

    // Convert CPU ticks to seconds, then to percentage
    double cpu_time_sec = (double)cpu_time_diff / clock_ticks_per_sec;
    double cpu_percent = (cpu_time_sec / time_diff_sec) * 100.0;

    // Normalize by number of cores (process can use multiple cores)
    // But cap at 100% for single-threaded equivalent
    cpu_percent = cpu_percent / num_cores;

    // Debug logging (remove after testing)
    if (cpu_percent > 5.0) {  // Only log significant CPU usage
        LOGI("Process CPU Debug: ticks_diff=%ld, time_diff=%.3fs, cores=%ld, raw_percent=%.2f, normalized=%.2f",
             cpu_time_diff, time_diff_sec, num_cores, (cpu_time_sec / time_diff_sec) * 100.0, cpu_percent);
    }

    prev_process_cpu = current_state;
    return std::max(0.0, std::min(100.0, cpu_percent));
}

long PerfettoLLMTracer::getCurrentMemoryUsage() {
    try {
        std::ifstream meminfo_file("/proc/meminfo");
        if (!meminfo_file.is_open()) {
            return 0;
        }
        
        std::string line;
        long total_mem = 0, free_mem = 0, available_mem = 0, buffers = 0, cached = 0;
        
        while (std::getline(meminfo_file, line)) {
            std::istringstream iss(line);
            std::string key;
            long value;
            std::string unit;
            
            if (iss >> key >> value >> unit) {
                if (key == "MemTotal:") {
                    total_mem = value * 1024;
                } else if (key == "MemFree:") {
                    free_mem = value * 1024;
                } else if (key == "MemAvailable:") {
                    available_mem = value * 1024;
                } else if (key == "Buffers:") {
                    buffers = value * 1024;
                } else if (key == "Cached:") {
                    cached = value * 1024;
                }
            }
        }
        meminfo_file.close();
        
        long used_mem = total_mem - free_mem - buffers - cached;
        return used_mem > 0 ? used_mem : total_mem - free_mem;
        
    } catch (const std::exception& e) {
        LOGE("Error reading memory usage: %s", e.what());
        return 0;
    }
}

long PerfettoLLMTracer::getProcessMemoryUsage() {
    try {
        std::ifstream status_file("/proc/self/status");
        if (!status_file.is_open()) {
            return 0;
        }

        std::string line;
        long vm_rss = 0;

        while (std::getline(status_file, line)) {
            if (line.substr(0, 6) == "VmRSS:") {
                std::istringstream iss(line);
                std::string key;
                long value;
                std::string unit;

                if (iss >> key >> value >> unit) {
                    vm_rss = value * 1024;
                    break;
                }
            }
        }
        status_file.close();

        return vm_rss;

    } catch (const std::exception& e) {
        LOGE("Error reading process memory: %s", e.what());
        return 0;
    }
}

long PerfettoLLMTracer::getProcessVmSize() {
    try {
        std::ifstream status_file("/proc/self/status");
        if (!status_file.is_open()) {
            return 0;
        }

        std::string line;
        long vm_size = 0;

        while (std::getline(status_file, line)) {
            if (line.substr(0, 7) == "VmSize:") {
                std::istringstream iss(line);
                std::string key;
                long value;
                std::string unit;

                if (iss >> key >> value >> unit) {
                    vm_size = value * 1024;
                    break;
                }
            }
        }
        status_file.close();

        return vm_size;

    } catch (const std::exception& e) {
        LOGE("Error reading process VmSize: %s", e.what());
        return 0;
    }
}

// Additional system info methods for academic research
int PerfettoLLMTracer::getProcessId() {
    return getpid();
}

int PerfettoLLMTracer::getCpuCoreCount() {
    return sysconf(_SC_NPROCESSORS_ONLN);
}

long PerfettoLLMTracer::getClockTicksPerSecond() {
    return sysconf(_SC_CLK_TCK);
}

double PerfettoLLMTracer::getSystemUptime() {
    std::ifstream uptime_file("/proc/uptime");
    if (uptime_file.is_open()) {
        double uptime_seconds;
        uptime_file >> uptime_seconds;
        uptime_file.close();
        return uptime_seconds;
    }
    return 0.0;
}

// Enhanced system metrics implementation (manual /sys parsing for immediate improvements)

PerfettoLLMTracer::EnhancedCpuMetrics PerfettoLLMTracer::getEnhancedCpuMetrics() {
    EnhancedCpuMetrics metrics = {};
    metrics.timestamp = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()
    ).count();
    
    try {
        // Get basic metrics from existing methods
        metrics.overall_usage = getCurrentCpuUsage();
        metrics.process_usage = getProcessCpuUsage();
        metrics.cores = sysconf(_SC_NPROCESSORS_ONLN);
        
        // Read primary CPU frequency from sysfs
        std::ifstream freq_file("/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq");
        if (freq_file.is_open()) {
            freq_file >> metrics.frequency_khz;
            freq_file.close();
        }
        
        // Read detailed CPU timing from /proc/stat
        std::ifstream stat_file("/proc/stat");
        if (stat_file.is_open()) {
            std::string line;
            bool first_line = true;
            
            while (std::getline(stat_file, line)) {
                if (line.substr(0, 3) == "cpu") {
                    std::istringstream iss(line);
                    std::string cpu_label;
                    uint64_t user, nice, system, idle, iowait, irq, softirq, steal = 0, guest = 0, guest_nice = 0;
                    
                    // Handle both old and new /proc/stat formats
                    if (iss >> cpu_label >> user >> nice >> system >> idle >> iowait >> irq >> softirq) {
                        iss >> steal >> guest >> guest_nice; // Optional fields
                        
                        // Convert clock ticks to nanoseconds
                        long ticks_per_sec = sysconf(_SC_CLK_TCK);
                        uint64_t ns_per_tick = 1000000000UL / ticks_per_sec;
                        
                        if (first_line && cpu_label == "cpu") {
                            // Overall CPU metrics (first line)
                            metrics.user_ns = (user + nice) * ns_per_tick;
                            metrics.system_ns = system * ns_per_tick;
                            metrics.idle_ns = idle * ns_per_tick;
                            metrics.iowait_ns = iowait * ns_per_tick;
                            metrics.irq_ns = irq * ns_per_tick;
                            metrics.softirq_ns = softirq * ns_per_tick;
                            first_line = false;
                            
                        } else if (cpu_label.substr(0, 3) == "cpu" && cpu_label.length() > 3) {
                            // Per-core metrics (cpu0, cpu1, etc.)
                            int core_id = std::stoi(cpu_label.substr(3));
                            
                            EnhancedCpuMetrics::CoreMetrics core = {};
                            core.core_id = core_id;
                            core.user_ns = (user + nice) * ns_per_tick;
                            core.system_ns = system * ns_per_tick;
                            core.idle_ns = idle * ns_per_tick;
                            
                            // Calculate per-core usage
                            uint64_t total = user + nice + system + idle + iowait + irq + softirq;
                            uint64_t active = total - idle - iowait;
                            core.usage_percent = total > 0 ? (100.0 * active / total) : 0.0;
                            
                            // Read per-core frequency and governor info
                            std::string core_path = "/sys/devices/system/cpu/cpu" + std::to_string(core_id) + "/";
                            
                            // Check if core is online
                            std::ifstream online_file(core_path + "online");
                            if (online_file.is_open()) {
                                int online_status;
                                online_file >> online_status;
                                core.online = (online_status == 1);
                                online_file.close();
                            } else {
                                core.online = true; // Assume online if file doesn't exist (core 0)
                            }
                            
                            if (core.online) {
                                // Current frequency
                                std::ifstream core_freq_file(core_path + "cpufreq/scaling_cur_freq");
                                if (core_freq_file.is_open()) {
                                    core_freq_file >> core.frequency_khz;
                                    core_freq_file.close();
                                }
                                
                                // Min/Max frequencies
                                std::ifstream min_freq_file(core_path + "cpufreq/cpuinfo_min_freq");
                                if (min_freq_file.is_open()) {
                                    min_freq_file >> core.min_freq_khz;
                                    min_freq_file.close();
                                }
                                
                                std::ifstream max_freq_file(core_path + "cpufreq/cpuinfo_max_freq");
                                if (max_freq_file.is_open()) {
                                    max_freq_file >> core.max_freq_khz;
                                    max_freq_file.close();
                                }
                                
                                // Scaling frequency
                                std::ifstream scaling_freq_file(core_path + "cpufreq/scaling_max_freq");
                                if (scaling_freq_file.is_open()) {
                                    scaling_freq_file >> core.scaling_freq_khz;
                                    scaling_freq_file.close();
                                }
                                
                                // Governor
                                std::ifstream gov_file(core_path + "cpufreq/scaling_governor");
                                if (gov_file.is_open()) {
                                    std::getline(gov_file, core.governor);
                                    gov_file.close();
                                } else {
                                    core.governor = "unknown";
                                }
                            }
                            
                            metrics.per_core_metrics.push_back(core);
                        }
                    }
                }
            }
            stat_file.close();
        }
        
        // Read load averages from /proc/loadavg (Perfetto-compatible)
        std::ifstream loadavg_file("/proc/loadavg");
        if (loadavg_file.is_open()) {
            loadavg_file >> metrics.load_average_1min >> metrics.load_average_5min >> metrics.load_average_15min;
            std::string running_blocked;
            loadavg_file >> running_blocked; // Format: "running/total"
            loadavg_file.close();
            
            // Parse running/blocked processes
            size_t slash_pos = running_blocked.find('/');
            if (slash_pos != std::string::npos) {
                metrics.processes_running = std::stoi(running_blocked.substr(0, slash_pos));
            }
        }
        
        // Read context switches and process info from /proc/stat
        std::ifstream stat_file2("/proc/stat");
        if (stat_file2.is_open()) {
            std::string line;
            while (std::getline(stat_file2, line)) {
                if (line.substr(0, 4) == "ctxt") {
                    std::istringstream iss(line);
                    std::string label;
                    iss >> label >> metrics.context_switches;
                } else if (line.substr(0, 13) == "procs_running") {
                    std::istringstream iss(line);
                    std::string label;
                    iss >> label >> metrics.processes_running;
                } else if (line.substr(0, 13) == "procs_blocked") {
                    std::istringstream iss(line);
                    std::string label;
                    iss >> label >> metrics.processes_blocked;
                }
            }
            stat_file2.close();
        }
        
        // Read CPU architecture info from /proc/cpuinfo (Perfetto-compatible)
        std::ifstream cpuinfo_file("/proc/cpuinfo");
        if (cpuinfo_file.is_open()) {
            std::string line;
            while (std::getline(cpuinfo_file, line)) {
                if (line.find("CPU architecture") != std::string::npos) {
                    size_t colon_pos = line.find(':');
                    if (colon_pos != std::string::npos) {
                        metrics.cpu_architecture = line.substr(colon_pos + 2);
                    }
                } else if (line.find("CPU implementer") != std::string::npos) {
                    size_t colon_pos = line.find(':');
                    if (colon_pos != std::string::npos) {
                        metrics.cpu_implementer = line.substr(colon_pos + 2);
                    }
                } else if (line.find("CPU variant") != std::string::npos) {
                    size_t colon_pos = line.find(':');
                    if (colon_pos != std::string::npos) {
                        metrics.cpu_variant = line.substr(colon_pos + 2);
                    }
                } else if (line.find("CPU revision") != std::string::npos) {
                    size_t colon_pos = line.find(':');
                    if (colon_pos != std::string::npos) {
                        metrics.cpu_revision = std::stoi(line.substr(colon_pos + 2));
                    }
                }
            }
            cpuinfo_file.close();
        }
        
        if (metrics.cores > 0 || !metrics.per_core_metrics.empty()) {
            metrics.valid = true;
            LOGI("Enhanced CPU metrics: %d cores, freq=%llu kHz, load=[%.2f,%.2f,%.2f], ctxt=%u, arch=%s",
                 metrics.cores, (unsigned long long)metrics.frequency_khz,
                 metrics.load_average_1min, metrics.load_average_5min, metrics.load_average_15min,
                 metrics.context_switches, metrics.cpu_architecture.c_str());
        }
        
    } catch (const std::exception& e) {
        LOGE("Error reading enhanced CPU metrics: %s", e.what());
        metrics.valid = false;
    }
    
    return metrics;
}

PerfettoLLMTracer::EnhancedBatteryMetrics PerfettoLLMTracer::getEnhancedBatteryMetrics() {
    EnhancedBatteryMetrics metrics = {};
    metrics.timestamp = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()
    ).count();
    
    try {
        // Try multiple battery paths for different Android devices
        std::vector<std::string> battery_paths = {
            "/sys/class/power_supply/battery/",
            "/sys/class/power_supply/BAT0/",
            "/sys/class/power_supply/BAT1/",
            "/sys/class/power_supply/bms/"
        };
        
        std::string active_path;
        for (const auto& path : battery_paths) {
            std::ifstream test_file(path + "present");
            if (test_file.is_open()) {
                active_path = path;
                test_file.close();
                break;
            }
        }
        
        if (active_path.empty()) {
            LOGE("No valid battery path found");
            return metrics;
        }
        
        LOGI("Using battery path: %s", active_path.c_str());
        
        // Basic battery info
        std::ifstream capacity_file(active_path + "capacity");
        if (capacity_file.is_open()) {
            int capacity;
            capacity_file >> capacity;
            metrics.capacity_percent = static_cast<float>(capacity);
            capacity_file.close();
        }
        
        std::ifstream current_file(active_path + "current_now");
        if (current_file.is_open()) {
            current_file >> metrics.current_ua;
            current_file.close();
        }
        
        std::ifstream charge_file(active_path + "charge_now");
        if (charge_file.is_open()) {
            charge_file >> metrics.charge_uah;
            charge_file.close();
        }
        
        std::ifstream voltage_file(active_path + "voltage_now");
        if (voltage_file.is_open()) {
            voltage_file >> metrics.voltage_uv;
            voltage_file.close();
        }
        
        std::ifstream status_file(active_path + "status");
        if (status_file.is_open()) {
            std::getline(status_file, metrics.status);
            status_file.close();
            std::transform(metrics.status.begin(), metrics.status.end(), metrics.status.begin(), ::tolower);
        }
        
        // Enhanced battery health and state info
        std::ifstream health_file(active_path + "health");
        if (health_file.is_open()) {
            std::string health_str;
            std::getline(health_file, health_str);
            health_file.close();
            
            // Convert health string to percentage (Good=100%, etc.)
            if (health_str == "Good") metrics.health_percent = 100.0f;
            else if (health_str == "Fair") metrics.health_percent = 75.0f;
            else if (health_str == "Poor") metrics.health_percent = 50.0f;
            else metrics.health_percent = 0.0f;
        } else {
            metrics.health_percent = 100.0f; // Default to good if not available
        }
        
        std::ifstream tech_file(active_path + "technology");
        if (tech_file.is_open()) {
            std::getline(tech_file, metrics.technology);
            tech_file.close();
        } else {
            metrics.technology = "Li-ion"; // Default assumption
        }
        
        std::ifstream cycle_file(active_path + "cycle_count");
        if (cycle_file.is_open()) {
            cycle_file >> metrics.cycle_count;
            cycle_file.close();
        } else {
            metrics.cycle_count = -1; // Not available
        }
        
        std::ifstream temp_file(active_path + "temp");
        if (temp_file.is_open()) {
            int temp_decideg;
            temp_file >> temp_decideg;
            metrics.temp_celsius = temp_decideg / 10.0f; // Convert decidegrees to Celsius
            temp_file.close();
        }
        
        std::ifstream design_file(active_path + "charge_full_design");
        if (design_file.is_open()) {
            design_file >> metrics.design_capacity_uah;
            design_file.close();
        }
        
        std::ifstream present_file(active_path + "present");
        if (present_file.is_open()) {
            int present_val;
            present_file >> present_val;
            metrics.present = (present_val == 1);
            present_file.close();
        } else {
            metrics.present = true; // Default to present
        }
        
        // Try to determine charge type
        std::ifstream type_file(active_path + "charge_type");
        if (type_file.is_open()) {
            std::getline(type_file, metrics.charge_type);
            type_file.close();
            std::transform(metrics.charge_type.begin(), metrics.charge_type.end(), metrics.charge_type.begin(), ::tolower);
        } else {
            metrics.charge_type = "unknown";
        }
        
        // Validate if we got meaningful data
        if (metrics.capacity_percent > 0 || metrics.current_ua != 0 || !metrics.status.empty()) {
            metrics.valid = true;
            LOGI("Enhanced battery metrics: capacity=%.1f%%, health=%.1f%%, temp=%.1fC, tech=%s, cycles=%d",
                 metrics.capacity_percent, metrics.health_percent, metrics.temp_celsius, 
                 metrics.technology.c_str(), metrics.cycle_count);
        }
        
    } catch (const std::exception& e) {
        LOGE("Error reading enhanced battery metrics: %s", e.what());
        metrics.valid = false;
    }
    
    return metrics;
}

PerfettoLLMTracer::EnhancedProcessMetrics PerfettoLLMTracer::getEnhancedProcessMetrics() {
    EnhancedProcessMetrics metrics = {};
    metrics.timestamp = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()
    ).count();
    
    try {
        metrics.pid = getpid();
        metrics.name = "SmartVA";  // Known app name
        
        // Read process info from /proc/self/status
        std::ifstream status_file("/proc/self/status");
        if (status_file.is_open()) {
            std::string line;
            
            while (std::getline(status_file, line)) {
                if (line.substr(0, 8) == "Threads:") {
                    std::istringstream iss(line);
                    std::string label;
                    if (iss >> label >> metrics.num_threads) {
                        // Successfully parsed thread count
                    }
                } else if (line.substr(0, 13) == "Oom_score_adj:") {
                    std::istringstream iss(line);
                    std::string label;
                    if (iss >> label >> metrics.oom_score_adj) {
                        // Successfully parsed OOM score
                    }
                }
            }
            status_file.close();
            metrics.valid = true;
            
            LOGI("Enhanced process metrics: pid=%d, threads=%u, oom_score=%lld",
                 metrics.pid, metrics.num_threads, (long long)metrics.oom_score_adj);
        }
        
    } catch (const std::exception& e) {
        LOGE("Error reading enhanced process metrics: %s", e.what());
        metrics.valid = false;
    }
    
    return metrics;
}

PerfettoLLMTracer::EnhancedThermalMetrics PerfettoLLMTracer::getEnhancedThermalMetrics() {
    EnhancedThermalMetrics metrics = {};
    metrics.timestamp = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()
    ).count();
    
    // Initialize defaults
    metrics.max_temperature = 0.0f;
    metrics.throttling_threshold = 85.0f; // Default throttling threshold
    metrics.throttling_count = 0;
    metrics.cooling_level = 0;
    metrics.cooling_device = "unknown";
    
    try {
        const std::string thermal_base = "/sys/class/thermal/";
        bool found_primary = false;
        float highest_temp = 0.0f;
        
        // Scan all available thermal zones (0-15 should cover most devices)
        for (int i = 0; i < 16; i++) {
            std::string zone_path = thermal_base + "thermal_zone" + std::to_string(i) + "/";
            
            std::ifstream temp_file(zone_path + "temp");
            if (temp_file.is_open()) {
                int temp_millicelsius;
                temp_file >> temp_millicelsius;
                temp_file.close();
                
                float temp_celsius = temp_millicelsius / 1000.0f;
                std::string zone_name = "thermal_zone" + std::to_string(i);
                
                // Add to all zones collection
                metrics.all_zones.emplace_back(zone_name, temp_celsius);
                
                // Track highest temperature
                if (temp_celsius > highest_temp) {
                    highest_temp = temp_celsius;
                }
                
                // Use first zone as primary if not set yet
                if (!found_primary) {
                    metrics.temperature = temp_celsius;
                    metrics.zone_name = zone_name;
                    found_primary = true;
                    
                    // Try to read zone type for better identification
                    std::ifstream type_file(zone_path + "type");
                    if (type_file.is_open()) {
                        std::string zone_type;
                        std::getline(type_file, zone_type);
                        type_file.close();
                        
                        // Prefer CPU zones as primary
                        if (zone_type.find("cpu") != std::string::npos || 
                            zone_type.find("tsens") != std::string::npos) {
                            metrics.zone_name = zone_type;
                        }
                    }
                    
                    // Try to read trip points for throttling threshold
                    for (int trip = 0; trip < 4; trip++) {
                        std::ifstream trip_file(zone_path + "trip_point_" + std::to_string(trip) + "_temp");
                        if (trip_file.is_open()) {
                            int trip_temp;
                            trip_file >> trip_temp;
                            trip_file.close();
                            
                            float trip_celsius = trip_temp / 1000.0f;
                            if (trip_celsius > 70.0f && trip_celsius < 100.0f) {
                                metrics.throttling_threshold = trip_celsius;
                            }
                        }
                    }
                }
                
                LOGI("Found thermal zone %s: %.1f°C", zone_name.c_str(), temp_celsius);
            }
        }
        
        metrics.max_temperature = highest_temp;
        
        // Determine thermal state based on primary temperature
        if (found_primary) {
            if (metrics.temperature < 60.0f) {
                metrics.thermal_state = "normal";
            } else if (metrics.temperature < metrics.throttling_threshold) {
                metrics.thermal_state = "warning";
            } else {
                metrics.thermal_state = "critical";
                metrics.throttling_count = 1; // Simple indication of critical state
            }
            
            // Try to find associated cooling devices
            for (int i = 0; i < 8; i++) {
                std::string cooling_path = thermal_base + "cooling_device" + std::to_string(i) + "/";
                std::ifstream type_file(cooling_path + "type");
                if (type_file.is_open()) {
                    std::string cooling_type;
                    std::getline(type_file, cooling_type);
                    type_file.close();
                    
                    if (cooling_type.find("cpu") != std::string::npos || 
                        cooling_type.find("thermal") != std::string::npos) {
                        metrics.cooling_device = cooling_type;
                        
                        // Get current cooling level
                        std::ifstream state_file(cooling_path + "cur_state");
                        if (state_file.is_open()) {
                            state_file >> metrics.cooling_level;
                            state_file.close();
                        }
                        break;
                    }
                }
            }
            
            metrics.valid = true;
            LOGI("Enhanced thermal metrics: primary=%s (%.1f°C), max=%.1f°C, zones=%zu, state=%s, cooling=%s[%d]",
                 metrics.zone_name.c_str(), metrics.temperature, metrics.max_temperature,
                 metrics.all_zones.size(), metrics.thermal_state.c_str(),
                 metrics.cooling_device.c_str(), metrics.cooling_level);
        } else {
            LOGI("No thermal zones found");
        }
        
    } catch (const std::exception& e) {
        LOGE("Error reading enhanced thermal metrics: %s", e.what());
        metrics.valid = false;
    }
    
    return metrics;
}

void PerfettoLLMTracer::startContinuousMonitoring() {
    if (continuous_monitoring.load()) {
        return; // Already running
    }

    continuous_monitoring.store(true);
    monitoring_thread = std::make_unique<std::thread>(&PerfettoLLMTracer::continuousMonitoringLoop, this);
    LOGI("Started continuous monitoring thread");
}

void PerfettoLLMTracer::stopContinuousMonitoring() {
    if (!continuous_monitoring.load()) {
        return; // Not running
    }

    continuous_monitoring.store(false);
    if (monitoring_thread && monitoring_thread->joinable()) {
        monitoring_thread->join();
    }
    monitoring_thread.reset();
    LOGI("Stopped continuous monitoring thread");
}

void PerfettoLLMTracer::continuousMonitoringLoop() {
    LOGI("Continuous monitoring loop started");

    while (continuous_monitoring.load()) {
        if (is_tracing.load()) {
            recordSystemMetrics();
        }

        // Sleep for 500ms between measurements
        std::this_thread::sleep_for(std::chrono::milliseconds(500));
    }

    LOGI("Continuous monitoring loop ended");
}