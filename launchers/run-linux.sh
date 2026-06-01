#!/usr/bin/env bash
# clean-pnpm launcher (Linux, standalone binary).
# Run: ./run-linux.sh  (or double-click if your file manager allows it).
# Picks the right binary for your CPU and runs it with sudo so it can
# remove locked node_modules and write files.
set -euo pipefail

cd "$(dirname "$0")"

ARCH="$(uname -m)"
if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
  BIN="./clean-pnpm-linux-arm64"
else
  BIN="./clean-pnpm-linux-x64"
fi

if [ ! -f "$BIN" ]; then
  echo "Error: $BIN not found next to this launcher."
  echo "Download it from the GitHub Releases page and place it here."
  read -r -p "Press Enter to close..."
  exit 1
fi

chmod +x "$BIN"

echo "Running clean-pnpm with administrator privileges (you may be asked for your password)..."
sudo "$BIN"

echo
read -r -p "Done. Press Enter to close..."
