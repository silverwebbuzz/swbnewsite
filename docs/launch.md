# Launch runbook (Phase 6)

This guide takes the site from the local machine to www.silverwebbuzz.com, then covers day-to-day operations. Commands run from the repository folder on the server, for example `/srv/swb`.

## 0. Launch status and what the owner provides

**Status (12 December 2026):** the site is complete and was rehearsed again end to end on the production stack:
- restored from the latest development backup and deployed with `scripts/ops/deploy.sh`, prerendering 374 pages in 47 seconds;
- crawled over HTTPS: 356 sitemap pages, 349 link targets and 1,815 media files, no problems;
- security headers, robots.txt, sitemaps, 410s, the admin login, the privacy policy, the portfolio PDF and the enquiry form (no browser errors) all checked.

**Needed from the owner before go-live.** Paid services are the owner's choice; options are suggestions.

| Item | What to send or decide | Options |
|---|---|---|
| Server | A Linux VPS with root SSH access (section 1 sizes) | Hetzner, DigitalOcean, AWS Lightsail or similar |
| Cloudflare | Access to the account that holds silverwebbuzz.com | Existing account |
| Email sending (SMTP) | Provider account and SMTP credentials, plus access to add DNS records | Amazon SES, Postmark, Brevo or Zoho ZeptoMail |
| Off-server backups | A storage bucket or second server for `RCLONE_REMOTE` | Backblaze B2, Cloudflare R2, a second server over SFTP |
| Admin accounts | The email address of each person who needs admin access, and their role | Super admin, editor or author |
| Search engines | Access to Google Search Console and Bing Webmaster Tools, or permission to add the DNS verification record | |
| Review | Read the privacy policy (/privacy-policy/) and confirm or edit it in the admin | |

## 1. What is needed before launch

| Item | Notes |
|---|---|
| A Linux server | Any VPS with Docker Engine and the Compose plugin. At least 4 GB RAM (8 GB recommended), 2+ vCPU and 40 GB disk. Ubuntu 24.04 LTS is a safe choice. |
| Cloudflare | Already in front of the domain (free plan is enough). |
| Cloudflare origin certificate | SSL/TLS → Origin Server → Create certificate for `silverwebbuzz.com, *.silverwebbuzz.com`. Save it as `certs/origin.pem` and `certs/origin.key` on the server. |
| Outbound email provider | SMTP credentials from an authenticated provider (see section 5). |
| Off-server backup space | Any rclone-supported storage (e.g. Backblaze B2, a second server over SFTP, Google Drive). See section 6. |

## 2. Server preparation (once)

1. Install Docker Engine with the Compose plugin, git and (for off-server backups) rclone.
2. Firewall: allow SSH from your IP only, and ports 80/443 only from Cloudflare's IP ranges (listed in `docker/prod/cloudflare-ips.conf`). Deny everything else.
3. Turn on automatic security updates (`unattended-upgrades` on Ubuntu).
4. Clone the repository to `/srv/swb`: `git clone https://github.com/silverwebbuzz/swbnewsite.git /srv/swb`. The repository is public, so the server needs no GitHub login to pull. If it is made private, add a read-only deploy key on GitHub and clone over SSH instead.

## 3. First install

```sh
cd /srv/swb
cp .env.production.example .env.production                  # compose secrets
cp backend/.env.production.example backend/.env.production   # Laravel settings
```

Fill in every empty value:

- `DB_PASSWORD` and `DB_ROOT_PASSWORD`: `openssl rand -hex 16`. Use the same `DB_PASSWORD` in both files.
- `REVALIDATE_SECRET` (in `.env.production`) and `FRONTEND_REVALIDATE_SECRET` (in `backend/.env.production`): one value, `openssl rand -hex 32`, used in both places.
- `APP_KEY`: `docker run --rm php:8.5-cli php -r 'echo "base64:".base64_encode(random_bytes(32)), PHP_EOL;'`
- SMTP values (section 5).
- Leave `ROBOTS_ALLOW_INDEXING=false` and `INDEXNOW_KEY` empty for now.

Put the Cloudflare origin certificate in `certs/`.

### Move the content from the build machine, then deploy

All content (pages, posts, case studies, media, admin users, leads) was created on the build machine. The site build prerenders every page from the CMS, so the content goes in before the first deploy.

On the build machine (local Docker stack):

```sh
COMPOSE_FILE_ARGS="" scripts/ops/backup.sh
rsync -a backups/ server:/srv/swb/backups/
```

On the server:

```sh
C="docker compose -f docker-compose.prod.yml --env-file .env.production"
$C build php && $C up -d mysql redis php            # database and backend only
$C exec php php artisan migrate --force
scripts/ops/restore.sh backups/db/swb-<stamp>.sql.gz backups/media
scripts/ops/deploy.sh --no-pull                       # builds and starts the site
```

The restore copies the build machine's single admin account (`admin@silverwebbuzz.test`, a development login). Replace it with real accounts:

```sh
C="docker compose -f docker-compose.prod.yml --env-file .env.production"
$C exec php php artisan cms:create-admin owner@example.com --name="Owner Name"
```

1. The command prints a one-time password. Sign in at `https://www.silverwebbuzz.com/swbadmin`.
2. Set up two-factor authentication. It is required for every admin, and the panel asks for it at first sign-in.
3. Save the recovery codes.
4. Change the password under Profile.
5. Add other staff under Admin → Users, with the role each needs.
6. Delete `admin@silverwebbuzz.test` under Admin → Users.

## 4. Going live

1. **Check on the server before DNS moves.** Add `<server-ip> www.silverwebbuzz.com` to your computer's hosts file, then open the site. Check:
   - home, a UAE page, a blog post and the admin;
   - a form sends (the lead appears in CRM → Leads and the email arrives);
   - the whole-site crawl, from the build machine, which also needs no DNS change:
     `cd scripts && RESOLVE=<server-ip> node qa/site-check.mjs https://www.silverwebbuzz.com`
     It should end with "0 problem(s)" apart from known, accepted items.
2. **Cloudflare DNS.** Point `www` and the apex `@` (both proxied, orange cloud) at the server.
3. **Cloudflare settings:**
   - SSL/TLS: mode **Full (strict)**; Always Use HTTPS on; minimum TLS 1.2.
   - Security → WAF: Cloudflare managed ruleset on (free tier).
   - Security → Bots: Bot Fight Mode on.
   - Security → AI crawlers (AI Crawl Control): block training crawlers and allow search and user-triggered assistants, matching admin Settings → robots.txt.
   - Rate limiting rule (free plan allows one): path starts with `/swbadmin/login` or `/api/v1/forms/`, 20 requests per minute per IP, block for 10 minutes.
   - Caching: Cache Rules → bypass cache for `/swbadmin*`, `/api/*` and `/livewire*`. Static files (`/_next/static/*`, `/media/*`) follow their own long cache headers.
4. **Allow indexing.** Set `ROBOTS_ALLOW_INDEXING=true` in `.env.production` and generate `INDEXNOW_KEY` (`openssl rand -hex 16`) in `backend/.env.production`. Then run `scripts/ops/deploy.sh`.
5. **Search engines:**
   - Google Search Console: verify the domain (DNS TXT record in Cloudflare) and submit `https://www.silverwebbuzz.com/sitemap.xml`.
   - Bing Webmaster Tools: import from Search Console (or verify by DNS) and submit the same sitemap. Bing data feeds several AI assistants.
   - Check that `https://www.silverwebbuzz.com/indexnow.txt` shows the key. From then on, each publish notifies IndexNow automatically.
6. **Old server.** Once the new site has served traffic for a few days, the old WordPress server can be switched off. Its URLs are already handled here: kept pages under the same URLs, and removed pages answer 410 Gone.

## 5. Email: sending and anti-spoofing

The site sends lead notifications (and later any visitor confirmations) through the queue to an authenticated SMTP provider. Fill in `MAIL_*` in `backend/.env.production`, deploy, then test:

```sh
docker compose -f docker-compose.prod.yml --env-file .env.production exec php php artisan cms:mail-test you@example.com
```

Add these DNS records in Cloudflare (DNS only, grey cloud). Replace the provider-specific parts with the values your provider gives you.

| Type | Name | Value |
|---|---|---|
| TXT | `@` | `v=spf1 include:<provider-spf-domain> ~all`. Keep one SPF record only; add the mailbox host (e.g. Google Workspace `include:_spf.google.com`) to the same record. |
| TXT/CNAME | `<selector>._domainkey` | DKIM key from the provider (and from the mailbox host). |
| TXT | `_dmarc` | Start with `v=DMARC1; p=quarantine; rua=mailto:dmarc@silverwebbuzz.com; adkim=s; aspf=s`. Move to `p=reject` after 2–4 weeks of clean reports. |
| TXT | `_mta-sts` | `v=STSv1; id=20261210` (change the id whenever the policy changes). |
| TXT | `_smtp._tls` | `v=TLSRPTv1; rua=mailto:tls-reports@silverwebbuzz.com` |
| CNAME/A | `mta-sts` | A host that serves `https://mta-sts.silverwebbuzz.com/.well-known/mta-sts.txt` (a Cloudflare Worker or Pages site is enough). |

`mta-sts.txt` content (use your mailbox host's MX names):

```
version: STSv1
mode: testing
mx: <your-mx-host>
max_age: 604800
```

Switch `mode` to `enforce` once TLS reports are clean.

## 6. Backups

- **Daily:** add to the server's crontab (`crontab -e`):
  ```
  15 2 * * * cd /srv/swb && RCLONE_REMOTE=<remote>:swb-backups scripts/ops/backup.sh >> backups/backup.log 2>&1
  ```
- **What it keeps:** a compressed database dump every day (14 days locally), plus a mirror of the media library. With `RCLONE_REMOTE` set, both are also copied off the server. Configure the remote once with `rclone config`.
- **Restore test (quarterly):** restore the latest backup into the local Docker stack and check the admin and a few pages:
  ```sh
  COMPOSE_FILE_ARGS="" scripts/ops/restore.sh backups/db/swb-<stamp>.sql.gz backups/media
  ```
  The full restore path was rehearsed on 10 December 2026 (see the Phase 6 entry in CHANGELOG.md).
- **Secrets** (`.env.production`, `backend/.env.production`, `certs/`) are not in the backup. Keep a copy in a password manager.

## 7. Routine operations

| Task | Command |
|---|---|
| Deploy a new version | `scripts/ops/deploy.sh`. It pulls the latest code from GitHub (fast-forward only; it stops if the server has local edits), then builds and switches. `--no-pull` deploys the checkout as it is. The site build uses 2 workers so the CMS is never flooded; on a server with more PHP workers, `NEXT_BUILD_CPUS=3 scripts/ops/deploy.sh` (keep workers × 6 below `pm.max_children`, 16). |
| Replace the portfolio PDF | Overwrite `frontend/public/portfolio/Silver-Webbuzz-Portfolio.pdf`, commit, deploy. |
| Roll back the site only | Set `FRONTEND_RELEASE` in `.env.production` to an earlier folder (`docker compose -f docker-compose.prod.yml --env-file .env.production exec frontend ls builds`), then `… up -d frontend`. The three newest releases are kept. |
| Roll back everything | `git checkout <previous-commit> && scripts/ops/deploy.sh --no-pull`. Database migrations are additive, so the older code still runs. |
| Logs | `docker compose -f docker-compose.prod.yml --env-file .env.production logs -f --tail=100 php frontend nginx queue` |
| Laravel log | `… exec php tail -n 100 storage/logs/laravel-$(date +%F).log` |
| Admin user | `… exec php php artisan cms:create-admin person@example.com --role=editor` (roles: super_admin, editor, author). It prints a one-time password; two-factor is set up at first sign-in. |
| Refresh every page | `… exec php php artisan tinker --execute 'App\Jobs\RevalidateFrontend::dispatchSync(["site","pages","paths","sitemap"]);'` |
| Rebuild the 410 list | After editing `docs/content-plan.csv`: `node scripts/cms/build-gone-map.mjs`, commit, deploy. |

**Data retention (privacy policy):** the scheduler container runs these daily:
- `model:prune`, which deletes spam enquiries after 30 days and non-client enquiries 24 months after their last update;
- `activitylog:clean`, which removes entries older than 365 days.

Keep the scheduler running; the privacy policy promises these deletions.

**Monitoring:** add a free uptime check (e.g. UptimeRobot, or Cloudflare health checks on a paid plan) for `https://www.silverwebbuzz.com/` and `https://www.silverwebbuzz.com/up` (Laravel health).

## 8. Security decisions

- **Content Security Policy.**
  - The public site allows no third-party origins at all: no CDN, analytics, fonts or chat.
  - Scripts need `'unsafe-inline'`. Pages are prerendered and served from cache, and a per-request nonce would force every page to render on each visit, which loses the speed target. Because no outside origin is allowed, an injected script could not load code or send data elsewhere.
  - Rich text from the CMS is sanitised on the server before it reaches a page.
  - The admin has its own policy, because Livewire needs `'unsafe-eval'`. It is behind login, 2FA and rate limits.
- **HSTS.**
  - The header includes `preload`, but the domain is only added to browsers' preload lists if you submit it at hstspreload.org.
  - Submit only once every subdomain (including mail-related ones) works over HTTPS, because preloading is hard to undo.
- **Internal endpoints.** `/revalidate` and `/api/v1/not-found` are not reachable from the internet. The containers reach each other on an internal port (8080) that is not published.
- **Staging safety.** Any deployment without `ROBOTS_ALLOW_INDEXING=true` sends `Disallow: /` in robots.txt.
