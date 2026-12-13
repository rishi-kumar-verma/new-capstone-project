# BrokerFlow Nexus

Enterprise Real Estate Brokerage Transaction Management Platform (**Zero-Java Polyglot Architecture**).

## Stack
- **Frontend & BFF:** React 19 + Vite + TypeScript + Tailwind CSS + Zustand (`apps/web-hydra`) served via Koa (`apps/web-server`)
- **API Gateway:** Node.js reverse-proxy façade (`platform/gateway`) with JWT authentication, RBAC (`platform/security/rbac.js`), experiment buckets, and correlation IDs
- **Microservices:**
  - `services/identity-node` (Node.js) — `identity_db`
  - `services/transaction-go` (Go 1.24) — `transaction_db`
  - `services/compliance-node` (Node.js) — `compliance_db`
  - `services/property-go` (Go 1.24) — `property_db`
  - `services/partner-python` (Python 3.12 FastAPI) — `partner_db`
  - `services/commission-node` (Node.js) — `commission_db`
  - `services/backoffice-go` (Go 1.24) — `backoffice_db`
- **Contracts & Platform:** Apache Thrift IDLs (`contracts/thrift/`), PostgreSQL 16, Redis 7, MinIO, Prometheus, Jaeger, Podman (`podman-compose.yml`), Kubernetes/Helm/Terraform (`deploy/`)

## Quick Start (Podman / Docker Compose)
```bash
cp .env.example .env
podman compose up -d --build
```
- Web UI (Koa + React): `http://localhost:4000`
- APIv3 Gateway: `http://localhost:8080/healthz`
- Jaeger Tracing UI: `http://localhost:16686`
- Prometheus: `http://localhost:9090`
- MinIO Console: `http://localhost:9001`

## Local Verification Commands
```bash
# Zero-Java & Thrift IDL contract check
node tests/contract/verify_contracts.mjs

# Node.js microservices + Gateway + Koa BFF tests
npm --prefix services/identity-node test
npm --prefix services/compliance-node test
npm --prefix services/commission-node test
npm --prefix platform/gateway test
npm --prefix apps/web-server test

# React Hydra UI tests + production build
npm --prefix apps/web-hydra test
npm --prefix apps/web-hydra run build

# Python FastAPI partner service tests
cd services/partner-python && pytest -v
```
