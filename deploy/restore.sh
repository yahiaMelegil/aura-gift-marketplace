#!/usr/bin/env bash
# On the server: REPLACE the database and the pictures with a backup.
# Usage: deploy/restore.sh db-STAMP.sql.gz media-STAMP.tar.gz
# It asks first, and copies what is there now before replacing it.
set -euo pipefail
. "$(dirname "$0")/lib.sh"
db=${1:?usage: restore.sh db-STAMP.sql.gz media-STAMP.tar.gz}
media=${2:?usage: restore.sh db-STAMP.sql.gz media-STAMP.tar.gz}
gzip -t "$db" "$media"
db=$(realpath "$db"); media=$(realpath "$media")

read -rp "This replaces the database and pictures of '$AURA_PROJECT'. Type restore to continue: " answer
[ "$answer" = restore ] || die "nothing changed"

compose up -d --wait db
"$DEPLOY_DIR/backup.sh"
compose stop web app queue scheduler

compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -e "DROP DATABASE \`$MYSQL_DATABASE\`; CREATE DATABASE \`$MYSQL_DATABASE\`"'
gunzip -c "$db" | compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot "$MYSQL_DATABASE"'
compose run --rm -T --no-deps --entrypoint sh app -c 'find /var/www/html/storage/app/media -mindepth 1 -delete && tar -C /var/www/html/storage/app/media -xzf -' < "$media"

compose run --rm -T app php artisan migrate --force --no-interaction
compose up -d
echo "restored"
