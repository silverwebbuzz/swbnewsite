# silverwebbuzz.com rebuild

Monorepo: `frontend/` (Next.js, Phase 2), `backend/` (Laravel 13 + Filament 5 headless CMS), `scripts/` (deploy, backup and quality checks), `docs/`.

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

The live site runs on the Webuzo server (AlmaLinux, Apache, MariaDB) without Docker: Laravel on PHP 8.5 FPM, the Next.js site and the queue worker under PM2, and Apache routing set up in Webuzo's custom config files. The Docker files above are for local development only and are not in git. Everything needed is in **docs/launch.md**:
- server preparation and first install (`scripts/ops/server-setup.sh`);
- moving the content from this machine;
- testing on a subdomain, going live and rolling back (`scripts/ops/apache-config.sh`);
- Cloudflare and email DNS settings;
- deploys and rollbacks: `scripts/ops/deploy.sh`;
- daily backups: `scripts/ops/backup.sh`, restored with `scripts/ops/restore.sh`.

CI (`.github/workflows/ci.yml`) runs on every push:
- the backend tests, on SQLite and on MariaDB 10.9 (the live server's database), and the code style check;
- frontend type checks and lint;
- both dependency audits;
- a check that the live server's Apache configuration is valid.

Dependabot proposes weekly dependency updates.
