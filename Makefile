.DEFAULT_GOAL := help
COMPOSE := docker compose

help: ## Show this help
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

install: ## Install backend runtime deps
	pip install -r backend/requirements.txt

install-dev: ## Install backend + test/dev deps
	pip install -r backend/requirements-dev.txt

lint: ## Ruff lint
	ruff check backend

fmt: ## Ruff format
	ruff format backend

test: ## Run the offline unit tests
	pytest

coverage: ## Run the full suite with the 95% gate (needs Docker for integration tests)
	pytest backend/tests --cov=cloudwarden --cov-report=term-missing

trivy: ## Local pre-commit security gate — Trivy fs + config (HIGH/CRITICAL) via Docker
	docker run --rm -v "$(CURDIR)":/repo -w /repo aquasec/trivy:0.72.0 fs \
		--scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --no-progress .
	docker run --rm -v "$(CURDIR)":/repo -w /repo aquasec/trivy:0.72.0 config \
		--severity HIGH,CRITICAL --exit-code 1 -q .

mutation: ## Mutation testing on core modules (mutmut; config in backend/setup.cfg)
	cd backend && mutmut run; mutmut results

perf: ## Run the scale/perf load tests (issue #55/M13.5; needs Docker for testcontainers)
	pytest backend/tests/perf -m perf -v

lock: ## Regenerate the hash-pinned runtime lockfile (backend/requirements.lock; needs pip-tools)
	cd backend && pip-compile --generate-hashes --output-file=requirements.lock requirements.txt

sbom: ## Generate an SBOM (SPDX JSON) for the backend image via syft (needs Docker)
	docker build -t cloudwarden-backend ./backend
	docker run --rm -v /var/run/docker.sock:/var/run/docker.sock -v "$(CURDIR)":/work -w /work \
		anchore/syft:v1.49.0 cloudwarden-backend:latest -o spdx-json=backend-sbom.spdx.json

secrets: ## Secret-scan the working tree with gitleaks — fail on any finding (needs Docker)
	docker run --rm -v "$(CURDIR)":/repo -w /repo zricethezav/gitleaks:v8.18.4 \
		detect --source /repo --no-git --config /repo/.gitleaks.toml --redact --verbose

run-mock: ## Run the full pipeline against fixtures (no Azure), local
	cd backend && FINOPS_MOCK=1 DATABASE_URL=$${DATABASE_URL:-postgresql+psycopg://finops:finops@localhost:5432/finops} python -m cloudwarden.cli run --mock

up: ## Start the full stack (empty DB by default; `MOCK=1` = fake data, `LIVE=1` = real .env data)
	$(if $(LIVE),FINOPS_MOCK=0 ,)$(COMPOSE) up -d --build
	@$(MAKE) --no-print-directory _populate LIVE="$(LIVE)" MOCK="$(MOCK)"

up-core: ## Start db + backend + grafana (empty DB by default; `MOCK=1` = fake data, `LIVE=1` = real .env data)
	$(if $(LIVE),FINOPS_MOCK=0 ,)$(COMPOSE) up -d --build db backend grafana
	@$(MAKE) --no-print-directory _populate LIVE="$(LIVE)" MOCK="$(MOCK)"

up-all: up ## Alias for `up` (frontend is part of the default stack)

# Populate the running stack's data. Default is NONE: the API creates the schema on
# boot (and `initdb` below makes an empty, ready schema explicit), so the app comes up
# clean with no fabricated rows. Opt in with MOCK=1 (fake fixtures) or LIVE=1 (real
# collection from the .env credentials); LIVE wins if both are set. `compose run` waits
# for the db healthcheck first.
_populate:
	@if [ -n "$(LIVE)" ]; then \
		echo ">> LIVE=1: collecting real data from .env (FINOPS_MOCK=0; only credentialed clouds are collected)"; \
		FINOPS_MOCK=0 $(COMPOSE) run --rm backend run; \
	elif [ -n "$(MOCK)" ]; then \
		echo ">> MOCK=1: seeding mock (fake) data into the database"; \
		$(COMPOSE) run --rm backend run --mock; \
	else \
		echo ">> Empty database — no data seeded. Ensuring the schema exists…"; \
		echo ">> Add data with: 'make up MOCK=1' (fake) or 'make up LIVE=1' (real, from .env)."; \
		$(COMPOSE) run --rm backend initdb; \
	fi

down: ## Stop the stack
	$(COMPOSE) down

logs: ## Tail stack logs
	$(COMPOSE) logs -f

initdb: ## Create/upgrade the database schema (in-container)
	$(COMPOSE) run --rm backend initdb

seed: ## Run one mock pipeline inside the backend container
	$(COMPOSE) run --rm backend run --mock

.PHONY: help install install-dev lint fmt test coverage trivy mutation perf lock sbom secrets run-mock up up-core up-all _populate down logs initdb seed
