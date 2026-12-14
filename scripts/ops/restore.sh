#!/usr/bin/env bash
# Restores a database dump and a media folder made by backup.sh, then refreshes the site.
# This REPLACES the current database. Take a fresh backup first.
#   On the server (root or the site user):
#     scripts/ops/restore.sh /home/silverwebbuzz_in/swb-backups/db/swb-<stamp>.sql.gz [/home/silverwebbuzz_in/swb-backups/media]
#   On the build machine (local Docker stack, e.g. the quarterly restore test):
#     scripts/ops/restore.sh --docker backups/db/swb-<stamp>.sql.gz [backups/media]
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
ARGS=("$@")
for i in "${!ARGS[@]}"; do
  case "${ARGS[$i]}" in --docker) ;; /*) ;; *) ARGS[$i]="$(cd "$(dirname "${ARGS[$i]}")" && pwd)/$(basename "${ARGS[$i]}")" ;; esac
done
cd "$(dirname "$SCRIPT")/../.."

if [ "${ARGS[0]:-}" = "--docker" ]; then
  DUMP="${ARGS[1]:?usage: restore.sh --docker <dump.sql.gz> [media-dir]}"
  MEDIA="${ARGS[2]:-}"
  gzip -t "$DUMP"
  echo "==> Database from $DUMP (local Docker stack)"
  gunzip -c "$DUMP" | docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot swb'
  docker compose exec -T php php artisan migrate --force
  if [ -n "$MEDIA" ]; then
    echo "==> Media from $MEDIA"
    tar -C "$(dirname "$MEDIA")" -cf - "$(basename "$MEDIA")" | docker compose exec -T php sh -c 'mkdir -p storage/app/public && tar -C storage/app/public -xf -'
  fi
  docker compose exec -T php php artisan optimize:clear
  docker compose exec -T php php artisan tinker --execute 'App\Jobs\RevalidateFrontend::dispatchSync(["site","pages","paths","sitemap"]);' || true
  echo "==> Restored"
  exit 0
fi

. scripts/ops/lib.sh
swb_as_site_user "$SCRIPT" "${ARGS[@]}"

DUMP="${ARGS[0]:?usage: restore.sh <dump.sql.gz> [media-dir]}"
MEDIA="${ARGS[1]:-}"
CNF="$(swb_db_client_file)"
trap 'rm -f "$CNF"' EXIT

gzip -t "$DUMP"
echo "==> Database from $DUMP"
gunzip -c "$DUMP" | mysql --defaults-extra-file="$CNF" "$(swb_db_name)"
"$PHP_BIN" backend/artisan migrate --force

if [ -n "$MEDIA" ]; then
  echo "==> Media from $MEDIA"
  mkdir -p backend/storage/app/public/media
  tar -C "$MEDIA" -cf - . | tar -C backend/storage/app/public/media -xf -
fi

echo "==> Clearing caches and refreshing every page"
"$PHP_BIN" backend/artisan optimize:clear
"$PHP_BIN" backend/artisan optimize
"$PHP_BIN" backend/artisan tinker --execute 'App\Jobs\RevalidateFrontend::dispatchSync(["site","pages","paths","sitemap"]);' \
  || echo "(the site is not running yet: it reads fresh data when it is built)"
echo "==> Restored"
