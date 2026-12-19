#!/usr/bin/env bash
# Stop dashboard + Telegram bridge + n8n Docker
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PID_DIR="$ROOT/.run-pids"

echo "Stopping AI Appointment Agent..."

# Dashboard
if [[ -f "$PID_DIR/dashboard.pid" ]]; then
  kill "$(cat "$PID_DIR/dashboard.pid")" 2>/dev/null || true
  rm -f "$PID_DIR/dashboard.pid"
fi
if lsof -ti :3000 >/dev/null 2>&1; then
  kill $(lsof -ti :3000) 2>/dev/null || true
fi

# Telegram bridge
if [[ -f "$PID_DIR/telegram-bridge.pid" ]]; then
  kill "$(cat "$PID_DIR/telegram-bridge.pid")" 2>/dev/null || true
  rm -f "$PID_DIR/telegram-bridge.pid"
fi
pkill -f "telegram-bridge.mjs" 2>/dev/null || true
rm -f "$ROOT/.telegram-bridge.lock"

# n8n Docker
cd "$ROOT"
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  docker compose down >/dev/null 2>&1 || true
  echo "  ✓ n8n stopped"
fi

echo "  ✓ dashboard stopped"
echo "  ✓ telegram bridge stopped"
echo "Done."
