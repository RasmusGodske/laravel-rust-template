# One image: the release binary and the built frontend, run as a non-root user.
# Build:  docker build -t app .
# Run:    docker run -e DATABASE_URL=... -e APP_KEY=... -p 8000:8000 app
# The entrypoint runs `migrate --force` before the server takes traffic.

FROM node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
RUN npx vite build

FROM rust:1.100-bookworm@sha256:e8e9a26557403bec5a37ba8b0c3f57ec0992f984ade7dee820071ab418a86b85 AS backend
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends clang mold && rm -rf /var/lib/apt/lists/*
COPY rust-toolchain.toml Cargo.toml Cargo.lock build.rs clippy.toml rustfmt.toml known-errors.json ./
COPY .cargo ./.cargo
COPY src ./src
COPY database ./database
COPY resources/views ./resources/views
# The shipped image leaves out the test helpers, type generation and the dev seed (feature `dev-tools`). Only the image
# the browser tests run against is built with them (`--build-arg DEV_TOOLS=true`), because those tests need the seed.
ARG DEV_TOOLS=false
# The release pipeline sets these; `build.rs` compiles them into the binary (see docs/versioning.md).
ARG APP_VERSION=
ARG APP_COMMIT=
RUN if [ "$DEV_TOOLS" = "true" ]; then FEATURES=""; else FEATURES="--no-default-features"; fi \
    && cargo build --release --locked $FEATURES && cp target/release/app-template /app/server

FROM debian:bookworm-slim@sha256:e67eeead736ff7bbe258ef088bff683635c561b1fcfefad0806c1df4ab49ce0e AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --uid 10001 app
WORKDIR /home/app
# The running app says which build it is, and the error tracker is told the same through the standard resource attribute.
ARG APP_VERSION=
ENV OTEL_RESOURCE_ATTRIBUTES=service.version=${APP_VERSION:-0.0.0-dev}
COPY --from=backend /app/server ./server
COPY --from=frontend /app/public ./public
COPY resources/views ./resources/views
COPY harness/docker/entrypoint.sh ./entrypoint.sh
RUN mkdir -p storage/app storage/logs && chown -R app:app /home/app && chmod +x entrypoint.sh
USER app
ENV APP_ENV=production APP_DEBUG=false SERVER_HOST=0.0.0.0 SERVER_PORT=8000 LOG_FORMAT=json
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD curl -fsS http://127.0.0.1:8000/health || exit 1
ENTRYPOINT ["./entrypoint.sh"]
