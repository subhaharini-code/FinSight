# FinSight Frontend — Multi-Stage Production Dockerfile (Phase 9C)
# Stage 1 builds static Vite assets (public VITE_* vars only — zero backend secrets).
# Stage 2 serves assets via unprivileged Nginx (non-root, port 8080) with security headers.

# ---- Stage 1: Build ----
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.js tailwind.config.js postcss.config.js ./
COPY src ./src

# Same-origin "/" routes /api/* through Nginx reverse proxy inside Docker Compose.
# Override with an explicit HTTPS origin (e.g. https://api.example.com) for split hosting.
ARG VITE_API_BASE_URL=/
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# ---- Stage 2: Serve (unprivileged non-root Nginx) ----
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

USER root
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
RUN chown -R 101:101 /usr/share/nginx/html

USER 101

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
