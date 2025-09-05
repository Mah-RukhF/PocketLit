# RAG-Aware Experiment Runner Implementation Plan

## Objective
Transform the simplified experiment runner into a comprehensive RAG-aware benchmarking system that tests all configuration combinations with explicit RAG control.

## Current State
- **Running**: 2 models × 1 quantization × 1 context × 1 query × 2 reps = 4 experiments
- **Expected**: 2 models × 1 quantization × 4 contexts × 3 queries × 3 reps = 72 experiments
- RAG is not controlled during experiments, making results non-reproducible

## Implementation Tasks

### Task 1: Update Context Configuration Structure
**File**: `src/config/ExperimentConfig.js`
**Lines**: 20-24

**Current Code**:
```javascript
contextLengths: [
  512,   // Short context - fast prefill phase
  1024,  // Medium context - balanced phases
  2048   // Long context - prefill-heavy workload
],
```

**Change To**:
```javascript
contextLengths: [
  { tokens: 500,  ragChunks: 0, label: "no_rag" },
  { tokens: 3500, ragChunks: 3, label: "light_rag" },
  { tokens: 5500, ragChunks: 5, label: "medium_rag" },
  { tokens: 8000, ragChunks: 8, label: "heavy_rag" }
],
```

### Task 2: Update Experiment ID Generation
**File**: `src/config/ExperimentConfig.js`
**Lines**: 95-98

**Current Code**:
```javascript
export const generateExperimentId = (model, quantLevel, contextLength, queryId, repetition) => {
  const timestamp = Date.now();
  return `exp_${timestamp}_${model.split('-')[0]}_${quantLevel.split('.')[0]}_${contextLength}_${queryId}_${repetition}`;
};
```

**Change To**:
```javascript
export const generateExperimentId = (model, quantLevel, contextConfig, queryId, repetition) => {
  const timestamp = Date.now();
  const contextLabel = contextConfig.label || contextConfig.tokens || contextConfig;
  return `exp_${timestamp}_${model.split('-')[0]}_${quantLevel.split('.')[0]}_${contextLabel}_${queryId}_${repetition}`;
};
```

### Task 3: Fix Experiment Loop Structure
**File**: `App.tsx`
**Method**: `runSimplifiedExperiments` (lines 986-1118)

**Key Changes**:
1. Remove hardcoded `[0]` selections at lines 1025-1026
2. Add proper nested loops for contexts and queries
3. Change line 1031 from `for (let rep = 1; rep <= 2; rep++)` to `for (let rep = 1; rep <= config.repetitionsPerConfig; rep++)`

**New Loop Structure**:
```javascript
// Replace lines 1024-1100 with:
for (const contextConfig of config.contextLengths) {
  for (const testQuery of config.testQueries) {
    for (let rep = 1; rep <= config.repetitionsPerConfig; rep++) {
      if (checkCancelled()) {
        throw new Error('Experiment cancelled by user');
      }
      
      const experimentId = generateExperimentId(model, quantLevel, contextConfig, testQuery.id, rep);
      completedCount++;
      
      setExperimentProgress({
        current: completedCount,
        total: totalExperiments,
        percentage: (completedCount / totalExperiments) * 100,
        currentModel: model,
        currentConfig: `${quantLevel} | ${contextConfig.label}`,
        currentQuery: testQuery.query.substring(0, 30) + "...",
      });

      try {
        const experimentResult = await runExperimentInference(
          localContext,
          testQuery,
          experimentId,
          model,
          contextConfig  // Pass full config object, not just tokens
        );
        
        experiments.push({
          experimentId,
          model,
          quantLevel,
          contextConfig,
          query: testQuery,
          repetition: rep,
          timestamp: Date.now(),
          success: true,
          result: experimentResult
        });
      } catch (error) {
        experiments.push({
          experimentId,
          model,
          quantLevel,
          contextConfig,
          query: testQuery,
          repetition: rep,
          timestamp: Date.now(),
          success: false,
          error: error instanceof Error ? error.message : String(error)
        });
        throw error; // Fast fail - no graceful handling
      }
    }
  }
}
```

### Task 4: Add RAG Control to Inference
**File**: `App.tsx`
**Method**: `runExperimentInference` (lines 908-979)

**Change Method Signature**:
```javascript
const runExperimentInference = async (
  localContext: any,
  testQuery: any,
  experimentId: string,
  model: string,
  contextConfig: { tokens: number, ragChunks: number, label: string }
) => {
```

**Add RAG Control** (after line 918):
```javascript
// Build messages
const messages = [
  { role: "system", content: "You are a helpful assistant. Provide concise responses." },
  { role: "user", content: testQuery.query }
];

// Handle RAG if needed
let ragContext = "";
if (contextConfig.ragChunks > 0) {
  // Force retrieve exact number of chunks
  const ragResults = await RAGService.querySimilarDocuments(
    testQuery.query,
    contextConfig.ragChunks
  );
  
  if (!ragResults.documents || ragResults.documents.length === 0) {
    throw new Error(`RAG failed to retrieve ${contextConfig.ragChunks} chunks for ${experimentId}`);
  }
  
  ragContext = RAGUtils.formatRetrievedContext(ragResults.documents);
  messages[0].content += `\n\nContext:\n${ragContext}`;
  
  console.log(`📚 RAG: Retrieved ${ragResults.documents.length} chunks (${ragContext.length} chars)`);
} else {
  console.log(`⚡ No RAG: Running baseline inference without context`);
}
```

### Task 5: Fix Total Calculations
**File**: `App.tsx`
**Line**: 1146

**Current Code**:
```javascript
const totalExperiments = config.models.length * config.quantizationLevels.length * 2;
```

**Change To**:
```javascript
const totalExperiments = getTotalExperiments();
```

### Task 6: Fix Skip Counts
**File**: `App.tsx`
**Lines**: 1170, 1193

**Current Code**:
```javascript
completedExperiments += 2; // Skip 2 repetitions
```

**Change To**:
```javascript
const skippedCount = config.contextLengths.length * config.testQueries.length * config.repetitionsPerConfig;
completedExperiments += skippedCount;
```

## Testing Strategy

### Pre-Implementation Checks
1. Verify RAGService is initialized before experiments
2. Confirm all models in config are downloaded
3. Check available memory for max context size (8000 tokens)

### Fast-Fail Points
- Model load failure → Immediate stop
- RAG retrieval failure when chunks > 0 → Immediate stop  
- Memory allocation failure → Immediate stop
- Inference timeout → Immediate stop

### Expected Output
Each experiment should log:
```
🔬 Experiment 1/72: exp_1234567890_Qwen2_Q8_0_light_rag_technical_explanation_1
📚 RAG: Retrieved 3 chunks (2847 chars)
✅ Inference completed: 127 tokens in 3.2s (39.7 t/s)
```

## Verification Commands
After implementation, verify with:
```javascript
// In console
ACADEMIC_EXPERIMENT_CONFIG.contextLengths.length // Should be 4
ACADEMIC_EXPERIMENT_CONFIG.testQueries.length // Should be 3
getTotalExperiments() // Should be 72
```

## Notes for Developers
- NO GRACEFUL FALLBACKS - Let it fail fast
- NO PARTIAL EXPERIMENTS - All or nothing
- NO RETRY LOGIC - Fail immediately to identify issues
- Keep all console.log statements for debugging
- Export results even on failure (whatever was completed)

## Success Criteria
- All 72 experiments run sequentially
- RAG chunks are exactly as specified (0, 3, 5, or 8)
- Each experiment has unique ID with context label
- Progress shows accurate percentage
- Export contains all experiment parameters including RAG config