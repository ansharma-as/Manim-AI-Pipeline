FROM node:20-slim AS builder

WORKDIR /app

# Copy package files (including lock file for npm ci)
COPY package.json package-lock.json tsconfig.json ./

RUN npm ci

COPY src ./src

RUN npm run build

RUN npm ci --production --ignore-scripts

# Stage 2: Runtime image with Manim
FROM manimcommunity/manim:stable

USER root

# Copy Node.js from builder stage instead of reinstalling
COPY --from=builder /usr/local/bin/node /usr/local/bin/node
COPY --from=builder /usr/local/lib/node_modules /usr/local/lib/node_modules
COPY --from=builder /usr/local/bin/npm /usr/local/bin/npm
COPY --from=builder /usr/local/bin/npx /usr/local/bin/npx

WORKDIR /app

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

ENV NODE_ENV=production \
    OUTPUT_DIR=/app/runtime

VOLUME ["/app/runtime"]

CMD ["node", "dist/api.js"]
