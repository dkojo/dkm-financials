# syntax=docker/dockerfile:1.7
# API image. Build from the repo root:
#   docker build -f docker/api.Dockerfile -t dkm-financials/api .
ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS base
RUN npm install -g pnpm@12.30.1 && npm cache clean --force
WORKDIR /repo
# Lockfile and manifests first, so dependency layers are reused when only source changes
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/

# 1. Compile TypeScript (needs dev dependencies)
FROM base AS build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter api --store-dir /pnpm/store
COPY apps/api apps/api
RUN pnpm --filter api build

# 2. Production dependencies only
FROM base AS prod-deps
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter api --store-dir /pnpm/store

# 3. Runtime: compiled JS + prod deps, no compiler, no pnpm, no source
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=prod-deps /repo/node_modules ./node_modules
COPY --from=prod-deps /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /repo/apps/api/dist ./apps/api/dist
COPY apps/api/migrations ./apps/api/migrations
# Public Amazon RDS CA bundle: lets the API verify the database's TLS certificate on AWS
COPY apps/api/certs ./apps/api/certs
COPY apps/api/package.json ./apps/api/
WORKDIR /app/apps/api
# Files stay owned by root; the app runs as the unprivileged "node" user and can't modify them
USER node
EXPOSE 4000 9464
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1
# Migrations run as a separate one-off: node dist/migrate.js
CMD ["node", "dist/index.js"]
