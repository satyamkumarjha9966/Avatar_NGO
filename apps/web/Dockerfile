FROM node:20-alpine AS base
WORKDIR /app

FROM base AS development
COPY package.json package-lock.json* ./
COPY apps/web/package.json ./apps/web/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-validation/package.json ./packages/shared-validation/
RUN npm install
COPY . .
RUN npm run build -w @avataar/shared-config && npm run build -w @avataar/shared-types && npm run build -w @avataar/shared-validation
EXPOSE 5173
CMD ["npm", "run", "dev", "-w", "@avataar/web", "--", "--host"]

FROM base AS production-build
COPY package.json package-lock.json* ./
COPY apps/web/package.json ./apps/web/
COPY packages/shared-config/package.json ./packages/shared-config/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-validation/package.json ./packages/shared-validation/
RUN npm ci
COPY . .
RUN npm run build -w @avataar/shared-config && npm run build -w @avataar/shared-types && npm run build -w @avataar/shared-validation && npm run build -w @avataar/web

FROM nginx:alpine AS production
COPY --from=production-build /app/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost/ || exit 1
