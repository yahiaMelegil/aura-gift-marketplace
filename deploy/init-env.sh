#!/usr/bin/env bash
# On the server: create /opt/aura/.env with random secrets. It asks for the name, the email and the DuckDNS token
# (typed hidden). It never overwrites an existing file.
set -euo pipefail
. "$(dirname "$0")/lib.sh"
[ ! -e "$AURA_ENV_FILE" ] || die "$AURA_ENV_FILE already exists; edit it instead"

read -rp "DuckDNS name (without .duckdns.org): " name
[[ $name =~ ^[a-z0-9-]+$ ]] || die "letters, digits and hyphens only"
read -rp "Email for the certificate: " email
read -rsp "DuckDNS token (hidden): " token; echo
read -rp "Frontend address (https://PROJECT.vercel.app): " front

umask 077
value() { printf '%s' "$1" | sed 's/[&|\\]/\\&/g'; }
sed \
  -e "s|CHANGE.duckdns.org|$name.duckdns.org|g" \
  -e "s|https://CHANGE.vercel.app|$(value "$front")|g" \
  -e "s|^ACME_EMAIL=.*|ACME_EMAIL=$(value "$email")|" \
  -e "s|^DUCKDNS_TOKEN=.*|DUCKDNS_TOKEN=$(value "$token")|" \
  -e "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32 | sed 's/[&|\\]/\\&/g')|" \
  -e "s|^DB_PASSWORD=.*|DB_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=$(openssl rand -hex 24)|" \
  "$DEPLOY_DIR/env.example" > "$AURA_ENV_FILE"
echo "Created $AURA_ENV_FILE. Keep a private copy of it somewhere else: a rebuilt server needs it."
