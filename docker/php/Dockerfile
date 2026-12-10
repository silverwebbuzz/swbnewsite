# PHP-FPM image for the Laravel backend (also used by queue + scheduler).
FROM php:8.5-fpm-alpine

ARG UID=1000
ARG GID=1000

COPY --from=mlocati/php-extension-installer:latest /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql mysqli intl zip gd exif bcmath opcache pcntl redis imagick \
 && apk add --no-cache git unzip mysql-client libavif libwebp

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY php.ini /usr/local/etc/php/conf.d/zz-app.ini
COPY zz-pool.conf /usr/local/etc/php-fpm.d/zz-pool.conf

# Run as the host user's uid so bind-mounted files stay owned by you.
RUN addgroup -g ${GID} app 2>/dev/null || true \
 && adduser -D -u ${UID} -G $(getent group ${GID} | cut -d: -f1) app 2>/dev/null || true \
 && sed -i "s/^user = .*/user = ${UID}/; s/^group = .*/group = ${GID}/" /usr/local/etc/php-fpm.d/www.conf

WORKDIR /var/www/backend
USER ${UID}:${GID}
