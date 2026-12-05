# Same Node major version as .nvmrc / the test suite.
# (node:18-bullseye no longer builds: Debian 11 security repos were archived.)
FROM node:20-bookworm

# supervisor runs the bot and the API side by side (infra/supervisord.conf);
# the rest is a fallback toolchain in case a native module (sqlite3) has no prebuilt binary.
RUN apt-get update && apt-get install -y --no-install-recommends \
    supervisor \
    build-essential \
    python3 \
    make \
    g++ \
    libsqlite3-dev \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

# Source, .env and db/ are bind-mounted by infra/docker-compose.yml
CMD ["/bin/bash", "/usr/src/app/start.sh"]
