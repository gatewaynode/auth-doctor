#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EXT_DIR="$SCRIPT_DIR/extension"

echo "Building extension..."
(cd "$SCRIPT_DIR" && bun run build:extension)

echo ""
echo "Extension built successfully: $EXT_DIR"
echo ""
echo "To load in Chrome:"
echo "  1. Open chrome://extensions"
echo "  2. Enable 'Developer mode' (top-right toggle)"
echo "  3. Click 'Load unpacked' and select:"
echo "     $EXT_DIR"
echo "  4. Open DevTools on any page → select the 'Auth Doctor' panel"
echo ""
echo "To reload after code changes, rebuild and click the refresh icon on chrome://extensions."
