# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:26-alpine AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --workspace web --workspace @plms/shared --no-audit --no-fund
COPY packages/shared packages/shared
COPY apps/web apps/web
# Read during the build for the /api rewrite, and again when the server runs.
ARG API_URL=http://api:4000
RUN API_URL=$API_URL NEXT_STANDALONE=1 npm run build --workspace web

FROM node:26-alpine
ARG API_URL=http://api:4000
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
  HOSTNAME=0.0.0.0 PORT=3000 API_URL=$API_URL
WORKDIR /repo
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/login').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "apps/web/server.js"]
