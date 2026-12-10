#!/usr/bin/env bash
# Backs up the database (compressed dump, 14 daily copies kept) and mirrors the media library.
# Run daily from cron on the server, e.g.:
#   15 2 * * * cd /srv/swb && scripts/ops/backup.sh >> backups/backup.log 2>&1
# Off-server copy: set RCLONE_REMOTE (any rclone remote, e.g. "b2:swb-backups") and install rclone.
# Local (dev) stack: COMPOSE_FILE_ARGS="" scripts/ops/backup.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

read -r -a COMPOSE <<< "docker compose ${COMPOSE_FILE_ARGS--f docker-compose.prod.yml --env-file .env.production}"
DEST="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$DEST/db" "$DEST/media"

echo "[$STAMP] database"
"${COMPOSE[@]}" exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump --single-transaction --quick --routines --no-tablespaces -uroot swb' \
  | gzip -9 > "$DEST/db/swb-$STAMP.sql.gz.part"
mv "$DEST/db/swb-$STAMP.sql.gz.part" "$DEST/db/swb-$STAMP.sql.gz"
gzip -t "$DEST/db/swb-$STAMP.sql.gz"
find "$DEST/db" -name 'swb-*.sql.gz' -mtime +"$KEEP_DAYS" -delete

echo "[$STAMP] media (file names carry a content hash, so a mirror is enough)"
"${COMPOSE[@]}" exec -T php tar -C storage/app/public -cf - media | tar -C "$DEST" -xf -

if [ -n "${RCLONE_REMOTE:-}" ]; then
  echo "[$STAMP] off-server copy to $RCLONE_REMOTE"
  rclone copy "$DEST/db" "$RCLONE_REMOTE/db" --max-age 48h
  rclone copy "$DEST/media" "$RCLONE_REMOTE/media"
fi

echo "[$STAMP] done: $(du -sh "$DEST/db/swb-$STAMP.sql.gz" | cut -f1) database, $(find "$DEST/media" -type f | wc -l | tr -d ' ') media files"
