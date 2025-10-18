#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT_DIR"
echo "[build] Starting Redpanda (Kafka) container..."
docker ps --format '{{.Names}}' | grep -q '^eda-redpanda$' || docker run -d --name eda-redpanda -p 9092:9092 -p 19092:19092 -p 9644:9644 redpandadata/redpanda:latest redpanda start --overprovisioned --smp 1 --memory 256M --reserve-memory 0M --node-id 0 --check=false --kafka-addr PLAINTEXT://0.0.0.0:9092,OUTSIDE://0.0.0.0:19092 --advertise-kafka-addr PLAINTEXT://127.0.0.1:9092,OUTSIDE://host.docker.internal:19092 --rpc-addr 0.0.0.0:33145 --advertise-rpc-addr 127.0.0.1:33145 >/dev/null
