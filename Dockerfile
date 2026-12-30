# ==============================================================================
# Production Dockerfile for CV-ATS Monorepo on Render
# Optimized for Puppeteer PDF Export & Arabic Typography Support
# ==============================================================================

FROM node:22-bookworm-slim

# Set environment variables for Puppeteer and runtime port
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    PORT=3000 \
    HOST=0.0.0.0

# Install Chromium, required system dependencies, and essential Arabic/international + metric-compatible Times New Roman (Tinos & Liberation Serif) fonts
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    fonts-liberation \
    fonts-liberation2 \
    fonts-croscore \
    fonts-kacst \
    fonts-noto \
    fonts-noto-cjk \
    fonts-noto-color-emoji \
    fonts-freefont-ttf \
    fonts-ipafont-gothic \
    fonts-wqy-zenhei \
    fonts-thai-tlwg \
    procps \
    ca-certificates \
    && fc-cache -f -v \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy dependency manifests first for efficient Docker layer caching
COPY package*.json ./
COPY frontend/package*.json ./frontend/

# Install dependencies for both root and frontend workspaces
RUN npm install --include=dev && npm install --prefix frontend --include=dev

# Copy application source code
COPY . .

# Build frontend and production assets
RUN npm run build

ENV NODE_ENV=production

# Expose service port
EXPOSE 3000

# Start production Node.js server
CMD ["node", "--experimental-strip-types", "server.mjs"]

