FROM node:24-bookworm-slim AS base

FROM base AS frontend
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY frontend/index.html frontend/vite.config.js ./
COPY frontend/public ./public
COPY frontend/src ./src
RUN npm run build

FROM base AS dependencies
WORKDIR /app/backend

COPY backend/package.json backend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

FROM base AS runtime
WORKDIR /app/backend
ENV NODE_ENV=production

COPY --from=dependencies /app/backend/node_modules ./node_modules
COPY --from=frontend /app/frontend/dist /app/frontend/dist
COPY backend/package.json backend/server.js ./
COPY backend/auth ./auth
COPY backend/models ./models
COPY backend/routes ./routes

USER node
EXPOSE 5000
CMD ["sh", "-ec", ": \"${ADMIN_PASSWORD:?Set ADMIN_PASSWORD in backend/.env}\"; exec node server.js"]
