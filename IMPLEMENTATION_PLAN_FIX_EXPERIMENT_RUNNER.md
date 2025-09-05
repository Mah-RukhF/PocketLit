# Implementation Plan: Fix Automated Experiment Runner State Management

## Problem Analysis

The automated experiment runner works fine for the first experiment but subsequent experiments either don't run or hang indefinitely. Root cause analysis reveals:

### Primary Issue: Context State Confusion
- Experiments use two different context management patterns (global vs local)
- Cleanup functions operate on global context while experiments use local context
- Previous model contexts aren't actually released, causing memory conflicts

### Secondary Issue: Event Bus Race Conditions  
- EventBus state gets polluted from previous experiments
- Async event waiting creates race conditions and hangs
- Event listeners accumulate stale state across experiments

### Tertiary Issue: Service State Pollution
- AcademicSessionManager retains state from previous experiments
- PerfettoLLMTracer inference tracking isn't properly reset
- Accumulated state causes event ID mismatches and completion hangs

## Solution Overview

Fix by implementing unified context management, hard service resets between experiments, and direct service communication to eliminate race conditions. Remove async event waiting in favor of synchronous verification.

## Files to Change

### 1. `/Users/bbaa/Documents/GitHub/SmartVA/App.tsx`

#### Functions to Add:
- `experimentCleanup()` - Hard reset all services between experiments  
- `verifyExperimentPreconditions(modelName)` - Check clean state before each experiment
- `loadModelForExperiment(modelFile)` - Load model with experiment-specific validation

#### Functions to Modify:
- `runSimplifiedExperiments()` - Remove local context management, use global context
- `startAcademicExperiment()` - Add cleanup calls between experiments

### 2. `/Users/bbaa/Documents/GitHub/SmartVA/src/services/AcademicSessionManager.js`

#### Functions to Add:
- `hardReset()` - Force reset all state, clear collections, reset tracking
- `verifyCleanState()` - Check if manager is in clean state for new experiments

### 3. `/Users/bbaa/Documents/GitHub/SmartVA/src/services/PerfettoLLMTracer.js`

#### Functions to Add:
- `hardReset()` - Reset inference tracking, clear pending tasks, reset native interface
- `verifyTracingState()` - Confirm tracer is ready for new inference

### 4. `/Users/bbaa/Documents/GitHub/SmartVA/src/services/EventBus.js`

#### Functions to Add:
- `resetForExperiment()` - Clear experiment-related event listeners and state

## Detailed Function Specifications

### App.tsx Functions

**`experimentCleanup()`**
- Performs hard reset of all experiment services between runs
- Calls hardReset() on AcademicSessionManager, PerfettoLLMTracer, and EventBus
- Verifies clean state after reset
- Throws if any service fails to reset properly

**`verifyExperimentPreconditions(modelName)`**
- Checks that all services are in clean state before starting experiment
- Validates no active sessions, clean inference tracking, empty event queues
- Throws descriptive errors if any service has stale state or conflicts
- Returns success boolean only if all preconditions met

**`loadModelForExperiment(modelFile)`**
- Loads model using existing loadModel() but adds experiment-specific validation
- Ensures global context is set properly
- Returns context object and verifies successful load with memory validation
- Replaces dual context management with single global approach

**`runExperimentInference(modelContext, testQuery, experimentId)`** (replaces async event waiting)
- Runs single inference using global context consistently
- Removes async EventBus waiting pattern entirely
- Uses direct service method calls for completion detection
- Returns immediately when inference completes or throws on failure

### AcademicSessionManager.js Functions

**`hardReset()`**
- Force resets all session state without graceful cleanup
- Clears activeInferences Map, completedInferences array
- Resets currentAcademicSession to null
- Sets isAcademicTracking to false, clears all tracking flags
- Does NOT publish events (to avoid state pollution)

**`verifyCleanState()`**
- Returns boolean indicating clean state for pre-experiment validation
- Checks: no active sessions, empty inference collections, clean tracking flags
- Used by verifyExperimentPreconditions() before each experiment
- Fast operation - no async dependencies

### PerfettoLLMTracer.js Functions

**`hardReset()`**
- Resets currentInference to null, tokenCount to zero
- Clears phaseMetrics object completely
- Calls cleanupPendingTasks() to clear async operations
- Resets native interface state (but doesn't stop active traces)
- Does NOT publish events during reset

**`verifyTracingState()`**
- Checks if tracer has null currentInference and zero tokenCount
- Validates phaseMetrics are in clean initial state
- Returns boolean for pre-experiment validation
- Used to ensure tracer ready for new inference

### EventBus.js Functions

**`resetForExperiment()`**
- Clears experiment-related event listeners only
- Does NOT clear system-level listeners (RAG, Perfetto, etc.)
- Resets internal event statistics
- Fast synchronous operation

## Implementation Order

### Phase 1: Add Reset Functions ✅ COMPLETED
1. ✅ Add `hardReset()` to AcademicSessionManager.js - Force resets all session state without graceful cleanup
2. ✅ Add `verifyCleanState()` to AcademicSessionManager.js - Returns boolean for clean state validation
3. ✅ Add `hardReset()` to PerfettoLLMTracer.js - Resets inference tracking and clears pending tasks
4. ✅ Add `verifyTracingState()` to PerfettoLLMTracer.js - Validates clean tracing state
5. ✅ Add `resetForExperiment()` to EventBus.js - Clears experiment-specific listeners and events

**Phase 1 Status**: All reset functions implemented with proper logging and state validation. Each service now has hard reset capabilities for experiment cleanup.

### Phase 2: Add Cleanup Functions to App.tsx ✅ COMPLETED
1. ✅ Add `experimentCleanup()` function - Lines 795-833: Hard resets all services with verification
2. ✅ Add `verifyExperimentPreconditions()` function - Lines 839-880: Validates clean state before experiments
3. ✅ Add `loadModelForExperiment()` function - Lines 886-921: Loads models with global context consistency

**Phase 2 Status**: All cleanup functions implemented in App.tsx with proper error handling, dynamic imports, and fast-fail validation. Each function follows the specification exactly.

### Phase 3: Modify Experiment Loop ✅ COMPLETED
1. ✅ Update `runSimplifiedExperiments()` to use global context only
2. ✅ Add cleanup calls between experiments in experiment loop
3. ✅ Remove async EventBus waiting pattern
4. ✅ Add precondition checks before each experiment

**Phase 3 Status**: All experiment loop modifications completed. Unified context management implemented, cleanup calls added between experiments, async EventBus waiting removed, and precondition checks added.

### Phase 4: Test and Validate
1. Test first experiment still works
2. Test second experiment runs without hanging
3. Test experiment cancellation works correctly
4. Test resource cleanup is complete

## Test Cases to Implement

### App.test.js
- `experimentCleanup_resetsAllServices` - Verify all services report clean state after cleanup
- `verifyExperimentPreconditions_throwsOnDirtyState` - Confirm precondition check fails with stale service state
- `loadModelForExperiment_setsGlobalContext` - Check model loads correctly and sets global context
- `sequentialExperiments_secondExperimentRuns` - Test that second experiment runs after first completes

### AcademicSessionManager.test.js
- `hardReset_clearsAllState` - Check all collections empty and tracking flags reset
- `verifyCleanState_returnsTrueWhenClean` - Confirm clean state detection works correctly
- `hardReset_afterActiveSession_stillClears` - Verify hard reset works even with active session

### PerfettoLLMTracer.test.js
- `hardReset_clearsInferenceTracking` - Check currentInference null and counters zero
- `verifyTracingState_detectsCleanState` - Confirm clean state verification works correctly
- `hardReset_withPendingTasks_clearsEverything` - Verify reset clears pending async operations

## Fast Fail Strategy

**No Legacy Fallbacks or Graceful Degradation:**
- Pre-experiment state verification throws immediately on dirty state
- Model load failures abort experiment immediately with descriptive errors
- Service reset failures throw descriptive errors with service name
- No timeout fallbacks - operations succeed or fail fast
- No retry logic - fix root cause instead of masking problems

## Success Criteria

1. **Sequential Experiments Run**: Second and subsequent experiments execute without hanging
2. **Resource Cleanup**: Memory usage returns to baseline between experiments  
3. **State Isolation**: Each experiment starts with completely clean service state
4. **Error Clarity**: Failures provide specific error messages identifying the problematic service
5. **Performance**: No performance degradation from additional state management

## Risk Mitigation

### Potential Issues:
- **Native Interface Conflicts**: Hard resets might interfere with native Perfetto tracing
  - *Mitigation*: Test reset functions individually before integration
- **Event System Dependencies**: Other parts of app might depend on EventBus state
  - *Mitigation*: Only reset experiment-specific listeners, preserve system listeners
- **Memory Leaks**: Hard resets might not release all native resources
  - *Mitigation*: Add memory verification to test cases

## Developer Handoff Notes

- **Current State**: ✅ Phase 1, 2 & 3 completed - all service reset functions, cleanup functions, and experiment loop modifications implemented
- **Next Developer Should**: Start Phase 4 - test and validate the fix works
- **Testing Approach**: Test sequential experiments to verify second experiment completes without hanging
- **Key Principle**: Fast fail everywhere - no graceful degradation or fallbacks
- **Success Metric**: Second experiment completes successfully

## Implementation Details

### Phase 1: Service Reset Functions ✅

**AcademicSessionManager.js:**
- `hardReset()` - Lines 794-817: Clears all session state, inference tracking, and nullValueIncidents
- `verifyCleanState()` - Lines 824-847: Validates 7 state conditions with detailed logging

**PerfettoLLMTracer.js:**
- `hardReset()` - Lines 542-560: Resets inference tracking, cleans pending tasks, preserves native traces  
- `verifyTracingState()` - Lines 567-592: Validates 3 core state conditions with diagnostic logging

**EventBus.js:**
- `resetForExperiment()` - Lines 355-400: Selectively clears 12 experiment event types, preserves system events

### Phase 2: App.tsx Cleanup Functions ✅

**App.tsx:**
- `experimentCleanup()` - Lines 795-833: Hard resets all services with verification and fast-fail error handling
- `verifyExperimentPreconditions()` - Lines 839-880: Validates clean state with detailed error messages for each service
- `loadModelForExperiment()` - Lines 886-921: Loads models with global context consistency and validation

**Key Implementation Details:**
- Uses dynamic imports to avoid circular dependencies
- Follows fast-fail strategy - throws descriptive errors immediately on any failure
- Enforces global context management pattern consistently
- Provides detailed logging for debugging experiment state issues

### Phase 3: Experiment Loop Modifications ✅

**App.tsx - runSimplifiedExperiments():**
- Modified to use `loadModelForExperiment()` instead of direct `loadModel()` - Lines 1005-1015: Ensures global context consistency
- Replaced local context management with global context only - Lines 1020-1025: Uses `context` variable directly
- Added `experimentCleanup()` calls in finally block - Lines 1060-1070: Ensures cleanup after each model test
- Calls new `runExperimentInference()` function - Lines 1025-1035: Eliminates async EventBus waiting

**App.tsx - runExperimentInference():**
- Lines 928-997: New function that runs inference using global context consistently
- Eliminates async EventBus waiting pattern completely - no Promise with event listener
- Returns results immediately when inference completes
- Uses same Perfetto tracing as before but with direct return instead of event waiting

**App.tsx - startAcademicExperiment():**
- Added `verifyExperimentPreconditions()` before each model/quantization test - Lines 1192-1193
- Added cleanup after model failures - Lines 1213-1220: Prevents state pollution from failed experiments

**Key Phase 3 Changes:**
- **Unified Context Management**: All experiments use global `context` variable consistently
- **Direct Service Communication**: Removed async EventBus waiting, use direct function calls
- **Comprehensive Cleanup**: `experimentCleanup()` called after each model test and after failures
- **Precondition Validation**: Every experiment starts with clean state verification
- **Fast Fail Strategy**: Any validation failure throws immediately with descriptive error

### Testing Implemented Functions:

**Test Individual Service Reset Functions:**
```javascript
// Test AcademicSessionManager
AcademicSessionManager.hardReset();
console.log('Clean state:', AcademicSessionManager.verifyCleanState());

// Test PerfettoLLMTracer  
PerfettoLLMTracer.hardReset();
console.log('Clean tracing:', PerfettoLLMTracer.verifyTracingState());

// Test EventBus
EventBus.resetForExperiment();
console.log('Stats:', EventBus.getStats());
```

**Test App.tsx Cleanup Functions:**
```javascript
// Test experiment cleanup
await experimentCleanup();

// Test precondition verification
await verifyExperimentPreconditions('Qwen2.5-0.5B-Instruct');

// Test model loading
const result = await loadModelForExperiment('Qwen2.5-0.5B-Instruct-Q4_K_M.gguf');
console.log('Model loaded:', result.success);
```

---
*Generated: 2025-01-03*
*Problem: First experiment works, subsequent experiments hang*  
*Solution: Hard service resets + unified context management*