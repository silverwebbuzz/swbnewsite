# Production nginx: TLS (Cloudflare origin certificate), security headers, 410 list, static admin assets.
FROM swb-php:prod AS assets
FROM nginx:1.29-alpine
COPY --from=assets /var/www/backend/public /var/www/backend/public
COPY docker/prod/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/prod/cloudflare-ips.conf docker/prod/headers-site.conf docker/prod/headers-admin.conf /etc/nginx/snippets/
COPY docker/nginx/gone.map /etc/nginx/gone.map
