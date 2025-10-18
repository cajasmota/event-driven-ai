# Event-Driven AI — Monorepo

This repository contains a full local stack for an event-driven AI demo:

- Backend services (Quarkus, Java 21) under `services/`
- Frontend (Next.js) under `frontend/`
- Local infra: MongoDB, Redpanda (Kafka), OTEL Collector
- Convenience scripts in `scripts/`

---

## Prerequisites

Install the following tools before running locally.

- **Java 21 (JDK 21)**
  - macOS: `brew install openjdk@21` and add to PATH
  - Linux: use SDKMAN `sdk install java 21.*` or vendor packages
  - Windows: install Temurin JDK 21 and ensure `java -version` shows 21

- **Node.js + npm**
  - Recommended LTS (e.g., Node 18/20)
  - macOS: `brew install node`
  - Linux/Windows: download from https://nodejs.org or use nvm

- **Docker** (for MongoDB, Redpanda, OTEL Collector)
  - Install Docker Desktop (macOS/Windows) or Docker Engine (Linux)
  - Verify with `docker info`

- **Gradle Wrapper** (bundled)
  - Use the provided `./gradlew` — no global Gradle install needed


- **OpenAI API Key** (for `ai-triage-service` LLM features). Create a `.env` at project root (see Run section).

---

## Run

### 1) Project root `.env`
Create a `.env` file at the project root to pass secrets (optional but recommended for LLM):

```env
# Root-level .env
OPENAI_API_KEY=sk-...
```

The scripts will load `OPENAI_API_KEY` and export it for backend services.

### 2) Start the whole stack
Use the modular run pipeline. It compiles services (prod), starts infra, runs services, and starts the frontend (dev).

```bash
# Ensure scripts are executable (first time only)
chmod +x scripts/run.sh scripts/stop.sh scripts/build-steps/*.sh gradlew

# Start everything
scripts/run.sh
```

What happens:
- Compiles all Quarkus services for prod (`0001.compile.sh`)
- Starts MongoDB (`0002.run-mongo.sh`)
- Starts Redpanda (Kafka) (`0003.run-redpanda.sh`)
- Starts OTEL Collector (`0004.run-otel-collector.sh`)
- Exports common env (Mongo, Kafka, OTEL, OpenAI) (`0005.env-common.sh`)
- Runs all services in prod mode on ports 8081–8088 (`0006.run-services.sh`)
- Starts the frontend dev server at http://localhost:3000 (`0007.frontend-dev.sh`)

You can also run specific step prefixes:

```bash
# Example: compile + infra only
scripts/run.sh 0001 0002 0003 0004
```

### 3) Stop everything

```bash
scripts/stop.sh
```

This kills backend/ frontend processes (from `scripts/local-logs/*.pid`) and stops infra containers.

## Modules (services/)

Backend services are under `services/`. Each is a standalone Quarkus app.

- **`feedback-ingest-service/`**
  - Ingests feedback submissions (HTTP API) and publishes events to Kafka.

- **`ai-triage-service/`**
  - Applies LLM/tooling to triage feedback and generate follow-up actions.
  - Uses OpenTelemetry (spans) and optionally OpenAI via `OPENAI_API_KEY`.

- **`offer-assign-service/`**
  - Assigns relevant offers to customers based on triaged feedback/events.

- **`opportunity-service/`**
  - Tracks opportunities derived from events and offer assignments.

- **`followup-task-service/`**
  - Manages follow-up tasks and emits status changes.

- **`customer-data-service/`**
  - Customer CRUD and lookups (Mongo-backed) exposed via HTTP API.

- **`offer-data-service/`**
  - Offer CRUD and lookups (Mongo-backed) exposed via HTTP API.

- **`status-broadcaster-service/`**
  - Streams status/trace updates over WebSocket for the frontend UI.

Shared models live in `common-models/`. The frontend UI lives in `frontend/` and connects to local services (ports configured by scripts).

---

## Ports & Endpoints (local)

Default ports set by `0006.run-services.sh`:

- feedback-ingest-service: http://localhost:8081
- ai-triage-service: http://localhost:8082
- offer-assign-service: http://localhost:8083
- opportunity-service: http://localhost:8084
- followup-task-service: http://localhost:8085
- customer-data-service: http://localhost:8086
- offer-data-service: http://localhost:8087
- status-broadcaster-service: ws://localhost:8088/ws/trace

The frontend dev server runs at http://localhost:3000 and reads API bases from `frontend/.env.local` (auto-written by `0007.frontend-dev.sh`).

---

## Notes

- Builds are optimized for speed during development; tests are skipped in compile step.
- OpenTelemetry exporter points to local collector at `http://localhost:4317`.
- MongoDB and Kafka run via Docker containers started by the scripts.
- If you change ports, update `scripts/build-steps/0006.run-services.sh` and rerun `0007.frontend-dev.sh` (or `scripts/run.sh`) to rewrite `frontend/.env.local`.
