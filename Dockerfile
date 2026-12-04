# cotebek/Dockerfile

# ─── Stage 1: Build ───────────────────────────────────────────
FROM node:24-alpine AS builder

ENV CI=true
WORKDIR /app

# pnpm version is pinned via "packageManager" in package.json
RUN corepack enable

# pnpm-workspace.yaml is required: it allows native builds (bcrypt)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Remove dev dependencies after build
RUN pnpm prune --prod

# ─── Stage 2: Production ──────────────────────────────────────
FROM node:24-alpine AS production

WORKDIR /app

# Copy only what's needed to run
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# fix storage permission
RUN addgroup -S appgroup \
    && adduser -S appuser -G appgroup \
    && mkdir -p /app/uploads \
    && chown -R appuser:appgroup /app/uploads \
    && apk add --no-cache su-exec

RUN apk add --no-cache tzdata
# ENV TZ=Asia/Jakarta

ENV ATTACHMENTS_DIR=/app/uploads

COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "dist/src/main.js"]
