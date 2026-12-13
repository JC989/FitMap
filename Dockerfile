# FitMap: one container for the React website and the Express API
# Team: 4915

# 1) Build the React frontend
FROM node:24-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# 2) Run the Express backend, which also serves the built frontend
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=client /app/client/dist /app/client/dist

# Render sets PORT, 3000 is the local default
EXPOSE 3000
CMD ["node", "server.js"]
