#!/usr/bin/env bash
# Import + publish appointment workflow into Docker n8n
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! docker compose ps --status running 2>/dev/null | grep -q n8n; then
  echo "Starting n8n..."
  ./scripts/start-n8n.sh
  sleep 4
fi

echo "Copying workflow into container..."
docker compose cp n8n/appointment-workflow.json n8n:/tmp/appointment-workflow.json

echo "Importing (overwrites same workflow id if present)..."
docker compose exec -T n8n n8n import:workflow --input=/tmp/appointment-workflow.json

WF_ID="$(docker compose exec -T n8n n8n list:workflow 2>/dev/null | awk -F'|' 'NR==1{print $1}' | tr -d '[:space:]')"
echo "Workflow id: ${WF_ID}"

if [[ -n "${WF_ID}" ]]; then
  echo "Publishing..."
  docker compose exec -T n8n n8n publish:workflow --id="${WF_ID}" || true
  echo "Restarting n8n so Active takes effect..."
  docker compose restart n8n
  sleep 4
fi

echo ""
echo "Open http://localhost:5678 — confirm workflow is Active."
echo "Then run: ./scripts/start-telegram-bridge.sh"
echo "(Required on localhost — Telegram cannot reach your Mac directly.)"
