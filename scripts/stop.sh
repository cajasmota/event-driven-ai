#!/usr/bin/env bash
set -euo pipefail

# Stop everything started by scripts/run.sh and build-steps
# - Kills backend services and frontend dev (via PID files in scripts/local-logs)
# - Stops infra containers (MongoDB, Redpanda, OTEL collector)

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT_DIR"

LOG_DIR="$ROOT_DIR/scripts/local-logs"

echo "[stop] Stopping app processes (if any) using PID files in $LOG_DIR"
if [ -d "$LOG_DIR" ]; then
  for pidf in "$LOG_DIR"/*.pid; do
    [ -e "$pidf" ] || continue
    name=$(basename "$pidf" .pid)
    if pid=$(cat "$pidf" 2>/dev/null); then
      if kill -0 "$pid" >/dev/null 2>&1; then
        echo "[stop] Killing $name (pid $pid)"
        kill "$pid" >/dev/null 2>&1 || true
        # Give a moment, then force if needed
        sleep 1
        if kill -0 "$pid" >/dev/null 2>&1; then
          echo "[stop] Forcing $name (pid $pid)"
          kill -9 "$pid" >/dev/null 2>&1 || true
        fi
      else
        echo "[stop] Process $name not running (pid $pid)"
      fi
    fi
    rm -f "$pidf" || true
  done
else
  echo "[stop] No log dir found; skipping pid-based stops"
fi

# Stop containers if running
stop_if_running() {
  local name="$1"
  if docker ps --format '{{.Names}}' | grep -q "^${name}$"; then
    echo "[stop] Stopping container ${name}"
    docker stop "$name" >/dev/null 2>&1 || true
  else
    echo "[stop] Container ${name} not running"
  fi
}

# These names match the ones created in build-steps
stop_if_running eda-mongo
stop_if_running eda-redpanda
stop_if_running eda-otel

echo "[stop] Done. You can tail leftover logs in $LOG_DIR if needed."
