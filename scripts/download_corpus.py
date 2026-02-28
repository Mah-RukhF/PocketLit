#!/usr/bin/env python3
"""
Download RAG corpus from the corpus sync server and deploy to app asset directories.

Downloads HNSW index, metadata chunks, and metadata index from the Modal-hosted
corpus sync server, then copies them to all locations that need them:
  - android/app/src/main/assets/  (bundled into Android app)
  - ios/assets/                   (bundled into iOS app)
  - scripts/local_rag/rag_corpus/ (local development experiments)

Usage:
    python scripts/download_corpus.py [BASE_URL]

    BASE_URL defaults to environment variable CORPUS_SYNC_URL if not provided.

Examples:
    python scripts/download_corpus.py https://bcss-uog--gollm-corpus-sync
    python scripts/download_corpus.py --no-deploy  # download only, skip copy
"""

import os
import sys
import json
import shutil
import argparse
import requests
from pathlib import Path

# Project root (one level up from scripts/)
PROJECT_ROOT = Path(__file__).parent.parent

DEPLOY_TARGETS = [
    PROJECT_ROOT / "android" / "app" / "src" / "main" / "assets",
    PROJECT_ROOT / "ios" / "assets",
    PROJECT_ROOT / "scripts" / "local_rag" / "rag_corpus",
]

# Files to deploy (relative to download directory)
ASSET_FILES = [
    "documents_hnsw_rs.hnsw.data",
    "documents_hnsw_rs.hnsw.graph",
    "metadata_index.json",
]


def download_corpus(base_url: str, output_dir: Path):
    """Download HNSW index files and metadata chunks."""

    # Normalize base URL (remove trailing slash/hyphen)
    base_url = base_url.rstrip('/-')

    print(f"Downloading corpus from: {base_url}")
    print(f"Output directory: {output_dir}")

    # Clean and recreate metadata_chunks directory (remove stale chunks from previous corpus)
    chunks_dir = output_dir / "metadata_chunks"
    if chunks_dir.exists():
        shutil.rmtree(chunks_dir)
    chunks_dir.mkdir(parents=True, exist_ok=True)

    # 1. Download HNSW data file
    print("\n[1/4] Downloading HNSW data file...")
    data_url = f"{base_url}-get-hnsw-data.modal.run"
    data_file = output_dir / "documents_hnsw_rs.hnsw.data"
    download_file(data_url, data_file)

    # 2. Download HNSW graph file
    print("[2/4] Downloading HNSW graph file...")
    graph_url = f"{base_url}-get-hnsw-graph.modal.run"
    graph_file = output_dir / "documents_hnsw_rs.hnsw.graph"
    download_file(graph_url, graph_file)

    # 3. Download metadata index
    print("[3/4] Downloading metadata index...")
    index_url = f"{base_url}-get-metadata-index.modal.run"
    response = requests.get(index_url)
    response.raise_for_status()
    metadata_index = response.json()

    # Save the index file
    index_file = output_dir / "metadata_index.json"
    with open(index_file, 'w') as f:
        json.dump(metadata_index, f, indent=2)
    print(f"  Saved: {index_file}")

    # 4. Download metadata chunks
    chunk_files = metadata_index.get('chunk_files', [])
    print(f"[4/4] Downloading {len(chunk_files)} metadata chunks...")

    for i, chunk_info in enumerate(chunk_files, 1):
        filename = chunk_info['filename']
        # Extract chunk ID from filename (e.g., "metadata_chunk_0.json" -> 0)
        chunk_id = int(''.join(filter(str.isdigit, filename)))

        chunk_url = f"{base_url}-get-metadata-chunk.modal.run?chunk_id={chunk_id}"
        chunk_file = chunks_dir / filename

        print(f"  [{i}/{len(chunk_files)}] {filename}...")
        response = requests.get(chunk_url)
        response.raise_for_status()

        with open(chunk_file, 'w') as f:
            json.dump(response.json(), f, indent=2)

    print("\nDownload complete!")
    return chunk_files


def deploy_assets(source_dir: Path, chunk_filenames: list):
    """Copy downloaded assets to all deploy targets."""

    print("\nDeploying assets...")

    for target in DEPLOY_TARGETS:
        rel = target.relative_to(PROJECT_ROOT)
        if target.resolve() == source_dir.resolve():
            continue
        if not target.exists():
            print(f"  Skipping {rel}/ (directory does not exist)")
            continue

        print(f"  -> {rel}/")

        # Copy top-level asset files
        for filename in ASSET_FILES:
            src = source_dir / filename
            dst = target / filename
            shutil.copy2(src, dst)

        # Copy metadata_chunks directory
        src_chunks = source_dir / "metadata_chunks"
        dst_chunks = target / "metadata_chunks"

        # Remove old chunks (corpus may have fewer chunks now)
        if dst_chunks.exists():
            shutil.rmtree(dst_chunks)
        shutil.copytree(src_chunks, dst_chunks)

    print("\nDeploy complete!")


def download_file(url: str, dest: Path):
    """Download a binary file with progress indication."""
    response = requests.get(url, stream=True)
    response.raise_for_status()

    total_size = int(response.headers.get('content-length', 0))

    with open(dest, 'wb') as f:
        downloaded = 0
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)
            downloaded += len(chunk)
            if total_size:
                pct = (downloaded / total_size) * 100
                print(f"\r  {dest.name}: {downloaded:,} / {total_size:,} bytes ({pct:.1f}%)", end='')
            else:
                print(f"\r  {dest.name}: {downloaded:,} bytes", end='')

    print(f"\r  Saved: {dest} ({downloaded:,} bytes)")


def main():
    parser = argparse.ArgumentParser(
        description="Download RAG corpus from corpus sync server and deploy to app assets"
    )
    parser.add_argument(
        "base_url",
        nargs="?",
        default=os.environ.get("CORPUS_SYNC_URL"),
        help="Corpus sync server base URL (or set CORPUS_SYNC_URL env var)",
    )
    parser.add_argument(
        "--no-deploy",
        action="store_true",
        help="Download only, do not copy to android/ios/local_rag directories",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=PROJECT_ROOT / "scripts" / "local_rag" / "rag_corpus",
        help="Download directory (default: scripts/local_rag/rag_corpus/)",
    )
    args = parser.parse_args()

    if not args.base_url:
        parser.error(
            "No BASE_URL provided. Pass as argument or set CORPUS_SYNC_URL.\n"
            "Example: python scripts/download_corpus.py https://bcss-uog--gollm-corpus-sync"
        )

    chunk_files = download_corpus(args.base_url, args.output)

    if not args.no_deploy:
        chunk_filenames = [c['filename'] for c in chunk_files] if chunk_files else []
        deploy_assets(args.output, chunk_filenames)
    else:
        print("\n--no-deploy: skipping asset deployment")


if __name__ == '__main__':
    main()
