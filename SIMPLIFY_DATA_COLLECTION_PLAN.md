# Plan: Simplify Experiment Data Collection Architecture

## Problem Statement
The current experiment runner uses a complex three-service architecture (PerfettoLLMTracer → EventBus ← SystemMetricsCollector → AcademicSessionManager) that causes state management issues. The `experimentCleanup()` function breaks continuous monitoring by killing SystemMetricsCollector, causing subsequent experiments to run without system metrics collection.

## Solution Overview
Eliminate SystemMetricsCollector entirely from experiment flow. PerfettoLLMTracer will collect system metrics directly at each inference milestone using PerfettoNativeInterface and pass complete data synchronously to AcademicSessionManager, eliminating EventBus correlation complexity and timing race conditions.

## Current Architecture (Broken)
```
App.tsx → PerfettoLLMTracer → EventBus
                ↓
SystemMetricsCollector → EventBus → AcademicSessionManager
                ↓
PerfettoNativeInterface
```

## New Architecture (Simplified)
```
App.tsx → PerfettoLLMTracer → PerfettoNativeInterface → AcademicSessionManager
                                    ↓
                            (collects system metrics directly)
```

## Files to Modify

### 1. **App.tsx**

**Function: `experimentCleanup()` (Line 795-833)**
- **Change**: Remove `SystemMetricsCollector.hardReset()` call entirely
- **Reason**: Eliminates the service that breaks continuous monitoring
- **Result**: Only resets PerfettoLLMTracer inference state and EventBus, preserving data collection

**Function: `runExperimentInference()` (Line 918-987)**
- **Change**: Remove any assumptions about SystemMetricsCollector being active
- **Reason**: PerfettoLLMTracer becomes the sole data collector
- **Result**: Simplified experiment inference with direct data collection

### 2. **PerfettoLLMTracer.js**

**Function: `traceTokenGenerated()` (needs modification)**
- **Change**: Collect system metrics via PerfettoNativeInterface at each token call
- **Logic**: Call `this.nativeInterface.collectSystemMetrics()` and include in event data
- **Result**: Pass enriched data with system metrics directly to AcademicSessionManager

**Function: `tracePrefillEnd()` (needs modification)**  
- **Change**: Collect system metrics and pass complete prefill data with metrics
- **Logic**: Include CPU/memory/battery state in prefill completion event
- **Result**: AcademicSessionManager receives complete prefill data in one event

**Function: `traceDecodeEnd()` (needs modification)**
- **Change**: Same pattern as prefill, collect metrics and pass complete decode data
- **Logic**: Include system state in decode completion event
- **Result**: Complete decode phase data with system correlation

**New Function: `_collectCurrentMetrics()` (private method)**
- **Purpose**: Private method that calls PerfettoNativeInterface to get current system state
- **Returns**: Object with CPU, memory, battery, DVFS data
- **Usage**: Called by trace functions to enrich event data

### 3. **AcademicSessionManager.js**

**Function: `setupEventListeners()` (Line 85-110)**
- **Change**: Remove `EventBus.subscribe(EventTypes.METRICS_COLLECTED)` subscription entirely
- **Reason**: No longer receiving separate metrics events from SystemMetricsCollector
- **Result**: Simplified event handling with fewer subscriptions

**Function: `handleTokenGenerated()` (Line 496-514)**
- **Change**: Expect `systemMetrics` to be included directly in data parameter
- **Logic**: Remove EventBus correlation, use metrics from PerfettoLLMTracer event
- **Result**: Direct synchronous data handling instead of async correlation

**Function: `handlePrefillCompleted()` (Line 458-481)**
- **Change**: Receive system metrics directly in event data
- **Logic**: Use `data.systemMetrics` instead of correlating from separate events
- **Result**: Complete prefill data with metrics in single event

**Function: `handleDecodeCompleted()` (Line 483-494)**
- **Change**: Same as prefill, receive metrics directly instead of EventBus correlation
- **Logic**: Use metrics included in decode completion event
- **Result**: Complete decode data with system state in single event

**Function: `handleSystemMetrics()` (Line 516-539)**
- **Change**: DELETE this function entirely
- **Reason**: No longer receiving separate metrics events
- **Result**: Simplified AcademicSessionManager with fewer event handlers

### 4. **PerfettoNativeInterface.js**

**Function: `collectSystemMetrics()` (verify exists)**
- **Purpose**: Ensure this method is exposed for PerfettoLLMTracer to call directly
- **Current State**: Likely already exists based on SystemMetricsCollector usage
- **Action**: Verify method signature and availability

## Implementation Steps

### Phase 1: Modify PerfettoLLMTracer (Core Data Collection)
1. Add `_collectCurrentMetrics()` private method
2. Modify `traceTokenGenerated()` to collect and include system metrics
3. Modify `tracePrefillEnd()` to collect and include system metrics  
4. Modify `traceDecodeEnd()` to collect and include system metrics

### Phase 2: Modify AcademicSessionManager (Event Handling)
1. Remove `handleSystemMetrics()` function
2. Remove METRICS_COLLECTED subscription from `setupEventListeners()`
3. Update `handleTokenGenerated()` to use direct metrics data
4. Update `handlePrefillCompleted()` to use direct metrics data
5. Update `handleDecodeCompleted()` to use direct metrics data

### Phase 3: Modify App.tsx (Cleanup Fix)
1. Remove SystemMetricsCollector import from `experimentCleanup()`
2. Remove `SystemMetricsCollector.hardReset()` call
3. Remove SystemMetricsCollector verification from preconditions

### Phase 4: Testing
1. Run single experiment - verify data collection works
2. Run multiple experiments - verify no hanging between experiments
3. Verify exported JSON contains complete system metrics
4. Verify no EventBus correlation timing issues

## Expected Results

**Before (Broken):**
- First experiment: ✅ Full data collection
- Cleanup: ❌ Kills SystemMetricsCollector  
- Second experiment: ❌ No system metrics, hangs on export

**After (Fixed):**
- First experiment: ✅ Full data collection via PerfettoLLMTracer
- Cleanup: ✅ Only resets inference state
- Second experiment: ✅ Full data collection continues

## Fast-Fail Strategy
- Remove all SystemMetricsCollector references without fallbacks
- No graceful degradation - if PerfettoNativeInterface fails, experiment fails
- No EventBus correlation fallbacks - direct data or failure
- Immediate errors if system metrics collection fails

## Success Criteria
1. **Sequential Experiments**: Second and subsequent experiments collect full system metrics
2. **No EventBus Correlation**: All data passed directly in events
3. **Single Data Source**: PerfettoLLMTracer is sole collector during experiments
4. **Clean State Management**: experimentCleanup() no longer breaks monitoring
5. **Complete Export Data**: JSON exports contain all system metrics for all experiments

---
*Plan Created: 2025-01-09*
*Target: Eliminate SystemMetricsCollector from experiment flow*
*Architecture: PerfettoLLMTracer-only data collection*