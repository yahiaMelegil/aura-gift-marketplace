#!/usr/bin/env bash
# Run the whole production stack on this computer (no domain, no certificate), check it, then back it up, destroy
# its data and restore it. Used before a deployment and by CI. Needs Docker; uses ports 8088 and 8443.
# It only ever touches its own project "aura-rehearsal" and a temporary folder.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
export AURA_PROJECT=aura-rehearsal
AURA_HOME=$(mktemp -d)
export AURA_HOME AURA_ENV_FILE="$AURA_HOME/.env"
unset AURA_RELEASE

cleanup() {
  [ -f "$AURA_ENV_FILE" ] && "$here/compose.sh" down -v --remove-orphans >/dev/null 2>&1
  rm -rf -- "$AURA_HOME"
}
trap cleanup EXIT

# The server's own script creates the .env, then it is pointed at this computer.
printf '%s\n' rehearsal rehearsal@example.test not-a-real-token https://front.example.test | "$here/init-env.sh" >/dev/null
sed -i \
  -e 's|^SITE_ADDRESS=.*|SITE_ADDRESS=http://localhost|' \
  -e 's|^TLS_SNIPPET=.*|TLS_SNIPPET=plain|' \
  -e 's|^APP_URL=.*|APP_URL=http://localhost:8088|' \
  -e 's|^MEDIA_BASE_URL=.*|MEDIA_BASE_URL=http://localhost:8088/media|' \
  -e "s|^CORS_ALLOWED_ORIGIN_PATTERNS=.*|CORS_ALLOWED_ORIGIN_PATTERNS='#^https://aura-[a-z0-9]{9}-me\\\\.vercel\\\\.app\$#'|" \
  "$AURA_ENV_FILE"
printf 'HTTP_PORT=8088\nHTTPS_PORT=8443\n' >> "$AURA_ENV_FILE"

check() { # description, command...
  local what=$1; shift
  if "$@" >/dev/null 2>&1; then echo "ok   $what"; else echo "FAIL $what" >&2; exit 1; fi
}
app() { "$here/compose.sh" exec -T app "$@"; }
sql() { "$here/compose.sh" exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot --default-character-set=utf8mb4 -N "$MYSQL_DATABASE" -e "$0"' "$1"; }
url=http://localhost:8088
# The headers are read whole first: `grep -q` on a pipe can end it early, which pipefail reports as a failure.
allowed() {
  local headers
  headers=$(curl -s -D - -o /dev/null -H "Origin: $1" "$url/api/v1/health" | tr -d '\r')
  grep -qixF "access-control-allow-origin: $1" <<<"$headers"
}

"$here/release.sh" rehearsal

check "health through Caddy" bash -c "curl -fsS $url/api/v1/health | grep -q '\"status\":\"ok\"'"
check "admin route asks for a token" test "$(curl -s -o /dev/null -w '%{http_code}' "$url/api/v1/admin/auth/me")" = 401
check "CORS: the frontend address" allowed https://front.example.test
check "CORS: the project's preview pattern" allowed https://aura-a1b2c3d4e-me.vercel.app
check "CORS: another vercel.app is refused" bash -c "! curl -s -D - -o /dev/null -H 'Origin: https://other.vercel.app' $url/api/v1/health | grep -qi access-control-allow-origin"
check "no debug, production environment" app php -r 'exit(getenv("APP_DEBUG")==="false" && getenv("APP_ENV")==="production" ? 0 : 1);'
check "no development tools in the image" app sh -c '! command -v composer && ! command -v git && [ ! -e vendor/bin/pest ] && [ ! -e vendor/bin/pint ] && [ ! -e .env ] && [ ! -d tests ]'
check "opcache never rechecks files" app php -r 'exit(extension_loaded("Zend OPcache") && ini_get("opcache.validate_timestamps")==="0" ? 0 : 1);'
for service in queue scheduler; do
  check "$service is running" bash -c "'$here/compose.sh' ps --status running --services | grep -qx $service"
done
check "the DuckDNS certificate settings load" "$here/compose.sh" exec -T -e TLS_SNIPPET=duckdns -e SITE_ADDRESS=rehearsal.duckdns.org -e DUCKDNS_TOKEN=00000000-0000-0000-0000-000000000000 web caddy validate --config /etc/caddy/Caddyfile

echo "== backup, destroy, restore"
sql "INSERT INTO cache VALUES ('marker','هدية',2000000000)"
app sh -c 'mkdir -p storage/app/media/1 && printf picture > storage/app/media/1/marker.txt'
check "a picture is served from /media" test "$(curl -fsS $url/media/1/marker.txt)" = picture
"$here/backup.sh" >/dev/null
db=$(ls "$AURA_HOME"/backups/db-*.sql.gz)
media=$(ls "$AURA_HOME"/backups/media-*.tar.gz)
cp "$db" "$AURA_HOME/keep-db.sql.gz"; cp "$media" "$AURA_HOME/keep-media.tar.gz"
# Lose everything the way a reclaimed server does: containers and volumes.
"$here/compose.sh" down -v >/dev/null 2>&1
"$here/release.sh" rehearsal >/dev/null
check "the new server starts empty" test -z "$(sql "SELECT value FROM cache WHERE \`key\`='marker'")"
sleep 1 # backup names carry the second they were taken
echo restore | "$here/restore.sh" "$AURA_HOME/keep-db.sql.gz" "$AURA_HOME/keep-media.tar.gz" >/dev/null
for attempt in $(seq 1 30); do curl -fsS $url/api/v1/health >/dev/null 2>&1 && break; sleep 2; done
check "the database row came back, Arabic intact" test "$(sql "SELECT value FROM cache WHERE \`key\`='marker'")" = هدية
check "the picture came back" test "$(curl -fsS $url/media/1/marker.txt)" = picture
echo "rehearsal passed"
