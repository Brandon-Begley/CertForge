# syntax=docker/dockerfile:1
# CertForge images. One Dockerfile, three targets:
#   web     – Next.js standalone server
#   worker  – background jobs (single bundled file)
#   migrate – one-shot `prisma migrate deploy`
#   backup  – daily database + data-volume backups (postgres image, so pg_dump matches the server)
# Builds for linux/amd64 and linux/arm64 (docker buildx build --platform linux/amd64,linux/arm64 ...).

ARG NODE_IMAGE=node:26-trixie-slim
ARG POSTGRES_IMAGE=postgres:18

FROM ${NODE_IMAGE} AS build
ENV NEXT_TELEMETRY_DISABLED=1 \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN npm install -g pnpm@12.29.0 && npm cache clean --force
WORKDIR /src
COPY . .
RUN pnpm install --frozen-lockfile \
 && pnpm db:generate \
 && pnpm --filter @certforge/web build \
 && pnpm --filter @certforge/worker build

# ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime-base
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    CERTFORGE_DATA_DIR=/data \
    CERTFORGE_PACKS_DIR=/app/certification-packs
RUN mkdir -p /data && chown node:node /data
WORKDIR /app
COPY --from=build --chown=node:node /src/certification-packs ./certification-packs
VOLUME ["/data"]
USER node

# ---------------------------------------------------------------------------
FROM runtime-base AS web
ENV HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /src/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /src/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /src/apps/web/public ./apps/web/public
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/web/server.js"]

# ---------------------------------------------------------------------------
FROM runtime-base AS worker
COPY --from=build --chown=node:node /src/apps/worker/dist ./worker
CMD ["node", "--enable-source-maps", "worker/index.mjs"]

# ---------------------------------------------------------------------------
# Uses the full build tree because the Prisma CLI needs its engines and the schema.
FROM build AS migrate
WORKDIR /src/packages/database
USER node
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

# ---------------------------------------------------------------------------
FROM ${POSTGRES_IMAGE} AS backup
COPY --chmod=0755 deploy/backup/backup.sh /usr/local/bin/certforge-backup
ENTRYPOINT []
CMD ["/usr/local/bin/certforge-backup"]
