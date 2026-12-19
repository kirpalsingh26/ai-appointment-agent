#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
echo "Starting Telegram → n8n local bridge..."
echo "n8n must be running and the appointment workflow Active."
exec node scripts/telegram-bridge.mjs
