# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NODE_ENV=production

# --- dependencies -----------------------------------------------------------
# better-sqlite3 ships prebuilt binaries, but keep the toolchain available in
# case a platform needs to compile it from source.
FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY src/api/package.json ./src/api/
COPY src/shared/package.json ./src/shared/
COPY src/web/package.json ./src/web/
RUN npm ci --include=dev

# --- build ------------------------------------------------------------------
FROM deps AS build
COPY . .
RUN npm run build

# --- runtime ----------------------------------------------------------------
FROM base AS runtime
RUN apt-get update \
  && apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY src/api/package.json ./src/api/
COPY src/shared/package.json ./src/shared/
RUN npm ci --omit=dev --workspace @vue-fastify-starter/api --include-workspace-root \
  && npm cache clean --force

COPY --from=build /app/src/shared/dist ./src/shared/dist
COPY --from=build /app/src/api/dist ./src/api/dist
COPY --from=build /app/src/api/drizzle ./src/api/drizzle
# Static frontend, served by the API itself via WEB_ROOT below.
COPY --from=build /app/src/web/dist ./src/web/dist

ENV HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_URL=/data/data.db \
    WEB_ROOT=/app/src/web/dist

# The volume must be writable by the unprivileged user the process runs as.
RUN mkdir -p /data && chown -R node:node /data /app
VOLUME /data
EXPOSE 3000

USER node
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "src/api/dist/server.js"]
