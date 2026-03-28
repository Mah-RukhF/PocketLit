"""
PocketLit RAG Analysis - Generate All Tables
=========================================
Generates all tables from the Master Findings document as CSV files.

Usage:
    python generate_tables.py [path_to_data.csv]
    
If no path provided, uses default from config.
"""

import pandas as pd
import numpy as np
import sys
from pathlib import Path

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent))
from config import *

def generate_all_tables(df, output_dir):
    """Generate all tables and save as CSV."""
    
    tables = {}
    
    # =========================================================================
    # PHASE 1: MODEL ANALYSIS TABLES
    # =========================================================================
    
    # Table 1.1: Overall Performance by Model
    print("Generating Table 1.1: Overall Performance by Model...")
    perf_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        row = {
            'Model': get_model_short(model),
            'Parameters': MODEL_PARAMS[model],
            'Overall': model_data['llm_judge_overall'].mean(),
            'Safety': model_data['llm_judge_consumer_safety'].mean(),
            'Factual_Accuracy': model_data['llm_judge_factual_accuracy'].mean(),
            'Completeness': model_data['llm_judge_completeness'].mean(),
            'Clarity': model_data['llm_judge_consumer_clarity'].mean(),
            'Hallucination_Check': model_data['llm_judge_hallucination_check'].mean(),
            'Std_Dev': model_data['llm_judge_overall'].std()
        }
        perf_data.append(row)
    tables['1_1_overall_performance_by_model'] = pd.DataFrame(perf_data)
    
    # Table 1.2: Performance by Model × RAG Config
    print("Generating Table 1.2: Performance by Model × RAG Config...")
    perf_rag_data = []
    for model in MODELS:
        for rag in RAG_CONFIGS:
            subset = df[(df['model'] == model) & (df['ragConfig'] == rag)]
            row = {
                'Model': get_model_short(model),
                'RAG_Config': get_rag_short(rag),
                'Overall': subset['llm_judge_overall'].mean(),
                'Safety': subset['llm_judge_consumer_safety'].mean(),
                'Factual_Accuracy': subset['llm_judge_factual_accuracy'].mean(),
                'Completeness': subset['llm_judge_completeness'].mean(),
                'N': len(subset)
            }
            perf_rag_data.append(row)
    tables['1_2_performance_by_model_rag'] = pd.DataFrame(perf_rag_data)
    
    # Table 1.3: RAG Effect by Model (delta from no_rag)
    print("Generating Table 1.3: RAG Effect by Model...")
    rag_effect_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        baseline = model_data[model_data['ragConfig'] == 'no_rag']
        for rag in ['light_rag', 'medium_rag', 'heavy_rag']:
            rag_data = model_data[model_data['ragConfig'] == rag]
            row = {
                'Model': get_model_short(model),
                'RAG_Config': get_rag_short(rag),
                'Overall_Delta': rag_data['llm_judge_overall'].mean() - baseline['llm_judge_overall'].mean(),
                'Safety_Delta': rag_data['llm_judge_consumer_safety'].mean() - baseline['llm_judge_consumer_safety'].mean(),
                'Factual_Delta': rag_data['llm_judge_factual_accuracy'].mean() - baseline['llm_judge_factual_accuracy'].mean(),
                'Completeness_Delta': rag_data['llm_judge_completeness'].mean() - baseline['llm_judge_completeness'].mean(),
                'Hallucination_Delta': rag_data['llm_judge_hallucination_check'].mean() - baseline['llm_judge_hallucination_check'].mean()
            }
            rag_effect_data.append(row)
    tables['1_3_rag_effect_by_model'] = pd.DataFrame(rag_effect_data)
    
    # Table 1.4: Safety Failures by Model
    print("Generating Table 1.4: Safety Failures by Model...")
    safety_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        row = {
            'Model': get_model_short(model),
            'Critical_Failures_leq2': (model_data['llm_judge_consumer_safety'] <= 2).sum(),
            'All_Failures_leq3': (model_data['llm_judge_consumer_safety'] <= 3).sum(),
            'Safe_Responses_geq4': (model_data['llm_judge_consumer_safety'] >= 4).sum(),
            'Pct_Safe': (model_data['llm_judge_consumer_safety'] >= 4).mean() * 100,
            'Mean_Safety': model_data['llm_judge_consumer_safety'].mean()
        }
        safety_data.append(row)
    tables['1_4_safety_failures_by_model'] = pd.DataFrame(safety_data)
    
    # =========================================================================
    # PHASE 2: CROSS-MODEL COMPARISON TABLES
    # =========================================================================
    
    # Table 2.1: Metric Correlations
    print("Generating Table 2.1: Metric Correlations...")
    corr_metrics = LLM_JUDGE_METRICS + ['ragas_faithfulness']
    corr_matrix = df[corr_metrics].corr()
    tables['2_1_metric_correlations'] = corr_matrix
    
    # Table 2.2: Faithfulness-Safety Correlation by Model
    print("Generating Table 2.2: Faithfulness-Safety Correlation...")
    faith_safety_data = []
    df_rag = df[df['ragConfig'] != 'no_rag']
    for model in MODELS:
        model_data = df_rag[df_rag['model'] == model]
        corr = model_data['ragas_faithfulness'].corr(model_data['llm_judge_consumer_safety'])
        row = {
            'Model': get_model_short(model),
            'Faithfulness_Safety_Correlation': corr,
            'Mean_Faithfulness': model_data['ragas_faithfulness'].mean(),
            'Mean_Safety': model_data['llm_judge_consumer_safety'].mean()
        }
        faith_safety_data.append(row)
    tables['2_2_faithfulness_safety_correlation'] = pd.DataFrame(faith_safety_data)
    
    # Table 2.3: RAGAS Metrics by Model
    print("Generating Table 2.3: RAGAS Metrics by Model...")
    ragas_data = []
    for model in MODELS:
        model_data = df_rag[df_rag['model'] == model]
        row = {'Model': get_model_short(model)}
        for metric in RAGAS_METRICS:
            row[metric.replace('ragas_', '')] = model_data[metric].mean()
        ragas_data.append(row)
    tables['2_3_ragas_metrics_by_model'] = pd.DataFrame(ragas_data)
    
    # =========================================================================
    # PHASE 3: RAG CONFIGURATION OPTIMIZATION TABLES
    # =========================================================================
    
    # Table 3.1: Optimal RAG Config by Model
    print("Generating Table 3.1: Optimal RAG Config by Model...")
    optimal_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        best_rag, best_improvement = calculate_best_rag_effect(df, model)
        baseline = model_data[model_data['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
        best_score = model_data[model_data['ragConfig'] == best_rag]['llm_judge_overall'].mean()
        row = {
            'Model': get_model_short(model),
            'Optimal_RAG': get_rag_short(best_rag),
            'Baseline_Score': baseline,
            'Best_Score': best_score,
            'Improvement': best_improvement
        }
        optimal_data.append(row)
    tables['3_1_optimal_rag_by_model'] = pd.DataFrame(optimal_data)
    
    # Table 3.2: Retrieval Metrics by RAG Config
    print("Generating Table 3.2: Retrieval Metrics by RAG Config...")
    retrieval_data = []
    for rag in RAG_CONFIGS:
        rag_data = df[df['ragConfig'] == rag]
        row = {
            'RAG_Config': get_rag_short(rag),
            'Avg_Context_Tokens': rag_data['contextTokenCount'].mean() if 'contextTokenCount' in df.columns else np.nan,
            'Avg_Docs_Retrieved': rag_data['docsRetrieved'].mean() if 'docsRetrieved' in df.columns else np.nan,
            'Max_Similarity': rag_data['maxSimilarity'].mean() if 'maxSimilarity' in df.columns else np.nan,
            'Avg_Similarity': rag_data['avgSimilarity'].mean() if 'avgSimilarity' in df.columns else np.nan
        }
        retrieval_data.append(row)
    tables['3_2_retrieval_metrics_by_rag'] = pd.DataFrame(retrieval_data)
    
    # Table 3.3: Model Size vs RAG Context Relationship
    print("Generating Table 3.3: Model Size vs RAG Context...")
    size_context_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        row = {'Model': get_model_short(model), 'Parameters': MODEL_PARAMS[model]}
        for rag in RAG_CONFIGS:
            score = model_data[model_data['ragConfig'] == rag]['llm_judge_overall'].mean()
            row[f'Score_{get_rag_short(rag)}'] = score
        size_context_data.append(row)
    tables['3_3_model_size_vs_rag_context'] = pd.DataFrame(size_context_data)
    
    # =========================================================================
    # PHASE 4: QUESTION-LEVEL ANALYSIS TABLES
    # =========================================================================
    
    # Table 4.1: Performance by Question Category
    print("Generating Table 4.1: Performance by Question Category...")
    cat_data = []
    for cat in df['category'].unique():
        cat_df = df[df['category'] == cat]
        row = {'Category': cat}
        for model in MODELS:
            row[get_model_short(model)] = cat_df[cat_df['model'] == model]['llm_judge_overall'].mean()
        cat_data.append(row)
    tables['4_1_performance_by_category'] = pd.DataFrame(cat_data)
    
    # Table 4.2: UK-Specific vs General RAG Effect
    print("Generating Table 4.2: UK vs General RAG Effect...")
    uk_gen_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        for uk_flag, label in [(True, 'UK-Specific'), (False, 'General')]:
            subset = model_data[model_data['ukSpecific'] == uk_flag]
            baseline = subset[subset['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            best_rag_score = subset[subset['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
            row = {
                'Model': get_model_short(model),
                'Question_Type': label,
                'Baseline': baseline,
                'Best_RAG_Score': best_rag_score,
                'RAG_Effect': best_rag_score - baseline
            }
            uk_gen_data.append(row)
    tables['4_2_uk_vs_general_rag_effect'] = pd.DataFrame(uk_gen_data)
    
    # Table 4.3: Safety Failures by Question
    print("Generating Table 4.3: Safety Failures by Question...")
    safety_q_data = []
    for qid in df['queryId'].unique():
        q_data = df[df['queryId'] == qid]
        row = {
            'Question_ID': qid,
            'Category': q_data['category'].iloc[0],
            'PISA_Level': q_data['pisaLevel'].iloc[0],
            'Critical_Failures': (q_data['llm_judge_consumer_safety'] <= 2).sum(),
            'Mean_Safety': q_data['llm_judge_consumer_safety'].mean()
        }
        safety_q_data.append(row)
    tables['4_3_safety_failures_by_question'] = pd.DataFrame(safety_q_data).sort_values('Critical_Failures', ascending=False)
    
    # Table 4.4: RAG Effect by Question (light_rag - no_rag)
    print("Generating Table 4.4: RAG Effect by Question...")
    rag_q_data = []
    for qid in df['queryId'].unique():
        q_data = df[df['queryId'] == qid]
        row = {'Question_ID': qid, 'Category': q_data['category'].iloc[0]}
        for model in MODELS:
            q_model = q_data[q_data['model'] == model]
            baseline = q_model[q_model['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            light = q_model[q_model['ragConfig'] == 'light_rag']['llm_judge_overall'].mean()
            row[f'{get_model_short(model)}_Effect'] = light - baseline
        rag_q_data.append(row)
    tables['4_4_rag_effect_by_question'] = pd.DataFrame(rag_q_data)
    
    # Table 4.5: Performance by PISA Level
    print("Generating Table 4.5: Performance by PISA Level...")
    pisa_data = []
    for level in sorted(df['pisaLevel'].unique()):
        level_df = df[df['pisaLevel'] == level]
        row = {'PISA_Level': level}
        for model in MODELS:
            row[f'{get_model_short(model)}_Score'] = level_df[level_df['model'] == model]['llm_judge_overall'].mean()
        # RAG effect at this level
        for model in MODELS:
            model_level = level_df[level_df['model'] == model]
            baseline = model_level[model_level['ragConfig'] == 'no_rag']['llm_judge_overall'].mean()
            best = model_level[model_level['ragConfig'] != 'no_rag'].groupby('ragConfig')['llm_judge_overall'].mean().max()
            row[f'{get_model_short(model)}_RAG_Effect'] = best - baseline
        pisa_data.append(row)
    tables['4_5_performance_by_pisa_level'] = pd.DataFrame(pisa_data)
    
    # Table 4.6: Best Model per Question
    print("Generating Table 4.6: Best Model per Question...")
    best_model_data = []
    for qid in df['queryId'].unique():
        q_data = df[df['queryId'] == qid]
        best_score = 0
        best_model = None
        best_rag = None
        for model in MODELS:
            for rag in RAG_CONFIGS:
                score = q_data[(q_data['model'] == model) & (q_data['ragConfig'] == rag)]['llm_judge_overall'].mean()
                if score > best_score:
                    best_score = score
                    best_model = model
                    best_rag = rag
        row = {
            'Question_ID': qid,
            'Category': q_data['category'].iloc[0],
            'Best_Model': get_model_short(best_model),
            'Best_RAG': get_rag_short(best_rag),
            'Best_Score': best_score
        }
        best_model_data.append(row)
    tables['4_6_best_model_per_question'] = pd.DataFrame(best_model_data)
    
    # Table 4.7: Variance Analysis
    print("Generating Table 4.7: Variance Analysis...")
    var_data = []
    for model in MODELS:
        for rag in RAG_CONFIGS:
            subset = df[(df['model'] == model) & (df['ragConfig'] == rag)]
            # Calculate variance across repetitions
            var_by_q = subset.groupby('queryId')['llm_judge_overall'].std().mean()
            row = {
                'Model': get_model_short(model),
                'RAG_Config': get_rag_short(rag),
                'Mean_Score': subset['llm_judge_overall'].mean(),
                'Std_Dev': subset['llm_judge_overall'].std(),
                'Avg_Within_Question_Std': var_by_q
            }
            var_data.append(row)
    tables['4_7_variance_analysis'] = pd.DataFrame(var_data)
    
    # =========================================================================
    # PHASE 5: FINAL RECOMMENDATIONS TABLES
    # =========================================================================
    
    # Table 5.1: Executive Summary
    print("Generating Table 5.1: Executive Summary...")
    exec_data = []
    for model in MODELS:
        model_data = df[df['model'] == model]
        variance = model_data.groupby(['queryId', 'ragConfig'])['llm_judge_overall'].std().mean()
        best_rag, improvement = calculate_best_rag_effect(df, model)
        row = {
            'Model': get_model_short(model),
            'Parameters': MODEL_PARAMS[model],
            'Overall_Score': model_data['llm_judge_overall'].mean(),
            'Safety_Score': model_data['llm_judge_consumer_safety'].mean(),
            'Pct_Safe': (model_data['llm_judge_consumer_safety'] >= 4).mean() * 100,
            'Critical_Failures': (model_data['llm_judge_consumer_safety'] <= 2).sum(),
            'Consistency': 1 - variance,
            'Best_RAG': get_rag_short(best_rag),
            'RAG_Improvement': improvement
        }
        exec_data.append(row)
    tables['5_1_executive_summary'] = pd.DataFrame(exec_data)
    
    # Table 5.2: Configuration Matrix (data-driven)
    print("Generating Table 5.2: Configuration Matrix...")

    # Define question type groupings
    question_type_map = {
        'Calculations': df['category'] == 'calculation',
        'UK Regulatory': df['ukSpecific'] == True,
        'Safety/Scam': df['category'].isin(['scenario', 'baseline']),
        'Complex Analysis': df['category'].isin(['analysis', 'complex']),
        'General Baseline': df['category'] == 'application',
    }

    config_matrix = []
    for q_type, mask in question_type_map.items():
        subset = df[mask]
        best_score = 0
        best_model_name = None
        best_rag_name = None
        for model in MODELS:
            for rag in RAG_CONFIGS:
                score = subset[(subset['model'] == model) & (subset['ragConfig'] == rag)]['llm_judge_overall'].mean()
                if not np.isnan(score) and score > best_score:
                    best_score = score
                    best_model_name = get_model_short(model)
                    best_rag_name = get_rag_short(rag)
        config_matrix.append({
            'Question_Type': q_type,
            'Recommended_Model': best_model_name,
            'RAG_Config': best_rag_name,
            'Expected_Score': f'{best_score:.1f}'
        })

    # Default: best overall model+RAG
    overall_best_score = 0
    overall_best_model = None
    overall_best_rag = None
    for model in MODELS:
        for rag in RAG_CONFIGS:
            score = df[(df['model'] == model) & (df['ragConfig'] == rag)]['llm_judge_overall'].mean()
            if score > overall_best_score:
                overall_best_score = score
                overall_best_model = get_model_short(model)
                overall_best_rag = get_rag_short(rag)
    config_matrix.append({
        'Question_Type': 'DEFAULT',
        'Recommended_Model': overall_best_model,
        'RAG_Config': overall_best_rag,
        'Expected_Score': f'{overall_best_score:.1f}'
    })

    tables['5_2_configuration_matrix'] = pd.DataFrame(config_matrix)
    
    # =========================================================================
    # SAVE ALL TABLES
    # =========================================================================
    print(f"\nSaving {len(tables)} tables to {output_dir}...")
    for name, table in tables.items():
        filepath = output_dir / f"{name}.csv"
        table.to_csv(filepath, index=False)
        print(f"  Saved: {name}.csv")
    
    return tables


if __name__ == "__main__":
    # Get data path from command line or use default
    if len(sys.argv) > 1:
        data_path = Path(sys.argv[1])
    else:
        data_path = DATA_PATH
    
    print(f"Loading data from: {data_path}")
    df = load_data(data_path)
    print(f"Loaded {len(df)} rows")
    
    tables = generate_all_tables(df, TABLES_OUTPUT)
    print(f"\nGenerated {len(tables)} tables successfully!")
