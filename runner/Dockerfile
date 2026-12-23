# Self-hosted C runner for the course (optional; the site uses Compiler Explorer by default).
# Build from the project root:  docker build -f runner/Dockerfile -t c-runner .
# Run:                          docker run --rm -p 8080:8080 --read-only --tmpfs /tmp:exec,size=64m --pids-limit 128 --memory 512m c-runner
FROM gcc:13-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends nodejs util-linux gdb python3 && rm -rf /var/lib/apt/lists/* \
 && useradd --create-home --uid 10001 runner
WORKDIR /app
COPY lib/runner/local.mjs lib/runner/local.mjs
COPY runner/server.mjs runner/server.mjs
COPY scripts/gdbtrace.py scripts/gdbtrace.py
ENV PORT=8080 RUNNER_SANDBOX=1 NODE_ENV=production
USER runner
EXPOSE 8080
CMD ["node", "runner/server.mjs"]
