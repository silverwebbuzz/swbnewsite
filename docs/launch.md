# Launch runbook

This guide takes the site from the build machine to www.silverwebbuzz.com on the Webuzo server, then covers day-to-day operations. The server runs the site directly, without Docker. Commands run as root on the server from the repository folder, `/home/silverwebbuzz_in/swbnewsite`, unless a step says otherwise.

## 0. Status and what the owner provides

**Status (14 December 2026):**
- The site is complete. It was rehearsed end to end on a production build: all 356 sitemap pages served from cache in 18 ms (median), with security headers, 410s, the admin login and forms checked.
- The server setup below was tested on the build machine. The Apache configuration ran on Apache 2.4 in front of the real site: routing, client folders, 410s, the apex redirect, security headers, media and visitor-IP handling all behaved as intended. All 64 tests pass on MariaDB 10.9, the server's database, and the latest content backup imports into it.

**Needed from the owner before go-live:**

| Item | What to send or decide |
|---|---|
| Client folders | Which folders under silverwebbuzz.com stay (`SWB_KEEP_PATHS`, section 1). The old `portfolio` folder cannot stay at `/portfolio/`: the new site has its own page there. |
| Test subdomain | Create `new.silverwebbuzz.com` in Webuzo and Cloudflare for the check before go-live (section 4) |
| Cloudflare | Access to the account that holds silverwebbuzz.com |
| Email sending | A Webuzo mailbox such as info@silverwebbuzz.com, or an email provider's SMTP login (section 6) |
| Off-server backups | A storage bucket or second server for `RCLONE_REMOTE` (optional; Webuzo backups also exist) |
| Admin accounts | The email address of each person who needs admin access, and their role |
| Search engines | Access to Google Search Console and Bing Webmaster Tools, or permission to add the DNS verification record |
| Review | Read the privacy policy (/privacy-policy/) and confirm or edit it in the admin |

## 1. How the site runs on the server

| Part | Where |
|---|---|
| Code | `/home/silverwebbuzz_in/swbnewsite`, a clone of the GitHub repository, owned by the site user `silverwebbuzz_in` |
| Server settings | `.env.production` (from `.env.production.example`) and `backend/.env` (from `backend/.env.production.example`). Both private (chmod 600), never in git. |
| Laravel (admin, API, media) | PHP 8.5 FPM pool of the site user, behind an internal Apache listener on `127.0.0.1:8081` (`deploy/apache/internal.conf.tpl`) |
| Next.js site | PM2 process `swb-site` on `127.0.0.1:3100`, serving the release in `frontend/builds/<release>` |
| Queue worker and scheduler | PM2 processes `swb-queue` and `swb-scheduler` |
| PM2 | The site user's own PM2, started at boot (`pm2-silverwebbuzz_in` service). Root's PM2 (eubutton) is not touched. |
| Database | MariaDB 10.9 on the server, its own database and user |
| Cache, sessions, queue | The database (no Redis needed) |
| Routing | A block in Webuzo's custom file for the domain, `/var/webuzo-data/apache2/custom/domains/<domain>.conf` (`deploy/apache/site.conf.tpl`) |
| Backups | `/home/silverwebbuzz_in/swb-backups` |

**What stays as it is:**
- The domain's document root, `/home/silverwebbuzz_in/public_html/silverwebbuzzcom`. It keeps the old WordPress files and the client folders.
- The domain's PHP version in Webuzo (8.3). It is still used by the client folders; only the new site uses PHP 8.5.
- Everything else on the server: other domains, root's PM2 apps, mail, the `/sportworld` proxy.

**Routing once the site is live:**
- Requests for the client folders listed in `SWB_KEEP_PATHS`, and `/.well-known`, go to the old document root as before.
- `/swbadmin`, `/api`, `/livewire`, `/media`, Filament assets, `/up` and `/indexnow.txt` go to Laravel.
- Removed old URLs (`deploy/apache/gone.txt`) and WordPress paths answer 410 Gone.
- The bare domain redirects to www.
- Everything else goes to the Next.js site.

## 2. Server preparation (once)

1. **Database.** In Webuzo, create a database and a user with all privileges on it (Databases). Note the full names; Webuzo may prefix them with the account name. Use a generated password: `openssl rand -hex 16`.
2. **Code:**
   ```sh
   git clone https://github.com/silverwebbuzz/swbnewsite.git /home/silverwebbuzz_in/swbnewsite
   cd /home/silverwebbuzz_in/swbnewsite
   cp .env.production.example .env.production
   cp backend/.env.production.example backend/.env
   ```
   The repository is public, so the server needs no GitHub login to pull. If it is made private, add a read-only deploy key on GitHub and clone over SSH instead.
3. **Settings.** Fill in every empty value:
   - `backend/.env`:
     - the database name, user and password from step 1;
     - `APP_KEY`: `/usr/local/apps/php85/bin/php -r 'echo "base64:".base64_encode(random_bytes(32)), PHP_EOL;'`;
     - the mail settings (section 6).
   - Revalidation secret: one value, `openssl rand -hex 32`. Put it in `REVALIDATE_SECRET` in `.env.production` and in `FRONTEND_REVALIDATE_SECRET` in `backend/.env`.
   - `SWB_KEEP_PATHS` in `.env.production`: the client folders that stay.
   - Leave `ROBOTS_ALLOW_INDEXING=false` and `INDEXNOW_KEY` empty for now.
4. **Prepare the server:** `scripts/ops/server-setup.sh`. It:
   - turns on the imagick extension for PHP 8.5 and checks the other extensions;
   - sets file ownership and permissions;
   - starts the site user's PM2 at boot;
   - creates the backups folder;
   - installs the internal Apache listener.

   It prints the PHP pool's `pm.max_children`. Keep `NEXT_BUILD_CPUS` × 6 at or below it.

## 3. Move the content and deploy

All content (pages, posts, case studies, media, admin users, leads) was created on the build machine. The site build reads every page from the CMS, so the content goes in before the first site build.

The whole database, structure and content, is one file: `backups/db/swb-<stamp>.sql.gz`. Photos are separate files in `backups/media`. Use the newest file, made on or after 1 January 2027; no other content commands are needed. Never commit it: it holds admin accounts and leads, and the repository is public.

On the build machine (local Docker stack):

```sh
scripts/ops/backup.sh --docker
rsync -a backups/ root@147.93.62.3:/home/silverwebbuzz_in/swb-backups/
```

On the server:

```sh
chown -R silverwebbuzz_in:silverwebbuzz_in /home/silverwebbuzz_in/swb-backups
scripts/ops/deploy.sh --no-pull --backend-only        # packages, tables, caches
scripts/ops/apache-config.sh internal                 # Laravel answers on 127.0.0.1:8081
scripts/ops/restore.sh /home/silverwebbuzz_in/swb-backups/db/swb-<stamp>.sql.gz /home/silverwebbuzz_in/swb-backups/media
scripts/ops/deploy.sh --no-pull                       # builds and starts the site
scripts/ops/pm2.sh status                             # swb-site, swb-queue, swb-scheduler online
```

The site now runs on the server but is not yet reachable from outside. The restore copies the build machine's single admin account (`admin@silverwebbuzz.test`, a development login). Replace it with real accounts:

```sh
scripts/ops/artisan.sh cms:create-admin owner@example.com --name="Owner Name"
```

1. The command prints a one-time password.
2. Sign in to the admin at the test address (section 4) or, after go-live, `https://www.silverwebbuzz.com/swbadmin`.
3. Set up two-factor authentication. It is required for every admin, and the panel asks for it at first sign-in.
4. Save the recovery codes.
5. Change the password under Profile.
6. Add other staff under Admin → Users, with the role each needs (super_admin, editor or author).
7. Delete `admin@silverwebbuzz.test` under Admin → Users.

## 4. Check on a test subdomain

1. In Webuzo, add the subdomain `new.silverwebbuzz.com`. Any empty document root will do, because the new site's routing takes over.
2. In Cloudflare, add an `A` record `new` → `147.93.62.3` (proxied).
3. Install an SSL certificate for it in Webuzo.
4. Route it to the new site: `scripts/ops/apache-config.sh install new.silverwebbuzz.com`.
5. Check:
   - home, a UAE page, a blog post and the admin at `https://new.silverwebbuzz.com/swbadmin`;
   - a form sends: the lead appears in CRM → Leads and the email arrives.

   Links in the pages point to www, which is still the old site; that is expected. Search engines are kept out: robots.txt says `Disallow: /` until indexing is allowed.
6. When done: `scripts/ops/apache-config.sh remove new.silverwebbuzz.com`.

## 5. Going live

1. **Client folders.** Confirm `SWB_KEEP_PATHS` in `.env.production`.
2. **Switch:** `scripts/ops/apache-config.sh install silverwebbuzz.com`. Apache checks the configuration first and reloads gracefully. The new site serves www.silverwebbuzz.com immediately; the WordPress files stay on disk, untouched.
3. **Cloudflare:** Caching → Purge everything, so no old WordPress page is served from Cloudflare's cache.
4. **Check** from the build machine. Every sitemap page, link and image should end with "0 problem(s)", apart from known, accepted items:
   `cd scripts && node qa/site-check.mjs https://www.silverwebbuzz.com`
5. **Roll back** if something is wrong: `scripts/ops/apache-config.sh remove silverwebbuzz.com`. WordPress serves the domain again within seconds.
6. **Cloudflare settings:**
   - SSL/TLS: mode **Full (strict)** (the server has a valid certificate for the domain); Always Use HTTPS on; minimum TLS 1.2.
   - Security → WAF: Cloudflare managed ruleset on (free tier).
   - Security → Bots: Bot Fight Mode on.
   - Security → AI crawlers (AI Crawl Control): block training crawlers and allow search and user-triggered assistants, matching admin Settings → robots.txt.
   - Rate limiting rule (free plan allows one): path starts with `/swbadmin/login` or `/api/v1/forms/`, 20 requests per minute per IP, block for 10 minutes. Laravel also limits logins and form posts itself.
   - Caching: Cache Rules → bypass cache for `/swbadmin*`, `/api/*` and `/livewire*`. Static files (`/_next/static/*`, `/media/*`) follow their own long cache headers.
7. **Allow indexing.** Set `ROBOTS_ALLOW_INDEXING=true` in `.env.production`, and `INDEXNOW_KEY` (`openssl rand -hex 16`) in `backend/.env`. Then run `scripts/ops/deploy.sh`.
8. **Search engines:**
   - Google Search Console: verify the domain (DNS TXT record in Cloudflare) and submit `https://www.silverwebbuzz.com/sitemap.xml`.
   - Bing Webmaster Tools: import from Search Console (or verify by DNS) and submit the same sitemap. Bing data feeds several AI assistants.
   - Check that `https://www.silverwebbuzz.com/indexnow.txt` shows the key. From then on, each publish notifies IndexNow automatically.
9. **Old WordPress.** After a few weeks without problems, archive and remove the WordPress files from the document root (keep the client folders). Its URLs are already handled: kept pages under the same URLs, and removed pages answer 410 Gone.

## 6. Email: sending and anti-spoofing

The site sends lead notifications through the queue. Fill in `MAIL_*` in `backend/.env`, then run `scripts/ops/artisan.sh optimize` and test:

```sh
scripts/ops/artisan.sh cms:mail-test you@example.com
```

Two ways to send:
- **The server's own mail (simplest).** Create a mailbox such as info@silverwebbuzz.com in Webuzo and use its login: `MAIL_HOST=mail.silverwebbuzz.com`, `MAIL_PORT=465`, `MAIL_SCHEME=smtps`. Delivery depends on the server's IP reputation and the DNS records below.
- **An email provider** (Amazon SES, Postmark, Brevo, Zoho ZeptoMail): better delivery, separate account.

Add these DNS records in Cloudflare (DNS only, grey cloud). Replace the provider-specific parts with the values your provider gives you.

| Type | Name | Value |
|---|---|---|
| TXT | `@` | `v=spf1 include:<provider-spf-domain> ~all`, or `v=spf1 ip4:147.93.62.3 ~all` for the server's own mail. Keep one SPF record only; add the mailbox host (e.g. Google Workspace `include:_spf.google.com`) to the same record. |
| TXT/CNAME | `<selector>._domainkey` | DKIM key from the provider or from Webuzo (Email → DKIM). |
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

## 7. Backups

- **Daily:** add to root's crontab (`crontab -e`):
  ```
  15 2 * * * /home/silverwebbuzz_in/swbnewsite/scripts/ops/backup.sh >> /home/silverwebbuzz_in/swb-backups/backup.log 2>&1
  ```
- **What it keeps:**
  - a compressed database dump every day (14 days on the server);
  - a mirror of the media library.

  With `RCLONE_REMOTE` set in `.env.production`, both are also copied off the server; configure the remote once with `rclone config`. Webuzo's own account backups are a second layer.
- **Restore:** `scripts/ops/restore.sh <dump.sql.gz> [media-folder]` replaces the database; take a fresh backup first.
- **Restore test (quarterly):**
  1. Copy the latest backup to the build machine.
  2. Run `scripts/ops/restore.sh --docker backups/db/swb-<stamp>.sql.gz backups/media`.
  3. Check the admin and a few pages.
- **Secrets** (`.env.production`, `backend/.env`) are not in the backup. Keep a copy in a password manager.

## 8. Routine operations

| Task | Command (as root, in `/home/silverwebbuzz_in/swbnewsite`) |
|---|---|
| Deploy a new version | `scripts/ops/deploy.sh`. It pulls the latest code from GitHub (fast-forward only; it stops if the server has local edits), installs packages, migrates, then builds the site into a new release folder while the current one keeps serving. It switches over, checks the new release answers, and puts the previous one back if not. `--no-pull` deploys the checkout as it is. |
| Status and logs | `scripts/ops/pm2.sh status`, `scripts/ops/pm2.sh logs swb-site`. Laravel: `backend/storage/logs/laravel-<date>.log`. Apache: `/usr/local/apps/apache2/logs/silverwebbuzz.com.err` and `swbnewsite-cms.err`. |
| Roll back the site only | Set `FRONTEND_RELEASE` in `.env.production` to an earlier folder (`ls frontend/builds`; the three newest are kept), then `scripts/ops/pm2.sh reload`. |
| Roll back everything | `git checkout <previous-commit> && scripts/ops/deploy.sh --no-pull`. Database migrations are additive, so the older code still runs. |
| Take the new site off the domain | `scripts/ops/apache-config.sh remove silverwebbuzz.com` (WordPress and the client folders serve it again). |
| Change the client folders | Edit `SWB_KEEP_PATHS` in `.env.production`, then `scripts/ops/apache-config.sh install silverwebbuzz.com`. |
| Admin user | `scripts/ops/artisan.sh cms:create-admin person@example.com --role=editor` (roles: super_admin, editor, author). It prints a one-time password; two-factor is set up at first sign-in. |
| Refresh every page | `scripts/ops/artisan.sh tinker --execute 'App\Jobs\RevalidateFrontend::dispatchSync(["site","pages","paths","sitemap"]);'` |
| Replace the portfolio PDF | Overwrite `frontend/public/portfolio/Silver-Webbuzz-Portfolio.pdf` on the build machine, commit, push, deploy. |
| Rebuild the 410 list | After editing `docs/content-plan.csv` on the build machine: `node scripts/cms/build-gone-map.mjs`, commit, push, deploy. Apache re-reads `deploy/apache/gone.txt` by itself. |
| After a Webuzo rebuild of the Apache config | Webuzo keeps the custom files, but if `127.0.0.1:8081` stops answering, run `scripts/ops/apache-config.sh internal` again. |

**Data retention (privacy policy):** the `swb-scheduler` process runs these daily:
- `model:prune`, which deletes spam enquiries after 30 days and non-client enquiries 24 months after their last update;
- `activitylog:clean`, which removes entries older than 365 days.

Keep the scheduler running; the privacy policy promises these deletions.

**Monitoring:** add a free uptime check (e.g. UptimeRobot) for `https://www.silverwebbuzz.com/` and `https://www.silverwebbuzz.com/up` (Laravel health).

## 9. Security decisions

- **Content Security Policy.**
  - The public site allows no third-party origins at all: no CDN, analytics, fonts or chat.
  - Scripts need `'unsafe-inline'`. Pages are prerendered and served from cache, and a per-request nonce would force every page to render on each visit, which loses the speed target. Because no outside origin is allowed, an injected script could not load code or send data elsewhere.
  - Rich text from the CMS is sanitised on the server before it reaches a page.
  - The admin has its own policy, because Livewire needs `'unsafe-eval'`. It is behind login, 2FA and rate limits.
- **Visitor IP addresses.** Apache passes Laravel exactly one address: the one from `CF-Connecting-IP` when the request really comes from Cloudflare (`deploy/apache/cloudflare-ips.txt`), otherwise the direct peer. Forged forwarding headers are dropped. Refresh the Cloudflare list if Cloudflare announces new ranges, then re-run `apache-config.sh install`.
- **Internal endpoints.** `/revalidate` and `/api/v1/not-found` are not reachable from the internet. Laravel and Next.js listen only on 127.0.0.1 (ports 8081 and 3100).
- **Files.** Apache serves only `backend/public` and the media library; PHP runs only Laravel's `index.php`, and never in the media folder. The settings files are readable by the site user only.
- **Server firewall.** The server's firewall is currently off, so MariaDB (port 3306) is reachable from the internet. Recommended: turn on firewalld and allow only SSH, web (80/443), mail and the Webuzo panel ports. This affects every site on the server, so it is the server owner's decision.
- **HSTS.**
  - The header includes `preload`, but the domain is only added to browsers' preload lists if you submit it at hstspreload.org.
  - Submit only once every subdomain (including mail-related ones) works over HTTPS, because preloading is hard to undo.
- **Staging safety.** Any deployment without `ROBOTS_ALLOW_INDEXING=true` sends `Disallow: /` in robots.txt.
