# syntax=docker/dockerfile:1

FROM node:20-alpine AS builder
WORKDIR /app

COPY shared ./shared
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm ci

COPY server ./
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app/server
ENV NODE_ENV=production

COPY --from=builder /app/shared /app/shared
COPY --from=builder /app/server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/server/dist ./dist
COPY --from=builder /app/server/src/seeds ./src/seeds

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "dist/server/src/server.js"]
