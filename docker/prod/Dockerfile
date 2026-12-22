# Production images for the backend. Two targets built from the repository root:
#   app  PHP-FPM with the code and its production dependencies inside (also runs the queue and the scheduler)
#   web  Caddy with the DuckDNS module: HTTPS, pictures, and FastCGI to app
# No Composer, no Git, no test tools and no source mount in the final images. Versions are pinned.
FROM composer:2.11.4 AS composer

FROM php:8.4.29-fpm-bookworm AS php-base
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      libfreetype6-dev libjpeg62-turbo-dev libpng-dev libwebp-dev libzip-dev libicu-dev \
 && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
 && docker-php-ext-install -j"$(nproc)" gd exif pdo_mysql bcmath intl zip pcntl opcache \
 && rm -rf /var/lib/apt/lists/*
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/prod/php.ini /usr/local/etc/php/conf.d/zz-aura.ini

# Dependencies: built apart, so Composer and unzip never reach the final image.
FROM php-base AS vendor
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/html
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --prefer-dist --no-scripts --no-autoloader
COPY backend/ ./
RUN mkdir -p bootstrap/cache storage/framework/views storage/framework/cache/data \
 && composer dump-autoload --no-dev --optimize --no-interaction

FROM php-base AS app
WORKDIR /var/www/html
COPY --from=vendor /var/www/html ./
# The code stays read-only for PHP; only these folders are written.
RUN mkdir -p storage/app/media storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
 && chown -R www-data:www-data storage bootstrap/cache
COPY --chmod=755 docker/prod/entrypoint.sh /usr/local/bin/aura-entrypoint
USER www-data
ENTRYPOINT ["aura-entrypoint"]
CMD ["php-fpm"]

FROM caddy:2.11.9-builder AS caddy-build
# The module has no releases, so a commit is pinned.
RUN xcaddy build --with github.com/caddy-dns/duckdns@86ea11d23d37c85f3900a8c3093405e2bcd68d2e

FROM caddy:2.11.9 AS web
COPY --from=caddy-build /usr/bin/caddy /usr/bin/caddy
COPY docker/prod/Caddyfile /etc/caddy/Caddyfile
# Only the front controller and static files: PHP runs in app.
COPY backend/public/ /var/www/html/public/
