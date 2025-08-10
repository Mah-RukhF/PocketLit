#!/bin/bash

# Create directory for Perfetto SDK
mkdir -p android/app/src/main/cpp/perfetto

# Download Perfetto SDK for Android
PERFETTO_VERSION="v51.2"  # Latest stable version
PERFETTO_URL="https://github.com/google/perfetto/releases/download/${PERFETTO_VERSION}"

cd android/app/src/main/cpp/perfetto

# Download pre-built libraries for Android
echo "Downloading Perfetto SDK..."
curl -L "${PERFETTO_URL}/android-arm64.zip" -o android-arm64.zip
curl -L "${PERFETTO_URL}/android-arm.zip" -o android-arm.zip

# Extract libraries
unzip -o android-arm64.zip
unzip -o android-arm.zip

echo "Perfetto SDK setup complete!"