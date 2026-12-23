FROM rust:1-slim AS build
WORKDIR /app
RUN rustup target add wasm32-unknown-unknown
COPY . .
# Git trên Windows có thể đổi build.sh sang CRLF; bỏ ký tự \r trước khi chạy.
RUN sed -i 's/\r$//' build.sh && bash build.sh

FROM debian:stable-slim
WORKDIR /app
COPY --from=build /app/target/release/son-tinh-thuy-tinh ./server
COPY --from=build /app/web ./web
ENV PORT=8080 WEB_DIR=/app/web
EXPOSE 8080
USER nobody
CMD ["./server"]
