#!/bin/sh
# Production start: check the settings, cache them from the container's environment, then run the command.
set -e
cd /var/www/html

[ -n "$APP_KEY" ] || { echo "APP_KEY is empty: create the server's .env with deploy/init-env.sh" >&2; exit 1; }

php artisan config:cache --no-interaction >/dev/null
php artisan route:cache --no-interaction >/dev/null
php artisan event:cache --no-interaction >/dev/null

exec "$@"
