# syntax=docker/dockerfile:1
# One image, two roles: `node build/bot.js` (Discord bot) and `node build/api.js` (website API).
# Build from the repository root:  docker build -f infra/Dockerfile .

ARG NODE_VERSION=26
# Debian 13: the prebuilt sqlite3 6.x binary needs glibc >= 2.38 (bookworm has 2.36).
FROM node:${NODE_VERSION}-trixie-slim AS base
WORKDIR /app

# --- production dependencies only ------------------------------------------------------------
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# --- compile TypeScript ----------------------------------------------------------------------
FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# --- runtime ---------------------------------------------------------------------------------
FROM base AS runtime
ENV NODE_ENV=production \
    DB_PATH=/data/prod-db.db3
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY package.json ./

# The SQLite file lives on a volume (see infra/docker-compose.yml); the process never needs root.
RUN mkdir /data && chown node:node /data
VOLUME /data
USER node

CMD ["node", "build/bot.js"]
