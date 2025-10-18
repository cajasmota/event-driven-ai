#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
LOG_DIR="$ROOT_DIR/scripts/local-logs"
mkdir -p "$LOG_DIR"

# Load common env
source "$ROOT_DIR/scripts/build-steps/0005.env-common.sh"

# Permissive CORS for local dev frontend
export QUARKUS_HTTP_CORS=${QUARKUS_HTTP_CORS:-true}
export QUARKUS_HTTP_CORS_ORIGINS=${QUARKUS_HTTP_CORS_ORIGINS:-*}
export QUARKUS_HTTP_CORS_METHODS=${QUARKUS_HTTP_CORS_METHODS:-"GET,POST,PUT,DELETE,OPTIONS,PATCH"}
export QUARKUS_HTTP_CORS_HEADERS=${QUARKUS_HTTP_CORS_HEADERS:-*}
export QUARKUS_HTTP_CORS_ACCESS_CONTROL_ALLOW_CREDENTIALS=${QUARKUS_HTTP_CORS_ACCESS_CONTROL_ALLOW_CREDENTIALS:-true}

# Assign ports for services (prod mode)
PORT_FEEDBACK=${PORT_FEEDBACK:-8081}
PORT_AI_TRIAGE=${PORT_AI_TRIAGE:-8082}
PORT_OFFER_ASSIGN=${PORT_OFFER_ASSIGN:-8083}
PORT_OPPORTUNITY=${PORT_OPPORTUNITY:-8084}
PORT_FOLLOWUP=${PORT_FOLLOWUP:-8085}
PORT_CUSTOMER=${PORT_CUSTOMER:-8086}
PORT_OFFER=${PORT_OFFER:-8087}
PORT_STATUS=${PORT_STATUS:-8088}

run_service() {
  local svc_dir="$1"; local port="$2"
  local name=$(basename "$svc_dir")
  local app_dir="$svc_dir/build/quarkus-app"
  local jar="$app_dir/quarkus-run.jar"
  if [ ! -f "$jar" ]; then
    echo "[run] ERROR: $jar not found. Did you run compile step?" >&2
    exit 1
  fi
  echo "[run] Starting $name on port $port"
  (
    cd "$svc_dir"
    QUARKUS_HTTP_PORT="$port" \
    JAVA_TOOL_OPTIONS="${JAVA_TOOL_OPTIONS:- -XX:MaxRAMPercentage=60.0}" \
    nohup java -jar "$jar" >"$LOG_DIR/${name}.log" 2>&1 & echo $! >"$LOG_DIR/${name}.pid"
  )
}

run_service "$ROOT_DIR/services/feedback-ingest-service" "$PORT_FEEDBACK"
run_service "$ROOT_DIR/services/ai-triage-service" "$PORT_AI_TRIAGE"
run_service "$ROOT_DIR/services/offer-assign-service" "$PORT_OFFER_ASSIGN"
run_service "$ROOT_DIR/services/opportunity-service" "$PORT_OPPORTUNITY"
run_service "$ROOT_DIR/services/followup-task-service" "$PORT_FOLLOWUP"
run_service "$ROOT_DIR/services/customer-data-service" "$PORT_CUSTOMER"
run_service "$ROOT_DIR/services/offer-data-service" "$PORT_OFFER"
run_service "$ROOT_DIR/services/status-broadcaster-service" "$PORT_STATUS"

echo "[run] Services started. Logs: $LOG_DIR/*.log"
