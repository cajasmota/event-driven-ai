#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT_DIR"
echo "[build] Compiling Quarkus services (prod) ..."
./gradlew \
  :services:feedback-ingest-service:quarkusBuild \
  :services:ai-triage-service:quarkusBuild \
  :services:offer-assign-service:quarkusBuild \
  :services:opportunity-service:quarkusBuild \
  :services:followup-task-service:quarkusBuild \
  :services:customer-data-service:quarkusBuild \
  :services:offer-data-service:quarkusBuild \
  :services:status-broadcaster-service:quarkusBuild \
  -x test
