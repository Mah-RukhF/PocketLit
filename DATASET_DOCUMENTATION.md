# Mobile LLM + RAG Experiment Dataset Documentation

## Overview
This dataset contains comprehensive measurements from controlled experiments testing mobile Large Language Models (LLMs) with Retrieval-Augmented Generation (RAG). Two experiment types are supported:

1. **Performance Evaluation**: Hardware metrics (power, thermal, CPU/GPU frequency, latency)
2. **Quality Evaluation**: Output quality metrics (factual accuracy, hallucination detection)

Both experiment types use a **unified schema** for consistency and cross-analysis.

### Schema Harmonization (v6.0.0 / v2.0.0)
The experiment schemas have been harmonized to ensure consistency between performance and quality evaluations.

**Note**: For schema version history and dataset organization, see [experiment_data/performance/README.md](experiment_data/performance/README.md).

**Unified Metadata Structure:**
- Both types use identical `metadata` top-level structure
- Session information: `sessionId`, `sessionType`, `startTime`, `endTime`, `duration`
- Export tracking: `experimentType`, `dataSource`, `schemaVersion`, `exportTimestamp`
- Explicit configuration: `config` object with models, quantizations, RAG configs, queries, repetitions

**Unified Inference Array:**
- Single array name: `inferences` (for both performance and quality)
- Harmonized field names:
  - `experimentId` (replaces old `inferenceId` in performance)
  - `model` (replaces old `modelName` in performance)
  - Removed redundant `sessionId` from individual inferences (use `metadata.sessionId`)

**Benefits:**
- Unified analysis pipelines can process both experiment types
- Consistent terminology for research papers and documentation
- Cross-experiment comparison made easier
- Single source of truth via `ExperimentSchemaFormatter.js`

## Dataset Structure

### File Formats

**Performance Experiments:**
- **Format**: JSON
- **Schema Version**: 6.0.0
- **Filename Pattern**: `performance_experiment_{modelName}_{quantization}_{ragConfig}_{timestamp}.json`
- **Data Source**: `performance_experiment_runner_v6.0.0`

**Quality Experiments:**
- **Format**: JSON
- **Schema Version**: 2.0.0
- **Filename Pattern**: `quality_responses_{modelName}_{quantization}_{timestamp}.json`
- **Data Source**: `quality_experiment_runner_v2.0.0`

### Unified Top-Level Structure (Both Experiment Types)
```json
{
  "metadata": {
    "experimentType": "performance_evaluation" | "quality_evaluation",
    "dataSource": "<source>_v<version>",
    "schemaVersion": "6.0.0" | "2.0.0",
    "sessionId": "performance_experiment_<timestamp>",
    "sessionType": "performance_evaluation" | "quality_evaluation",
    "startTime": 1761940112426,
    "endTime": 1761940150000,
    "duration": 37574,
    "exportTimestamp": "2025-10-31T...",
    "totalInferences": 80,
    "config": { /* Explicit experiment configuration */ },
    "ragConfig": "light_rag",          // Performance only: RAG config for this file
    "ragTargetTokens": 700             // Performance only: Target token budget
  },
  "inferences": [ /* Array of individual experiments */ ]
}
```

## Key Variables & Measurements

### Metadata Fields (Unified Across Both Experiment Types)
- **experimentType**: Type of experiment ("performance_evaluation" or "quality_evaluation")
- **dataSource**: Source system with version (e.g., "performance_experiment_runner_v6.0.0")
- **schemaVersion**: Schema version for data compatibility ("6.0.0" for performance, "2.0.0" for quality)
- **sessionId**: Unique identifier for experimental session
- **sessionType**: Session classification for tracking
- **startTime/endTime**: Session timestamps (Unix milliseconds)
- **duration**: Total session duration in milliseconds
- **exportTimestamp**: ISO 8601 timestamp of when data was exported
- **totalInferences**: Total number of inferences in this session
- **config**: Explicit experiment configuration (models, quantizations, RAG configs, queries, repetitions, etc.)
- **ragConfig**: (Performance only) RAG configuration label for this export file ("no_rag", "light_rag", "medium_rag", "heavy_rag")
- **ragTargetTokens**: (Performance only) Target token budget for this RAG configuration (35, 700, 1200, or 2400)

### Individual Experiment Records
Each inference record represents one complete experiment with these key dimensions:

#### **Unified Identifiers (Harmonized Schema)**
- **experimentId**: Unique identifier for this specific inference (replaces old inferenceId)
- **model**: LLM being tested (e.g., "Qwen2.5-0.5B-Instruct", "Llama-3.2-1B-Instruct") - harmonized field name
- **timestamp**: ISO 8601 timestamp of when the inference occurred (quality experiments)
- **startTime/endTime**: Unix millisecond timestamps for temporal analysis (performance experiments)

#### **Experiment Configuration**
- **ragConfig**: (Performance only) RAG configuration label ("no_rag", "light_rag", "medium_rag", "heavy_rag") - added during merge for easy filtering
- **actualContextLength**: (Performance only) Actual context tokens processed (flattened from `phases.prefill.tokenCount` during merge for convenient access)
- **prompt**: The exact query posed to the model
- **response**: Generated text response (capped at configured token limit for performance, full response for quality)

**Note**: Raw performance exports (v6.0.0+) do not include `contextLength` field in individual inferences. Use `phases.prefill.tokenCount` for actual context length, or `actualContextLength` in merged files. Target token budgets are in `metadata.ragTargetTokens`.

#### **Performance Metrics**
- **totalDuration**: End-to-end inference time (milliseconds)
- **tokenCount**: Number of tokens generated in response
- **startTime/endTime**: Inference timestamps for correlation analysis

#### **Phase-Specific Data**
Mobile LLM inference has two distinct computational phases:

**Prefill Phase** (`phases.prefill`):
- **duration**: Time to process input context (ms)
- **tokenCount**: Input tokens processed  
- **tokensPerSecond**: Prefill throughput (tokens/sec)
- **readings**: Array of high-frequency system measurements (50ms intervals) capturing dynamic behavior during attention computation, including power ramp-up, memory allocation patterns, and CPU frequency scaling

**Decode Phase** (`phases.decode`):
- **duration**: Time to generate response tokens (ms)
- **tokenCount**: Output tokens generated
- **tokensPerSecond**: Generation throughput (tokens/sec) 
- **readings**: Per-token system measurements during generation

#### **System Metrics** (per reading)
- **memory.system**: Total device RAM usage (MB)
- **memory.process**: App-specific memory usage (MB)
- **battery.level**: Battery percentage (0-100)
- **battery.currentDraw**: Current draw in microamps (μA) (negative = discharging)
- **battery.voltage**: Voltage in microvolts (μV)
- **battery.charge**: Charge counter in microamp-hours (μAh)
- **battery.temperature**: Battery temperature in Celsius (°C)
- **battery.status**: Charging state ("Charging", "Discharging") - useful for power analysis
- **thermal.deviceStatus**: Android thermal status enum ("THERMAL_STATUS_NONE", "THERMAL_STATUS_LIGHT", "THERMAL_STATUS_MODERATE", "THERMAL_STATUS_SEVERE", "THERMAL_STATUS_CRITICAL", "THERMAL_STATUS_EMERGENCY", "THERMAL_STATUS_SHUTDOWN")
- **thermal.throttlingActive**: Boolean indicating if thermal throttling is active
- **thermal.timestamp**: Thermal measurement timestamp (acknowledges ~1ms collection offset)

**Note**: Power consumption (Watts) is computed during analysis as `(currentDraw × voltage) / 1e12` - see `analysis/performance/metrics_utils.py`.
- **dvfs**: Dynamic Voltage/Frequency Scaling data (see detailed structure below)
- **timestamp**: Measurement timestamp for temporal correlation

#### **DVFS (Dynamic Voltage/Frequency Scaling) Structure**
The `dvfs` object contains raw CPU frequency data for mobile AI research:
- **dvfs.frequenciesKhz**: Array of current frequency for each core in kHz (raw data only)
- **dvfs.timestamp**: DVFS measurement timestamp (acknowledges ~2ms collection offset from main timestamp)

**Note**: All computed metrics (averages, variance, utilization, scaling patterns) are calculated during analysis in Python (see `analysis/performance/metrics_utils.py`) to minimize real-time collection overhead.

## Research Applications

### Enhanced Prefill Analysis (NEW)
Recent improvements to the data collection system enable unprecedented analysis of the prefill phase:

**Dynamic System Behavior Capture**:
- **Power consumption ramp-up**: Measure 10x-40x power increases during attention computation
- **Memory allocation patterns**: Track real-time memory usage during context processing  
- **CPU frequency scaling**: Monitor DVFS behavior under computational load
- **Thermal response**: Detect thermal throttling onset during intensive computation

**Academic Research Advantages**:
- **Time-series data**: Multiple readings per prefill phase instead of single snapshots
- **High temporal resolution**: 50ms sampling during compute-intensive prefill operations
- **Resource correlation**: Link computational phases to power/thermal state changes
- **Mobile-specific insights**: Real-world device constraints during edge AI inference

### 1. RAG Impact Analysis
Compare performance across different RAG configurations:
- **no_rag (35 tokens)**: Baseline model performance without retrieval (system prompt only)
- **light_rag (700 tokens)**: Light context with minimal RAG overhead
- **medium_rag (1200 tokens)**: Moderate context with balanced performance/accuracy
- **heavy_rag (2400 tokens)**: Maximum context for comprehensive retrieval

**Note**: These values represent target token budgets. Actual context lengths may vary slightly based on retrieved document sizes. See `actualContextLength` field in merged files or `phases.prefill.tokenCount` in raw exports.

**Key Questions**:
- How does RAG context size affect inference speed?
- What's the memory overhead of additional chunks?
- How does prefill vs decode time change with RAG?

### 2. Model Comparison
Compare different `modelName` entries:
- **Parameter scaling**: 0.5B vs 1B parameter models
- **Architecture differences**: Qwen vs Llama family performance
- **Memory efficiency**: Process memory usage patterns

### 3. Mobile System Performance
Analyze real-world mobile constraints:
- **Battery drain**: Power consumption in Watts and current draw in microamps
- **Thermal monitoring**: Battery temperature and Android thermal status tracking
- **Thermal throttling**: Detection via `thermal.throttlingActive` flag
- **DVFS analysis**: CPU frequency scaling patterns and core utilization
- **Memory pressure**: System and process memory usage in MB
- **Real-time performance**: Token generation consistency under varying thermal states

### 4. Temporal Analysis
Use `timestamp` fields for time-series analysis:
- **System state evolution**: How metrics change during inference
- **Performance degradation**: Effects of sustained load
- **Resource competition**: Background app impact

## Data Quality Indicators

### Completeness Flags
- **phases.prefill/decode**: Check for null values indicating measurement failures
- **readings arrays**: Empty arrays indicate metric collection issues
- **systemMetrics validity**: Look for null/NaN values in critical metrics

### Experimental Controls
- **Fixed token limit**: All responses capped at `maxTokensPerInference` (50 tokens)
- **Controlled temperature**: Low temperature (0.1) for reproducible responses
- **Consistent prompts**: Same queries across all model/context combinations
- **Sequential execution**: No parallel processing to avoid resource contention

## Sample Analysis Queries

### Enhanced Prefill Analysis (NEW)
```python
# Analyze dynamic prefill behavior with multiple readings
import numpy as np

def analyze_prefill_dynamics(inference_data):
    prefill_readings = inference_data['phases']['prefill']['readings']
    
    # Power consumption analysis during attention computation
    power_progression = [r['battery']['powerConsumption'] for r in prefill_readings]
    power_increase = max(power_progression) / min(power_progression) if min(power_progression) > 0 else 0
    
    # Memory allocation patterns
    memory_changes = [r['memory']['process'] for r in prefill_readings]
    memory_delta = max(memory_changes) - min(memory_changes)
    
    # CPU frequency scaling during prefill
    avg_frequencies = [r['dvfs']['avgFrequencyKhz'] for r in prefill_readings]
    freq_variance = np.var(avg_frequencies) if len(avg_frequencies) > 1 else 0
    
    return {
        'power_ramp_factor': power_increase,
        'memory_delta_mb': memory_delta,
        'freq_variance_khz': freq_variance,
        'reading_count': len(prefill_readings),
        'temporal_resolution_ms': prefill_readings[-1]['timestamp'] - prefill_readings[0]['timestamp'] if len(prefill_readings) > 1 else 0
    }

# Apply to dataset
prefill_dynamics = df['inferences'].apply(analyze_prefill_dynamics)
```

### RAG Performance Impact
```python
import pandas as pd

# Load and normalize data
df = pd.json_normalize(data['inferences'])

# Compare throughput by RAG configuration  
throughput_by_rag = df.groupby('contextLength')['phases.decode.tokensPerSecond'].describe()

# Memory overhead analysis  
memory_overhead = df.groupby('contextConfig.ragChunks')['phases.decode.readings'].apply(
    lambda x: [reading['memory']['process'] for reading in x.iloc[0] if reading]
).apply(np.mean)
```

### Model Comparison
```python
# Performance by model size
model_performance = df.groupby(['modelName', 'contextLength']).agg({
    'totalDuration': 'mean',
    'tokenCount': 'mean', 
    'phases.decode.tokensPerSecond': 'mean'
})
```

### Power & Thermal Analysis
```python
# Battery drain patterns with temperature correlation
battery_analysis = df['phases.decode.readings'].apply(
    lambda readings: {
        'avg_current_ua': np.mean([r['battery']['currentDraw'] for r in readings if r['battery']]),
        'avg_power_w': np.mean([r['battery']['powerConsumption'] for r in readings if r['battery']]),
        'avg_temp_c': np.mean([r['battery']['temperature'] for r in readings if r['battery']]),
        'thermal_status': [r['thermal']['deviceStatus'] for r in readings if r['thermal']][0]
    }
)

# DVFS frequency scaling analysis
dvfs_analysis = df['phases.decode.readings'].apply(
    lambda readings: {
        'avg_freq_khz': np.mean([r['dvfs']['avgFrequencyKhz'] for r in readings if r['dvfs']]),
        'throttling': any([r['thermal']['throttlingActive'] for r in readings if r['thermal']])
    }
)
```

## Limitations & Considerations

### Mobile Environment Variability
- **Background processes**: Other apps may affect measurements
- **Thermal throttling**: CPU frequency may reduce under sustained load  
- **Battery state**: Performance varies with charge level and temperature
- **Network activity**: May affect memory and CPU availability

### RAG System Dependencies
- **Knowledge base consistency**: Same documents used across experiments
- **Retrieval determinism**: Chunk selection may vary slightly between runs
- **Embedding model stability**: Vector similarity scores may fluctuate

### Measurement Precision
- **Sampling frequency**:
  - **Prefill phase**: High-frequency collection every 50ms to capture dynamic attention computation behavior
  - **Decode phase**: Per-token measurements for complete generation tracking
  - **Background monitoring**: 500ms intervals during non-inference periods
- **Native interface latency**: Some measurements have inherent delays
- **Clock synchronization**: Minor timestamp variations between subsystems

### KV-Cache Management (CRITICAL)
- **Implementation**: The experiment runner clears KV-cache between repetitions by releasing and reloading the model context
- **Why necessary**: Without cache clearing, llama.cpp reuses cached attention states (Key-Value tensors) when it detects identical prompt prefixes
- **Impact discovered**:
  - First run (cold start): 10-31 seconds prefill for 700-1900 token contexts
  - Subsequent runs (warm cache): 86-113ms prefill (~99% reduction) - measuring cache hits, not inference
- **Fix applied**: Force cold starts for all repetitions to ensure statistical validity
- **Overhead**: ~3 seconds model reload between repetitions (acceptable for measurement accuracy)

## Reproducibility Guidelines

### Environment Consistency
- Same device model and Android version
- Controlled battery level (>50%)
- Minimal background applications
- Consistent ambient temperature

### Data Validation
- Check for complete phase measurements
- Verify non-null system metrics
- Confirm expected experiment counts per configuration
- Validate timestamp sequences

### Statistical Significance
Current configuration runs **8 total experiments**:
- 2 models × 1 quantization × 4 RAG configs × 1 query × 1 repetition
- RAG configurations: no_rag (100 tokens), light_rag (700 tokens), medium_rag (1200 tokens), heavy_rag (1900 tokens)

For statistically robust analysis, consider:
- Increasing `repetitionsPerConfig` to 3-5
- Adding more test queries for broader coverage
- Testing across multiple devices for generalizability

## Experimental Methodology

### Screen State Control
All experiments use **screen-on** conditions during data collection for the following reasons:

**Ecological Validity**: In real-world usage, users interact with LLMs with the screen on (prompting, reading responses, viewing RAG documents). Screen-on experiments better reflect actual usage patterns.

**Data Integrity**: Screen-on prevents:
- Automatic screen timeout (30-60 seconds)
- App backgrounding/suspension
- Experiment interruption mid-run
- Data loss from incomplete experiments

**Measurement Consistency**: Automated KeepAwake ensures:
- Consistent screen-on duration across all experiments
- No manual intervention (touching screen)
- Reproducible experimental conditions
- No human error or timing variability

### Power Measurement Considerations
Screen power consumption is included in all battery measurements:

- **Total Power**: Includes screen power (~1-2W baseline on OLED/AMOLED)
- **LLM Power Isolation**: Screen baseline can be measured independently and subtracted
- **Statistical Control**: Screen state is a controlled variable across all experiments

**Analysis Strategy:**
```python
# Measure screen baseline in separate experiment
screen_baseline_power = measure_screen_only_power()  # ~1.5W

# During LLM experiments
total_power = measured_power_with_screen_on  # e.g., 5.2W
llm_power = total_power - screen_baseline_power  # 3.7W

# Statistical model with screen as covariate
model = "power ~ llm_config + rag_intensity + screen_state + interactions"
```

### Thermal and Performance Metrics
- **Screen Heat**: Minor compared to CPU heat from LLM inference
- **Thermal Throttling**: Primarily triggered by CPU/GPU, not screen
- **Latency Measurements**: Unaffected by screen state (prefill/decode/token generation)
- **RAG Retrieval**: Unaffected by screen state

### Reporting Screen State
When citing this dataset, include:
> "All experiments were conducted with the device screen on to reflect real-world usage and ensure consistent measurement conditions. Screen power consumption (~1.5W baseline) is included in total power measurements and can be isolated for LLM-specific analysis."

### Implementation Details
- **KeepAwake activation**: At experiment start ([App.tsx:startAcademicExperiment()](App.tsx), [QualityExperimentRunner.js:runQualityExperiments()](src/services/QualityExperimentRunner.js))
- **Deactivation**: On experiment completion or error (ensures cleanup)
- **Screen brightness**: Should be standardized (e.g., 50%) for reproducibility
- **Screen technology**: Document device screen type (OLED/LCD) as it affects power profile

## Citation & Usage
When using this dataset for research, please include:
- Device specifications and Android version
- Experimental session timestamp
- Schema version (5.0.0 for performance, 2.0.0 for quality)
- Experiment type (performance_evaluation or quality_evaluation)
- Screen state (on/off) and brightness level
- Any preprocessing steps applied

This unified dataset schema enables cross-analysis of mobile LLM performance and quality, providing insights into real-world deployment constraints, quality-performance tradeoffs, and optimization opportunities.