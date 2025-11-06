#!/usr/bin/env python3
"""
Merge Experiment Data - Post-Processing Script

Merges incremental RAG configuration exports into consolidated files (one per model).
This script combines the 4 RAG intensity files (no_rag, light_rag, medium_rag, heavy_rag)
for each model into a single file for easier analysis.

Usage:
    cd experiment_data/performance/
    python merge_experiment_data.py

Input:
    raw_exports/**/*.json - Incremental performance experiment exports
    Format: performance_experiment_<model>_<quant>_<rag_config>_<timestamp>.json

Output:
    merged/*.json - One file per model containing all RAG configurations
    Format: performance_experiment_<model>_<quant>_<timestamp>.json
"""

import json
import glob
import os
from collections import defaultdict
from datetime import datetime


def merge_by_model(data_dir='.'):
    """
    Merge RAG config files by model

    Args:
        data_dir: Performance experiment directory containing raw_exports/ folder (default: current directory)
    """

    raw_exports_dir = os.path.join(data_dir, 'raw_exports')
    merged_dir = os.path.join(data_dir, 'merged')

    # Check if raw_exports directory exists
    if not os.path.exists(raw_exports_dir):
        print(f"❌ Error: {raw_exports_dir} directory not found!")
        print(f"   Make sure you're running this script from the experiment_data/ directory")
        return

    # Get all JSON files from raw_exports (recursively search subdirectories)
    pattern = os.path.join(raw_exports_dir, '**', 'performance_experiment_*.json')
    all_files = glob.glob(pattern, recursive=True)

    if not all_files:
        print(f"❌ No export files found in {raw_exports_dir}")
        return

    print(f"📂 Found {len(all_files)} export files in raw_exports/")

    # Group files by model and timestamp
    files_by_model = defaultdict(list)

    for filepath in all_files:
        filename = os.path.basename(filepath)

        # Remove .json extension and split
        # Format: performance_experiment_MODEL_QUANT_RAGCONFIG_TIMESTAMP.json
        parts = filename.replace('.json', '').split('_')

        if len(parts) < 5:
            print(f"⚠️  Skipping file with unexpected format: {filename}")
            continue

        # Extract components
        # Parts: ['performance', 'experiment', MODEL, QUANT, RAGCONFIG, TIMESTAMP]
        # Note: MODEL might contain hyphens, so we need to handle variable length
        # Find the RAG config position (should be one of: no_rag, light_rag, medium_rag, heavy_rag)
        rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        rag_config = None
        rag_index = -1

        for i, part in enumerate(parts):
            if part in rag_configs or '_'.join([parts[i], parts[i+1]]) in rag_configs if i+1 < len(parts) else False:
                if part in rag_configs:
                    rag_config = part
                    rag_index = i
                else:
                    rag_config = '_'.join([parts[i], parts[i+1]])
                    rag_index = i
                break

        if rag_config is None:
            print(f"⚠️  Skipping file - could not identify RAG config: {filename}")
            continue

        # Everything between 'experiment' and rag_config is the model name
        model = '_'.join(parts[2:rag_index])

        # Extract quantization - handles both old (Q8_0.gguf) and new (Q8_0) formats
        model_parts = model.split('_')
        if len(model_parts) >= 2 and model_parts[-1].endswith('.gguf'):
            # Old format: could be Q8_0.gguf (split into [..., 'Q8', '0.gguf'])
            last_without_ext = model_parts[-1].replace('.gguf', '')
            if model_parts[-2].startswith('Q') and last_without_ext.isdigit():
                # Q8_0.gguf format
                quant = f"{model_parts[-2]}_{last_without_ext}.gguf"
                model = '_'.join(model_parts[:-2])
            else:
                # Single part with .gguf
                quant = model_parts[-1]
                model = '_'.join(model_parts[:-1])
        elif len(model_parts) >= 2 and model_parts[-2].startswith('Q') and model_parts[-1].isdigit():
            # New format: Q8_0 (split into Q8 and 0)
            quant = '_'.join(model_parts[-2:])
            model = '_'.join(model_parts[:-2])
        else:
            # Fallback: assume quant is part of model name
            quant = 'unknown'

        # Timestamp is the last part
        timestamp = parts[-1]

        # Create key for grouping (model + quant + timestamp)
        key = f"{model}_{quant}_{timestamp}"
        files_by_model[key].append({
            'path': filepath,
            'rag_config': rag_config,
            'filename': filename
        })

    print(f"\n📊 Found {len(files_by_model)} unique model configurations")

    # Create merged directory if it doesn't exist
    os.makedirs(merged_dir, exist_ok=True)

    # Merge each model's RAG configs
    for model_key, file_info_list in sorted(files_by_model.items()):
        print(f"\n{'='*80}")
        print(f"Processing: {model_key}")
        print(f"{'='*80}")

        merged_inferences = []
        session_info = None
        source_files = []

        # Sort by RAG config to ensure consistent ordering
        rag_order = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
        file_info_list.sort(key=lambda x: rag_order.index(x['rag_config']) if x['rag_config'] in rag_order else 999)

        # Load and combine all RAG configs for this model
        schema_version = None
        all_rag_configs = []  # Track all RAG configs included
        for file_info in file_info_list:
            filepath = file_info['path']
            rag_config = file_info['rag_config']

            print(f"  📄 Loading {rag_config}... ", end='')

            try:
                with open(filepath, 'r') as f:
                    data = json.load(f)

                # Add ragConfig field and flatten actualContextLength for easier filtering during analysis
                # Reorder fields so ragConfig and actualContextLength appear before phases
                for inference in data.get('inferences', []):
                    # Remove misleading contextLength field if present (from old schema)
                    inference.pop('contextLength', None)

                    # Extract actual context length from prefill phase
                    actual_ctx_length = None
                    if 'phases' in inference and 'prefill' in inference['phases']:
                        actual_ctx_length = inference['phases']['prefill'].get('tokenCount')

                    # Create ordered dict with ragConfig and actualContextLength before phases
                    ordered_inference = {}
                    ordered_inference['experimentId'] = inference.get('experimentId')
                    ordered_inference['model'] = inference.get('model')
                    ordered_inference['ragConfig'] = rag_config
                    ordered_inference['actualContextLength'] = actual_ctx_length
                    ordered_inference['prompt'] = inference.get('prompt')
                    ordered_inference['response'] = inference.get('response')
                    ordered_inference['startTime'] = inference.get('startTime')
                    ordered_inference['endTime'] = inference.get('endTime')
                    ordered_inference['totalDuration'] = inference.get('totalDuration')
                    ordered_inference['phases'] = inference.get('phases')

                    # Replace with ordered version
                    inference.clear()
                    inference.update(ordered_inference)

                inference_count = len(data.get('inferences', []))
                merged_inferences.extend(data['inferences'])
                source_files.append(file_info['filename'])
                all_rag_configs.append(rag_config)

                # Use session info/metadata from first file
                # Support both old (sessionInfo) and new (metadata) schemas
                if session_info is None:
                    session_info = data.get('metadata', data.get('sessionInfo', {}))
                    # Extract schema version for output
                    schema_version = session_info.get('schemaVersion', '4.0.0')

                print(f"✅ ({inference_count} inferences)")

            except Exception as e:
                print(f"❌ Error: {e}")
                continue

        if not merged_inferences:
            print(f"  ⚠️  No valid data found for {model_key}, skipping...")
            continue

        # Determine metadata key based on schema version
        # v6.0.0+ uses 'metadata', older versions use 'sessionInfo'
        metadata_key = 'metadata' if schema_version and schema_version >= '6.0.0' else 'sessionInfo'

        # Update config.ragConfigs to reflect all merged configs
        if 'config' in session_info and isinstance(session_info['config'], dict):
            session_info['config']['ragConfigs'] = all_rag_configs

        # Create merged file with enhanced metadata
        merged = {
            metadata_key: {
                **session_info,
                'mergedFrom': source_files,
                'totalInferences': len(merged_inferences),
                'ragConfigurationsIncluded': len(file_info_list),
                'mergedAt': datetime.now().isoformat(),
                # Add RAG config target token mapping for reference
                'ragConfigTargets': {
                    'no_rag': 35,
                    'light_rag': 700,
                    'medium_rag': 1200,
                    'heavy_rag': 2400
                }
            },
            'inferences': merged_inferences,
            'exportMetadata': {
                'mergedAt': datetime.now().isoformat(),
                'schemaVersion': schema_version or '4.0.0',
                'note': 'Merged from incremental RAG config exports for analysis convenience',
                'sourceFiles': source_files
            }
        }

        # Save merged file with new naming convention
        output_file = os.path.join(merged_dir, f'performance_experiment_{model_key}.json')

        print(f"\n  💾 Saving merged file... ", end='')
        try:
            with open(output_file, 'w') as f:
                json.dump(merged, f, indent=2)

            # Get file size in MB
            file_size_mb = os.path.getsize(output_file) / (1024 * 1024)

            print(f"✅")
            print(f"  📊 Total inferences: {len(merged_inferences)}")
            print(f"  📁 Output: merged/{os.path.basename(output_file)}")
            print(f"  💾 Size: {file_size_mb:.2f} MB")

        except Exception as e:
            print(f"❌ Error saving: {e}")


def print_summary(data_dir='.'):
    """Print summary of merged files"""
    merged_dir = os.path.join(data_dir, 'merged')

    if not os.path.exists(merged_dir):
        return

    merged_files = glob.glob(os.path.join(merged_dir, '*.json'))

    if not merged_files:
        return

    print(f"\n{'='*80}")
    print("MERGING SUMMARY")
    print(f"{'='*80}")
    print(f"\n✅ Successfully created {len(merged_files)} merged files:")

    total_size = 0
    for filepath in sorted(merged_files):
        filename = os.path.basename(filepath)
        size_mb = os.path.getsize(filepath) / (1024 * 1024)
        total_size += size_mb
        print(f"  • {filename} ({size_mb:.2f} MB)")

    print(f"\n📊 Total merged data: {total_size:.2f} MB")
    print(f"📁 Location: {os.path.abspath(merged_dir)}/")
    print(f"\n💡 Use these files for analysis:")
    print(f"   import json")
    print(f"   data = json.load(open('merged/{os.path.basename(merged_files[0])}'))")
    print(f"   # data['inferences'] contains all inferences from all RAG configs")


if __name__ == '__main__':
    print("="*80)
    print("PERFORMANCE EXPERIMENT DATA MERGER")
    print("="*80)
    print("\nThis script merges incremental RAG exports into one file per model.")
    print("Raw exports will remain in raw_exports/ for verification.\n")

    # Run the merge
    merge_by_model()

    # Print summary
    print_summary()

    print("\n" + "="*80)
    print("✅ Merging complete!")
    print("="*80)
