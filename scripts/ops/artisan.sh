#!/usr/bin/env bash
# Runs a Laravel command as the site user with the site's PHP. Run as root or the site user.
#   scripts/ops/artisan.sh cms:create-admin person@example.com --role=editor
#   scripts/ops/artisan.sh cms:mail-test you@example.com
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
. scripts/ops/lib.sh
swb_as_site_user "$SCRIPT" "$@"
cd backend
exec "$PHP_BIN" artisan "$@"
