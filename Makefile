.DEFAULT_GOAL := help
.PHONY: help install build typecheck lint lint-fix format format-check check clean \
        start api console seed-demo test test-integration test-all \
        docker-build up down restart logs

COMPOSE := docker compose -f infra/docker-compose.yml

# the containers write to ./db, so they must run as the user who owns it
export XMOG_UID := $(shell id -u)
export XMOG_GID := $(shell id -g)

help: ## Show this help
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

## --- build & quality -----------------------------------------------------

install: ## Install dependencies from package-lock.json (Node version: see .nvmrc)
	npm ci

build: ## Compile TypeScript from src/ to build/
	npm run build

typecheck: ## Type-check src, tests and scripts without emitting files
	npm run typecheck

lint: ## ESLint (type-aware, strict)
	npm run lint

lint-fix: ## ESLint with automatic fixes
	npm run lint:fix

format: ## Format everything with Prettier
	npm run format

format-check: ## Fail if something is not formatted
	npm run format:check

check: format-check lint typecheck test ## Everything CI checks except integration tests

clean: ## Remove build output
	rm -rf build

## --- run locally (needs .env, see .env.example) ---------------------------

start: ## Run the Discord bot
	npm run start

api: ## Run the website API on :9000 (IS_VOTES_PUBLIC=true make api to show vote counts)
	npm run api

console: ## Run a maintenance command: make console CMD=sync-messages
	npm run console -- $(CMD)

seed-demo: ## Fill the database with fake demo data (DESTROYS existing participants/votes)
	npm run seed-demo

## --- tests ---------------------------------------------------------------

test: ## Unit tests (no Docker)
	npm run test

test-integration: ## Integration tests (needs Docker, starts a WireMock container)
	npm run test:integration

test-all: test test-integration ## Unit + integration tests

## --- docker (see infra/) -------------------------------------------------

docker-build: ## Build the container image
	$(COMPOSE) build

up: ## Build and start bot + API in the background (creates ./db and the shared network if missing)
	@mkdir -p db
	@docker network inspect shared >/dev/null 2>&1 || docker network create shared
	$(COMPOSE) up -d --build

down: ## Stop and remove the containers
	$(COMPOSE) down

restart: down up ## Recreate the containers

logs: ## Follow container logs
	$(COMPOSE) logs -f
