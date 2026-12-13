# Production image for the Laravel backend (php-fpm, queue worker and scheduler).
# Build from the repository root: docker compose -f docker-compose.prod.yml build
FROM php:8.6-fpm-alpine AS base
COPY --from=mlocati/php-extension-installer:latest /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql intl zip gd exif bcmath opcache pcntl redis imagick \
 && apk add --no-cache mysql-client libavif libwebp
COPY docker/prod/php.ini /usr/local/etc/php/conf.d/zz-app.ini
COPY docker/php/zz-pool.conf /usr/local/etc/php-fpm.d/zz-pool.conf

FROM base AS build
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/backend
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress
COPY backend/ ./
RUN rm -f .env bootstrap/cache/*.php && composer dump-autoload --no-dev --optimize --classmap-authoritative --no-scripts \
 && APP_KEY=base64:$(head -c 32 /dev/urandom | base64) php artisan package:discover --ansi \
 && APP_KEY=base64:$(head -c 32 /dev/urandom | base64) php artisan filament:assets \
 && rm -rf tests storage/logs/* storage/framework/cache/data/* storage/framework/sessions/* storage/framework/views/* bootstrap/cache/*.php

FROM base
WORKDIR /var/www/backend
COPY --from=build --chown=www-data:www-data /var/www/backend /var/www/backend
COPY --chmod=755 docker/prod/php-entrypoint.sh /usr/local/bin/swb-entrypoint
USER www-data
ENTRYPOINT ["swb-entrypoint"]
CMD ["php-fpm"]
