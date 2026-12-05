# xmog-contest-bot

Discord bot for the xmog contest + the HTTP API for the results website.
Stack: Node 26 LTS, TypeScript 6 (strict), discord.js 14, SQLite.

## Quick start
`nvm use` (see `.nvmrc`), then `make help` lists every command.

```
cp .env.example .env     # fill in the secrets, every variable is validated on start (src/config.ts)
make install
make start               # the bot            (src/bot.ts)
make api                 # the website API    (src/api.ts, :9000)
make check               # format + lint + typecheck + unit tests, what CI runs
```

Discord setup: the bot reads message text, so **Message Content Intent** must be enabled for it in the developer portal.

## Layout
```
src/
  bot.ts, api.ts, console.ts   entry points: composition root of the bot / website API / maintenance commands
  config.ts, env.ts, logger.ts typed + validated env configuration, .env loading, logging
  controllers/                 discord message -> use case
  services/                    contest rules, discord glue, imgur client, website API, command runner
  repositories/                `participant-repository.ts` / `vote-repository.ts` / `results-repository.ts` are interfaces,
                               `db-*.ts` implement them on top of `database/`
  database/                    DbAdapter interface, SQLite adapter, schema (CREATE TABLE IF NOT EXISTS)
  commands/                    maintenance commands: `make console CMD=sync-messages` (also `!sync` in discord)
  dto/ models/ validators/ helpers/ exceptions/
test/                          unit/ (no Docker), integration/ (testcontainers), helpers/
infra/                         Dockerfile (multi-stage), docker-compose.yml
scripts/                       one-off helpers (seed-demo.ts)
```
Conventions: kebab-case file names, PascalCase classes/interfaces/enums (no `I` prefix), camelCase everything else,
dependencies injected through constructors, no `process.env` outside `src/config.ts`.

## Quality gates
`make lint` (ESLint: typescript-eslint strict + stylistic, type-aware), `make format` (Prettier), `make typecheck`
(`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, tests included), `make check` for all of it.
CI: `.github/workflows/ci.yml`.

## Docker
One image, two containers (`infra/docker-compose.yml`): `xmog-backend` (website API, :9000, healthcheck on `/health`)
and `xmog-bot`. Both mount `./db` and read `.env`.
```
make up        # creates ./db and the external `shared` network if needed, builds, starts
make logs
make down
```
The image is multi-stage (production dependencies only, runs as a non-root user, base image is Debian 13 because the
prebuilt sqlite3 binary needs glibc >= 2.38).

The database is created automatically (`DB_PATH`, default `db/prod-db.db3`). `voter_created_at` stores the voter's
Discord account creation time in epoch milliseconds:
```
SELECT *, DATETIME(ROUND(voter_created_at / 1000), 'unixepoch') AS voter_created FROM votes
```

## API
`GET /health`, `GET /participants` (`votes` is `null` unless `IS_VOTES_PUBLIC=true`), `GET /participant/:id` (voters,
only when votes are public).

## Tests
[Vitest](https://vitest.dev) + testcontainers.

```
npm run test              # unit tests, in-memory SQLite, no Docker (~1s)
npm run test:integration  # needs a running Docker; starts a WireMock container as a fake Imgur
npm run test:all
```

* `test/unit` - validators, ContestService (incl. the 2026 timeline), controller, DiscordService/SyncParticipantMessages
  against fake discord.js objects, ImgurService with a stubbed `fetch`.
* `test/integration` - the whole pipeline (Discord message -> controller -> Imgur over real HTTP -> SQLite file -> site API)
  and ImgurService against the WireMock container. The first run pulls `wiremock/wiremock` and `testcontainers/ryuk`.
