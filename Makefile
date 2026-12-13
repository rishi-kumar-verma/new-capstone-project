.PHONY: up down codegen codegen-check test build golden-path

up:
	podman compose up -d --build

down:
	podman compose down

codegen:
	node scripts/codegen.mjs

codegen-check:
	node scripts/codegen.mjs --check

test:
	node tests/contract/verify_contracts.mjs
	node scripts/codegen.mjs --check
	npm --prefix services/identity-node test
	npm --prefix services/compliance-node test
	npm --prefix services/commission-node test
	npm --prefix platform/gateway test
	npm --prefix apps/web-server test
	npm --prefix apps/web-hydra test

build:
	npm --prefix apps/web-hydra run build

golden-path: test build
	@echo "Golden Path verification complete (Zero-Java + Thrift Codegen + Tests + React Build)."

