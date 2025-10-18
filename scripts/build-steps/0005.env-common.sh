#!/usr/bin/env bash
# Common environment for services
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
LOG_DIR="$ROOT_DIR/scripts/local-logs"
mkdir -p "$LOG_DIR"

# Infra endpoints
export QUARKUS_MONGODB_CONNECTION_STRING=${QUARKUS_MONGODB_CONNECTION_STRING:-mongodb://localhost:27017}
export MP_MESSAGING_CONNECTOR_SMALLRYE_KAFKA_BOOTSTRAP_SERVERS=${MP_MESSAGING_CONNECTOR_SMALLRYE_KAFKA_BOOTSTRAP_SERVERS:-localhost:9092}

# OpenTelemetry (optional but recommended)
export QUARKUS_OTEL_ENABLED=${QUARKUS_OTEL_ENABLED:-true}
export QUARKUS_OTEL_EXPORTER_OTLP_ENDPOINT=${QUARKUS_OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4317}
export QUARKUS_OTEL_TRACES_SAMPLER=${QUARKUS_OTEL_TRACES_SAMPLER:-always_on}

# Load OPENAI_API_KEY from project .env for ai-triage-service if present
if [ -f "$ROOT_DIR/.env" ]; then
  OPENAI_API_KEY_VALUE=$(grep -E '^OPENAI_API_KEY=' "$ROOT_DIR/.env" | sed -e 's/^OPENAI_API_KEY=//') || true
  if [ -n "${OPENAI_API_KEY_VALUE:-}" ]; then
    export OPENAI_API_KEY="$OPENAI_API_KEY_VALUE"
    echo "[env] OPENAI_API_KEY loaded from .env"
  fi
fi
