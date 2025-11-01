#!/usr/bin/env python3
"""
Merge Experiment Data - Post-Processing Script

Merges incremental RAG configuration exports into consolidated files (one per model).
This script combines the 4 RAG intensity files (no_rag, light_rag, medium_rag, heavy_rag)
for each model into a single file for easier analysis.

Usage:
    python merge_experiment_data.py

Input:
    raw_exports/*.json - Incremental exports from experiments

Output:
    merged/*.json - One file per model containing all RAG configurations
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
        data_dir: Directory containing raw_exports/ folder (default: current directory)
    """

    raw_exports_dir = os.path.join(data_dir, 'raw_exports')
    merged_dir = os.path.join(data_dir, 'merged')

    # Check if raw_exports directory exists
    if not os.path.exists(raw_exports_dir):
        print(f"❌ Error: {raw_exports_dir} directory not found!")
        print(f"   Make sure you're running this script from the experiment_data/ directory")
        return

    # Get all JSON files from raw_exports
    pattern = os.path.join(raw_exports_dir, 'academic_session_*.json')
    all_files = glob.glob(pattern)

    if not all_files:
        print(f"❌ No export files found in {raw_exports_dir}")
        return

    print(f"📂 Found {len(all_files)} export files in raw_exports/")

    # Group files by model and timestamp
    files_by_model = defaultdict(list)

    for filepath in all_files:
        filename = os.path.basename(filepath)

        # Remove .json extension and split
        # Format: academic_session_MODEL_QUANT_RAGCONFIG_TIMESTAMP.json
        parts = filename.replace('.json', '').split('_')

        if len(parts) < 6:
            print(f"⚠️  Skipping file with unexpected format: {filename}")
            continue

        # Extract components
        # Parts: ['academic', 'session', MODEL, QUANT, RAGCONFIG, TIMESTAMP]
        model = parts[2]
        quant = parts[3]
        rag_config = parts[4]
        timestamp = parts[5]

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
        for file_info in file_info_list:
            filepath = file_info['path']
            rag_config = file_info['rag_config']

            print(f"  📄 Loading {rag_config}... ", end='')

            try:
                with open(filepath, 'r') as f:
                    data = json.load(f)

                inference_count = len(data.get('inferences', []))
                merged_inferences.extend(data['inferences'])
                source_files.append(file_info['filename'])

                # Use session info from first file
                if session_info is None:
                    session_info = data.get('sessionInfo', {})

                print(f"✅ ({inference_count} inferences)")

            except Exception as e:
                print(f"❌ Error: {e}")
                continue

        if not merged_inferences:
            print(f"  ⚠️  No valid data found for {model_key}, skipping...")
            continue

        # Create merged file with enhanced metadata
        merged = {
            'sessionInfo': {
                **session_info,
                'mergedFrom': source_files,
                'totalInferences': len(merged_inferences),
                'ragConfigurationsIncluded': len(file_info_list),
                'mergedAt': datetime.now().isoformat()
            },
            'inferences': merged_inferences,
            'exportMetadata': {
                'mergedAt': datetime.now().isoformat(),
                'schemaVersion': '4.0.0',
                'note': 'Merged from incremental RAG config exports for analysis convenience',
                'sourceFiles': source_files
            }
        }

        # Save merged file
        output_file = os.path.join(merged_dir, f'{model_key}.json')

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
    print(f"   # data['inferences'] contains all 200 inferences (4 RAG configs)")


if __name__ == '__main__':
    print("="*80)
    print("EXPERIMENT DATA MERGER")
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
