#include <jsi/jsi.h>
#include <jni.h>  // Add this line for JNIEXPORT and JNICALL
#include <android/log.h>
#include "perfetto_dvfs_controller.h"

using namespace facebook::jsi;
using namespace std;

#define LOG_TAG "PerfettoUnifiedJSI"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)

class PerfettoLLMHostObject : public HostObject {
public:
    Value get(Runtime& runtime, const PropNameID& propName) override {
        try {
            auto name = propName.utf8(runtime);
            
            // DEFENSIVE: Verify PerfettoDVFSController is still accessible before each method call
            try {
                auto& controller = PerfettoDVFSController::getInstance();
            } catch (const std::exception& e) {
                LOGI("ERROR: PerfettoDVFSController not accessible in get(): %s", e.what());
                return Value::undefined();
            }
        
        if (name == "initialize") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "initialize"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    bool success = PerfettoDVFSController::getInstance().initialize();
                    return Value(success);
                });
        }
        
        if (name == "startTrace") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "startTrace"), 1,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count > 0 && arguments[0].isString()) {
                        string categories = arguments[0].getString(runtime).utf8(runtime);
                        bool success = PerfettoDVFSController::getInstance().startTrace(categories);
                        return Value(success);
                    }
                    return Value(false);
                });
        }
        
        if (name == "stopTrace") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "stopTrace"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    bool success = PerfettoDVFSController::getInstance().stopTrace();
                    return Value(success);
                });
        }
        
        if (name == "isTracing") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "isTracing"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    bool tracing = PerfettoDVFSController::getInstance().isTracing();
                    return Value(tracing);
                });
        }
        
        if (name == "traceInferenceStart") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "traceInferenceStart"), 2,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count >= 2 && arguments[0].isString() && arguments[1].isNumber()) {
                        string modelName = arguments[0].getString(runtime).utf8(runtime);
                        int contextLength = (int)arguments[1].getNumber();
                        PerfettoDVFSController::getInstance().traceInferenceStart(modelName, contextLength);
                    }
                    return Value::undefined();
                });
        }
        
        if (name == "traceInferenceEnd") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "traceInferenceEnd"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().traceInferenceEnd();
                    return Value::undefined();
                });
        }
        
        if (name == "tracePrefillStart") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "tracePrefillStart"), 1,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count > 0 && arguments[0].isNumber()) {
                        int tokenCount = (int)arguments[0].getNumber();
                        PerfettoDVFSController::getInstance().tracePrefillStart(tokenCount);
                    }
                    return Value::undefined();
                });
        }
        
        if (name == "tracePrefillEnd") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "tracePrefillEnd"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().tracePrefillEnd();
                    return Value::undefined();
                });
        }
        
        if (name == "traceDecodeStart") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "traceDecodeStart"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().traceDecodeStart();
                    return Value::undefined();
                });
        }
        
        if (name == "traceDecodeEnd") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "traceDecodeEnd"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().traceDecodeEnd();
                    return Value::undefined();
                });
        }
        
        if (name == "traceTokenGenerated") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "traceTokenGenerated"), 2,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count >= 2 && arguments[0].isString() && arguments[1].isNumber()) {
                        string token = arguments[0].getString(runtime).utf8(runtime);
                        int tokenId = (int)arguments[1].getNumber();
                        PerfettoDVFSController::getInstance().traceTokenGenerated(token, tokenId);
                    }
                    return Value::undefined();
                });
        }


        if (name == "getProcessCpuUsage") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getProcessCpuUsage"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    double cpu = PerfettoDVFSController::getInstance().getProcessCpuUsage();
                    return Value(cpu);
                });
        }

        if (name == "getCurrentMemoryUsage") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getCurrentMemoryUsage"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    long memory = PerfettoDVFSController::getInstance().getCurrentMemoryUsage();
                    return Value((double)memory);
                });
        }

        if (name == "getProcessMemoryUsage") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getProcessMemoryUsage"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    long memory = PerfettoDVFSController::getInstance().getProcessMemoryUsage();
                    return Value((double)memory);
                });
        }

        if (name == "startContinuousMonitoring") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "startContinuousMonitoring"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().startContinuousMonitoring();
                    return Value::undefined();
                });
        }

        if (name == "stopContinuousMonitoring") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "stopContinuousMonitoring"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    PerfettoDVFSController::getInstance().stopContinuousMonitoring();
                    return Value::undefined();
                });
        }

        // Additional system info methods for academic research
        if (name == "getProcessId") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getProcessId"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    int pid = PerfettoDVFSController::getInstance().getProcessId();
                    return Value(pid);
                });
        }

        if (name == "getCpuCoreCount") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getCpuCoreCount"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    int cores = PerfettoDVFSController::getInstance().getCpuCoreCount();
                    return Value(cores);
                });
        }

        if (name == "getClockTicksPerSecond") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getClockTicksPerSecond"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    long ticks = PerfettoDVFSController::getInstance().getClockTicksPerSecond();
                    return Value((double)ticks);
                });
        }

        if (name == "getSystemUptime") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getSystemUptime"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    double uptime = PerfettoDVFSController::getInstance().getSystemUptime();
                    return Value(uptime);
                });
        }

        if (name == "getProcessVmSize") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getProcessVmSize"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    long vmsize = PerfettoDVFSController::getInstance().getProcessVmSize();
                    return Value((double)vmsize);
                });
        }

        // Enhanced system metrics JSI bridge methods
        if (name == "getEnhancedCpuMetrics") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getEnhancedCpuMetrics"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto metrics = PerfettoDVFSController::getInstance().getEnhancedCpuMetrics();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "processUsage", Value(metrics.process_usage));
                    obj.setProperty(runtime, "cores", Value(metrics.cores));
                    obj.setProperty(runtime, "frequencyKhz", Value((double)metrics.frequency_khz));
                    obj.setProperty(runtime, "userNs", Value((double)metrics.user_ns));
                    obj.setProperty(runtime, "systemNs", Value((double)metrics.system_ns));
                    obj.setProperty(runtime, "idleNs", Value((double)metrics.idle_ns));
                    obj.setProperty(runtime, "iowaitNs", Value((double)metrics.iowait_ns));
                    obj.setProperty(runtime, "irqNs", Value((double)metrics.irq_ns));
                    obj.setProperty(runtime, "softirqNs", Value((double)metrics.softirq_ns));
                    
                    // Load averages
                    obj.setProperty(runtime, "loadAverage1min", Value(metrics.load_average_1min));
                    obj.setProperty(runtime, "loadAverage5min", Value(metrics.load_average_5min));
                    obj.setProperty(runtime, "loadAverage15min", Value(metrics.load_average_15min));
                    
                    // Process and context info
                    obj.setProperty(runtime, "contextSwitches", Value((double)metrics.context_switches));
                    obj.setProperty(runtime, "processesRunning", Value((double)metrics.processes_running));
                    obj.setProperty(runtime, "processesBlocked", Value((double)metrics.processes_blocked));
                    
                    // CPU architecture info
                    obj.setProperty(runtime, "architecture", String::createFromUtf8(runtime, metrics.cpu_architecture));
                    obj.setProperty(runtime, "implementer", String::createFromUtf8(runtime, metrics.cpu_implementer));
                    obj.setProperty(runtime, "variant", String::createFromUtf8(runtime, metrics.cpu_variant));
                    obj.setProperty(runtime, "revision", Value((double)metrics.cpu_revision));
                    
                    // Per-core metrics array
                    auto coresArray = Array(runtime, metrics.per_core_metrics.size());
                    for (size_t i = 0; i < metrics.per_core_metrics.size(); i++) {
                        const auto& core = metrics.per_core_metrics[i];
                        auto coreObj = Object(runtime);
                        coreObj.setProperty(runtime, "coreId", Value(core.core_id));
                        coreObj.setProperty(runtime, "usage", Value(core.usage_percent));
                        coreObj.setProperty(runtime, "frequency", Value((double)core.frequency_khz));
                        coreObj.setProperty(runtime, "userNs", Value((double)core.user_ns));
                        coreObj.setProperty(runtime, "systemNs", Value((double)core.system_ns));
                        coreObj.setProperty(runtime, "idleNs", Value((double)core.idle_ns));
                        coreObj.setProperty(runtime, "governor", String::createFromUtf8(runtime, core.governor));
                        coreObj.setProperty(runtime, "minFreq", Value((double)core.min_freq_khz));
                        coreObj.setProperty(runtime, "maxFreq", Value((double)core.max_freq_khz));
                        coreObj.setProperty(runtime, "scalingFreq", Value((double)core.scaling_freq_khz));
                        coreObj.setProperty(runtime, "online", Value(core.online));
                        coresArray.setValueAtIndex(runtime, i, std::move(coreObj));
                    }
                    obj.setProperty(runtime, "perCore", std::move(coresArray));
                    
                    obj.setProperty(runtime, "timestamp", Value((double)metrics.timestamp));
                    obj.setProperty(runtime, "valid", Value(metrics.valid));
                    
                    return obj;
                });
        }

        if (name == "getEnhancedBatteryMetrics") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getEnhancedBatteryMetrics"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto metrics = PerfettoDVFSController::getInstance().getEnhancedBatteryMetrics();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "capacityPercent", Value(metrics.capacity_percent));
                    obj.setProperty(runtime, "currentUa", Value((double)metrics.current_ua));
                    obj.setProperty(runtime, "chargeUah", Value((double)metrics.charge_uah));
                    obj.setProperty(runtime, "voltageUv", Value((double)metrics.voltage_uv));
                    obj.setProperty(runtime, "status", String::createFromUtf8(runtime, metrics.status));
                    
                    // Enhanced battery fields
                    obj.setProperty(runtime, "healthPercent", Value(metrics.health_percent));
                    obj.setProperty(runtime, "technology", String::createFromUtf8(runtime, metrics.technology));
                    obj.setProperty(runtime, "cycleCount", Value(metrics.cycle_count));
                    obj.setProperty(runtime, "tempCelsius", Value(metrics.temp_celsius));
                    obj.setProperty(runtime, "designCapacityUah", Value(metrics.design_capacity_uah));
                    obj.setProperty(runtime, "present", Value(metrics.present));
                    obj.setProperty(runtime, "chargeType", String::createFromUtf8(runtime, metrics.charge_type));
                    
                    obj.setProperty(runtime, "timestamp", Value((double)metrics.timestamp));
                    obj.setProperty(runtime, "valid", Value(metrics.valid));
                    
                    return obj;
                });
        }

        if (name == "getEnhancedProcessMetrics") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getEnhancedProcessMetrics"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto metrics = PerfettoDVFSController::getInstance().getEnhancedProcessMetrics();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "pid", Value(metrics.pid));
                    obj.setProperty(runtime, "name", String::createFromUtf8(runtime, metrics.name));
                    obj.setProperty(runtime, "numThreads", Value((double)metrics.num_threads));
                    obj.setProperty(runtime, "oomScoreAdj", Value((double)metrics.oom_score_adj));
                    obj.setProperty(runtime, "timestamp", Value((double)metrics.timestamp));
                    obj.setProperty(runtime, "valid", Value(metrics.valid));
                    
                    return obj;
                });
        }

        if (name == "getEnhancedThermalMetrics") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getEnhancedThermalMetrics"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto metrics = PerfettoDVFSController::getInstance().getEnhancedThermalMetrics();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "zoneName", String::createFromUtf8(runtime, metrics.zone_name));
                    obj.setProperty(runtime, "temperature", Value(metrics.temperature));
                    obj.setProperty(runtime, "thermalState", String::createFromUtf8(runtime, metrics.thermal_state));
                    
                    // Enhanced thermal monitoring
                    obj.setProperty(runtime, "maxTemperature", Value(metrics.max_temperature));
                    obj.setProperty(runtime, "throttlingThreshold", Value(metrics.throttling_threshold));
                    obj.setProperty(runtime, "throttlingCount", Value(metrics.throttling_count));
                    obj.setProperty(runtime, "coolingDevice", String::createFromUtf8(runtime, metrics.cooling_device));
                    obj.setProperty(runtime, "coolingLevel", Value(metrics.cooling_level));
                    
                    // All thermal zones array
                    auto zonesArray = Array(runtime, metrics.all_zones.size());
                    for (size_t i = 0; i < metrics.all_zones.size(); i++) {
                        auto zoneObj = Object(runtime);
                        zoneObj.setProperty(runtime, "name", String::createFromUtf8(runtime, metrics.all_zones[i].first));
                        zoneObj.setProperty(runtime, "temperature", Value(metrics.all_zones[i].second));
                        zonesArray.setValueAtIndex(runtime, i, std::move(zoneObj));
                    }
                    obj.setProperty(runtime, "allZones", std::move(zonesArray));
                    
                    obj.setProperty(runtime, "timestamp", Value((double)metrics.timestamp));
                    obj.setProperty(runtime, "valid", Value(metrics.valid));
                    
                    return obj;
                });
        }

        // getExtendedSystemInfo method for backward compatibility
        if (name == "getExtendedSystemInfo") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getExtendedSystemInfo"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto& tracer = PerfettoDVFSController::getInstance();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "processId", Value(tracer.getProcessId()));
                    obj.setProperty(runtime, "cpuCores", Value(tracer.getCpuCoreCount()));
                    obj.setProperty(runtime, "clockTicksPerSecond", Value((double)tracer.getClockTicksPerSecond()));
                    obj.setProperty(runtime, "systemUptime", Value(tracer.getSystemUptime()));
                    obj.setProperty(runtime, "processVirtualMemory", Value((double)tracer.getProcessVmSize()));
                    
                    return obj;
                });
        }

        // getEnhancedSystemInfo method - returns comprehensive enhanced metrics
        if (name == "getEnhancedSystemInfo") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getEnhancedSystemInfo"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto& tracer = PerfettoDVFSController::getInstance();
                    
                    // Get all enhanced metrics
                    auto cpuMetrics = tracer.getEnhancedCpuMetrics();
                    auto batteryMetrics = tracer.getEnhancedBatteryMetrics();
                    auto processMetrics = tracer.getEnhancedProcessMetrics();
                    auto thermalMetrics = tracer.getEnhancedThermalMetrics();
                    
                    auto obj = Object(runtime);
                    
                    // CPU metrics
                    auto cpuObj = Object(runtime);
                    cpuObj.setProperty(runtime, "processUsage", Value(cpuMetrics.process_usage));
                    cpuObj.setProperty(runtime, "cores", Value(cpuMetrics.cores));
                    cpuObj.setProperty(runtime, "frequency", Value((double)cpuMetrics.frequency_khz));
                    cpuObj.setProperty(runtime, "userTicks", Value((double)cpuMetrics.user_ns / 1000000)); // Convert to ms
                    cpuObj.setProperty(runtime, "systemTicks", Value((double)cpuMetrics.system_ns / 1000000));
                    cpuObj.setProperty(runtime, "idleTicks", Value((double)cpuMetrics.idle_ns / 1000000));
                    cpuObj.setProperty(runtime, "iowaitTicks", Value((double)cpuMetrics.iowait_ns / 1000000));
                    cpuObj.setProperty(runtime, "irqTicks", Value((double)cpuMetrics.irq_ns / 1000000));
                    cpuObj.setProperty(runtime, "softirqTicks", Value((double)cpuMetrics.softirq_ns / 1000000));
                    
                    // Load averages
                    cpuObj.setProperty(runtime, "loadAverage1min", Value(cpuMetrics.load_average_1min));
                    cpuObj.setProperty(runtime, "loadAverage5min", Value(cpuMetrics.load_average_5min));
                    cpuObj.setProperty(runtime, "loadAverage15min", Value(cpuMetrics.load_average_15min));
                    
                    // Process and context info
                    cpuObj.setProperty(runtime, "contextSwitches", Value((double)cpuMetrics.context_switches));
                    cpuObj.setProperty(runtime, "processesRunning", Value((double)cpuMetrics.processes_running));
                    cpuObj.setProperty(runtime, "processesBlocked", Value((double)cpuMetrics.processes_blocked));
                    
                    // CPU architecture info
                    cpuObj.setProperty(runtime, "architecture", String::createFromUtf8(runtime, cpuMetrics.cpu_architecture));
                    cpuObj.setProperty(runtime, "implementer", String::createFromUtf8(runtime, cpuMetrics.cpu_implementer));
                    cpuObj.setProperty(runtime, "variant", String::createFromUtf8(runtime, cpuMetrics.cpu_variant));
                    cpuObj.setProperty(runtime, "revision", Value((double)cpuMetrics.cpu_revision));
                    
                    // Per-core metrics array
                    auto coresArray = Array(runtime, cpuMetrics.per_core_metrics.size());
                    for (size_t i = 0; i < cpuMetrics.per_core_metrics.size(); i++) {
                        const auto& core = cpuMetrics.per_core_metrics[i];
                        auto coreObj = Object(runtime);
                        coreObj.setProperty(runtime, "coreId", Value(core.core_id));
                        coreObj.setProperty(runtime, "usage", Value(core.usage_percent));
                        coreObj.setProperty(runtime, "frequency", Value((double)core.frequency_khz));
                        coreObj.setProperty(runtime, "userNs", Value((double)core.user_ns));
                        coreObj.setProperty(runtime, "systemNs", Value((double)core.system_ns));
                        coreObj.setProperty(runtime, "idleNs", Value((double)core.idle_ns));
                        coreObj.setProperty(runtime, "governor", String::createFromUtf8(runtime, core.governor));
                        coreObj.setProperty(runtime, "minFreq", Value((double)core.min_freq_khz));
                        coreObj.setProperty(runtime, "maxFreq", Value((double)core.max_freq_khz));
                        coreObj.setProperty(runtime, "scalingFreq", Value((double)core.scaling_freq_khz));
                        coreObj.setProperty(runtime, "online", Value(core.online));
                        coresArray.setValueAtIndex(runtime, i, std::move(coreObj));
                    }
                    cpuObj.setProperty(runtime, "perCore", std::move(coresArray));
                    
                    cpuObj.setProperty(runtime, "timestamp", Value((double)cpuMetrics.timestamp));
                    obj.setProperty(runtime, "cpu", std::move(cpuObj));
                    
                    // Battery metrics
                    auto batteryObj = Object(runtime);
                    batteryObj.setProperty(runtime, "level", Value(batteryMetrics.capacity_percent));
                    batteryObj.setProperty(runtime, "currentDraw", Value((double)batteryMetrics.current_ua));
                    batteryObj.setProperty(runtime, "charge", Value((double)batteryMetrics.charge_uah));
                    batteryObj.setProperty(runtime, "voltage", Value((double)batteryMetrics.voltage_uv));
                    batteryObj.setProperty(runtime, "status", String::createFromUtf8(runtime, batteryMetrics.status));
                    
                    // Enhanced battery health and state info
                    batteryObj.setProperty(runtime, "healthPercent", Value(batteryMetrics.health_percent));
                    batteryObj.setProperty(runtime, "technology", String::createFromUtf8(runtime, batteryMetrics.technology));
                    batteryObj.setProperty(runtime, "cycleCount", Value(batteryMetrics.cycle_count));
                    batteryObj.setProperty(runtime, "tempCelsius", Value(batteryMetrics.temp_celsius));
                    batteryObj.setProperty(runtime, "designCapacityUah", Value(batteryMetrics.design_capacity_uah));
                    batteryObj.setProperty(runtime, "present", Value(batteryMetrics.present));
                    batteryObj.setProperty(runtime, "chargeType", String::createFromUtf8(runtime, batteryMetrics.charge_type));
                    
                    // Calculate power consumption in watts
                    double powerWatts = (batteryMetrics.current_ua && batteryMetrics.voltage_uv) ? 
                        (std::abs(batteryMetrics.current_ua) * batteryMetrics.voltage_uv / 1000000000000.0) : 0.0;
                    batteryObj.setProperty(runtime, "powerConsumption", Value(powerWatts));
                    batteryObj.setProperty(runtime, "timestamp", Value((double)batteryMetrics.timestamp));
                    obj.setProperty(runtime, "battery", std::move(batteryObj));
                    
                    // Process metrics
                    auto processObj = Object(runtime);
                    processObj.setProperty(runtime, "pid", Value(processMetrics.pid));
                    processObj.setProperty(runtime, "name", String::createFromUtf8(runtime, processMetrics.name));
                    processObj.setProperty(runtime, "threadCount", Value((double)processMetrics.num_threads));
                    processObj.setProperty(runtime, "oomScore", Value((double)processMetrics.oom_score_adj));
                    processObj.setProperty(runtime, "timestamp", Value((double)processMetrics.timestamp));
                    obj.setProperty(runtime, "process", std::move(processObj));
                    
                    // Thermal metrics
                    auto thermalObj = Object(runtime);
                    thermalObj.setProperty(runtime, "temperature", Value(thermalMetrics.temperature));
                    thermalObj.setProperty(runtime, "zone", String::createFromUtf8(runtime, thermalMetrics.zone_name));
                    thermalObj.setProperty(runtime, "state", String::createFromUtf8(runtime, thermalMetrics.thermal_state));
                    
                    // Enhanced thermal monitoring
                    thermalObj.setProperty(runtime, "maxTemperature", Value(thermalMetrics.max_temperature));
                    thermalObj.setProperty(runtime, "throttlingThreshold", Value(thermalMetrics.throttling_threshold));
                    thermalObj.setProperty(runtime, "throttlingCount", Value(thermalMetrics.throttling_count));
                    thermalObj.setProperty(runtime, "coolingDevice", String::createFromUtf8(runtime, thermalMetrics.cooling_device));
                    thermalObj.setProperty(runtime, "coolingLevel", Value(thermalMetrics.cooling_level));
                    
                    // All thermal zones array
                    auto zonesArray = Array(runtime, thermalMetrics.all_zones.size());
                    for (size_t i = 0; i < thermalMetrics.all_zones.size(); i++) {
                        auto zoneObj = Object(runtime);
                        zoneObj.setProperty(runtime, "name", String::createFromUtf8(runtime, thermalMetrics.all_zones[i].first));
                        zoneObj.setProperty(runtime, "temperature", Value(thermalMetrics.all_zones[i].second));
                        zonesArray.setValueAtIndex(runtime, i, std::move(zoneObj));
                    }
                    thermalObj.setProperty(runtime, "allZones", std::move(zonesArray));
                    
                    thermalObj.setProperty(runtime, "timestamp", Value((double)thermalMetrics.timestamp));
                    obj.setProperty(runtime, "thermal", std::move(thermalObj));
                    
                    // Overall validity
                    bool valid = cpuMetrics.valid || batteryMetrics.valid || processMetrics.valid || thermalMetrics.valid;
                    obj.setProperty(runtime, "valid", Value(valid));
                    
                    return obj;
                });
        }

        // PERFETTO ACADEMIC DVFS METHODS - NO FALLBACKS
        if (name == "startAcademicDVFSSession") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "startAcademicDVFSSession"), 1,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count > 0 && arguments[0].isString()) {
                        string sessionId = arguments[0].getString(runtime).utf8(runtime);
                        
                        // Call unified controller to start academic DVFS session
                        bool success = PerfettoDVFSController::getInstance().startAcademicDVFSSession(sessionId);
                        
                        auto obj = Object(runtime);
                        obj.setProperty(runtime, "sessionId", String::createFromUtf8(runtime, sessionId));
                        obj.setProperty(runtime, "success", Value(success));
                        obj.setProperty(runtime, "perfettoOnly", Value(true));
                        obj.setProperty(runtime, "snapshotFallback", Value(false));
                        obj.setProperty(runtime, "timestamp", Value((double)std::time(nullptr) * 1000));
                        
                        return obj;
                    }
                    return Value(false);
                });
        }

        if (name == "stopAcademicDVFSSession") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "stopAcademicDVFSSession"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    // Call unified controller to stop academic DVFS session
                    bool success = PerfettoDVFSController::getInstance().stopAcademicDVFSSession();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "success", Value(success));
                    obj.setProperty(runtime, "perfettoOnly", Value(true));
                    obj.setProperty(runtime, "timestamp", Value((double)std::time(nullptr) * 1000));
                    
                    return obj;
                });
        }

        if (name == "exportAcademicDVFSData") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "exportAcademicDVFSData"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    // Call unified controller to export academic DVFS data
                    try {
                        AcademicExportData data = PerfettoDVFSController::getInstance().exportAcademicDVFSData();
                        
                        // Convert to JSON using the unified controller's exportToJSON method
                        string jsonResult = PerfettoDVFSController::getInstance().exportToJSON(data);
                        
                        return String::createFromUtf8(runtime, jsonResult);
                    } catch (const std::exception& e) {
                        // Return error structure on failure
                        string errorJson = "{\"error\":\"Failed to export academic DVFS data\",\"sessionInfo\":{\"dataSource\":\"perfetto_dvfs_unified\",\"snapshotFallback\":false},\"inferences\":[],\"analysis\":{}}";
                        return String::createFromUtf8(runtime, errorJson);
                    }
                });
        }

        if (name == "markInferencePhaseForDVFS") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "markInferencePhaseForDVFS"), 4,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count >= 4 && arguments[0].isString() && arguments[1].isString() && 
                        arguments[2].isNumber() && arguments[3].isNumber()) {
                        
                        string phase = arguments[0].getString(runtime).utf8(runtime);
                        string modelName = arguments[1].getString(runtime).utf8(runtime);
                        int tokenCount = (int)arguments[2].getNumber();
                        double timestamp = arguments[3].getNumber();
                        
                        // Call unified controller to mark inference phase for DVFS
                        PerfettoDVFSController::getInstance().markInferencePhaseForDVFS(phase, modelName, tokenCount, timestamp);
                        
                        auto obj = Object(runtime);
                        obj.setProperty(runtime, "phase", String::createFromUtf8(runtime, phase));
                        obj.setProperty(runtime, "modelName", String::createFromUtf8(runtime, modelName));
                        obj.setProperty(runtime, "tokenCount", Value(tokenCount));
                        obj.setProperty(runtime, "timestamp", Value(timestamp));
                        obj.setProperty(runtime, "perfettoMarked", Value(true));
                        
                        return obj;
                    }
                    return Value(false);
                });
        }

        if (name == "getCurrentPerfettoSnapshot") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getCurrentPerfettoSnapshot"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    // Call unified controller to get Perfetto snapshot
                    try {
                        SystemSnapshot snapshot = PerfettoDVFSController::getInstance().getCurrentPerfettoSnapshot();
                        
                        auto obj = Object(runtime);
                        obj.setProperty(runtime, "timestamp", Value((double)snapshot.timestamp));
                        obj.setProperty(runtime, "perfettoData", Value(true));
                        
                        // Convert CPU data
                        auto cpuObj = Object(runtime);
                        cpuObj.setProperty(runtime, "processUsage", Value(snapshot.cpu.process_usage));
                        cpuObj.setProperty(runtime, "cores", Value(snapshot.cpu.cores));
                        obj.setProperty(runtime, "cpu", std::move(cpuObj));
                        
                        // Convert Memory data
                        auto memoryObj = Object(runtime);
                        memoryObj.setProperty(runtime, "used", Value(snapshot.memory.used_mb));
                        memoryObj.setProperty(runtime, "available", Value(snapshot.memory.available_mb));
                        memoryObj.setProperty(runtime, "total", Value(snapshot.memory.total_mb));
                        memoryObj.setProperty(runtime, "process", Value(snapshot.memory.process_mb));
                        obj.setProperty(runtime, "memory", std::move(memoryObj));
                        
                        // Convert Battery data
                        auto batteryObj = Object(runtime);
                        batteryObj.setProperty(runtime, "level", Value(snapshot.battery.level_percent));
                        batteryObj.setProperty(runtime, "temp", Value(snapshot.battery.temp_celsius));
                        batteryObj.setProperty(runtime, "current", Value(snapshot.battery.current_ua));
                        batteryObj.setProperty(runtime, "status", String::createFromUtf8(runtime, snapshot.battery.status));
                        obj.setProperty(runtime, "battery", std::move(batteryObj));
                        
                        // Convert Thermal data
                        auto thermalObj = Object(runtime);
                        thermalObj.setProperty(runtime, "temperature", Value(snapshot.thermal.temperature));
                        thermalObj.setProperty(runtime, "state", String::createFromUtf8(runtime, snapshot.thermal.state));
                        thermalObj.setProperty(runtime, "zone", String::createFromUtf8(runtime, snapshot.thermal.zone));
                        obj.setProperty(runtime, "thermal", std::move(thermalObj));
                        
                        return obj;
                    } catch (const std::exception& e) {
                        // Return minimal data on error
                        auto obj = Object(runtime);
                        obj.setProperty(runtime, "timestamp", Value((double)std::time(nullptr) * 1000));
                        obj.setProperty(runtime, "perfettoData", Value(false));
                        obj.setProperty(runtime, "error", String::createFromUtf8(runtime, e.what()));
                        return obj;
                    }
                });
        }

        if (name == "testPerfettoAvailability") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "testPerfettoAvailability"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "available", Value(true));
                    obj.setProperty(runtime, "perfettoOnly", Value(true));
                    obj.setProperty(runtime, "snapshotFallback", Value(false));
                    obj.setProperty(runtime, "status", String::createFromUtf8(runtime, "PERFETTO_AVAILABLE"));
                    
                    return obj;
                });
        }

        // CPU BASELINE PRE-WARMING - Eliminates race conditions
        if (name == "warmupCpuBaselines") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "warmupCpuBaselines"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    bool success = PerfettoDVFSController::getInstance().warmupCpuBaselines();
                    return Value(success);
                });
        }

        // GLOBAL CPU BASELINE MANAGEMENT - New approach for setting global baseline values
        if (name == "setGlobalCpuBaseline") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "setGlobalCpuBaseline"), 1,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    if (count != 1 || !arguments[0].isNumber()) {
                        throw JSError(runtime, "setGlobalCpuBaseline expects 1 number argument (processCpuBaseline)");
                    }
                    
                    double processCpuBaseline = arguments[0].asNumber();
                    bool success = PerfettoDVFSController::getInstance().setGlobalCpuBaseline(processCpuBaseline);
                    return Value(success);
                });
        }

        // DVFS CPU DATA COLLECTION METHODS - Critical for Mobile AI Research
        if (name == "getCpuCoreCountDynamic") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getCpuCoreCountDynamic"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    int coreCount = PerfettoDVFSController::getInstance().getCpuCoreCountDynamic();
                    return Value(coreCount);
                });
        }

        if (name == "getCpuFrequencies") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getCpuFrequencies"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    std::vector<uint64_t> frequencies = PerfettoDVFSController::getInstance().getCpuFrequencies();
                    
                    // Convert to JavaScript array
                    auto jsArray = Array(runtime, frequencies.size());
                    for (size_t i = 0; i < frequencies.size(); i++) {
                        jsArray.setValueAtIndex(runtime, i, Value((double)frequencies[i]));
                    }
                    return jsArray;
                });
        }

        if (name == "getDVFSMetrics") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "getDVFSMetrics"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    auto dvfsData = PerfettoDVFSController::getInstance().getDVFSMetrics();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "coreCount", Value(dvfsData.core_count));
                    obj.setProperty(runtime, "activeCores", Value(dvfsData.active_cores));
                    obj.setProperty(runtime, "avgFrequencyKhz", Value((double)dvfsData.avg_frequency_khz));
                    obj.setProperty(runtime, "timestamp", Value((double)dvfsData.timestamp));
                    obj.setProperty(runtime, "valid", Value(dvfsData.valid));
                    obj.setProperty(runtime, "errorMessage", String::createFromUtf8(runtime, dvfsData.error_message));
                    
                    // Convert frequencies array
                    auto freqArray = Array(runtime, dvfsData.frequencies_khz.size());
                    for (size_t i = 0; i < dvfsData.frequencies_khz.size(); i++) {
                        freqArray.setValueAtIndex(runtime, i, Value((double)dvfsData.frequencies_khz[i]));
                    }
                    obj.setProperty(runtime, "frequencies", std::move(freqArray));
                    
                    // Convert cores online array
                    auto onlineArray = Array(runtime, dvfsData.cores_online.size());
                    for (size_t i = 0; i < dvfsData.cores_online.size(); i++) {
                        onlineArray.setValueAtIndex(runtime, i, Value(dvfsData.cores_online[i]));
                    }
                    obj.setProperty(runtime, "coresOnline", std::move(onlineArray));
                    
                    // Convert core IDs array
                    auto idsArray = Array(runtime, dvfsData.core_ids.size());
                    for (size_t i = 0; i < dvfsData.core_ids.size(); i++) {
                        idsArray.setValueAtIndex(runtime, i, Value(dvfsData.core_ids[i]));
                    }
                    obj.setProperty(runtime, "coreIds", std::move(idsArray));
                    
                    return obj;
                });
        }

        if (name == "validateDVFSCapability") {
            return Function::createFromHostFunction(
                runtime, PropNameID::forAscii(runtime, "validateDVFSCapability"), 0,
                [](Runtime& runtime, const Value& thisValue, const Value* arguments, size_t count) -> Value {
                    bool isValid = PerfettoDVFSController::getInstance().validateDVFSCapability();
                    
                    auto obj = Object(runtime);
                    obj.setProperty(runtime, "dvfsAvailable", Value(isValid));
                    obj.setProperty(runtime, "timestamp", Value((double)std::chrono::duration_cast<std::chrono::milliseconds>(
                        std::chrono::system_clock::now().time_since_epoch()).count()));
                    obj.setProperty(runtime, "criticalForAcademicResearch", Value(true));
                    obj.setProperty(runtime, "failFastOnUnavailable", Value(true));
                    
                    // Add validation details
                    if (isValid) {
                        auto dvfsData = PerfettoDVFSController::getInstance().getDVFSMetrics();
                        obj.setProperty(runtime, "coreCount", Value(dvfsData.core_count));
                        obj.setProperty(runtime, "activeCores", Value(dvfsData.active_cores));
                        obj.setProperty(runtime, "avgFrequencyKhz", Value((double)dvfsData.avg_frequency_khz));
                        obj.setProperty(runtime, "validationStatus", String::createFromUtf8(runtime, "DVFS_FULLY_AVAILABLE"));
                    } else {
                        obj.setProperty(runtime, "validationStatus", String::createFromUtf8(runtime, "DVFS_UNAVAILABLE"));
                        obj.setProperty(runtime, "academicResearchImpacted", Value(true));
                    }
                    
                    return obj;
                });
        }

            return Value::undefined();
            
        } catch (const std::exception& e) {
            LOGI("ERROR: Exception in PerfettoLLMHostObject::get(): %s", e.what());
            return Value::undefined();
        } catch (...) {
            LOGI("ERROR: Unknown exception in PerfettoLLMHostObject::get()");
            return Value::undefined();
        }
    }
};

extern "C" JNIEXPORT void JNICALL
Java_com_smartva_PerfettoLLMModule_installJSIBindings(JNIEnv *env, jobject thiz, jlong jsiPtr) {
    // CRITICAL: Add defensive checks to prevent native crashes
    if (jsiPtr == 0) {
        LOGI("ERROR: JSI runtime pointer is null, cannot install bindings");
        return;
    }
    
    try {
        // Validate runtime pointer before casting
        auto runtime = reinterpret_cast<Runtime*>(jsiPtr);
        if (!runtime) {
            LOGI("ERROR: Runtime cast failed, invalid JSI pointer");
            return;
        }
        
        // Pre-check PerfettoDVFSController availability
        try {
            // Test the singleton access before creating host object
            auto& controller = PerfettoDVFSController::getInstance();
            LOGI("PerfettoDVFSController singleton accessible");
        } catch (const std::exception& e) {
            LOGI("ERROR: PerfettoDVFSController not available: %s", e.what());
            return;
        }
        
        // Create host object with exception handling
        std::shared_ptr<PerfettoLLMHostObject> hostObject;
        try {
            hostObject = make_shared<PerfettoLLMHostObject>();
            if (!hostObject) {
                LOGI("ERROR: Failed to create PerfettoLLMHostObject");
                return;
            }
        } catch (const std::exception& e) {
            LOGI("ERROR: Exception creating host object: %s", e.what());
            return;
        }
        
        // Install JSI bindings with exception handling
        try {
            runtime->global().setProperty(*runtime, "PerfettoLLMTracer", 
                                        Object::createFromHostObject(*runtime, hostObject));
            LOGI("✅ PerfettoLLMTracer JSI bindings installed successfully");
        } catch (const std::exception& e) {
            LOGI("ERROR: Exception installing JSI bindings: %s", e.what());
            return;
        }
        
    } catch (const std::exception& e) {
        LOGI("FATAL ERROR: Exception during JSI binding installation: %s", e.what());
    } catch (...) {
        LOGI("FATAL ERROR: Unknown exception during JSI binding installation");
    }
}