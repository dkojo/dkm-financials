# syntax=docker/dockerfile:1.7
# One Dockerfile for both Next.js apps. Build from the repo root:
#   docker build -f docker/next.Dockerfile --build-arg APP=web   -t dkm-financials/web .
#   docker build -f docker/next.Dockerfile --build-arg APP=admin -t dkm-financials/admin .
ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS build
ARG APP
# NEXT_PUBLIC_* values are baked into the browser JavaScript at build time
ARG NEXT_PUBLIC_WEB_URL=http://localhost:3000
ARG NEXT_PUBLIC_ADMIN_URL=http://localhost:3001
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_WEB_URL=${NEXT_PUBLIC_WEB_URL} \
    NEXT_PUBLIC_ADMIN_URL=${NEXT_PUBLIC_ADMIN_URL}
RUN test -n "$APP" || (echo "Pass --build-arg APP=web or APP=admin" && exit 1)
RUN npm install -g pnpm@12.30.1 && npm cache clean --force
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/${APP}/package.json apps/${APP}/
COPY packages/ui/package.json packages/ui/
# "APP..." = the app plus the workspace packages it depends on (@dkm/ui)
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "${APP}..." --store-dir /pnpm/store
COPY packages/ui packages/ui
COPY apps/${APP} apps/${APP}
RUN pnpm --filter "${APP}" build

# Runtime: Next's standalone server with only the files it traced as needed
FROM node:${NODE_VERSION}-alpine AS runtime
ARG APP
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /repo/apps/${APP}/.next/standalone ./
COPY --from=build /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build /repo/apps/${APP}/public ./apps/${APP}/public
# Next writes its runtime cache here; everything else stays read-only for the app user
RUN mkdir -p ./apps/${APP}/.next/cache && chown -R node:node ./apps/${APP}/.next/cache
WORKDIR /app/apps/${APP}
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "server.js"]
