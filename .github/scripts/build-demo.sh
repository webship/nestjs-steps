#!/usr/bin/env bash
# The demo of this pack for one line of NestJS, made from nothing at each run. In Node.js 24's official image (by its
# digest), the framework's own command-line tool makes its skeleton (nest new); the demo's modules (demo/src,
# demo/views) go over it; the packages of demo/packages.json are added at their exact versions; nest build compiles
# it. Then it runs as the docs' own Dockerfile runs an app, node as the container's first process: the whole demo on
# Express (node dist/main), and its API on Fastify (node dist/main-fastify), each with its API under /v1:
#   12   NestJS 12, the latest: http://127.0.0.1:8580 (Express), http://127.0.0.1:8590 (Fastify)
#   11   NestJS 11, the last of 11: http://127.0.0.1:8581 (Express), http://127.0.0.1:8591 (Fastify)
# The accounts' passwords come from NESTJS_ADMIN_PASSWORD and NESTJS_EDITOR_PASSWORD, which go to the containers by
# their names, never on a command line. The app and npm's cache are in demo-app/ (remove-demo.sh removes them).
#
#   bash .github/scripts/build-demo.sh 12|11
set -euo pipefail
LINE="${1:-12}"
# NEW_FLAGS: asked nothing, the command-line tool of 12 sets up an observability package (@nestjs/observe) and the
# framework's agent skills (CLAUDE.md and the skills of three coding agents); the demo runs neither, so they are left
# out, as the Workspace's NestJS plugin leaves them out. The tool of 11 adds neither, and has no such flags.
case "${LINE}" in
  12) PORT=8580 ; FASTIFY_PORT=8590 ; NEW_FLAGS=' --no-observe --skip-skills' ;;
  11) PORT=8581 ; FASTIFY_PORT=8591 ; NEW_FLAGS='' ;;
  *) echo "No line ${LINE}: the demo has 12 and 11." ; exit 1 ;;
esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IMAGE='docker.io/library/node:24-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530'
for name in NESTJS_ADMIN_PASSWORD NESTJS_EDITOR_PASSWORD ; do
  [ -n "${!name:-}" ] || { echo "Set ${name} first: the demo's account takes its password from it, and so does the suite." ; exit 1 ; }
done
CLI="$(node -p "require('${ROOT}/demo/packages.json').lines['${LINE}'].cli")"
PACKAGES="$(node -p "Object.entries(require('${ROOT}/demo/packages.json').lines['${LINE}'].packages).map(([n, v]) => n + '@' + v).join(' ')")"
WORK="${ROOT}/demo-app"
APP="${WORK}/${LINE}/app"

# A command in the image, as this machine's user, in demo-app/ (mounted at /w), with npm's cache there.
in_node() {
  docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp/home -e npm_config_cache=/w/.npm-cache \
    -e npm_config_update_notifier=false -e npm_config_fund=false -e npm_config_audit=false \
    -v "${WORK}:/w" -w "/w/$1" "${IMAGE}" bash -c "$2" < /dev/null
}

for name in "nestjs-steps-${LINE}" "nestjs-steps-${LINE}-fastify" ; do docker rm -f "${name}" > /dev/null 2>&1 || true ; done
rm -rf "${WORK:?}/${LINE:?}"
mkdir -p "${WORK}/${LINE}" "${WORK}/.npm-cache"

echo "NestJS ${LINE}: the skeleton of the command-line tool, @nestjs/cli ${CLI} (nest new)."
in_node "${LINE}" "npx --yes @nestjs/cli@${CLI} new app --package-manager npm --skip-git${NEW_FLAGS} > nest-new.log 2>&1" \
  || { tail -20 "${WORK}/${LINE}/nest-new.log" ; echo "nest new failed." ; exit 1 ; }
echo "The demo's packages: ${PACKAGES}."
in_node "${LINE}/app" "npm install --save-exact ${PACKAGES} > ../npm-install.log 2>&1" \
  || { tail -20 "${WORK}/${LINE}/npm-install.log" ; echo "npm install failed." ; exit 1 ; }
# The skeleton's own example (its service, and the tests of its "Hello World!") gives way to the demo's modules.
rm -rf "${APP:?}/src/app.service.ts" "${APP:?}/src/app.controller.spec.ts" "${APP:?}/test"
cp -r "${ROOT}/demo/src/." "${APP}/src/"
cp -r "${ROOT}/demo/views" "${APP}/"
in_node "${LINE}/app" "npx nest build > ../nest-build.log 2>&1" \
  || { tail -30 "${WORK}/${LINE}/nest-build.log" ; echo "nest build failed." ; exit 1 ; }
version() { node -p "require('${APP}/node_modules/$1/package.json').version" ; }
echo "Built: @nestjs/core $(version @nestjs/core), @nestjs/platform-express $(version @nestjs/platform-express), @nestjs/platform-fastify $(version @nestjs/platform-fastify), @nestjs/swagger $(version @nestjs/swagger) (Swagger UI $(version swagger-ui-dist)), @nestjs/terminus $(version @nestjs/terminus), TypeScript $(version typescript)."

start() {
  docker run -d --name "$1" --user "$(id -u):$(id -g)" -e HOME=/tmp -e NESTJS_ADMIN_PASSWORD -e NESTJS_EDITOR_PASSWORD \
    -v "${APP}:/app" -w /app -p "127.0.0.1:$2:3000" "${IMAGE}" node "$3" > /dev/null
}
start "nestjs-steps-${LINE}" "${PORT}" dist/main
start "nestjs-steps-${LINE}-fastify" "${FASTIFY_PORT}" dist/main-fastify
for port in "${PORT}" "${FASTIFY_PORT}" ; do
  for _ in $(seq 1 120) ; do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${port}/v1/health")" = 200 ] && continue 2
    sleep 0.5
  done
  docker logs --tail 30 "nestjs-steps-${LINE}" 2>&1 ; docker logs --tail 30 "nestjs-steps-${LINE}-fastify" 2>&1
  echo "The demo did not answer on http://127.0.0.1:${port}/v1/health in 60 s." ; exit 1
done
echo "The demo of NestJS $(version @nestjs/core) is up: http://127.0.0.1:${PORT} (Express), http://127.0.0.1:${FASTIFY_PORT} (Fastify)."
