#!/bin/sh
# Installs the dependencies when they are missing or older than the lock file, then runs the command.
set -e
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci
fi
exec "$@"
