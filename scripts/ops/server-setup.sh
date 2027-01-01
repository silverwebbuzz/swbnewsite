#!/usr/bin/env bash
# One-time preparation of the Webuzo server for the site (run as root from the repository folder,
# after .env.production and backend/.env are filled in). Safe to run again. See docs/launch.md.
# It does not touch the domain's routing: that is scripts/ops/apache-config.sh, later.
#   1. PHP: checks the extensions the site needs.
#   2. Files: ownership by the site user, readable by Apache where it serves files, secrets private.
#   3. PM2: the site user's own PM2, started at boot (root's PM2 and its apps are left alone).
#   4. Backups folder, and the internal Apache listener for Laravel.
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
. scripts/ops/lib.sh
swb_require_root

HOME_DIR="$(getent passwd "$SWB_USER" | cut -d: -f6)"
PHP_DIR="$(dirname "$(dirname "$PHP_BIN")")"
PHP_SERVICE="php-fpm$(basename "$PHP_DIR" | tr -dc '0-9')"

echo "==> PHP $("$PHP_BIN" -r 'echo PHP_VERSION;') ($PHP_BIN)"
# The list is read once into a variable: piping php straight into "grep -q" fails at random under
# pipefail, because grep stops reading at the first match.
modules="$("$PHP_BIN" -m 2>/dev/null)"
# An earlier version of this script turned on imagick, which cannot load here (font library clash).
if [ -f "$PHP_DIR/etc/php.d/zz-swbnewsite-imagick.ini" ]; then
  rm -f "$PHP_DIR/etc/php.d/zz-swbnewsite-imagick.ini"
  systemctl restart "$PHP_SERVICE"
fi
missing=""
for ext in pdo_mysql intl zip gd exif bcmath pcntl mbstring fileinfo sodium "Zend OPcache"; do
  grep -qix "$ext" <<<"$modules" || missing="$missing $ext"
done
if [ -n "$missing" ]; then
  echo "Missing PHP extensions:$missing. Turn them on in Webuzo (PHP extensions for $(basename "$PHP_DIR")) and run again." >&2
  exit 1
fi
# Image sizes are made with GD (backend/app/Support/MediaVariants.php).
"$PHP_BIN" -r '$i = gd_info(); exit(!empty($i["WebP Support"]) && !empty($i["JPEG Support"]) && !empty($i["PNG Support"]) ? 0 : 1);' \
  || { echo "PHP's gd extension cannot handle WebP, JPEG and PNG images. Send this message to the developer." >&2; exit 1; }
[ -S "$PHP_FPM_SOCKET" ] || { echo "No PHP-FPM socket at $PHP_FPM_SOCKET. Check PHP_FPM_SOCKET in .env.production." >&2; exit 1; }
pool="$(grep -rls "$SWB_USER" "$PHP_DIR/etc/php-fpm.d" 2>/dev/null | head -1 || true)"
echo "PHP-FPM pool: ${pool:-not found}; $(grep -hE '^\s*pm\.max_children' "${pool:-/dev/null}" 2>/dev/null || echo 'pm.max_children: default') (keep NEXT_BUILD_CPUS x 6 at or below it)"

echo "==> Files"
APACHE_GROUP="$(ps -o group= -C httpd 2>/dev/null | grep -v root | sort | uniq -c | sort -rn | awk 'NR==1{print $2}' || true)"
APACHE_GROUP="${APACHE_GROUP:-nobody}"
# Before chown: a folder made by root afterwards would stay root's, and the site could not write photos.
mkdir -p backend/storage/app/public/media
chown -R "$SWB_USER:$SWB_USER" "$SWB_ROOT"
# Apache (group $APACHE_GROUP) serves backend/public and the media library; nothing else.
chgrp "$APACHE_GROUP" "$SWB_ROOT" backend backend/storage backend/storage/app backend/storage/app/public
chmod 750 "$SWB_ROOT" backend backend/storage backend/storage/app backend/storage/app/public
chgrp -R "$APACHE_GROUP" backend/public backend/storage/app/public/media
chmod -R g+rX backend/public backend/storage/app/public/media
find backend/storage/app/public/media -type d -exec chmod g+s {} +
touch .env.production backend/.env
chmod 600 .env.production backend/.env
if ! runuser -u "$APACHE_GROUP" -- test -x "$HOME_DIR" 2>/dev/null && ! runuser -u nobody -- test -x "$HOME_DIR" 2>/dev/null; then
  echo "Warning: Apache cannot enter $HOME_DIR. Webuzo normally allows it; check its permissions." >&2
fi

echo "==> PM2 for $SWB_USER (started at boot)"
# PM2 must sit next to the site's own Node: one from root's nvm (/root/.nvm) cannot be read by the site user.
PM2="$NODE_DIR/pm2"
CLEAN_PATH="$NODE_DIR:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
if [ ! -x "$PM2" ]; then
  PATH="$CLEAN_PATH" "$NODE_DIR/npm" install -g --prefix "$(dirname "$NODE_DIR")" pm2
fi
UNIT="/etc/systemd/system/pm2-$SWB_USER.service"
if [ ! -f "$UNIT" ] || grep -q '/root/' "$UNIT"; then
  env PATH="$CLEAN_PATH" "$PM2" startup systemd -u "$SWB_USER" --hp "$HOME_DIR"
fi

echo "==> Backups folder"
mkdir -p "$BACKUP_DIR"
chown "$SWB_USER:$SWB_USER" "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

echo "==> Internal Apache listener for Laravel"
scripts/ops/apache-config.sh internal || true

echo "==> Server prepared. Next: scripts/ops/deploy.sh --no-pull --backend-only (docs/launch.md)"
