#ifndef PERFETTO_CONFIG_H
#define PERFETTO_CONFIG_H

#include <perfetto.h>

// Forward declare the categories - definitions go in implementation files
namespace PerfettoCategories {
    // Categories will be defined in perfetto_config.cpp
}

namespace PerfettoConfig {
    
// Initialize Perfetto for academic LLM research
inline void InitializePerfetto() {
    perfetto::TracingInitArgs args;
    
    // Use both in-process and system backends for academic research
    args.backends |= perfetto::kInProcessBackend;
    args.backends |= perfetto::kSystemBackend;
    
    perfetto::Tracing::Initialize(args);
    
    // Track event registration will happen automatically via PERFETTO_TRACK_EVENT_STATIC_STORAGE
}

// Configure academic trace session with 100MB buffer and comprehensive system data sources
inline std::unique_ptr<perfetto::TracingSession> StartAcademicTrace() {
    perfetto::TraceConfig cfg;
    
    // Set up 100MB buffer for extended captures
    cfg.add_buffers()->set_size_kb(100 * 1024);  // 100MB
    
    // 1. Enable track event data source with LLM categories
    auto* track_ds_cfg = cfg.add_data_sources()->mutable_config();
    track_ds_cfg->set_name("track_event");
    
    // Configure track event categories using the correct protobuf API
    perfetto::protos::gen::TrackEventConfig track_event_cfg;
    track_event_cfg.add_enabled_categories("llm_inference");
    track_event_cfg.add_enabled_categories("llm_dvfs");
    track_event_cfg.add_enabled_categories("llm_memory");
    track_event_cfg.add_enabled_categories("llm_system");
    track_event_cfg.add_enabled_categories("llm_performance");
    track_event_cfg.add_enabled_categories("llm_academic");
    
    // Serialize the track event config
    std::string serialized_config = track_event_cfg.SerializeAsString();
    track_ds_cfg->set_track_event_config_raw(serialized_config);
    
    // 2. Enable Android system stats data source for comprehensive metrics
    auto* sys_stats_cfg = cfg.add_data_sources()->mutable_config();
    sys_stats_cfg->set_name("android.sys_stats");
    
    // Configure system stats collection using protobuf API
    perfetto::protos::gen::SysStatsConfig sys_stats_config;
    sys_stats_config.set_stat_period_ms(500);  // Sample every 500ms
    sys_stats_config.add_stat_counters(perfetto::protos::gen::SysStatsConfig::STAT_CPU_TIMES);
    sys_stats_config.add_stat_counters(perfetto::protos::gen::SysStatsConfig::STAT_IRQ_COUNTS);
    sys_stats_config.add_stat_counters(perfetto::protos::gen::SysStatsConfig::STAT_SOFTIRQ_COUNTS);
    sys_stats_config.add_stat_counters(perfetto::protos::gen::SysStatsConfig::STAT_FORK_COUNT);
    
    std::string sys_stats_serialized = sys_stats_config.SerializeAsString();
    sys_stats_cfg->set_sys_stats_config_raw(sys_stats_serialized);
    
    // 3. Enable process stats data source for detailed process information
    auto* proc_stats_cfg = cfg.add_data_sources()->mutable_config();
    proc_stats_cfg->set_name("android.process_stats");
    
    perfetto::protos::gen::ProcessStatsConfig proc_stats_config;
    proc_stats_config.set_proc_stats_poll_ms(250);  // Poll every 250ms
    proc_stats_config.add_quirks(perfetto::protos::gen::ProcessStatsConfig::DISABLE_INITIAL_DUMP);
    
    std::string proc_stats_serialized = proc_stats_config.SerializeAsString();
    proc_stats_cfg->set_process_stats_config_raw(proc_stats_serialized);
    
    // 4. Enable Linux system events for kernel-level insights
    auto* linux_cfg = cfg.add_data_sources()->mutable_config();
    linux_cfg->set_name("linux.system_info");
    
    // 5. Enable battery stats for power consumption analysis
    auto* battery_cfg = cfg.add_data_sources()->mutable_config();
    battery_cfg->set_name("android.power");
    
    perfetto::protos::gen::AndroidPowerConfig battery_config;
    battery_config.set_battery_poll_ms(1000);  // Poll battery every 1s
    battery_config.add_battery_counters(perfetto::protos::gen::AndroidPowerConfig::BATTERY_COUNTER_CAPACITY_PERCENT);
    battery_config.add_battery_counters(perfetto::protos::gen::AndroidPowerConfig::BATTERY_COUNTER_CURRENT);
    battery_config.add_battery_counters(perfetto::protos::gen::AndroidPowerConfig::BATTERY_COUNTER_VOLTAGE);
    
    std::string battery_serialized = battery_config.SerializeAsString();
    battery_cfg->set_android_power_config_raw(battery_serialized);
    
    // 6. Enable memory info data source
    auto* meminfo_cfg = cfg.add_data_sources()->mutable_config();
    meminfo_cfg->set_name("linux.sys_stats");
    
    perfetto::protos::gen::SysStatsConfig meminfo_config;
    meminfo_config.set_meminfo_period_ms(500);  // Sample memory every 500ms
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_MEM_TOTAL);
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_MEM_FREE);
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_MEM_AVAILABLE);
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_BUFFERS);
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_CACHED);
    meminfo_config.add_meminfo_counters(perfetto::protos::gen::MEMINFO_ACTIVE);
    
    std::string meminfo_serialized = meminfo_config.SerializeAsString();
    meminfo_cfg->set_sys_stats_config_raw(meminfo_serialized);
    
    // Start tracing session with enhanced configuration
    auto tracing_session = perfetto::Tracing::NewTrace();
    tracing_session->Setup(cfg);
    tracing_session->StartBlocking();
    
    return tracing_session;
}

} // namespace PerfettoConfig

#endif // PERFETTO_CONFIG_H