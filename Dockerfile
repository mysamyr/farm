FROM node:24-alpine AS base
WORKDIR /app

ENV NPM_CONFIG_UPDATE_NOTIFIER=false

FROM base AS deps

ENV HUSKY=0

COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/package.json
COPY apps/client/package.json apps/client/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/client-core/package.json packages/client-core/package.json
COPY games/farm/package.json games/farm/package.json
COPY games/arena/package.json games/arena/package.json
COPY games/shikaku/package.json games/shikaku/package.json

RUN --mount=type=cache,target=/root/.npm \
    npm ci

FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

FROM base AS prod-deps

COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/package.json
COPY apps/client/package.json apps/client/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/client-core/package.json packages/client-core/package.json
COPY games/farm/package.json games/farm/package.json
COPY games/arena/package.json games/arena/package.json
COPY games/shikaku/package.json games/shikaku/package.json

RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts

# Applies database migrations; run before starting a new runner image:
# docker build --target migrate -t game-hub-migrate .
FROM base AS migrate

RUN apk add --no-cache openssl

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY apps/server/package.json apps/server/package.json
COPY apps/server/prisma.config.js apps/server/prisma.config.js
COPY apps/server/prisma apps/server/prisma

WORKDIR /app/apps/server

CMD ["npx", "--no-install", "prisma", "migrate", "deploy"]

FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/client/dist ./apps/client/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/games/farm/dist ./games/farm/dist
COPY --from=builder /app/games/arena/dist ./games/arena/dist
COPY --from=builder /app/games/shikaku/dist ./games/shikaku/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json
COPY --from=builder /app/apps/client/package.json ./apps/client/package.json
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/client-core/package.json ./packages/client-core/package.json
COPY --from=builder /app/games/farm/package.json ./games/farm/package.json
COPY --from=builder /app/games/arena/package.json ./games/arena/package.json
COPY --from=builder /app/games/shikaku/package.json ./games/shikaku/package.json
COPY --from=builder /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules

USER node

CMD ["node", "apps/server/dist/index.js"]
