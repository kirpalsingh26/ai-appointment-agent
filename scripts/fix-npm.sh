#!/usr/bin/env bash
# One-shot helper: fix common Mac npm permission issues
set -euo pipefail

echo "Fixing npm cache ownership..."
sudo chown -R "$(whoami)" "$HOME/.npm" 2>/dev/null || true
rm -rf "$HOME/.npm/_cacache/tmp" "$HOME/.npm/_prebuilds" 2>/dev/null || true
echo "Done. Prefer: ./scripts/start-n8n.sh (does not use broken npx cache)"
