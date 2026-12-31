FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN npm install -g pnpm@10.34.10
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
FROM base AS production-deps
RUN pnpm install --frozen-lockfile --prod
FROM base AS deps
RUN pnpm install --frozen-lockfile
FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY apps ./apps
COPY packages ./packages
COPY docs ./docs
RUN pnpm build
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
USER node
FROM runtime AS api
COPY --from=build /app/dist ./dist
COPY --from=build /app/apps/api/db ./apps/api/db
COPY --from=build /app/docs/species.json ./docs/species.json
EXPOSE 3001
CMD ["node","dist/apps/api/main.js"]
FROM runtime AS web
COPY --chown=node:node --from=build /app/apps/web/.next ./apps/web/.next
COPY --from=build /app/apps/web/next.config.mjs ./apps/web/
EXPOSE 3000
CMD ["node","node_modules/next/dist/bin/next","start","apps/web","-H","0.0.0.0"]
