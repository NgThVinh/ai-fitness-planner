FROM rust:bookworm AS build
WORKDIR /app
COPY crates/domain crates/domain
COPY backend backend
RUN cargo build --release --locked --manifest-path backend/Cargo.toml

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/backend/target/release/kinetiq-api /usr/local/bin/kinetiq-api
USER 10001:10001
ENV KINETIQ_BIND=0.0.0.0:8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl --fail --silent http://127.0.0.1:8080/health/ready || exit 1
ENTRYPOINT ["/usr/local/bin/kinetiq-api"]
