# syntax=docker/dockerfile:1

# ---------- Stage 1: production dependencies ----------
# python3/make/g++ are needed by node-gyp when no better-sqlite3 prebuilt
# binary matches this base image (Node 26 / linux).
FROM node:26-bookworm-slim AS deps
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---------- Stage 2: build the Next.js app ----------
FROM node:26-bookworm-slim AS build
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Stage 3: runtime ----------
FROM node:26-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Production node_modules (includes the better-sqlite3 native binding built
# for this image in the deps stage), the built app, runtime-applied Drizzle
# migrations, static assets, and the backup script.
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/public ./public
COPY --from=build /app/scripts ./scripts
COPY package.json next.config.ts tsconfig.json ./

# data/ and uploads/ are mount points for the named volumes; .next may be
# written to at runtime (cache). Everything else stays root-owned/read-only.
RUN mkdir -p data uploads \
    && chown -R node:node data uploads .next
USER node

EXPOSE 3000
# DB path defaults to <cwd>/data/spm.db and uploads to <cwd>/uploads,
# i.e. /app/data/spm.db and /app/uploads inside this image.
CMD ["node", "node_modules/next/dist/bin/next", "start"]
