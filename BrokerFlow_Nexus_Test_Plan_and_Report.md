# BrokerFlow Nexus — Test Plan & Execution Report

> **Capstone Project | Confidential - Internal Learning**  
> **Execution Date:** 2026-12-13  
> **Target Environment:** Local Multi-Service Stack (`http://127.0.0.1:4000` Koa BFF → `http://127.0.0.1:8088` APIv3 Gateway → 7 Bounded Services)  
> **Overall Local Automated Verification Result:** **PASSED (35/35 Executed Automated Checks + Vite Production Build)**

---

## 1. Test Scope & Strategy

BrokerFlow Nexus follows a multi-layer testing pyramid covering:
1. **Static & Contract Gates:** Zero-Java repository scan, Apache Thrift IDL structural validation (`8` `.thrift` contracts), and Thrift-to-Go/Python/TypeScript codegen drift check (`--check`).
2. **Unit Tests:** Isolated domain, security, calculation, and HTTP handler verification across Node.js (`node --test`), Python FastAPI (`pytest`), React (`vitest`), and Go (`go test`).
3. **End-to-End Integration Flow (19 Steps):** Live multi-role execution across all 7 microservices via Koa BFF and APIv3 Gateway, including negative RBAC (`401`/`403`), maker-checker (`409`), closing gate (`409`), compliance gate (`409`), chaos failure (`503`), and idempotent callback replay (`idempotentReplay: true`).
4. **UI Production Build:** TypeScript strict compilation (`tsc -b`) and Vite production bundle (`vite build`).

### Environment Scope Notes
- **Executed Locally:** Contract gates, Thrift codegen drift checks, all Node.js unit suites (`identity-node`, `compliance-node`, `commission-node`, `api-gateway`, `web-server`), Python FastAPI `pytest` (`partner-python`), React `vitest` + `tsc -b && vite build` (`web-hydra`), and the live 19-step API integration suite (`complete_e2e_flow.mjs`).
- **Not Executed Locally (Configured for CI / Container Runtime):**
  - Native Go `go test ./...` (`transaction-go`, `property-go`, `backoffice-go`) because `go` is not installed on this Windows host; during the live 19-step E2E test, API-compatible local adapters (`scripts/local-go-adapters.mjs`) served ports `5002`, `5004`, and `5007`.
  - Podman/Docker container builds (`podman compose up`) because `podman` is not installed and the Docker Desktop daemon is stopped.
  - Headless Cypress browser E2E (`tests/cypress/e2e/critical_flow.cy.js`) was not run in Chrome because Chrome remote debugging was unavailable.

---

## 2. Golden Path Test Execution Summary

Executed via `scripts/golden-path.ps1`:

| Suite / Gate | Command | Tests | Result | Observed Duration |
| :--- | :--- | :---: | :---: | :---: |
| **Zero-Java & Thrift IDL Gate** | `node tests/contract/verify_contracts.mjs` | 8 IDLs, 0 Java files | **PASSED** | < 1s |
| **Thrift Codegen Drift Check** | `node scripts/codegen.mjs --check` | 8 IDLs (Go/Py/TS) | **PASSED** | < 1s |
| **Identity Service (`identity-node`)** | `npm --prefix services/identity-node test` | 3 / 3 | **PASSED** | 532ms |
| **Compliance Service (`compliance-node`)** | `npm --prefix services/compliance-node test` | 3 / 3 | **PASSED** | 194ms |
| **Commission Service (`commission-node`)** | `npm --prefix services/commission-node test` | 2 / 2 | **PASSED** | 255ms |
| **APIv3 Gateway (`platform/gateway`)** | `npm --prefix platform/gateway test` | 1 / 1 | **PASSED** | 203ms |
| **Koa BFF (`apps/web-server`)** | `npm --prefix apps/web-server test` | 1 / 1 | **PASSED** | 291ms |
| **Partner Service (`partner-python`)** | `.venv\Scripts\python.exe -m pytest -v` | 2 / 2 | **PASSED** | 540ms |
| **React Hydra UI (`apps/web-hydra`)** | `npm --prefix apps/web-hydra test` | 4 / 4 | **PASSED** | 785ms |
| **React TypeScript + Vite Build** | `npm --prefix apps/web-hydra run build` | `tsc -b && vite build` | **PASSED** | 9.77s |
| **Complete 19-Step E2E Flow** | `node tests/integration/complete_e2e_flow.mjs` | 19 / 19 | **PASSED** | ~640ms total |

---

## 3. Unit Test Case Catalogue

### 3.1 `identity-node` (`services/identity-node/tests/identity.test.js`)
1. **JWT sign and verify roundtrip:** Signs HS256 JWT and verifies claims (`sub`, `role`). — **PASSED** (`1.47ms`)
2. **Identity login succeeds for demo coordinator:** `POST /auth/login` with `tc@brokerflow.dev` returns `200`, `accessToken`, and `roleName: Transaction Coordinator`. — **PASSED** (`98.96ms`)
3. **Identity register creates new user with hashed password:** `POST /auth/register` creates user (`201`) with `scrypt` hash and authenticates via subsequent `POST /auth/login` (`200`). — **PASSED** (`131.14ms`)

### 3.2 `compliance-node` (`services/compliance-node/tests/compliance.test.js`)
1. **SHA-256 checksum is deterministic:** Verifies 64-char hex digest stability. — **PASSED** (`1.37ms`)
2. **Compliance approval blocks unsigned documents or incomplete required checklist:** Verifies `canApproveCompliance` returns `ok: false` when incomplete and `ok: true` when complete/signed. — **PASSED** (`0.36ms`)
3. **Document upload increments version and writes audit event:** `POST /documents` (`201`, `version: 1`) followed by `POST /documents/:id/esign` (`200`, `esignStatus: SIGNED`). — **PASSED** (`36.07ms`)

### 3.3 `commission-node` (`services/commission-node/tests/commission.test.js`)
1. **Integer-cent split respects cap remaining and deductions:** Gross `$72,750` at 80/20 split with `$10,000` cap remaining and `$250` deduction yields Brokerage `$10,000` and Agent `$62,500`. — **PASSED** (`0.93ms`)
2. **Maker-checker prevents self-approval of payout:** Self-approval returns `409`; distinct approver returns `200` (`APPROVED`). — **PASSED** (`37.82ms`)

### 3.4 `platform/gateway` (`platform/gateway/tests/gateway.test.js`)
1. **API Gateway enforces JWT and RBAC permissions:** Unauthenticated returns `401`; `Agent` calling `POST /api/v3/payouts/p1/approve` returns `403`; `Finance User` returns `200`. — **PASSED** (`31.71ms`)

### 3.5 `apps/web-server` (`apps/web-server/tests/server.test.js`)
1. **Koa BFF healthz and APIv3 proxy:** `GET /healthz` returns `200` and `/api/v3/transactions` proxies cleanly to upstream gateway URL. — **PASSED** (`49.47ms`)

### 3.6 `partner-python` (`services/partner-python/tests/test_partner.py`)
1. **`test_assign_and_idempotent_callback`:** Assigns Title task (`201`), executes callback with `Idempotency-Key` (`idempotentReplay: false`), and replays same key (`idempotentReplay: true`). — **PASSED**
2. **`test_chaos_failure_simulation`:** Sets `failure_rate = 1.0` and verifies simulated `503` transient callback failure. — **PASSED**

### 3.7 `apps/web-hydra` (`apps/web-hydra/tests/`)
1. **`commission.test.ts` (2 tests):** Verifies integer-cent gross-to-net calculation with cap, deductions, and team splits. — **PASSED**
2. **`rbac.test.ts` (2 tests):** Verifies `Agent`, `Finance User`, and `Compliance Broker` workspace tab and action isolation. — **PASSED**

---

## 4. Complete 19-Step End-to-End Flow Results

Executed against live `http://127.0.0.1:4000` via [complete_e2e_flow.mjs](file:///c:/Users/rishi/Documents/claude/new-capstone-project/tests/integration/complete_e2e_flow.mjs) (output saved in [e2e_report.json](file:///c:/Users/rishi/Documents/claude/new-capstone-project/tests/integration/e2e_report.json)):

| Step | Flow Action & Persona | Duration | Observed Outcome |
| :---: | :--- | :---: | :--- |
| **00** | Unauthenticated Access Gate | — | `GET /api/v3/transactions` without token returned `401` |
| **01** | Onboard Agent (`Office Manager`) | 29ms | `POST /api/v3/agents` → `201` (`agentId=f8a52247-...`) |
| **02** | Register & Verify License (`Office Manager`) | 26ms | `POST /api/v3/licenses` → `201` (`CA-DRE-021438`, `ACTIVE`) |
| **03** | Register Property (`Agent`) | 23ms | `POST /api/v3/properties` → `201` (`MLS-350157`, `101 Lombard Street`) |
| **04** | Publish Listing (`Agent`) | 14ms | `POST /api/v3/listings` → `201` (`ACTIVE`) |
| **05** | Receive Buyer Offer (`Agent`) | 42ms | `POST /api/v3/offers` → `201` (`$2,450,000`) |
| **06** | Accept Offer (`Agent`) | 10ms | `POST /api/v3/offers/:id/accept` → `200` (`ACCEPTED`) |
| **07** | Create Transaction (`Transaction Coordinator`) | 17ms | `POST /api/v3/transactions` → `201` (`TX-2026-0003`, 3 milestones) |
| **08** | Complete Milestones & Close Gate (`TC`) | 48ms | Premature close blocked (`409`), then 3/3 milestones `COMPLETED` |
| **09** | Assign Partner, Chaos `503` & Idempotent Callback (`TC`) | 221ms | Chaos `failureRate=1.0` → `503`; recovery callback `idempotentReplay=false`, duplicate `idempotentReplay=true` |
| **10** | Upload Versioned Documents (`TC`) | 36ms | Uploaded `v1` & `v2` with SHA-256 checksums (`201`) |
| **11** | Generate & Complete Compliance Checklist (`Broker`) | 58ms | Premature approval blocked (`409`), then 4/4 checklist items verified |
| **12** | Complete E-Sign Workflow (`Agent`) | 17ms | `POST /api/v3/documents/:id/esign` → `2/2` documents `SIGNED` |
| **13** | Perform Broker Compliance Review (`Compliance Broker`) | 12ms | Non-broker TC blocked (`403`); Broker review `APPROVED` (`201`) |
| **14** | Close Transaction (`Transaction Coordinator`) | 7ms | `POST /api/v3/transactions/:id/close` → `200` (`TX-2026-0003`, `CLOSED`) |
| **15** | Calculate Deterministic Commission (`Finance User`) | 19ms | Gross `$61,250` → Brokerage `$12,250`, Deduction `$250`, Net Agent `$48,750` |
| **16** | Maker-Checker Payout Workflow (`Finance User`) | 25ms | Self-approval blocked (`409`); TC blocked (`403`); Finance User approved (`200`, `PAY-47CAE9FE`) |
| **17** | Verify Payout Ledger (`Finance User`) | 7ms | `GET /api/v3/payouts` confirmed `PAY-47CAE9FE` (`$48,750`, `APPROVED`) |
| **18** | Verify Immutable Audit Trail (`Compliance Broker`) | 7ms | `GET /api/v3/audit-events` verified 5 events (`DOCUMENT_UPLOADED`, `ESIGN_COMPLETED`, `COMPLIANCE_APPROVED`) |
| **19** | Verify Correlation IDs & Service Health (`Admin`) | 10ms | `GET /api/v3/health/services` confirmed `7/7` services `HEALTHY` + `X-Correlation-Id` echo |

---

## 5. How to Re-Run Tests

```powershell
# 1. Start the local 7-service stack
npm run dev

# 2. Run Golden Path (contracts, codegen check, unit tests, UI build)
powershell -ExecutionPolicy Bypass -File scripts/golden-path.ps1

# 3. Run full 19-step live E2E API test
node tests/integration/complete_e2e_flow.mjs
```
