FROM node:22-bookworm AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM node:22-alpine AS production
WORKDIR /app
COPY --from=builder --chown=node:node /app/dist/ ./
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
