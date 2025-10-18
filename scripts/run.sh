#!/usr/bin/env bash
set -euo pipefail

# Entry point to run numbered build steps in scripts/build-steps/
# Each step is a simple bash script: 0001.compile.sh, 0002.run-mongo.sh, ...
# Usage: scripts/run.sh [STEP_PREFIX ...]
# If STEP_PREFIX arguments are provided, only steps matching those prefixes run.

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT_DIR"

STEPS_DIR="$ROOT_DIR/scripts/build-steps"
if [ ! -d "$STEPS_DIR" ]; then
  echo "[run] ERROR: Steps directory not found: $STEPS_DIR" >&2
  exit 1
fi

# Select steps (compatible with macOS bash)
STEPS_LIST=$(find "$STEPS_DIR" -maxdepth 1 -type f -name "*.sh" -print | sort)

# Optional filtering by prefixes
if [ $# -gt 0 ]; then
  FILTERED_LIST=""
  for s in $STEPS_LIST; do
    base=$(basename "$s")
    for p in "$@"; do
      case "$base" in
        ("$p"*) FILTERED_LIST="$FILTERED_LIST
$s"; break;;
      esac
    done
  done
  # Trim leading newline
  STEPS_LIST=$(printf "%s" "$FILTERED_LIST" | sed '/^$/d')
fi

if [ -z "$STEPS_LIST" ]; then
  echo "[run] No steps to run."
  exit 0
fi

for step in $STEPS_LIST; do
  echo "[run] >> $(basename "$step")"
  bash "$step"
  echo "[run] << $(basename "$step")"
  echo
done

echo "[run] All steps completed."
