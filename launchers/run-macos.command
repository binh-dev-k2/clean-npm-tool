#!/usr/bin/env bash
# clean-pnpm launcher (macOS, standalone binary).
# Double-click in Finder. Picks the right binary for your CPU and runs it.
# Uses sudo so it can remove locked node_modules and write files.
set -euo pipefail

cd "$(dirname "$0")"

ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  BIN="./clean-pnpm-macos-arm64"
else
  BIN="./clean-pnpm-macos-x64"
fi

if [ ! -f "$BIN" ]; then
  echo "Error: $BIN not found next to this launcher."
  echo "Download it from the GitHub Releases page and place it here."
  read -r -p "Press Enter to close..."
  exit 1
fi

# Gatekeeper may quarantine downloaded files; clear it and make executable.
xattr -d com.apple.quarantine "$BIN" 2>/dev/null || true
chmod +x "$BIN"

echo "Running clean-pnpm with administrator privileges (you may be asked for your password)..."
sudo "$BIN"

echo
read -r -p "Done. Press Enter to close..."
