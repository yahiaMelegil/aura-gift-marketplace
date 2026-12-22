#!/usr/bin/env bash
# Runs on the server, from the folder of the new release: build, back up, migrate, start, check.
# deploy/push.sh calls it. Usage: release.sh [release-name]
set -euo pipefail
. "$(dirname "$0")/lib.sh"
export AURA_RELEASE=${1:-local}

echo "== build $AURA_RELEASE"
compose build app web
echo "== database"
compose up -d --wait db
# A running site means there is data: copy it before the migrations touch it.
if [ -f "$AURA_HOME/release" ]; then
  echo "== backup before migrating"
  "$DEPLOY_DIR/backup.sh"
fi
echo "== migrate"
compose run --rm -T app php artisan migrate --force --no-interaction
echo "== start"
compose up -d --remove-orphans
echo "== health"
for attempt in $(seq 1 30); do
  if compose exec -T web wget -qO- http://127.0.0.1:2015/api/v1/health 2>/dev/null | grep -q '"status":"ok"'; then
    echo "$AURA_RELEASE" > "$AURA_HOME/release"
    echo "release $AURA_RELEASE is up"
    exit 0
  fi
  sleep 2
done
compose ps
compose logs --tail 50 app web
die "the API did not answer. The previous release is recorded in $AURA_HOME/release; see docs/deploy.md."
