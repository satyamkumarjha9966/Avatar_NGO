FROM node:20-alpine AS base
WORKDIR /app

FROM base AS development
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-validation/package.json ./packages/shared-validation/
RUN npm install
COPY . .
RUN npm run build -w @avataar/shared-config && npm run build -w @avataar/shared-types && npm run build -w @avataar/shared-validation
EXPOSE 5000
CMD ["npm", "run", "dev", "-w", "@avataar/api"]

FROM base AS production-deps
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-validation/package.json ./packages/shared-validation/
RUN npm ci --omit=dev -w @avataar/api -w @avataar/shared-config -w @avataar/shared-types -w @avataar/shared-validation

FROM base AS production-build
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-validation/package.json ./packages/shared-validation/
RUN npm ci
COPY . .
RUN npm run build -w @avataar/shared-config && npm run build -w @avataar/shared-types && npm run build -w @avataar/shared-validation && npm run build -w @avataar/api

FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=production-build /app/apps/api/dist ./apps/api/dist
COPY --from=production-build /app/apps/api/package.json ./apps/api/
COPY --from=production-build /app/packages ./packages
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/health || exit 1
CMD ["node", "apps/api/dist/server.js"]
