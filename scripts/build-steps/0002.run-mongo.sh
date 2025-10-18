#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT_DIR"
echo "[build] Starting MongoDB container..."
docker ps --format '{{.Names}}' | grep -q '^eda-mongo$' || docker run -d --name eda-mongo -p 27017:27017 mongo:7 >/dev/null
