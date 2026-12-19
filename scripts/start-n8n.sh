#!/usr/bin/env bash
# Start n8n reliably on this Mac
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
N8N_BIN="${HOME}/.local/n8n-app/node_modules/.bin/n8n"

# Prefer Docker when daemon is available (most reliable)
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  echo "Starting n8n with Docker..."
  cd "$ROOT"
  docker compose up -d
  echo ""
  echo "n8n: http://localhost:5678"
  echo "Logs: docker compose logs -f n8n"
  exit 0
fi

echo "Docker not running — using local n8n install..."

if [[ ! -x "$N8N_BIN" ]]; then
  echo "Installing n8n to ~/.local/n8n-app (avoids path-with-spaces issues)..."
  mkdir -p "${HOME}/.local/n8n-app"
  cd "${HOME}/.local/n8n-app"
  npm init -y >/dev/null 2>&1 || true
  npm install n8n@latest --no-fund --no-audit
fi

export N8N_PORT="${N8N_PORT:-5678}"
export N8N_HOST="${N8N_HOST:-localhost}"
export N8N_PROTOCOL="${N8N_PROTOCOL:-http}"
export WEBHOOK_URL="${WEBHOOK_URL:-http://localhost:5678/}"
export GENERIC_TIMEZONE="${GENERIC_TIMEZONE:-Asia/Kolkata}"
export TZ="${TZ:-Asia/Kolkata}"
export N8N_BLOCK_ENV_ACCESS_IN_NODE="${N8N_BLOCK_ENV_ACCESS_IN_NODE:-false}"

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

echo "Starting n8n on http://localhost:${N8N_PORT}"
echo "Keep this terminal open."
exec "$N8N_BIN" start
