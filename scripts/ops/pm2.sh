#!/usr/bin/env bash
# Runs PM2 as the site user (its own PM2, separate from root's). Run as root or the site user.
#   scripts/ops/pm2.sh status              the site, queue worker and scheduler
#   scripts/ops/pm2.sh logs swb-site       live logs (Ctrl+C to stop)
#   scripts/ops/pm2.sh reload              re-read deploy/pm2.config.cjs and .env.production
#   scripts/ops/pm2.sh <any pm2 command>
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
. scripts/ops/lib.sh
swb_as_site_user "$SCRIPT" "$@"
if [ "${1:-}" = reload ]; then
  pm2 startOrReload deploy/pm2.config.cjs --update-env
  pm2 save --force >/dev/null
else
  pm2 "${@:-status}"
fi
