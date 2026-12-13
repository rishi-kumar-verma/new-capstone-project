$ErrorActionPreference = "Stop"

Write-Host "=== BrokerFlow Nexus Golden Path Verification ===" -ForegroundColor Cyan

Write-Host "[1/5] Zero-Java & Thrift IDL Contract Gate..."
node tests/contract/verify_contracts.mjs
node scripts/codegen.mjs --check

Write-Host "[2/5] Node.js Microservices, Gateway & Koa BFF Tests..."
npm --prefix services/identity-node test
npm --prefix services/compliance-node test
npm --prefix services/commission-node test
npm --prefix platform/gateway test
npm --prefix apps/web-server test

Write-Host "[3/5] Python FastAPI Partner Service Tests..."
Push-Location services/partner-python
.\.venv\Scripts\python.exe -m pytest -v
$rc = $LASTEXITCODE
Pop-Location
if ($rc -ne 0) { exit $rc }

Write-Host "[4/5] React Hydra UI Unit Tests & Production Build..."
npm --prefix apps/web-hydra test
npm --prefix apps/web-hydra run build

Write-Host "[5/5] Golden Path Verification PASSED!" -ForegroundColor Green

