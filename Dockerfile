FROM node:20-alpine AS build
WORKDIR /app
COPY . .
RUN npm install
RUN npx turbo run build --filter=frontend

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/apps/backend ./apps/backend
COPY --from=build /app/apps/frontend/dist ./apps/frontend/dist
COPY --from=build /app/apps/frontend/package.json ./apps/frontend/package.json
COPY --from=build /app/package.json ./
COPY --from=build /app/apps/backend/package.json ./apps/backend/package.json
COPY --from=build /app/apps/backend/tsconfig.json ./apps/backend/tsconfig.json
RUN cd apps/backend && npm install --omit=dev
RUN npm cache clean --force
EXPOSE 3001
CMD ["node", "--import", "tsx", "apps/backend/app.ts"]
