# Mobile LLM + RAG Performance Dataset Documentation

## Overview
This dataset contains comprehensive performance measurements from controlled experiments testing mobile Large Language Models (LLMs) with Retrieval-Augmented Generation (RAG) across different context configurations.

## Dataset Structure

### File Format
- **Format**: JSON
- **Schema Version**: 4.0.0
- **Filename Pattern**: `academic_session_{sessionId}_{timestamp}.json`

### Top-Level Structure
```json
{
  "sessionInfo": { /* Session metadata */ },
  "inferences": [ /* Array of individual experiments */ ],
  "exportMetadata": { /* Export tracking info */ }
}
```

## Key Variables & Measurements

### Session Information
- **sessionId**: Unique identifier for experimental session
- **sessionType**: Always "experiment" for research data
- **startTime/endTime**: Session timestamps (Unix milliseconds)
- **duration**: Total session duration in milliseconds

### Individual Experiment Records
Each inference record represents one complete experiment with these key dimensions:

#### **Model Configuration**
- **modelName**: LLM being tested (e.g., "Qwen2.5-0.5B-Instruct", "Llama-3.2-1B-Instruct")
- **contextLength**: Not the actual context used, but the target configuration
- **prompt**: The exact query posed to the model
- **response**: Generated text response (capped at configured token limit)

#### **RAG Configuration** 
- **contextConfig.ragChunks**: Number of knowledge base chunks retrieved (0, 3, or 5)
- **contextConfig.tokens**: Target context size in tokens (500, 3500, or 5500)  
- **contextConfig.label**: Human-readable label ("no_rag", "light_rag", "medium_rag")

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
- **readings**: System state snapshot during prefill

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
- **battery.powerConsumption**: Calculated power consumption in Watts (W)
- **battery.status**: Charging state ("Charging", "Discharging")
- **thermal.deviceStatus**: Android thermal status enum ("THERMAL_STATUS_NONE", "THERMAL_STATUS_LIGHT", "THERMAL_STATUS_MODERATE", "THERMAL_STATUS_SEVERE", "THERMAL_STATUS_CRITICAL", "THERMAL_STATUS_EMERGENCY", "THERMAL_STATUS_SHUTDOWN")
- **thermal.throttlingActive**: Boolean indicating if thermal throttling is active
- **dvfs**: Dynamic Voltage/Frequency Scaling data (see detailed structure below)
- **timestamp**: Measurement timestamp for temporal correlation

#### **DVFS (Dynamic Voltage/Frequency Scaling) Structure**
The `dvfs` object contains detailed CPU frequency and core state information:
- **dvfs.coreCount**: Total number of CPU cores
- **dvfs.frequenciesKhz**: Array of current frequency for each core in kHz
- **dvfs.avgFrequencyKhz**: Average frequency across all cores in kHz
- **dvfs.activeCores**: Number of cores actively processing
- **dvfs.coresOnline**: Number of cores currently online
- **dvfs.timestamp**: DVFS measurement timestamp
- **dvfs.valid**: Boolean indicating if DVFS data is valid
- **dvfs.frequencyVariance**: Calculated variance in frequencies across cores
- **dvfs.coreUtilization**: Ratio of active cores to total cores (0.0-1.0)
- **dvfs.scalingActivity**: Object containing frequency scaling analysis:
  - **scalingActive**: Boolean indicating if frequency scaling is occurring
  - **pattern**: Scaling pattern ("static", "conservative", "moderate", "aggressive")
  - **efficiency**: Frequency utilization efficiency percentage
  - **frequencyRange**: Object with min, max, and spread of frequencies

## Research Applications

### 1. RAG Impact Analysis
Compare performance across `contextConfig.ragChunks` values:
- **0 chunks**: Baseline model performance
- **3 chunks**: Light RAG overhead (~3500 tokens total)
- **5 chunks**: Medium RAG overhead (~5500 tokens total)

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

### RAG Performance Impact
```python
import pandas as pd

# Load and normalize data
df = pd.json_normalize(data['inferences'])

# Compare throughput by RAG configuration
throughput_by_rag = df.groupby('contextConfig.label')['phases.decode.tokensPerSecond'].describe()

# Memory overhead analysis  
memory_overhead = df.groupby('contextConfig.ragChunks')['phases.decode.readings'].apply(
    lambda x: [reading['memory']['process'] for reading in x.iloc[0] if reading]
).apply(np.mean)
```

### Model Comparison
```python
# Performance by model size
model_performance = df.groupby(['modelName', 'contextConfig.label']).agg({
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
- **Sampling frequency**: Metrics collected every 500ms, may miss rapid changes
- **Native interface latency**: Some measurements have inherent delays
- **Clock synchronization**: Minor timestamp variations between subsystems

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
Current configuration runs **6 total experiments**:
- 2 models × 1 quantization × 3 RAG configs × 1 query × 1 repetition

For statistically robust analysis, consider:
- Increasing `repetitionsPerConfig` to 3-5
- Adding more test queries for broader coverage
- Testing across multiple devices for generalizability

## Citation & Usage
When using this dataset for research, please include:
- Device specifications and Android version
- Experimental session timestamp
- Schema version (4.0.0)
- Any preprocessing steps applied

This dataset enables unprecedented analysis of mobile LLM performance with RAG systems, providing insights into real-world deployment constraints and optimization opportunities.