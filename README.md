# silverwebbuzz.com rebuild

Monorepo: `frontend/` (Next.js, Phase 2), `backend/` (Laravel 13 + Filament 5 headless CMS), `scripts/` (crawler, migration), `docs/`.

## Local development (Docker)

Requirements: Docker Desktop and the hosts entry `127.0.0.1 silverwebbuzz.test`.

```bash
cp .env.example .env                # compose settings (ports, DB passwords)
cp backend/.env.example backend/.env && docker compose run --rm php php artisan key:generate
docker compose up -d                # php, nginx, mysql 8.4, redis, mailpit
docker compose --profile workers up -d   # + queue worker and scheduler
docker compose exec php php artisan migrate --seed   # roles + first Super admin
```

| What | URL |
|---|---|
| Site (Next.js, Phase 2) | http://silverwebbuzz.test:8090 |
| Admin (Filament) | http://silverwebbuzz.test:8090/swbadmin |
| API | http://silverwebbuzz.test:8090/api |
| Mailpit (captured emails) | http://localhost:8026 |
| MySQL | 127.0.0.1:3307 (user `swb`) |

Port 8090 is used because another local project already uses port 80; set `HTTP_PORT` in `.env` to change it.

Run artisan/composer inside the container: `docker compose exec php php artisan …`, `docker compose exec php composer …`.
Tests: `docker compose exec php php artisan test --compact`.

## Production

Production runs the same stack from `docker-compose.prod.yml` (prebuilt images, TLS behind Cloudflare, security headers, no bind mounts). Everything needed is in **docs/launch.md**:
- server setup and first install;
- moving the content from this machine;
- Cloudflare and email DNS settings;
- deploys and rollbacks: `scripts/ops/deploy.sh`;
- daily backups: `scripts/ops/backup.sh`, restored with `scripts/ops/restore.sh`.

CI (`.github/workflows/ci.yml`) runs the backend tests and code style, frontend types and lint, both dependency audits and an nginx config check on every push. Dependabot proposes weekly dependency updates.
