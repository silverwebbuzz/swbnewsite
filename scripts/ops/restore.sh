#!/usr/bin/env bash
# Restores a database dump and the media mirror made by backup.sh, then refreshes the site.
#   scripts/ops/restore.sh backups/db/swb-20261210T021500Z.sql.gz [backups/media]
# Local (dev) stack: COMPOSE_FILE_ARGS="" scripts/ops/restore.sh …
# This REPLACES the current database. Take a fresh backup first.
set -euo pipefail
cd "$(dirname "$0")/../.."

DUMP="${1:?usage: restore.sh <dump.sql.gz> [media-dir]}"
MEDIA="${2:-}"
read -r -a COMPOSE <<< "docker compose ${COMPOSE_FILE_ARGS--f docker-compose.prod.yml --env-file .env.production}"

gzip -t "$DUMP"
echo "==> Database from $DUMP"
gunzip -c "$DUMP" | "${COMPOSE[@]}" exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot swb'
"${COMPOSE[@]}" exec -T php php artisan migrate --force

if [ -n "$MEDIA" ]; then
  echo "==> Media from $MEDIA"
  tar -C "$(dirname "$MEDIA")" -cf - "$(basename "$MEDIA")" | "${COMPOSE[@]}" exec -T php sh -c 'mkdir -p storage/app/public && tar -C storage/app/public -xf -'
fi

echo "==> Clearing caches and refreshing every page"
"${COMPOSE[@]}" exec -T php php artisan optimize:clear
"${COMPOSE[@]}" exec -T php php artisan optimize
"${COMPOSE[@]}" exec -T php php artisan tinker --execute 'App\Jobs\RevalidateFrontend::dispatchSync(["site","pages","paths","sitemap"]);' || echo "(site not running yet: it reads fresh data when it starts)"
echo "==> Restored"
