#!/usr/bin/env bash
# Deploys the live site on the server (Webuzo, no Docker). Run as root or as the site user from the
# repository folder; it switches to the site user itself. See docs/launch.md.
#   scripts/ops/deploy.sh                  pull the latest code from GitHub, then build and switch
#   scripts/ops/deploy.sh --no-pull        deploy the checkout as it is (rollbacks, first install)
#   scripts/ops/deploy.sh --backend-only   backend only: packages, migrations, caches (first install)
# Order: backend packages -> migrations -> caches -> build the site into a new release folder while
# the current release keeps serving -> switch PM2 to it (a second or two) -> check -> prune.
# If the new release does not answer, the previous one is put back.
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
. scripts/ops/lib.sh
swb_as_site_user "$SCRIPT" "$@"

PULL=1
SITE=1
for arg in "$@"; do
  case "$arg" in
    --no-pull) PULL=0 ;;
    --backend-only) SITE=0 ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

if [ "$PULL" = 1 ]; then
  echo "==> Pulling the latest code"
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Local changes in this checkout. Commit and push them from your computer, or discard them here, then run again." >&2
    git status --short --untracked-files=no >&2
    exit 1
  fi
  git pull --ff-only
  # Run the freshly pulled copy of this script, in case it changed.
  if [ "$SITE" = 1 ]; then exec "$SCRIPT" --no-pull; else exec "$SCRIPT" --no-pull --backend-only; fi
fi

PHP=("$PHP_BIN")
RELEASE="$(git rev-parse --short HEAD)-$(date -u +%Y%m%d%H%M%S)"

echo "==> Backend packages"
cd backend
"${PHP[@]}" "$COMPOSER_BIN" install --no-dev --prefer-dist --no-interaction --no-progress --optimize-autoloader --classmap-authoritative
mkdir -p storage/app/public/media storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

echo "==> Database migrations"
"${PHP[@]}" artisan migrate --force

echo "==> Caches and admin assets"
"${PHP[@]}" artisan filament:assets --quiet
"${PHP[@]}" artisan optimize
"${PHP[@]}" artisan queue:restart
cd ..

if [ "$SITE" = 0 ]; then
  echo "==> Done (backend only)"
  exit 0
fi

echo "==> Site packages"
cd frontend
LOCK_SUM="$(sha256sum package-lock.json | cut -d' ' -f1)"
if [ ! -d node_modules ] || [ "$(cat node_modules/.swb-lock 2>/dev/null)" != "$LOCK_SUM" ]; then
  npm ci --no-audit --no-fund
  echo "$LOCK_SUM" > node_modules/.swb-lock
fi

if ! curl -fsS -o /dev/null --max-time 20 "$CMS_API_URL/paths"; then
  echo "The CMS API does not answer at $CMS_API_URL. Check the internal listener: scripts/ops/apache-config.sh internal (as root)." >&2
  exit 1
fi

echo "==> Site release $RELEASE (prerendering every page from the CMS)"
NEXT_DIST_DIR="builds/$RELEASE" NEXT_BUILD_CPUS="${NEXT_BUILD_CPUS:-1}" NEXT_TELEMETRY_DISABLED=1 npx next build
# next build adds the release folder to tsconfig.json; keep the checkout clean for the next pull.
git checkout -- tsconfig.json 2>/dev/null || true
cd ..

PREVIOUS="${FRONTEND_RELEASE:-}"
swb_set_env FRONTEND_RELEASE "$RELEASE"
echo "==> Switching to $RELEASE"
pm2 startOrReload deploy/pm2.config.cjs --update-env

ok=0
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:$SITE_PORT/"; then ok=1; break; fi
  sleep 1
done
if [ "$ok" != 1 ]; then
  echo "The new release does not answer on port $SITE_PORT." >&2
  if [ -n "$PREVIOUS" ] && [ -d "frontend/builds/$PREVIOUS" ]; then
    echo "Putting back $PREVIOUS." >&2
    swb_set_env FRONTEND_RELEASE "$PREVIOUS"
    pm2 startOrReload deploy/pm2.config.cjs --update-env
  fi
  echo "Logs: pm2 logs swb-site --lines 50 (as $SWB_USER), backend/storage/logs/site-errors.log" >&2
  exit 1
fi
pm2 save --force >/dev/null

echo "==> Keeping the three newest site releases"
(cd frontend/builds && ls -1t | grep -vx "$RELEASE" | tail -n +3 | xargs -r rm -rf)
echo "==> Done: release $RELEASE"
