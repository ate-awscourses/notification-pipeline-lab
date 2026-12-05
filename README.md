# Notification Pipeline Lab (Raspberry Pi 5 + AWS + Terraform + Docker)

An end-to-end event-driven Email & SMS notification pipeline built and operated entirely on a **Raspberry Pi 5 (8GB RAM, ARM64)**—designed to practice **building, purposely breaking, troubleshooting, and resolving** real-world cloud infrastructure issues.

## Architecture Workflow

```mermaid
flowchart LR
    A[📱 React Native Expo App] -->|GraphQL POST / GET| B[🐳 FastAPI + GraphQL<br/>Docker on Pi 5]
    B -->|Enqueue Job| C[(📬 Amazon SQS)]
    B -->|Read History| D[(🗄️ DynamoDB)]
    C -->|Poll| E[⚙️ Python Worker<br/>Docker on Pi 5]
    E -->|3x Fails| F[(🚨 SQS DLQ)]
    E -->|Email| G[📧 AWS SES]
    E -->|SMS| H[💬 AWS SNS]
    E -->|Update Status| D
    E -->|Logs & Metrics| I[📊 CloudWatch]
    F -->|Alarm| I
    I -->|Datasource| J[📈 Grafana OSS<br/>Docker on Pi 5]
```

## Tech Stack

- **Hardware / Host:** Raspberry Pi 5 (8GB RAM, Raspberry Pi OS 64-bit ARM64)
- **Infrastructure as Code:** Terraform (`src/infra/`)
- **AWS Services:** SQS (Main + Dead Letter Queue), SNS (SMS), SES (Email), DynamoDB, CloudWatch Logs & Alarms, IAM
- **Backend & Containers:** Python, FastAPI, Strawberry GraphQL, Docker & Docker Compose (`src/backend/`, `src/docker-compose.yml`)
- **Mobile Client:** React Native with Expo Go (`src/mobile/`)
- **Observability:** Self-hosted Grafana OSS connected to AWS CloudWatch (`src/monitoring/`)
- **API Testing:** GraphQL Playground & Postman Collection (`src/tests/`)

## Repository Structure

- `src/infra/` — Terraform configuration for all AWS resources & least-privilege IAM
- `src/backend/` — FastAPI + GraphQL API, Python SQS worker, and Dockerfile
- `src/mobile/` — React Native (Expo) mobile app
- `src/monitoring/` — Auto-provisioned Grafana CloudWatch datasource & 3-panel dashboard
- `src/tests/` — Postman collection (`GET /health`, GraphQL mutations & queries)
- `docs/screenshots/` — Healthy baseline & failure-mode screenshots
- `docs/incident-reports/` — Postmortem RCAs for each break-fix scenario

## Break-Fix Chaos Lab (Incident Reports)

1. [Worker Container Down — SQS Queue Backlog](docs/incident-reports/01-worker-down.md)
2. [Poison Pill Message — SQS Dead Letter Queue Redrive](docs/incident-reports/02-dlq-poison-pill.md)
3. [Broken IAM Policy — `ses:SendEmail` AccessDenied](docs/incident-reports/03-iam-access-denied.md)
4. [FastAPI Backend Unreachable — Mobile Health Offline](docs/incident-reports/04-api-offline.md)
5. [AWS SES Sandbox Rejection — Unverified Identity](docs/incident-reports/05-ses-sandbox-unverified.md)
