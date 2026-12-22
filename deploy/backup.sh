#!/usr/bin/env bash
# On the server: dump the database and pack the uploaded pictures into $AURA_HOME/backups.
# A backup on the same machine does not survive losing the machine: fetch it with deploy/pull-backups.sh.
set -euo pipefail
. "$(dirname "$0")/lib.sh"
dir=$AURA_HOME/backups
mkdir -p "$dir"
umask 077
stamp=$(date -u +%Y%m%dT%H%M%SZ)

compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --routines --triggers --no-tablespaces "$MYSQL_DATABASE"' \
  | gzip > "$dir/db-$stamp.sql.gz.part"
compose run --rm -T --no-deps --entrypoint tar app -C /var/www/html/storage/app/media -czf - . > "$dir/media-$stamp.tar.gz.part"
gzip -t "$dir/db-$stamp.sql.gz.part" "$dir/media-$stamp.tar.gz.part"
mv "$dir/db-$stamp.sql.gz.part" "$dir/db-$stamp.sql.gz"
mv "$dir/media-$stamp.tar.gz.part" "$dir/media-$stamp.tar.gz"

keep=$(sed -n 's/^BACKUP_KEEP_DAYS=\([0-9]\+\).*/\1/p' "$AURA_ENV_FILE")
find "$dir" -maxdepth 1 -type f \( -name 'db-*.sql.gz' -o -name 'media-*.tar.gz' \) -mtime +"${keep:-14}" -delete
echo "backup $stamp written to $dir"
