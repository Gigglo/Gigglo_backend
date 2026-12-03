# Base environment
FROM node:24-bookworm-slim AS base

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*


# Build stage
FROM base AS builder

COPY package*.json ./

RUN npm ci

COPY . .

RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

RUN npm run build

FROM builder AS migration

CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

# Prune dependencies separately
FROM builder AS production-deps

RUN npm prune --omit=dev


# Runtime stage
FROM base AS runtime

ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/package*.json ./

COPY --from=builder --chown=node:node /app/node_modules ./node_modules

COPY --from=builder --chown=node:node /app/dist ./dist

COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules

USER node

EXPOSE 3000

CMD ["node", "dist/server.js"]