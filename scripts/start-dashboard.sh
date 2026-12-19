#!/usr/bin/env bash
# Start live dashboard server
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/dashboard"

PORT="${PORT:-3000}"

# Free the port if a stale node server is holding it
if lsof -ti ":$PORT" >/dev/null 2>&1; then
  echo "Port $PORT is busy — stopping old process..."
  kill $(lsof -ti ":$PORT") 2>/dev/null || true
  sleep 1
fi

export PORT
export N8N_APPOINTMENTS_URL="${N8N_APPOINTMENTS_URL:-http://localhost:5678/webhook/appointments}"

# Load Telegram + Supabase secrets for cancel API
if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

echo "Starting dashboard on http://localhost:${PORT}"
exec node server.mjs
