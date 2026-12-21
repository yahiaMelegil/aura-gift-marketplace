# Development image for the backend (PHP-FPM). The source is not copied in: docker-compose.yml mounts it.
# Versions are pinned. To upgrade, change the tag, rebuild, and run the checks.
FROM composer:2.11.4 AS composer

FROM php:8.4.29-fpm-bookworm

# gd with WebP (the pictures uploaded from the admin panel are converted to WebP), exif (spatie/image needs it),
# pdo_mysql, and the ones Laravel and its packages ask for. mbstring, tokenizer, xml, ctype and fileinfo ship with the image.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      git unzip \
      libfreetype6-dev libjpeg62-turbo-dev libpng-dev libwebp-dev libzip-dev libicu-dev \
 && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
 && docker-php-ext-install -j"$(nproc)" gd exif pdo_mysql bcmath intl zip pcntl opcache \
 && rm -rf /var/lib/apt/lists/*

COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY php.ini /usr/local/etc/php/conf.d/zz-aura.ini

# The container runs as the host user, who has no home directory here. The cache folder is world-writable so a
# named volume mounted on it is writable for any user id.
ENV HOME=/tmp COMPOSER_HOME=/tmp/composer COMPOSER_CACHE_DIR=/tmp/composer-cache COMPOSER_NO_INTERACTION=1
RUN mkdir -p /tmp/composer-cache && chmod 777 /tmp/composer-cache

COPY --chmod=755 entrypoint.sh /usr/local/bin/backend-entrypoint
WORKDIR /var/www/html
ENTRYPOINT ["backend-entrypoint"]
CMD ["php-fpm"]
