# Mobile LLM + RAG Experiment Dataset Documentation

## Overview
This dataset contains comprehensive measurements from controlled experiments testing mobile Large Language Models (LLMs) with Retrieval-Augmented Generation (RAG). Two experiment types are supported:

1. **Performance Evaluation**: Hardware metrics (power, thermal, CPU/GPU frequency, latency)
2. **Quality Evaluation**: Output quality metrics (factual accuracy, hallucination detection)

Both experiment types use a **unified schema** for consistency and cross-analysis.

### Schema Harmonization (v6.1.0 / v2.0.0)
The experiment schemas have been harmonized to ensure consistency between performance and quality evaluations.

**Note**: For schema version history and dataset organization, see [experiment_data/performance/README.md](experiment_data/performance/README.md).

**IMPORTANT - Schema Change in v6.1.0:**
Starting with schema v6.1.0, the `cpu` field in readings has been restructured to clarify measurement limitations:
- **Old format (v6.0.0)**: `"cpu": 37.8` (scalar value, ambiguous whether process or system)
- **New format (v6.1.0)**: `"cpu": { "process": 37.8 }` (explicit object structure)

This change makes it explicit that CPU measurements are **process-level only** (app-specific usage), not system-level (device-wide). System-level CPU requires `READ_PROC_STAT` permission unavailable in Android user builds.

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
- **Schema Version**: 6.1.0 (latest), 6.0.0 (legacy)
- **Filename Pattern**: `performance_experiment_{modelName}_{quantization}_{ragConfig}_{timestamp}.json`
- **Data Source**: `performance_experiment_runner_v6.1.0` (latest), `performance_experiment_runner_v6.0.0` (legacy)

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
    "schemaVersion": "6.1.0" | "6.0.0" | "2.0.0",
    "sessionId": "performance_experiment_<timestamp>",
    "sessionType": "performance_evaluation" | "quality_evaluation",
    "startTime": 1761940112426,
    "endTime": 1761940150000,
    "duration": 37574,
    "exportTimestamp": "2025-10-31T...",
    "totalInferences": 200,
    "config": {
      "models": ["Qwen2.5-0.5B-Instruct"],
      "quantizations": ["Q8_0.gguf"],
      "ragConfigurations": {              // Performance only: RAG config parameters
        "no_rag": {
          "targetTokens": 35,
          "cooldownMs": 12000
        },
        "light_rag": {
          "targetTokens": 700,
          "cooldownMs": 25000
        },
        "medium_rag": {
          "targetTokens": 1200,
          "cooldownMs": 35000
        },
        "heavy_rag": {
          "targetTokens": 2400,
          "cooldownMs": 40000
        }
      },
      "queries": ["technical_explanation", "educational_content", ...],
      "repetitions": 10,
      "maxTokensPerInference": 50,
      "cooldownStrategy": "dynamic",
      "clearKVCacheBetweenReps": true
    }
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
- **config**: Explicit experiment configuration (see details below)
- **config.ragConfigurations**: (Performance only, merged files) Object mapping RAG config labels to their parameters:
  - **targetTokens**: Target token budget for RAG retrieval (35, 700, 1200, or 2400)
  - **cooldownMs**: Model-specific cooldown duration in milliseconds
- **config.cooldownStrategy**: Wait time strategy between inferences ("dynamic", "fixed", or "none")
- **config.clearKVCacheBetweenReps**: Boolean indicating whether KV-cache is cleared between repetitions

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
- **prompt**: (Performance only) Array of chat messages in OpenAI format: `[{"role": "system"|"user", "content": "..."}]`
  - To access user query text: `prompt[-1]['content']` (last message in array)
- **response**: Generated text response (capped at configured token limit for performance, full response for quality)

**Note**: Raw performance exports (v6.0.0+) do not include `contextLength` field in individual inferences. Use `phases.prefill.tokenCount` for actual context length, or `actualContextLength` in merged files. Target token budgets are in `metadata.config.ragConfigurations[configName].targetTokens`.

#### **Performance Metrics**
- **totalDuration**: End-to-end inference time (milliseconds)
- **startTime/endTime**: Inference timestamps for correlation analysis

**Note:** Token counts are stored in phase-specific sections (`phases.prefill.tokenCount` for input tokens, `phases.decode.tokenCount` for output tokens), not as top-level fields.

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

**⚠️ IMPORTANT: Raw vs Computed Fields**
The dataset stores **raw measurements only**. Derived metrics must be computed during analysis to minimize real-time collection overhead.

**USE THIS:** `analysis/performance/metrics_utils.py` provides research-grade functions for computing all derived metrics:
- `calculate_power_consumption(current_ua, voltage_uv)` → Power in Watts
- `calculate_frequency_statistics(frequencies)` → min, max, mean, std, range
- `calculate_frequency_variance(frequencies)` → Variance in kHz²
- `enrich_readings_dataframe(df)` → Add all computed fields to DataFrame in one call

**Raw Fields (stored in dataset):**
- **cpu.process**: Process-level CPU usage percentage (app-specific, 0-100%) ⚠️ **NOT system-level** - Android permission constraints limit this to per-app usage only. System-wide CPU unavailable.
- **memory.system**: Total device RAM usage (MB)
- **memory.process**: App-specific memory usage (MB)
- **battery.level**: Battery percentage (0-100)
- **battery.currentDraw**: Current draw in microamps (μA) (negative = discharging) ✓ RAW
- **battery.voltage**: Voltage in microvolts (μV) ✓ RAW
- **battery.charge**: Charge counter in microamp-hours (μAh)
- **battery.temperature**: Battery temperature in Celsius (°C)
- **battery.status**: Charging state ("Charging", "Discharging")
- **thermal.deviceStatus**: Android thermal status enum ("THERMAL_STATUS_NONE", "THERMAL_STATUS_LIGHT", "THERMAL_STATUS_MODERATE", "THERMAL_STATUS_SEVERE", "THERMAL_STATUS_CRITICAL", "THERMAL_STATUS_EMERGENCY", "THERMAL_STATUS_SHUTDOWN")
- **thermal.throttlingActive**: Boolean indicating if thermal throttling is active
- **thermal.timestamp**: Thermal measurement timestamp (acknowledges ~1ms collection offset)
- **dvfs.frequenciesKhz**: Array of current frequency for each CPU core in kHz ✓ RAW
- **dvfs.timestamp**: DVFS measurement timestamp (acknowledges ~2ms collection offset)
- **timestamp**: Reading timestamp for temporal correlation

**Computed Fields (NOT in dataset - calculate using metrics_utils.py):**
- **battery.powerConsumption**: ❌ NOT STORED - Use `calculate_power_consumption(currentDraw, voltage)`
- **dvfs.avgFrequencyKhz**: ❌ NOT STORED - Use `calculate_frequency_statistics(frequenciesKhz)['mean']`
- **dvfs.maxFrequencyKhz**: ❌ NOT STORED - Use `calculate_frequency_statistics(frequenciesKhz)['max']`
- **dvfs.minFrequencyKhz**: ❌ NOT STORED - Use `calculate_frequency_statistics(frequenciesKhz)['min']`
- **dvfs.variance**: ❌ NOT STORED - Use `calculate_frequency_variance(frequenciesKhz)`

**Quick Start:** Use `enrich_readings_dataframe(df)` from `metrics_utils.py` to add all computed fields automatically.

## Dataset Structure & Characteristics

### RAG Configuration Levels
Four RAG intensities with target token budgets (actual varies by document boundaries):
- **no_rag (35 tokens)**: System prompt + user query only, no retrieval
- **light_rag (700 tokens)**: ~3 RAG chunks, actual range 600-750 tokens
- **medium_rag (1200 tokens)**: ~5 RAG chunks, actual range 1000-1200 tokens
- **heavy_rag (2400 tokens)**: ~8 RAG chunks, actual range 1550-1800 tokens

Access target budgets: `metadata.config.ragConfigurations[configName].targetTokens`
Access actual tokens per inference: `actualContextLength` (merged files) or `phases.prefill.tokenCount` (raw exports)

### Experimental Design Structure
- **5 test queries** across categories (factual, explanatory, technical, consumer rights, regulatory)
- **10 repetitions** per query (cold start each rep via KV-cache clearing)
- **50 inferences per RAG config** (5 queries × 10 reps)
- **200 total inferences** per complete session (4 RAG configs)
- **Sequential execution**: No parallel processing

### Context Length Determinism (CRITICAL)
Context is **deterministic per query**, not per repetition:
- All 10 reps of the same query have **identical context** (same RAG retrieval)
- Different queries produce different contexts (query length + retrieval variations)
- Result: **5 unique context lengths per RAG config** (one per query)

**Example Context Length Distribution (Qwen2.5-0.5B-Instruct):**
- `no_rag`: 5 unique values in range [30-42] tokens (system prompt + query variations)
- `light_rag`: 5 unique values in range [600-750] tokens
- `medium_rag`: 5 unique values in range [1000-1200] tokens
- `heavy_rag`: 5 unique values in range [1550-1800] tokens

Each unique context length represents one query × 10 repetitions. This structure means:
- **Within-query variance**: Performance variation across 10 reps of the same query
- **Between-query variance**: Performance variation across different queries (different context)
- Do NOT interpret all 50 samples as independent contexts - only 5 unique contexts per config

**Statistical Implication:**
When grouping by context length, recognize only 5 unique groups exist per RAG config. Variance within a context length group reflects system noise and thermal drift, not context differences.

**Field Access:**
- Filter by `ragConfig` field (added during merge for convenience)
- Use `actualContextLength` for actual token counts (flattened from `phases.prefill.tokenCount`)

### Multi-Model Dataset
Models available (access via `model` field):
- **Parameter range**: 0.5B to 1B parameters
- **Architectures**: Qwen, Llama families
- **Quantization**: Q8_0 (8-bit) used across experiments

### Available Measurement Domains
The dataset captures multiple system layers simultaneously:

**Inference Performance:**
- Duration, throughput, token counts
- Separate prefill and decode phase metrics
- Per-token timing in decode phase

**Battery Metrics (Raw):**
- Current draw (μA), voltage (μV), charge (μAh) ✓ Stored
- Temperature (°C) ✓ Stored
- Battery level (percentage) ✓ Stored
- Charging status ✓ Stored
- Power consumption (W) ❌ NOT stored - Use `calculate_power_consumption()` from `metrics_utils.py`

**Thermal Monitoring (Raw):**
- Android thermal status (enum: NONE, LIGHT, MODERATE, SEVERE, CRITICAL, EMERGENCY, SHUTDOWN) ✓ Stored
- Throttling detection (boolean flag) ✓ Stored
- Thermal timestamp (acknowledges ~1ms collection offset) ✓ Stored

**DVFS (Dynamic Voltage/Frequency Scaling):**
- Per-core CPU frequencies array (kHz) ✓ Stored as `frequenciesKhz`
- DVFS timestamp (acknowledges ~2ms collection offset) ✓ Stored
- Average, max, min, variance ❌ NOT stored - Use `calculate_frequency_statistics()` / `calculate_frequency_variance()` from `metrics_utils.py`

**Memory:**
- System total usage (MB)
- Process-specific usage (MB)

**Temporal Resolution:**
- Prefill phase: 50ms sampling intervals (captures dynamic power ramp-up and frequency scaling)
- Decode phase: Per-token samples (one reading per generated token)
- Background monitoring: 500ms intervals during non-inference periods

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

**⚠️ CRITICAL FIRST STEP:** Before any analysis, you MUST compute derived metrics using `analysis/performance/metrics_utils.py`

The dataset stores **ONLY raw measurements** (currentDraw, voltage, frequenciesKhz arrays). It does NOT contain computed fields like `powerConsumption` or `avgFrequencyKhz`.

**You must calculate these first** using the battle-tested functions in `metrics_utils.py` - they provide research-grade implementations with proper unit conversions and statistical computations.

### Computing Derived Metrics from Raw Data

**Step 1:** Import the utility functions from `analysis/performance/metrics_utils.py`:

```python
import sys
sys.path.append('path/to/analysis/performance')  # Adjust path as needed
from metrics_utils import (
    calculate_power_consumption,
    calculate_frequency_statistics,
    calculate_frequency_variance,
    enrich_readings_dataframe  # For pandas DataFrames
)

# Method 1: Compute individual metrics per reading
for inference in data['inferences']:
    for phase in ['prefill', 'decode']:
        for reading in inference['phases'][phase]['readings']:
            # Compute power consumption (P = I × V)
            battery = reading.get('battery', {})
            reading['battery']['powerConsumption'] = calculate_power_consumption(
                battery.get('currentDraw'),
                battery.get('voltage')
            )

            # Compute DVFS statistics (mean, max, min, std, variance)
            dvfs = reading.get('dvfs', {})
            frequencies = dvfs.get('frequenciesKhz', [])
            if frequencies:
                freq_stats = calculate_frequency_statistics(frequencies)
                reading['dvfs']['avgFrequencyKhz'] = freq_stats['mean']
                reading['dvfs']['maxFrequencyKhz'] = freq_stats['max']
                reading['dvfs']['minFrequencyKhz'] = freq_stats['min']
                reading['dvfs']['variance'] = calculate_frequency_variance(frequencies)

# Method 2: For pandas DataFrames (recommended for analysis)
# If you've flattened readings to a DataFrame, use enrich_readings_dataframe()
import pandas as pd

# Example: flatten readings to DataFrame
readings_data = []
for inference in data['inferences']:
    for phase in ['prefill', 'decode']:
        for reading in inference['phases'][phase]['readings']:
            readings_data.append({
                'experimentId': inference['experimentId'],
                'phase': phase,
                'battery_current': reading.get('battery', {}).get('currentDraw'),
                'battery_voltage': reading.get('battery', {}).get('voltage'),
                'dvfs_frequencies': reading.get('dvfs', {}).get('frequenciesKhz'),
                # ... other fields
            })

readings_df = pd.DataFrame(readings_data)

# Automatically add ALL computed metrics in one call
readings_df = enrich_readings_dataframe(readings_df)
# Now readings_df has: battery_power, dvfs_freq_mean, dvfs_freq_variance, etc.
```

**See `analysis/performance/metrics_utils.py` for:**
- Research-grade implementations with proper unit conversions
- Physics formulas (Ohm's law for power: P = I × V)
- Statistical computations (variance, standard deviation)
- Data quality utilities
- Full documentation and references to mobile systems research papers

### Enhanced Prefill Analysis (NEW)
```python
# Analyze dynamic prefill behavior with multiple readings
# NOTE: Assumes you've already run compute_power() and compute_avg_frequency() on all readings
import numpy as np

def analyze_prefill_dynamics(inference_data):
    prefill_readings = inference_data['phases']['prefill']['readings']

    # Power consumption analysis during attention computation
    # (using pre-computed powerConsumption field)
    power_progression = [
        r['battery']['powerConsumption']
        for r in prefill_readings
        if r.get('battery') and r['battery'].get('powerConsumption') is not None
    ]
    power_increase = max(power_progression) / min(power_progression) if min(power_progression) > 0 else 0

    # Memory allocation patterns (raw field)
    memory_changes = [r['memory']['process'] for r in prefill_readings]
    memory_delta = max(memory_changes) - min(memory_changes)

    # CPU frequency scaling during prefill
    # (using pre-computed avgFrequencyKhz field)
    avg_frequencies = [
        r['dvfs']['avgFrequencyKhz']
        for r in prefill_readings
        if r.get('dvfs') and r['dvfs'].get('avgFrequencyKhz') is not None
    ]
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

# Load dataset
with open('merged/performance_experiment_Qwen2.5-0.5B-Instruct_Q8_0_1762416299287.json') as f:
    data = json.load(f)

# Access RAG configuration details
rag_configs = data['metadata']['config']['ragConfigurations']
print("RAG Configurations:")
for config_name, params in rag_configs.items():
    print(f"  {config_name}: {params['targetTokens']} tokens, {params['cooldownMs']}ms cooldown")

# Load and normalize inferences
df = pd.json_normalize(data['inferences'])

# Compare throughput by RAG configuration
throughput_by_rag = df.groupby('ragConfig')['phases.decode.tokensPerSecond'].describe()

# Memory overhead analysis by RAG config
memory_overhead = df.groupby('ragConfig')['phases.decode.readings'].apply(
    lambda x: [reading['memory']['process'] for reading in x.iloc[0] if reading]
).apply(np.mean)

# Get target tokens for each RAG config
df['targetTokens'] = df['ragConfig'].map(
    lambda config: rag_configs[config]['targetTokens']
)
```

### Model Comparison
```python
# Performance by model size and RAG configuration
model_performance = df.groupby(['model', 'ragConfig']).agg({
    'totalDuration': 'mean',
    'phases.decode.tokenCount': 'mean',
    'phases.decode.tokensPerSecond': 'mean',
    'actualContextLength': 'mean'  # Added by merge script for convenience
})
```

### Power & Thermal Analysis
```python
# Battery drain patterns with temperature correlation
# NOTE: Assumes you've already run compute_power() on all readings
battery_analysis = df['phases.decode.readings'].apply(
    lambda readings: {
        'avg_current_ua': np.mean([r['battery']['currentDraw'] for r in readings if r.get('battery')]),
        # Using pre-computed powerConsumption field
        'avg_power_w': np.mean([
            r['battery']['powerConsumption']
            for r in readings
            if r.get('battery') and r['battery'].get('powerConsumption') is not None
        ]),
        'avg_temp_c': np.mean([r['battery']['temperature'] for r in readings if r.get('battery')]),
        'thermal_status': [r['thermal']['deviceStatus'] for r in readings if r.get('thermal')][0]
    }
)

# DVFS frequency scaling analysis
# NOTE: Assumes you've already run compute_avg_frequency() on all readings
dvfs_analysis = df['phases.decode.readings'].apply(
    lambda readings: {
        # Using pre-computed avgFrequencyKhz field
        'avg_freq_khz': np.mean([
            r['dvfs']['avgFrequencyKhz']
            for r in readings
            if r.get('dvfs') and r['dvfs'].get('avgFrequencyKhz') is not None
        ]),
        'throttling': any([r['thermal']['throttlingActive'] for r in readings if r.get('thermal')])
    }
)
```

## Advanced Analysis Patterns

### Multiple Aggregation Levels

This dataset supports analysis at two natural aggregation levels, enabling different types of investigations:

#### Reading-Level (Fine-Grained)

**What it provides:** Individual measurements within each inference (~30,000 data points)

```python
# Flatten all readings from all inferences
readings_list = []
for inference in df.itertuples():
    inference_id = inference.experimentId
    throughput = inference.phases['decode']['tokensPerSecond']
    
    for reading in inference.phases['decode']['readings']:
        if reading:  # Skip null readings
            readings_list.append({
                'experimentId': inference_id,
                'cpu_freq': reading['dvfs']['currentFrequency'],
                'throughput': throughput,  # Constant per inference
                'temperature': reading['battery']['temperature'],
                'power': reading['battery'].get('powerConsumption', np.nan)
            })

df_readings = pd.DataFrame(readings_list)

# Correlation at reading level (n ≈ 30,000)
r_fine = df_readings[['cpu_freq', 'throughput']].corr().iloc[0,1]
print(f"Reading-level correlation: r={r_fine:.3f}")
```

#### Inference-Level (Aggregate)

**What it provides:** Per-inference summary statistics (200 data points, one per inference)

```python
# Dataset is already at inference level - just compute aggregates
df['avg_cpu_freq'] = df['phases'].apply(
    lambda p: np.mean([r['dvfs']['currentFrequency'] 
                       for r in p['decode']['readings'] if r])
)

df['avg_temperature'] = df['phases'].apply(
    lambda p: np.mean([r['battery']['temperature'] 
                       for r in p['decode']['readings'] if r])
)

# Correlation at inference level (n=200)
r_agg = df[['avg_cpu_freq', 'phases.decode.tokensPerSecond']].corr().iloc[0,1]
print(f"Inference-level correlation: r={r_agg:.3f}")
```

**Note:** These two aggregation levels support different analytical approaches - reading-level for within-inference dynamics, inference-level for cross-experiment patterns.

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

### Cooldown Strategy

**Configuration Fields:**
- `metadata.config.cooldownStrategy`: Wait time strategy between inferences (`"dynamic"`, `"fixed"`, or `"none"`)
- `metadata.config.ragConfigurations[configName].cooldownMs`: Actual millisecond cooldown duration for each RAG configuration

Dynamic cooldown provides longer recovery time after heavier workloads (larger models, longer contexts). Each RAG configuration has its own cooldown duration based on the computational intensity and expected thermal impact.

**Example Access:**
```python
# Get cooldown time for heavy_rag
heavy_rag_cooldown = data['metadata']['config']['ragConfigurations']['heavy_rag']['cooldownMs']
# Returns: 40000 (for Qwen2.5-0.5B-Instruct)
```

**Analysis Implication:** If temporal drift persists despite cooldown, investigate whether cooldown duration achieved thermal recovery (measure pre-inference temperature from first reading of each inference).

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