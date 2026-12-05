# xmog-contest-bot

Discord bot for the xmog contest + the HTTP API for the results website.

## Quick start
Node 20 (`nvm use`, see `.nvmrc`). `make help` lists every command.

```
cp .env.example .env     # fill in the secrets
make install
make start               # the bot (src/bot.ts)
make api                 # the website API on :9000 (src/api.ts)
make test                # unit tests; `make test-all` also runs the Docker-based integration tests
```

`.env` is read from the project root (both `ts-node src/...` and the compiled `build/...` resolve `../.env`).

## Layout
```
src/
  bot.ts, api.ts, console.ts   entry points (bot / website API / maintenance commands)
  commands/                    maintenance commands run via `make console CMD=<name>`
  controllers/                 discord message -> use case
  services/                    contest rules, discord glue, imgur client, website API, command runner
  repositories/                `participant-repository.ts` / `vote-repository.ts` are interfaces, `db-*.ts` implement them
  database/                    DbAdapter interface, SQLite adapter, schema
  dto/ models/ validators/ helpers/ exceptions/
test/                          unit/ (no Docker), integration/ (testcontainers), helpers/
infra/                         Dockerfile, docker-compose.yml, supervisord.conf, start.sh
scripts/                       one-off helpers (seed-demo.ts)
migrations/, database.json     db-migrate (legacy, not used - the schema is created in src/database/schema.ts)
```
Conventions: kebab-case file names, PascalCase classes/interfaces/enums (no `I` prefix), camelCase everything else.

## Docker
```
make up        # creates the external `shared` network if needed, then `docker compose -f infra/docker-compose.yml up -d`
make logs
make down
```
The compose file bind-mounts `src/`, `.env`, `db/` etc.; `infra/start.sh` runs `npm install && npm run compile` and starts bot + API under supervisord (`build/bot.js`, `build/api.js`).
Database is created automatically as `db/prod-db.db3`. Manual DB updates are not synced to the container until restart.

`voter_created_at` tracks the voter's discord account creation date:
```
SELECT *, DATETIME(ROUND(voter_created_at / 1000), 'unixepoch') AS voter_created FROM votes
```

## Debug
`npm run compile`, then run `node build/bot.js` / `node build/api.js`.

# Init SQL (sort of works)
executed in node build/site.js
```sql
CREATE TABLE participants
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR NOT NULL,
    realm VARCHAR NOT NULL,
    realmNormalized VARCHAR NOT NULL,
    imageUrl VARCHAR NOT NULL,
    discordUserId VARCHAR NOT NULL,
    CONSTRAINT uq_discordUSerId UNIQUE (discordUserId)
);

CREATE TABLE votes
(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_id INTEGER REFERENCES participants(id) NOT NULL,
    voter_discord_id VARCHAR NOT NULL,
    voter_discord_name VARCHAR NOT NULL,
    CONSTRAINT uq_voter_participant UNIQUE (participant_id, voter_discord_id)
);

```

# Urls
Participants API endpoint: http://localhost:9000/participants
(there are few more)

# Tests
Node 20 (`nvm use`, see `.nvmrc`), [Vitest](https://vitest.dev) + testcontainers.

```
npm run test              # unit tests, in-memory SQLite, no Docker (~1s)
npm run test:integration  # needs a running Docker; starts a WireMock container as a fake Imgur
npm run test:all
```

* `test/unit` - validators, ContestService (incl. the 2026 timeline), controller, DiscordService/SyncParticipantMessages
  against fake discord.js objects, ImgurService with a stubbed `fetch`.
* `test/integration` - the whole pipeline (Discord message -> controller -> Imgur over real HTTP -> SQLite file -> site API)
  and ImgurService against the WireMock container. The first run pulls `wiremock/wiremock` and `testcontainers/ryuk`.
* Imgur base url can be overridden with `IMGUR_API_URL` (used by the integration tests).
