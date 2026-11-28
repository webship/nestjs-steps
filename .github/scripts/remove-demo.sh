#!/usr/bin/env bash
# Removes the demo of build-demo.sh: its containers, and its app in demo-app/ (with npm's cache once no line is left).
#   bash .github/scripts/remove-demo.sh [12] [11]     (both lines when none is named)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
LINES=("$@") ; [ "${#LINES[@]}" -gt 0 ] || LINES=(12 11)
for line in "${LINES[@]}" ; do
  case "${line}" in 12|11) ;; *) echo "No line ${line}: the demo has 12 and 11." ; continue ;; esac
  for name in "nestjs-steps-${line}" "nestjs-steps-${line}-fastify" ; do
    docker rm -f "${name}" > /dev/null 2>&1 && echo "Removed the container ${name}."
  done
  [ -d "${ROOT}/demo-app/${line}" ] && rm -rf "${ROOT:?}/demo-app/${line:?}" && echo "Removed demo-app/${line}."
done
if [ -d "${ROOT}/demo-app" ] && [ ! -d "${ROOT}/demo-app/12" ] && [ ! -d "${ROOT}/demo-app/11" ] ; then
  rm -rf "${ROOT:?}/demo-app" && echo "Removed demo-app/."
fi
exit 0
