FROM node:20-alpine AS builder
WORKDIR /app

# Copy workspace manifests first for better layer caching
COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages/agent/package.json ./packages/agent/
COPY packages/backend/package.json ./packages/backend/
COPY packages/frontend/package.json ./packages/frontend/

RUN npm install --legacy-peer-deps

# Copy source and build
COPY packages/agent ./packages/agent
COPY packages/backend ./packages/backend
RUN npm run build -w @sentinel/agent
RUN npm run build -w @sentinel/backend

# --- Production image ---
FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
COPY packages/agent/package.json ./packages/agent/
COPY packages/backend/package.json ./packages/backend/
COPY packages/frontend/package.json ./packages/frontend/

RUN npm install --omit=dev --legacy-peer-deps

COPY --from=builder /app/packages/agent/dist ./packages/agent/dist
COPY --from=builder /app/packages/backend/dist ./packages/backend/dist

EXPOSE 3000
CMD ["node", "packages/backend/dist/server.js"]
