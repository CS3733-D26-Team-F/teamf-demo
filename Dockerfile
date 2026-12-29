FROM node:20-alpine AS build
WORKDIR /app
COPY . .
RUN npm install --no-audit --no-fund
RUN npx turbo run build --filter=frontend

FROM node:20-alpine AS prod-deps
WORKDIR /app
COPY package.json ./
COPY apps/backend/package.json ./apps/backend/
RUN npm install --omit=dev --no-audit --no-fund --workspace=backend --include-workspace-root --cache /tmp/.npm \
    && rm -rf /tmp/.npm

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/apps/backend ./apps/backend
COPY --from=build /app/apps/frontend/dist ./apps/frontend/dist
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/package.json ./package.json
EXPOSE 3001
CMD ["node", "--import", "tsx", "apps/backend/app.ts"]
