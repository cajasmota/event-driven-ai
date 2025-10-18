#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT_DIR"
echo "[build] Starting OpenTelemetry Collector..."
docker ps --format '{{.Names}}' | grep -q '^eda-otel$' || docker run -d --name eda-otel -p 4317:4317 -v "$ROOT_DIR/scripts/otel-collector.yaml:/etc/otel-collector.yaml:ro" otel/opentelemetry-collector-contrib:latest --config /etc/otel-collector.yaml >/dev/null
