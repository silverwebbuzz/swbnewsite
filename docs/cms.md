# CMS (Phase 3)

Laravel 13 + Filament 5 admin at **/swbadmin** (2FA required). The Next.js site reads everything from the CMS API; nothing is hard-coded in the front end any more.

## What editors can manage

| Admin menu | What it controls |
|---|---|
| CRM → Leads | Every enquiry from the site's forms: status (New → Contacted → Qualified → Proposal sent → Won/Lost, or Spam), owner, notes, reply by email or WhatsApp, CSV export. A badge shows new leads |
| CRM → Forms | Form fields, where lead emails go, thank-you message. Contact form sections pick a form by key |
| Content → Pages | Home, service, hire, UAE and legal pages, built from sections (the 18 blocks of the design system) |
| Content → Blog posts, Case studies, Q&A, Categories, Tags | Ready for the Phase 4 import (their front-end templates arrive with it) |
| Content → Testimonials | Reusable quotes, picked into Testimonials sections |
| Content → Media library | Uploads (JPEG, PNG, WebP, AVIF, GIF, PDF; no SVG). Alt text is required and names the file: `/media/2026/12/dubai-skyline-3fa9c1.jpg` |
| Site → Menus | Header mega menus (columns, descriptions, bottom strip), footer columns, legal links |
| Site → Settings | Contact details, header button, footer disclaimer, **"Prices as published on" date**, lead email address |
| Admin → Users | Super admin only. Roles: Super admin (everything), Editor (all content, CRM, settings), Author (blog posts, categories, tags, media) |

Every page has **Preview** (drafts, signed link valid 1 hour), **View live**, and **History** (each save keeps the previous version; Restore puts it back). Publishing with a future date schedules the page. Saving anything refreshes the live site within seconds.

## How it fits together

```
Browser ──► nginx :8090 ──► /swbadmin, /api, /livewire-*, /storage ──► Laravel (php-fpm)
                       ├──► /media/*  (uploads, served directly, cached 1 year)
                       ├──► 99 removed URLs + /wp-*  ──► 410 Gone   (docker/nginx/gone.map)
                       └──► everything else ──► Next.js :3000

Next.js server ──► GET /api/v1/{site,content,paths,sitemap}   (cached per page with tags)
Laravel queue  ──► POST frontend:3000/revalidate/ {tags}       (after every save)
Browser form   ──► GET /api/v1/altcha, POST /api/v1/forms/{key}
```

## API (v1)

| Endpoint | Used by | Notes |
|---|---|---|
| `GET /api/v1/site` | Next.js server | Settings + menus |
| `GET /api/v1/content?path=/x/` | Next.js server | Published page, post, case study, Q&A or archive. Blocks are hydrated: media become image refs; forms bring their fields; testimonials, the prices date and sanitised HTML are filled in; `contentList` brings its cards and pagination. Articles also carry `meta` (categories, author, reading time, facts …) and `related`. `/x/page/N/` returns page N of a list. `&preview=token` for drafts |
| `GET /api/v1/paths` | proxy.ts (404 check) | Live paths with type (`page`, `post`, `caseStudy`, `question`, `archive`) |
| `GET /api/v1/sitemap` | sitemap.xml, llms.txt | Indexable paths with last-modified, kind and images (cached in Redis; cleared on every publish) |
| `GET /api/v1/search?q=` | /search/ page | Published pages matching every word (title, excerpt, SEO fields); max 20 |
| `POST /api/v1/not-found` | proxy.ts | Records a 404 for the admin's 404 log; needs the revalidate secret, blocked at the public nginx |
| `GET /api/v1/altcha` | Browser | Proof-of-work challenge (30/min per IP) |
| `POST /api/v1/forms/{key}` | Browser | Lead submission (5/min, 30/day per IP) |

## Form security
- Server validates every field against the form definition; unknown fields are dropped.
- Self-hosted proof-of-work (ALTCHA protocol, no third party, no cookies): the browser spends about a second finding a hash; each answer works once and expires after 20 minutes.
- Hidden honeypot field: bots that fill it are stored as Spam and never emailed.
- Rate limits per IP; IPs are stored only as a keyed hash.
- Lead emails are queued; Reply-To is the visitor. CSV export neutralises spreadsheet formulas.

## Local commands
```
docker compose up -d                                   # site, admin, queue, scheduler, mail
docker compose exec php php artisan migrate --seed     # tables + roles + Phase 2 content (never overwrites edits)
docker compose exec php php artisan cms:import-legacy  # Phase 4 import from the old-site crawl (docs/content-import.md)
docker compose exec php php artisan cms:uae-pages      # Phase 5 UAE pages from data/uae/*.json (docs/uae-pages.md)
docker compose exec php php artisan cms:photos         # import the page photos listed in data/photos.json (CC0 / public domain only)
docker compose exec php php artisan cms:it-pages       # IT service, hire, app and package pages from data/it/*.json
docker compose exec php php artisan cms:mail-test you@example.com  # check outgoing email (SMTP) on a server
docker compose exec php php artisan test               # 64 tests
node scripts/cms/build-gone-map.mjs                    # rebuild the 410 list after editing docs/content-plan.csv
node scripts/qa/site-check.mjs http://silverwebbuzz.test:8090  # crawl the sitemap: status, titles, h1, canonical, links, images
node scripts/qa/responsive.mjs http://silverwebbuzz.test:8090  # every page at 7 widths; --shard=1/2 and 2/2 in parallel is faster
```

Production deploys, backups and restores: see docs/launch.md.

### Fast local site (preview mode)
The frontend runs in one of two modes, saved as `FRONTEND_MODE` in `.env`:

| Mode | Command | Speed | Use it for |
|---|---|---|---|
| preview | `scripts/dev/frontend-mode.sh preview` | pages in about 20–50 ms, like live | browsing the site, editing content in /swbadmin |
| dev | `scripts/dev/frontend-mode.sh dev` | each page compiles on its first visit (about 5 s), then about 1 s | changing frontend code (hot reload) |

- Preview builds every page from the CMS once (about two minutes), then serves them from the cache, like production.
- Admin saves still show at once in preview: the CMS refreshes the saved page (`POST /revalidate`).
- Frontend code changes do not show in preview until you run `frontend-mode.sh preview` again.
- Preview is the default. `scripts/dev/frontend-mode.sh` with no argument prints the current mode.
- In dev mode, restart the frontend (`docker compose restart frontend nginx`) if it gets slow after running for many hours.

If the PHP container is recreated (`docker compose up -d php`), restart nginx too (`docker compose restart nginx`). Otherwise nginx keeps the old container address and answers 502.

Emails go to Mailpit locally: http://localhost:8026. `REVALIDATE_SECRET` in `.env` must equal `FRONTEND_REVALIDATE_SECRET` in `backend/.env`.

## IT pages (`cms:it-pages`)

The imported IT pages are rebuilt from specs in `backend/database/seeders/data/it/*.json`, in the same layout as the Shopify page. Shared facts live once in `_defaults.json`: hiring rates and trial, testimonials, stats, portfolio items, processes and the call to action. Change a rate there and every hire page follows on the next run.

- A page is rebuilt only if no signed-in user has changed it since import, or, once built, if it still matches the stored checksum. Edits made in the admin are never overwritten.
- The previous content is kept as a revision, so any page can be restored from the admin.
- Add `--only=/path/` to limit the run and `--dry-run` to preview it.
- Photos are keys from `data/photos.json`, as on the UAE pages: `"photos": {"hero": …}` on the spec, `"photo"` on the overview, a section or `why`, and `"photos"` (one per card) on the offer. Run `cms:photos` first; a photo not yet imported is left out.
