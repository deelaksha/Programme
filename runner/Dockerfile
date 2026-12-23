# Self-hosted C runner for the course: compiles and runs learner programs, records gdb traces, runs gdb sessions.
# See runner/README.md for deployment, configuration and the isolation model.
#
# Build (from the project root):  docker build -f runner/Dockerfile -t c-runner .
# Run (the flags are part of the isolation model; do not drop them):
#   docker run -d --name c-runner -p 8080:8080 -e RUNNER_TOKEN=<secret> \
#     --read-only --tmpfs /tmp:rw,exec,nosuid,nodev,size=256m \
#     --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER --cap-add SETUID --cap-add SETGID --cap-add KILL \
#     --security-opt no-new-privileges --pids-limit 256 --memory 1g --cpus 2 --restart unless-stopped c-runner
FROM gcc:13-bookworm
RUN apt-get update \
 && apt-get install -y --no-install-recommends nodejs util-linux gdb python3 curl tini \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY runner/nonet.c runner/nonet.c
RUN gcc -O2 -Wall -Wextra -static -o /usr/local/bin/nonet runner/nonet.c && rm runner/nonet.c
COPY lib/runner/local.mjs lib/runner/local.mjs
COPY runner/server.mjs runner/server.mjs
COPY scripts/gdbtrace.py scripts/gdbtrace.py
# The server runs as root inside the container with the capabilities listed above, only so that each request
# can compile and run as its own unprivileged uid (RUNNER_UID_BASE + slot) and have its leftovers killed.
# Learner code never runs as root: it runs as uid 20000..20000+RUNNER_PARALLEL-1, with prlimit and nonet.
ENV PORT=8080 RUNNER_SANDBOX=1 RUNNER_UID_BASE=20000 RUNNER_NONET=/usr/local/bin/nonet RUNNER_PARALLEL=4 NODE_ENV=production
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD curl -fsS http://127.0.0.1:8080/health || exit 1
# tini is PID 1: it reaps processes orphaned by learner programs (node would leave them as zombies,
# which use up the pid limit and the per-uid process limit).
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "runner/server.mjs"]
