#!/usr/bin/env bash
# Backs up the database (compressed dump, KEEP_DAYS daily copies) and mirrors the media library.
#   On the server (root or the site user), daily from root's crontab:
#     15 2 * * * /home/silverwebbuzz_in/swbnewsite/scripts/ops/backup.sh >> /home/silverwebbuzz_in/swb-backups/backup.log 2>&1
#   On the build machine (local Docker stack), e.g. to move the content to the server:
#     scripts/ops/backup.sh --docker          writes to ./backups
# Off-server copy: set RCLONE_REMOTE in .env.production (any rclone remote) and install rclone.
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

if [ "${1:-}" = "--docker" ]; then
  DEST="${BACKUP_DIR:-./backups}"
  mkdir -p "$DEST/db" "$DEST/media"
  echo "[$STAMP] database (local Docker stack)"
  docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump --single-transaction --quick --routines --no-tablespaces -uroot swb' \
    | gzip -9 > "$DEST/db/swb-$STAMP.sql.gz.part"
  mv "$DEST/db/swb-$STAMP.sql.gz.part" "$DEST/db/swb-$STAMP.sql.gz"
  gzip -t "$DEST/db/swb-$STAMP.sql.gz"
  echo "[$STAMP] media"
  docker compose exec -T php tar -C storage/app/public -cf - media | tar -C "$DEST" -xf -
  echo "[$STAMP] done: $DEST/db/swb-$STAMP.sql.gz ($(du -sh "$DEST/db/swb-$STAMP.sql.gz" | cut -f1)), $(find "$DEST/media" -type f | wc -l | tr -d ' ') media files"
  exit 0
fi

. scripts/ops/lib.sh
swb_as_site_user "$SCRIPT" "$@"

DEST="$BACKUP_DIR"
umask 077
mkdir -p "$DEST/db" "$DEST/media"
CNF="$(swb_db_client_file)"
trap 'rm -f "$CNF"' EXIT

echo "[$STAMP] database"
mysqldump --defaults-extra-file="$CNF" --single-transaction --quick --routines --no-tablespaces "$(swb_db_name)" \
  | gzip -9 > "$DEST/db/swb-$STAMP.sql.gz.part"
mv "$DEST/db/swb-$STAMP.sql.gz.part" "$DEST/db/swb-$STAMP.sql.gz"
gzip -t "$DEST/db/swb-$STAMP.sql.gz"
find "$DEST/db" -name 'swb-*.sql.gz' -mtime +"${KEEP_DAYS:-14}" -delete

echo "[$STAMP] media (file names carry a content hash, so a mirror is enough)"
tar -C backend/storage/app/public -cf - media | tar -C "$DEST" -xf -

if [ -n "${RCLONE_REMOTE:-}" ]; then
  echo "[$STAMP] off-server copy to $RCLONE_REMOTE"
  rclone copy "$DEST/db" "$RCLONE_REMOTE/db" --max-age 48h
  rclone copy "$DEST/media" "$RCLONE_REMOTE/media"
fi

echo "[$STAMP] done: $(du -sh "$DEST/db/swb-$STAMP.sql.gz" | cut -f1) database, $(find "$DEST/media" -type f | wc -l | tr -d ' ') media files"
