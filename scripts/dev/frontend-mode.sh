#!/usr/bin/env bash
# Switches the local frontend between the dev server and a production-style preview.
#   scripts/dev/frontend-mode.sh preview   build the site like live and serve it from the cache
#                                          (run again after changing frontend code)
#   scripts/dev/frontend-mode.sh dev       next dev with hot reload, for working on frontend code
#   scripts/dev/frontend-mode.sh           show the current mode
# The choice is saved as FRONTEND_MODE in .env, so it survives `docker compose up -d` and restarts.
set -euo pipefail
cd "$(dirname "$0")/../.."
current="$(grep -E '^FRONTEND_MODE=' .env 2>/dev/null | cut -d= -f2 || true)"
mode="${1:-}"
if [ -z "$mode" ]; then echo "Frontend mode: ${current:-preview}"; exit 0; fi
if [ "$mode" != dev ] && [ "$mode" != preview ]; then echo "Usage: $0 [dev|preview]" >&2; exit 1; fi

if grep -qE '^FRONTEND_MODE=' .env; then
  sed -i.bak "s/^FRONTEND_MODE=.*/FRONTEND_MODE=$mode/" .env && rm -f .env.bak
else
  printf '\nFRONTEND_MODE=%s\n' "$mode" >> .env
fi

echo "==> Frontend mode: $mode"
docker compose up -d --force-recreate frontend
if [ "$mode" = preview ]; then
  echo "==> Building every page from the CMS (about two minutes)"
  until docker compose logs --since 10m frontend 2>&1 | grep -qE 'Ready in|Error:|Build error|exited with'; do
    if [ "$(docker compose ps -q --status running frontend)" = "" ]; then break; fi
    sleep 3
  done
else
  until docker compose logs --since 10m frontend 2>&1 | grep -qE 'Ready in|Error:'; do sleep 2; done
fi
# nginx keeps the old frontend address after a recreate; restart it so requests do not get 503.
docker compose restart nginx >/dev/null
if docker compose logs --since 10m frontend 2>&1 | grep -q 'Ready in'; then
  echo "==> Ready: http://silverwebbuzz.test:8090"
else
  echo "The frontend did not start. Last log lines:" >&2
  docker compose logs --tail 30 frontend >&2
  exit 1
fi
