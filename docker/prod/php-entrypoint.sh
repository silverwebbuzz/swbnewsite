#!/bin/sh
# Caches config, routes, views and events from the runtime .env, then runs the given command
# (php-fpm, the queue worker or the scheduler). Migrations run from scripts/deploy.sh, not here.
set -e
mkdir -p storage/app/public/media storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs
php artisan optimize --quiet
exec "$@"
