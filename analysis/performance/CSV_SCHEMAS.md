# CSV Export Schemas

**Last Verified:** 2025-11-15

**Location:** All CSVs are in `analysis/performance/{model}/outputs/`

**Models:** llama, qwen, gemma3_270m

**Naming Convention:** `rq{N}_{description}.csv` where N is research question number (1-9)

---

## Quick Reference

| File | Rows | Key Columns |
|------|------|-------------|
| `rq1_mixed_effects_results.csv` | 4 | phase, predictor, coefficient, p_value, icc, vif |
| `rq2_cpu_throughput.csv` | 4 | phase, predictor, coefficient, p_value, icc, vif |
| `rq3_power_asymmetry.csv` | 2 | phase, correlation_r, p_value |
| `rq3_interaction_test.csv` | 1 | interaction_coef, interaction_pval |
| `rq4_context_scaling_prefill.csv` | 4 | ragConfig, slope_ms_per_token, delta_aic, preferred_model |
| `rq4_context_scaling_decode.csv` | 4 | ragConfig, slope_ms_per_token, delta_aic, preferred_model |
| `rq5_rag_descriptive.csv` | 8 | ragConfig, mean_tps, phase |
| `rq6_decode_stability.csv` | ~200 | experimentId, ragConfig, temp_cv |
| `rq7_memory_temperature_correlation.csv` | 2 | phase, correlation, p_value, icc |
| `rq8_cpu_util_freq_coupling.csv` | 4 | analysis, correlation, regime |
| `rq9_memory_bottleneck.csv` | 4 | phase, predictor, correlation, coefficient, icc, vif |

---

## Detailed Schemas

### RQ1: rq1_mixed_effects_results.csv

**Schema:**
```csv
phase,predictor,coefficient,std_error,p_value,t_statistic,random_effect_var,icc,vif
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `predictor` (str): "sequence_position" or "pre_inference_temp"
- `coefficient` (float): Regression coefficient
- `std_error` (float): Standard error
- `p_value` (float): p-value
- `t_statistic` (float): t-statistic
- `random_effect_var` (float): Random effect variance (same for both predictors within phase)
- `icc` (float): Intraclass correlation coefficient (same for both predictors within phase)
- `vif` (float): Variance Inflation Factor (predictor-specific multicollinearity metric)

**Rows:** 4 (2 phases × 2 predictors)

**Example:**
```csv
phase,predictor,coefficient,std_error,p_value,t_statistic,random_effect_var,icc,vif
prefill,sequence_position,-0.788,0.102,1.83e-14,-7.661,697.557,0.940,9.169
prefill,pre_inference_temp,-0.256,0.030,7.29e-17,-8.416,697.557,0.940,9.169
decode,sequence_position,-0.013,0.002,3.18e-07,-5.112,0.106,0.005,1.023
decode,pre_inference_temp,-0.157,0.070,0.025,-2.247,0.106,0.005,1.023
```

---

### RQ2: rq2_cpu_throughput.csv

**Schema:**
```csv
phase,predictor,coefficient,p_value,unadjusted_r,random_effect_var,icc,vif
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `predictor` (str): "cpu_freq" or "temperature"
- `coefficient` (float): Regression coefficient
- `p_value` (float): p-value
- `unadjusted_r` (float): Pearson correlation (empty for temperature rows)
- `random_effect_var` (float): Random effect variance (same for both predictors within phase)
- `icc` (float): Intraclass correlation coefficient (same for both predictors within phase)
- `vif` (float): Variance Inflation Factor (predictor-specific multicollinearity metric)

**Rows:** 4 (2 phases × 2 predictors)

**Example:**
```csv
phase,predictor,coefficient,p_value,unadjusted_r,random_effect_var,icc,vif
prefill,cpu_freq,1.28e-05,0.195,0.627,3795.342,0.988,1.462
prefill,temperature,-0.227,0.029,,3795.342,0.988,1.462
decode,cpu_freq,1.28e-07,0.744,0.898,0.102,0.005,1.023
decode,temperature,-0.430,8.28e-17,,0.102,0.005,1.023
```

---

### RQ3: rq3_power_asymmetry.csv

**Schema:**
```csv
phase,correlation_r,p_value,r_squared,n
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `correlation_r` (float): Pearson correlation
- `p_value` (float): p-value
- `r_squared` (float): R²
- `n` (int): Sample size

**Rows:** 2 (one per phase)

**Example:**
```csv
phase,correlation_r,p_value,r_squared,n
prefill,0.889277600,3.43e-69,0.790814650,200
decode,0.960105384,1.57e-111,0.921802349,200
```

---

### RQ3: rq3_interaction_test.csv

**Schema:**
```csv
test,power_main_effect,interaction_coef,interaction_pval,n_total
```

**Columns:**
- `test` (str): "interaction"
- `power_main_effect` (float): Main effect of power in prefill phase
- `interaction_coef` (float): Interaction coefficient (decode - prefill difference)
- `interaction_pval` (float): p-value for interaction term
- `n_total` (int): Total observations (prefill + decode combined)

**Rows:** 1 (single interaction test result)

**Example:**
```csv
test,power_main_effect,interaction_coef,interaction_pval,n_total
interaction,-13417.219,11832.884,2.24e-08,400
```

---

### RQ4: rq4_context_scaling_prefill.csv

**Schema:**
```csv
ragConfig,n,n_unique_queries,slope_ms_per_token,slope_se,slope_pval,intercept,random_effect_var,naive_r2,mean_context,mean_duration,delta_aic,preferred_model
```

**Columns:**
- `ragConfig` (str): "no_rag", "light_rag", "medium_rag", "heavy_rag"
- `n` (int): Sample size
- `n_unique_queries` (int): Number of unique queries
- `slope_ms_per_token` (float): Mixed-effects slope
- `slope_se` (float): Standard error of slope
- `slope_pval` (float): p-value
- `intercept` (float): Intercept
- `random_effect_var` (float): Random effect variance
- `naive_r2` (float): Naive R² (deprecated)
- `mean_context` (float): Mean context length
- `mean_duration` (float): Mean duration (ms)
- `delta_aic` (float): AIC difference (quadratic - linear); empty if insufficient data
- `preferred_model` (str): "linear" or "quadratic" based on ΔAIC

**Rows:** 4 (one per RAG config)

**Example:**
```csv
ragConfig,n,n_unique_queries,slope_ms_per_token,slope_se,slope_pval,intercept,random_effect_var,naive_r2,mean_context,mean_duration,delta_aic,preferred_model
no_rag,50,4,2.236688,0.138970,2.78e-58,16.329814,0.153119,0.866188,29.4,82.1,,linear
light_rag,50,5,4.970297,0.043347,0.0,-897.126,38.787979,0.998868,732.4,2743.12,,linear
medium_rag,50,5,5.538012,0.021071,0.0,-1421.975,6.263306,0.999460,1171.6,5066.36,,linear
heavy_rag,50,5,6.239327,0.062123,0.0,-2460.907,162.767537,0.998558,1849.8,9080.6,,linear
```

**Note:** `delta_aic` is typically empty for per-RAG tests (insufficient unique context lengths). Overall quadratic tests combining all RAG configs are reported in console output.

---

### RQ4: rq4_context_scaling_decode.csv

**Schema:** Same as rq4_context_scaling_prefill.csv (includes `delta_aic` and `preferred_model`)

**Rows:** 4 (one per RAG config)

**Note:** Same quadratic testing methodology as prefill phase.

---

### RQ5: rq5_rag_descriptive.csv

**Schema:**
```csv
ragConfig,mean_tps,std_tps,mean_temp,std_temp,n,phase
```

**Columns:**
- `ragConfig` (str): "no_rag", "light_rag", "medium_rag", "heavy_rag"
- `mean_tps` (float): Mean throughput (tokens/s)
- `std_tps` (float): Standard deviation of throughput
- `mean_temp` (float): Mean temperature (°C)
- `std_temp` (float): Standard deviation of temperature
- `n` (int): Sample size
- `phase` (str): "prefill" or "decode"

**Rows:** 8 (4 RAG configs × 2 phases, long format)

**Example:**
```csv
ragConfig,mean_tps,std_tps,mean_temp,std_temp,n,phase
no_rag,55.985606,0.696254,28.228,0.458497,50,prefill
light_rag,43.204053,0.885069,31.476,1.067432,50,prefill
medium_rag,37.412524,1.141733,32.998,0.123701,50,prefill
heavy_rag,30.938117,0.747177,33.314,0.127791,50,prefill
no_rag,11.160308,0.161547,28.228,0.458497,50,decode
light_rag,10.017319,0.443452,31.476,1.067432,50,decode
medium_rag,8.723713,0.345035,32.998,0.123701,50,decode
heavy_rag,8.327876,0.093507,33.314,0.127791,50,decode
```

---

### RQ6: rq6_decode_stability.csv

**Schema:**
```csv
experimentId,ragConfig,temp_cv,power_cv,temp_drift_r,temp_drift_p,n_tokens
```

**Columns:**
- `experimentId` (str): Unique identifier
- `ragConfig` (str): "no_rag", "light_rag", "medium_rag", "heavy_rag"
- `temp_cv` (float): Temperature coefficient of variation
- `power_cv` (float): Power coefficient of variation
- `temp_drift_r` (float): Drift correlation (often empty)
- `temp_drift_p` (float): Drift p-value (often empty)
- `n_tokens` (int): Number of tokens

**Rows:** ~200 (one per inference)

**Example:**
```csv
experimentId,ragConfig,temp_cv,power_cv,temp_drift_r,temp_drift_p,n_tokens
exp_001,no_rag,1.24e-14,9.801534,,,38
exp_002,no_rag,1.24e-14,8.644188,,,38
```

---

### RQ7: rq7_memory_temperature_correlation.csv

**Schema:**
```csv
phase,correlation,p_value,n,random_effect_var,icc
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `correlation` (float): Pearson correlation
- `p_value` (float): p-value
- `n` (int): Number of observations
- `random_effect_var` (float): Random effect variance (same for both phases)
- `icc` (float): Intraclass correlation coefficient (same for both phases)

**Rows:** 2 (one per phase)

**Example:**
```csv
phase,correlation,p_value,n,random_effect_var,icc
prefill,0.795,5.92e-45,200,1426.113,0.909
decode,0.923,1.47e-84,200,1426.113,0.909
```

**Note:** RQ7 uses a single interaction model, so ICC and random_effect_var are identical across phases.

---

### RQ8: rq8_cpu_util_freq_coupling.csv

**Schema:**
```csv
phase,analysis,correlation,p_value,n,regime
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `analysis` (str): "overall" for aggregate rows, empty for regime rows
- `correlation` (float): Spearman correlation coefficient
- `p_value` (float): p-value
- `n` (int): Sample size
- `regime` (str): Empty for overall, "Cool"/"Warm"/"Hot" for temperature regimes

**Rows:** 8 (2 overall [prefill+decode] + 6 temperature regimes [3 per phase])

**Example:**
```csv
phase,analysis,correlation,p_value,n,regime
prefill,overall,-0.468715416,2.56e-12,200,
decode,overall,-0.352819243,1.23e-08,200,
prefill,,-0.637319019,6.67e-09,67,Cool
prefill,,-0.222130252,0.037523352,88,Warm
prefill,,0.105138339,0.491861423,45,Hot
decode,,-0.521447862,3.21e-07,67,Cool
decode,,-0.187543291,0.085234152,88,Warm
decode,,0.082341523,0.612345621,45,Hot
```

**Note:** Tests both prefill and decode phases separately for phase-specific CPU utilization-frequency coupling patterns.

---

### RQ9: rq9_memory_bottleneck.csv

**Schema:**
```csv
phase,predictor,correlation,p_value,coefficient,t_value,random_effect_var,icc,vif
```

**Columns:**
- `phase` (str): "prefill" or "decode"
- `predictor` (str): "CPU_Frequency" or "Memory_Usage"
- `correlation` (float): Univariate correlation
- `p_value` (float): p-value
- `coefficient` (float): Regression coefficient
- `t_value` (float): t-statistic
- `random_effect_var` (float): Random effect variance (same for both predictors within phase)
- `icc` (float): Intraclass correlation coefficient (same for both predictors within phase)
- `vif` (float): Variance Inflation Factor (predictor-specific multicollinearity metric)

**Rows:** 4 (2 phases × 2 predictors)

**Example:**
```csv
phase,predictor,correlation,p_value,coefficient,t_value,random_effect_var,icc,vif
prefill,CPU_Frequency,0.802,2.99e-46,1.48e-05,1.509,3391.040,0.986,1.495
prefill,Memory_Usage,-0.824,0.262,0.001003,1.121,3391.040,0.986,1.495
decode,CPU_Frequency,0.838,3.75e-54,2.33e-08,0.058,0.089,0.004,1.007
decode,Memory_Usage,-0.863,0.222,-0.001623,-1.222,0.089,0.004,1.007
```

---

**Analysis Script:** `analysis/performance/tier2_analysis_unified.py`
