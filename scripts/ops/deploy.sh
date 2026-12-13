#!/usr/bin/env bash
# Pulls the latest code from GitHub and deploys it to the production stack (docs/launch.md).
#   scripts/ops/deploy.sh             pull, then build and switch to the new release
#   scripts/ops/deploy.sh --no-pull   deploy the current checkout as it is (rollbacks, rehearsals)
# Order: build images -> migrate -> backend up -> build the site into a new release folder while
# the old release keeps serving -> switch the site to the new release (a second or two) -> prune.
set -euo pipefail
cd "$(dirname "$0")/../.."

if [ "${1:-}" != "--no-pull" ]; then
  echo "==> Pulling the latest code"
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Local changes in this checkout. Commit, push and pull them, or discard them, then run again." >&2
    git status --short --untracked-files=no >&2
    exit 1
  fi
  git pull --ff-only
  # Run the freshly pulled copy of this script, in case it changed.
  exec "$0" --no-pull
fi

COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)
RELEASE="$(git rev-parse --short HEAD)-$(date -u +%Y%m%d%H%M%S)"

echo "==> Building images"
"${COMPOSE[@]}" build php
"${COMPOSE[@]}" build nginx frontend

echo "==> Database migrations"
"${COMPOSE[@]}" up -d mysql redis
"${COMPOSE[@]}" run --rm php php artisan migrate --force

echo "==> Backend"
"${COMPOSE[@]}" up -d php queue scheduler nginx
"${COMPOSE[@]}" exec -T php php artisan queue:restart

echo "==> Site release $RELEASE (prerendering every page from the CMS)"
# Warm the PHP workers first so the first prerender requests do not queue.
for _ in 1 2 3; do "${COMPOSE[@]}" exec -T nginx sh -c 'for i in $(seq 1 16); do wget -q -O /dev/null "http://127.0.0.1:8080/api/v1/paths" & done; wait' || true; done
"${COMPOSE[@]}" run --rm -e NEXT_DIST_DIR="builds/$RELEASE" -e NEXT_BUILD_CPUS="${NEXT_BUILD_CPUS:-2}" frontend npx next build

if grep -q '^FRONTEND_RELEASE=' .env.production; then
  sed -i.bak "s/^FRONTEND_RELEASE=.*/FRONTEND_RELEASE=$RELEASE/" .env.production && rm -f .env.production.bak
else
  echo "FRONTEND_RELEASE=$RELEASE" >> .env.production
fi
"${COMPOSE[@]}" up -d frontend

echo "==> Keeping the three newest site releases"
"${COMPOSE[@]}" exec -T frontend sh -c 'cd builds && ls -1t | tail -n +4 | xargs -r rm -rf'

echo "==> Done: release $RELEASE"
