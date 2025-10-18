#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
LOG_DIR="$ROOT_DIR/scripts/local-logs"
cd "$ROOT_DIR"

echo "[verify] Containers:"
for name in eda-mongo eda-redpanda eda-otel; do
  if docker ps --format '{{.Names}}' | grep -q "^${name}$"; then
    echo "  - ${name}: running"
  elif docker ps -a --format '{{.Names}}' | grep -q "^${name}$"; then
    echo "  - ${name}: stopped"
  else
    echo "  - ${name}: not found"
  fi
done

echo "[verify] App processes (from PID files):"
if [ -d "$LOG_DIR" ]; then
  found=0
  for pidf in "$LOG_DIR"/*.pid; do
    [ -e "$pidf" ] || continue
    found=1
    name=$(basename "$pidf" .pid)
    pid=$(cat "$pidf" 2>/dev/null || echo "-")
    if [ -n "$pid" ] && kill -0 "$pid" >/dev/null 2>&1; then
      echo "  - ${name}: pid ${pid} (running)"
    else
      echo "  - ${name}: pid ${pid} (not running)"
    fi
  done
  [ $found -eq 0 ] && echo "  - no pid files yet"
else
  echo "  - logs dir not found: $LOG_DIR"
fi

echo "[verify] URLs:"
PORT_FEEDBACK=${PORT_FEEDBACK:-8081}
PORT_AI_TRIAGE=${PORT_AI_TRIAGE:-8082}
PORT_OFFER_ASSIGN=${PORT_OFFER_ASSIGN:-8083}
PORT_OPPORTUNITY=${PORT_OPPORTUNITY:-8084}
PORT_FOLLOWUP=${PORT_FOLLOWUP:-8085}
PORT_CUSTOMER=${PORT_CUSTOMER:-8086}
PORT_OFFER=${PORT_OFFER:-8087}
PORT_STATUS=${PORT_STATUS:-8088}
cat <<URLS
  - feedback-ingest-service:  http://localhost:${PORT_FEEDBACK}
  - ai-triage-service:        http://localhost:${PORT_AI_TRIAGE}
  - offer-assign-service:     http://localhost:${PORT_OFFER_ASSIGN}
  - opportunity-service:      http://localhost:${PORT_OPPORTUNITY}
  - followup-task-service:    http://localhost:${PORT_FOLLOWUP}
  - customer-data-service:    http://localhost:${PORT_CUSTOMER}
  - offer-data-service:       http://localhost:${PORT_OFFER}
  - status-broadcaster WS:    ws://localhost:${PORT_STATUS}/ws/trace
  - frontend (dev):           http://localhost:3000
URLS

echo "[verify] Done."
