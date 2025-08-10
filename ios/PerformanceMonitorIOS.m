//  PerformanceMonitorIOS.m

#import "PerformanceMonitorIOS.h"
#import <React/RCTLog.h>
#import <UIKit/UIKit.h>
#import <mach/mach.h>
#import <mach/processor_info.h>
#import <mach/mach_host.h>
#import <mach/task_info.h>
#import <mach/thread_info.h>
#import <mach/vm_map.h>
#import <sys/sysctl.h>

@interface PerformanceMonitorIOS()
@property (nonatomic, strong) NSTimer *batteryMonitorTimer;
@property (nonatomic, assign) NSTimeInterval lastBatteryCheck;
@property (nonatomic, assign) float lastBatteryLevel;
@property (nonatomic, assign) BOOL batteryMonitoringEnabled;
@property (nonatomic, assign) float batteryConsumptionRate; // % per hour
@property (nonatomic, strong) NSMutableArray *batteryHistory;
@property (nonatomic, assign) processor_info_array_t lastCpuInfo;
@property (nonatomic, assign) mach_msg_type_number_t lastCpuInfoCount;
@property (nonatomic, assign) NSTimeInterval lastCpuCheck;
@end

@implementation PerformanceMonitorIOS

RCT_EXPORT_MODULE();

- (instancetype)init {
    if (self = [super init]) {
        _batteryHistory = [[NSMutableArray alloc] init];
        _batteryMonitoringEnabled = NO;
        _batteryConsumptionRate = 0.0f;
        _lastCpuInfo = NULL;
        _lastCpuInfoCount = 0;
        _lastCpuCheck = 0;
        
        // Enable battery monitoring
        [UIDevice currentDevice].batteryMonitoringEnabled = YES;
        
        // Start battery tracking
        [self startBatteryMonitoring];
    }
    return self;
}

- (void)dealloc {
    [self stopBatteryMonitoring];
    if (_lastCpuInfo) {
        vm_deallocate(mach_task_self(), (vm_offset_t)_lastCpuInfo, _lastCpuInfoCount * sizeof(processor_info_t));
    }
}

#pragma mark - Battery Monitoring

- (void)startBatteryMonitoring {
    if (!_batteryMonitoringEnabled) {
        _batteryMonitoringEnabled = YES;
        _lastBatteryLevel = [UIDevice currentDevice].batteryLevel;
        _lastBatteryCheck = [[NSDate date] timeIntervalSince1970];
        
        // Monitor battery every 30 seconds for consumption calculation
        _batteryMonitorTimer = [NSTimer scheduledTimerWithTimeInterval:30.0
                                                               target:self
                                                             selector:@selector(updateBatteryConsumption)
                                                             userInfo:nil
                                                              repeats:YES];
    }
}

- (void)stopBatteryMonitoring {
    if (_batteryMonitoringEnabled) {
        _batteryMonitoringEnabled = NO;
        [_batteryMonitorTimer invalidate];
        _batteryMonitorTimer = nil;
    }
}

- (void)updateBatteryConsumption {
    float currentLevel = [UIDevice currentDevice].batteryLevel;
    NSTimeInterval currentTime = [[NSDate date] timeIntervalSince1970];
    
    if (_lastBatteryCheck > 0 && currentLevel >= 0) {
        NSTimeInterval timeDiff = currentTime - _lastBatteryCheck;
        float levelDiff = _lastBatteryLevel - currentLevel; // Positive = consumption
        
        if (timeDiff > 0 && levelDiff >= 0) {
            // Calculate consumption rate in % per hour
            float hourlyRate = (levelDiff * 100) / (timeDiff / 3600.0);
            
            // Store in history for averaging
            [_batteryHistory addObject:@(hourlyRate)];
            
            // Keep only last 10 measurements for rolling average
            if (_batteryHistory.count > 10) {
                [_batteryHistory removeObjectAtIndex:0];
            }
            
            // Calculate average consumption rate
            float totalRate = 0;
            for (NSNumber *rate in _batteryHistory) {
                totalRate += [rate floatValue];
            }
            _batteryConsumptionRate = totalRate / _batteryHistory.count;
        }
    }
    
    _lastBatteryLevel = currentLevel;
    _lastBatteryCheck = currentTime;
}

#pragma mark - Memory Information

- (NSDictionary *)getMemoryInfo {
    // Get system memory info
    mach_port_t host_port = mach_host_self();
    vm_size_t page_size;
    host_page_size(host_port, &page_size);
    
    vm_statistics64_data_t vm_stat;
    mach_msg_type_number_t count = HOST_VM_INFO64_COUNT;
    
    NSDictionary *systemMemory = @{};
    
    if (host_statistics64(host_port, HOST_VM_INFO64, (host_info64_t)&vm_stat, &count) == KERN_SUCCESS) {
        // Convert pages to MB
        float free_mb = (float)(vm_stat.free_count * page_size) / (1024.0 * 1024.0);
        float active_mb = (float)(vm_stat.active_count * page_size) / (1024.0 * 1024.0);
        float inactive_mb = (float)(vm_stat.inactive_count * page_size) / (1024.0 * 1024.0);
        float wired_mb = (float)(vm_stat.wire_count * page_size) / (1024.0 * 1024.0);
        float compressed_mb = (float)(vm_stat.compressor_page_count * page_size) / (1024.0 * 1024.0);
        
        // Get total physical memory
        uint64_t total_memory = [NSProcessInfo processInfo].physicalMemory;
        float total_mb = (float)total_memory / (1024.0 * 1024.0);
        
        float used_mb = active_mb + inactive_mb + wired_mb + compressed_mb;
        float available_mb = total_mb - used_mb;
        
        systemMemory = @{
            @"systemTotalMB": @(total_mb),
            @"systemUsedMB": @(used_mb),
            @"systemFreeMB": @(free_mb),
            @"activeMB": @(active_mb),
            @"inactiveMB": @(inactive_mb),
            @"wiredMB": @(wired_mb),
            @"compressedMB": @(compressed_mb)
        };
    }
    
    // Get process memory info
    struct task_basic_info info;
    mach_msg_type_number_t size = TASK_BASIC_INFO_COUNT;
    
    NSDictionary *processMemory = @{};
    
    if (task_info(mach_task_self(), TASK_BASIC_INFO, (task_info_t)&info, &size) == KERN_SUCCESS) {
        float resident_mb = (float)info.resident_size / (1024.0 * 1024.0);
        float virtual_mb = (float)info.virtual_size / (1024.0 * 1024.0);
        
        processMemory = @{
            @"processResidentMB": @(resident_mb),
            @"processVirtualMB": @(virtual_mb)
        };
    }
    
    // Get memory pressure
    NSString *memoryPressure = @"unknown";
    dispatch_source_t memorySource = dispatch_source_create(DISPATCH_SOURCE_TYPE_MEMORYPRESSURE, 0, 0, dispatch_get_main_queue());
    if (memorySource) {
        uintptr_t pressure = dispatch_source_get_data(memorySource);
        if (pressure & DISPATCH_MEMORYPRESSURE_CRITICAL) {
            memoryPressure = @"critical";
        } else if (pressure & DISPATCH_MEMORYPRESSURE_WARN) {
            memoryPressure = @"warning";
        } else if (pressure & DISPATCH_MEMORYPRESSURE_NORMAL) {
            memoryPressure = @"normal";
        }
        dispatch_source_cancel(memorySource);
    }
    
    NSMutableDictionary *result = [NSMutableDictionary dictionaryWithDictionary:systemMemory];
    [result addEntriesFromDictionary:processMemory];
    result[@"memoryPressure"] = memoryPressure;
    
    return result;
}

#pragma mark - CPU Information

- (NSDictionary *)getCPUInfo {
    host_t host = mach_host_self();
    processor_info_array_t cpuInfo;
    mach_msg_type_number_t numCpuInfo;
    natural_t numCPUs = 0;
    
    kern_return_t err = host_processor_info(host, PROCESSOR_CPU_LOAD_INFO, &numCPUs, &cpuInfo, &numCpuInfo);
    
    if (err != KERN_SUCCESS) {
        return @{
            @"usage": @(0.0),
            @"cores": @(1),
            @"userTicks": @(0),
            @"systemTicks": @(0),
            @"idleTicks": @(0)
        };
    }
    
    float totalUsage = 0.0;
    uint64_t totalUser = 0, totalSystem = 0, totalIdle = 0, totalNice = 0;
    
    if (_lastCpuInfo != NULL && _lastCpuCheck > 0) {
        // Calculate delta since last measurement
        NSTimeInterval currentTime = [[NSDate date] timeIntervalSince1970];
        NSTimeInterval timeDiff = currentTime - _lastCpuCheck;
        
        if (timeDiff > 0.1) { // Only calculate if enough time has passed
            for (natural_t i = 0; i < numCPUs; i++) {
                // Each CPU has CPU_STATE_MAX values (user, system, idle, nice)
                unsigned int *currentCpuTicks = (unsigned int*)cpuInfo + (i * CPU_STATE_MAX);
                unsigned int *lastCpuTicks = (unsigned int*)_lastCpuInfo + (i * CPU_STATE_MAX);
                
                uint32_t userDelta = currentCpuTicks[CPU_STATE_USER] - lastCpuTicks[CPU_STATE_USER];
                uint32_t systemDelta = currentCpuTicks[CPU_STATE_SYSTEM] - lastCpuTicks[CPU_STATE_SYSTEM];
                uint32_t idleDelta = currentCpuTicks[CPU_STATE_IDLE] - lastCpuTicks[CPU_STATE_IDLE];
                uint32_t niceDelta = currentCpuTicks[CPU_STATE_NICE] - lastCpuTicks[CPU_STATE_NICE];
                
                uint32_t totalDelta = userDelta + systemDelta + idleDelta + niceDelta;
                
                if (totalDelta > 0) {
                    float cpuUsage = (float)(userDelta + systemDelta + niceDelta) / totalDelta * 100.0;
                    totalUsage += cpuUsage;
                }
                
                totalUser += userDelta;
                totalSystem += systemDelta;
                totalIdle += idleDelta;
                totalNice += niceDelta;
            }
            
            totalUsage /= numCPUs;
            _lastCpuCheck = currentTime;
        }
    } else {
        // First measurement, just store the values
        _lastCpuCheck = [[NSDate date] timeIntervalSince1970];
        
        // Sum up current values for initial reading
        for (natural_t i = 0; i < numCPUs; i++) {
            unsigned int *currentCpuTicks = (unsigned int*)cpuInfo + (i * CPU_STATE_MAX);
            
            totalUser += currentCpuTicks[CPU_STATE_USER];
            totalSystem += currentCpuTicks[CPU_STATE_SYSTEM];
            totalIdle += currentCpuTicks[CPU_STATE_IDLE];
            totalNice += currentCpuTicks[CPU_STATE_NICE];
        }
    }
    
    // Store current CPU info for next delta calculation
    if (_lastCpuInfo) {
        vm_deallocate(mach_task_self(), (vm_offset_t)_lastCpuInfo, _lastCpuInfoCount * sizeof(processor_info_t));
    }
    _lastCpuInfo = cpuInfo;
    _lastCpuInfoCount = numCpuInfo;
    
    return @{
        @"usage": @(totalUsage),
        @"cores": @(numCPUs),
        @"userTicks": @(totalUser),
        @"systemTicks": @(totalSystem),
        @"idleTicks": @(totalIdle),
        @"niceTicks": @(totalNice)
    };
}

#pragma mark - Energy Information

- (NSDictionary *)getEnergyInfo {
    UIDevice *device = [UIDevice currentDevice];
    
    // Get battery state
    NSString *batteryState;
    switch (device.batteryState) {
        case UIDeviceBatteryStateUnknown:
            batteryState = @"unknown";
            break;
        case UIDeviceBatteryStateUnplugged:
            batteryState = @"unplugged";
            break;
        case UIDeviceBatteryStateCharging:
            batteryState = @"charging";
            break;
        case UIDeviceBatteryStateFull:
            batteryState = @"full";
            break;
        default:
            batteryState = @"unknown";
            break;
    }
    
    // Get low power mode
    BOOL lowPowerMode = NO;
    if (@available(iOS 9.0, *)) {
        lowPowerMode = [[NSProcessInfo processInfo] isLowPowerModeEnabled];
    }
    
    // Get thermal state
    NSString *thermalState = @"unknown";
    if (@available(iOS 11.0, *)) {
        switch ([[NSProcessInfo processInfo] thermalState]) {
            case NSProcessInfoThermalStateNominal:
                thermalState = @"nominal";
                break;
            case NSProcessInfoThermalStateFair:
                thermalState = @"fair";
                break;
            case NSProcessInfoThermalStateSerious:
                thermalState = @"serious";
                break;
            case NSProcessInfoThermalStateCritical:
                thermalState = @"critical";
                break;
            default:
                thermalState = @"unknown";
                break;
        }
    }
    
    float batteryLevel = device.batteryLevel >= 0 ? device.batteryLevel * 100 : 0;
    
    return @{
        @"batteryLevel": @(batteryLevel),
        @"batteryState": batteryState,
        @"lowPowerMode": @(lowPowerMode),
        @"thermalState": thermalState,
        @"batteryConsumptionPerHour": @(_batteryConsumptionRate),
        @"measurementIntervalSeconds": @(30.0) // Our monitoring interval
    };
}

#pragma mark - Process Information

- (NSDictionary *)getProcessInfo {
    struct task_basic_info info;
    mach_msg_type_number_t size = TASK_BASIC_INFO_COUNT;
    
    if (task_info(mach_task_self(), TASK_BASIC_INFO, (task_info_t)&info, &size) != KERN_SUCCESS) {
        return @{};
    }
    
    return @{
        @"pid": @([[NSProcessInfo processInfo] processIdentifier]),
        @"name": [[NSProcessInfo processInfo] processName],
        @"uptimeSeconds": @([[NSProcessInfo processInfo] systemUptime])
    };
}

#pragma mark - React Native Methods

RCT_EXPORT_METHOD(getCurrentMetrics:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    @try {
        NSDictionary *metrics = @{
            @"memory": [self getMemoryInfo],
            @"cpu": [self getCPUInfo],
            @"energy": [self getEnergyInfo],
            @"process": [self getProcessInfo]
        };
        
        resolve(metrics);
    } @catch (NSException *exception) {
        reject(@"METRICS_ERROR", exception.reason, nil);
    }
}

RCT_EXPORT_METHOD(startOperationTracking:(NSString *)operationName
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    @try {
        NSDictionary *startMetrics = @{
            @"memory": [self getMemoryInfo],
            @"cpu": [self getCPUInfo],
            @"energy": [self getEnergyInfo],
            @"process": [self getProcessInfo],
            @"operationName": operationName,
            @"timestamp": @([[NSDate date] timeIntervalSince1970] * 1000)
        };
        
        resolve(startMetrics);
    } @catch (NSException *exception) {
        reject(@"TRACKING_ERROR", exception.reason, nil);
    }
}

RCT_EXPORT_METHOD(endOperationTracking:(NSString *)operationName
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    @try {
        NSDictionary *endMetrics = @{
            @"memory": [self getMemoryInfo],
            @"cpu": [self getCPUInfo],
            @"energy": [self getEnergyInfo],
            @"process": [self getProcessInfo],
            @"operationName": operationName,
            @"timestamp": @([[NSDate date] timeIntervalSince1970] * 1000)
        };
        
        resolve(endMetrics);
    } @catch (NSException *exception) {
        reject(@"TRACKING_ERROR", exception.reason, nil);
    }
}

@end