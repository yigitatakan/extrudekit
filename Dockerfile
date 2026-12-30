FROM node:26-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG PUBLIC_URL=""
RUN npm run build && npm prune --omit=dev
FROM node:26-slim
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY package.json server.mjs LICENSE ./
ENV HOST=0.0.0.0 PORT=3460 NODE_ENV=production
USER node
EXPOSE 3460
CMD ["node","server.mjs"]
