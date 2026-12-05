.DEFAULT_GOAL := help
.PHONY: help install build typecheck clean start api console seed-demo \
        test test-integration test-all docker-build up down restart logs

COMPOSE := docker compose -f infra/docker-compose.yml

help: ## Show this help
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

## --- build ---------------------------------------------------------------

install: ## Install dependencies from package-lock.json (Node version: see .nvmrc)
	npm ci

build: ## Compile TypeScript from src/ to build/
	npm run compile

typecheck: ## Type-check without emitting files
	npm run typecheck

clean: ## Remove build output
	rm -rf build

## --- run locally (needs .env, see .env.example) ---------------------------

start: ## Run the Discord bot (ts-node)
	npm run start

api: ## Run the website API on :9000 (IS_VOTES_PUBLIC=true make api to show vote counts)
	npm run site

console: ## Run a maintenance command: make console CMD=sync-messages
	npm run console -- $(CMD)

seed-demo: ## Fill db/prod-db.db3 with fake demo data (DESTROYS existing participants/votes)
	npm run seed-demo

## --- tests ---------------------------------------------------------------

test: ## Unit tests (no Docker)
	npm run test

test-integration: ## Integration tests (needs Docker, starts a WireMock container)
	npm run test:integration

test-all: test test-integration ## Unit + integration tests

## --- docker (production-like, see infra/) ---------------------------------

docker-build: ## Build the container image
	$(COMPOSE) build

up: ## Start bot + API in the background (creates the shared network if missing)
	@docker network inspect shared >/dev/null 2>&1 || docker network create shared
	$(COMPOSE) up -d

down: ## Stop and remove the containers
	$(COMPOSE) down

restart: down up ## Recreate the containers

logs: ## Follow container logs
	$(COMPOSE) logs -f
