# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM node:26-alpine AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/

FROM manifests AS build
RUN npm ci --workspace api --no-audit --no-fund
COPY apps/api apps/api
RUN npm run build --workspace api

FROM manifests AS dependencies
RUN npm ci --workspace api --omit=dev --no-audit --no-fund \
  && mkdir -p apps/api/node_modules

FROM node:26-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000
WORKDIR /repo/apps/api
COPY --from=dependencies /repo/node_modules /repo/node_modules
COPY --from=dependencies /repo/apps/api/node_modules ./node_modules
COPY --from=build /repo/apps/api/package.json ./
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/drizzle ./drizzle
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
