#!/usr/bin/env bash
# docker compose for production: deploy/compose.sh ps | logs -f web | exec app php artisan admin:create
set -euo pipefail
. "$(dirname "$0")/lib.sh"
compose "$@"
