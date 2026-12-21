#!/bin/sh
# Prepares the project in the mounted folder, then runs the command.
# It never writes a secret to Git: `.env` and the key it gets are ignored files.
set -e
cd /var/www/html
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

[ -f .env ] || cp .env.example .env
if [ ! -f vendor/autoload.php ] || [ composer.lock -nt vendor/autoload.php ]; then
  composer install --no-progress --no-ansi --prefer-dist --quiet
fi
grep -q '^APP_KEY=.\+' .env || php artisan key:generate --force --no-interaction

# The test run uses its own database, created here when it is missing.
if [ -n "$PREPARE_TEST_DB" ]; then
  php -r '(new PDO("mysql:host=" . getenv("DB_HOST"), getenv("DB_USERNAME"), getenv("DB_PASSWORD")))->exec("CREATE DATABASE IF NOT EXISTS aura_test");'
fi
if [ -n "$RUN_MIGRATIONS" ]; then
  php artisan migrate --force --no-interaction
fi

# The health check of the other services waits for this file.
touch /tmp/aura-ready
exec "$@"
