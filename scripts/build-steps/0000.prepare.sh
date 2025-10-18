#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
LOG_DIR="$ROOT_DIR/scripts/local-logs"
mkdir -p "$LOG_DIR"
echo "[build] Prepared logs dir: $LOG_DIR"
