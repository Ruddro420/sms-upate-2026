FROM node:24-slim

WORKDIR /app

# Install backend & frontend dependencies
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

COPY frontend/package*.json ./frontend/
RUN npm --prefix frontend ci

# Copy source and build frontend
COPY backend ./backend
COPY frontend ./frontend
RUN npm --prefix frontend run build

# Persist SQLite database under /app/backend/data
RUN mkdir -p /app/backend/data
VOLUME ["/app/backend/data"]

ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

CMD ["node", "backend/src/index.js"]
