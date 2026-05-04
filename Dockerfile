# syntax=docker/dockerfile:1

# ---- deps ----
FROM oven/bun:1.3.5 AS deps
WORKDIR /app

# Install deps first for better caching
COPY package.json bun.lockb* bun.lock* ./
RUN bun install --frozen-lockfile

# ---- build ----
FROM oven/bun:1.3.5 AS build
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Nuxt 4 build (produces .output/)
RUN bun run build

# ---- runner ----
FROM oven/bun:1.3.5 AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Copy only the runtime output
COPY --from=build /app/.output ./.output

EXPOSE 3000

# Run Nuxt server output
CMD ["bun", ".output/server/index.mjs"]
