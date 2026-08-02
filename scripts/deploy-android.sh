#!/bin/bash
set -e

# Determine project root directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

# Load variables from .env
if [ -f "$ENV_FILE" ]; then
	source "$ENV_FILE"
else
	echo "Error: .env file not found at $ENV_FILE" >&2
	exit 1
fi

# Ensure ADB_DEST_DIR is configured
if [ -z "$ADB_DEST_DIR" ]; then
	echo "Error: ADB_DEST_DIR is not set in $ENV_FILE" >&2
	exit 1
fi

DEST_DIR="$ADB_DEST_DIR"

echo "=== Building plugin ==="
npm run build

echo "=== Ensuring destination directory exists on Android device ==="
# We quote the directory path so spaces like "Flotsam and detritus" are preserved.
adb shell "mkdir -p \"$DEST_DIR\""

echo "=== Copying artifacts to Android device ==="
adb push dist/main.js "$DEST_DIR/main.js"
adb push dist/manifest.json "$DEST_DIR/manifest.json"
adb push dist/styles.css "$DEST_DIR/styles.css"

echo "=== Deployment complete! ==="
echo "Please reload plugins or restart Obsidian on your mobile device."
