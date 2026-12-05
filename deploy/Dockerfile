# Single-container image for free hosting (Render): the four NestJS services run as separate processes
# talking over TCP on localhost, and the gateway also serves the built React app.
# Build from the repository root:  docker build -f deploy/Dockerfile .
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM node:22-alpine AS api
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production STATIC_DIR=/app/public
COPY --from=api /app/package.json ./
COPY --from=api /app/node_modules ./node_modules
COPY --from=api /app/dist ./dist
COPY --from=web /web/dist ./public
COPY deploy/run-all.mjs ./
USER node
EXPOSE 10000
CMD ["node", "run-all.mjs"]
