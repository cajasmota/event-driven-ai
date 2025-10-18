#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
LOG_DIR="$ROOT_DIR/scripts/local-logs"
mkdir -p "$LOG_DIR"

# Write frontend/.env.local based on service ports
PORT_FEEDBACK=${PORT_FEEDBACK:-8081}
PORT_AI_TRIAGE=${PORT_AI_TRIAGE:-8082}
PORT_OFFER_ASSIGN=${PORT_OFFER_ASSIGN:-8083}
PORT_OPPORTUNITY=${PORT_OPPORTUNITY:-8084}
PORT_FOLLOWUP=${PORT_FOLLOWUP:-8085}
PORT_CUSTOMER=${PORT_CUSTOMER:-8086}
PORT_OFFER=${PORT_OFFER:-8087}
PORT_STATUS=${PORT_STATUS:-8088}

cat > "$ROOT_DIR/frontend/.env.local" <<ENV
CUSTOMERS_API_BASE=http://localhost:${PORT_CUSTOMER}/api/customers
OFFERS_API_BASE=http://localhost:${PORT_OFFER}/api/offers
FEEDBACK_API_BASE=http://localhost:${PORT_FEEDBACK}/api/feedback
ASSIGNED_OFFERS_API_BASE=http://localhost:${PORT_OFFER_ASSIGN}/api/assigned-offers
FOLLOWUPS_API_BASE=http://localhost:${PORT_FOLLOWUP}/api/followups
OPPORTUNITIES_API_BASE=http://localhost:${PORT_OPPORTUNITY}/api/opportunities
NEXT_PUBLIC_WS_URL=ws://localhost:${PORT_STATUS}/ws/trace
NEXT_PUBLIC_CUSTOMERS_API_BASE=http://localhost:${PORT_CUSTOMER}/api/customers
NEXT_PUBLIC_OFFERS_API_BASE=http://localhost:${PORT_OFFER}/api/offers
NEXT_PUBLIC_FEEDBACK_API_BASE=http://localhost:${PORT_FEEDBACK}/api/feedback
NEXT_PUBLIC_ASSIGNED_OFFERS_API_BASE=http://localhost:${PORT_OFFER_ASSIGN}/api/assigned-offers
NEXT_PUBLIC_FOLLOWUPS_API_BASE=http://localhost:${PORT_FOLLOWUP}/api/followups
NEXT_PUBLIC_OPPORTUNITIES_API_BASE=http://localhost:${PORT_OPPORTUNITY}/api/opportunities
NEXT_PUBLIC_WS_OTEL_URL=ws://localhost:${PORT_STATUS}/ws/otel
ENV

echo "[run] Starting frontend (dev) on http://localhost:3000"
(
  cd "$ROOT_DIR/frontend"
  npm install >/dev/null 2>&1 || true
  nohup npm run dev >"$LOG_DIR/frontend.log" 2>&1 & echo $! >"$LOG_DIR/frontend.pid"
)
