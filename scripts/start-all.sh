#!/usr/bin/env bash
# Start everything: n8n + dashboard + Telegram bridge
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

LOG_DIR="$ROOT/.run-logs"
PID_DIR="$ROOT/.run-pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

echo "════════════════════════════════════════"
echo "  AI Appointment Agent — starting all"
echo "════════════════════════════════════════"
echo ""

# ---- 1) n8n (Docker, background) ----
echo "→ n8n..."
bash "$ROOT/scripts/start-n8n.sh" >"$LOG_DIR/n8n.log" 2>&1 || {
  echo "  Failed to start n8n. Is Docker running?"
  echo "  See $LOG_DIR/n8n.log"
  exit 1
}

# Wait until n8n responds
for i in $(seq 1 30); do
  if curl -sf --max-time 2 "http://localhost:5678/healthz" >/dev/null 2>&1 \
    || curl -sf --max-time 2 "http://localhost:5678/" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
if curl -sf --max-time 2 "http://localhost:5678/healthz" >/dev/null 2>&1 \
  || curl -sf --max-time 2 "http://localhost:5678/" >/dev/null 2>&1; then
  echo "  ✓ n8n        http://localhost:5678"
else
  echo "  ⚠ n8n started but not ready yet — check $LOG_DIR/n8n.log"
fi

# ---- 2) Dashboard (background) ----
echo "→ dashboard..."
PORT="${PORT:-3000}"
if lsof -ti ":$PORT" >/dev/null 2>&1; then
  kill $(lsof -ti ":$PORT") 2>/dev/null || true
  sleep 1
fi
nohup bash "$ROOT/scripts/start-dashboard.sh" >"$LOG_DIR/dashboard.log" 2>&1 &
echo $! >"$PID_DIR/dashboard.pid"
sleep 1
if kill -0 "$(cat "$PID_DIR/dashboard.pid")" 2>/dev/null; then
  echo "  ✓ dashboard  http://localhost:${PORT}"
else
  echo "  ✗ dashboard failed — see $LOG_DIR/dashboard.log"
fi

# ---- 3) Telegram bridge (background) ----
echo "→ telegram bridge..."
pkill -f "telegram-bridge.mjs" 2>/dev/null || true
rm -f "$ROOT/.telegram-bridge.lock"
sleep 1
nohup node "$ROOT/scripts/telegram-bridge.mjs" >"$LOG_DIR/telegram-bridge.log" 2>&1 &
echo $! >"$PID_DIR/telegram-bridge.pid"
sleep 2
if kill -0 "$(cat "$PID_DIR/telegram-bridge.pid")" 2>/dev/null; then
  echo "  ✓ telegram   bridge polling (pid $(cat "$PID_DIR/telegram-bridge.pid"))"
else
  echo "  ✗ telegram bridge failed — see $LOG_DIR/telegram-bridge.log"
fi

echo ""
echo "════════════════════════════════════════"
echo "  All services started"
echo "════════════════════════════════════════"
echo ""
echo "  Dashboard  http://localhost:${PORT:-3000}"
echo "  n8n        http://localhost:5678"
echo "  Bot        message your Telegram bot"
echo ""
echo "  Logs:  $LOG_DIR/"
echo "  Stop:  ./scripts/stop-all.sh"
echo ""
