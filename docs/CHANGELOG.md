# Changelog

## 2026-12-10: Phase 4 follow-up (owner answers)

- All 80 migrated pages (services, packages, hire, company and legal pages) are published.
- Migrated page bodies now read as one centred column. Decorative icons are removed, client logos sit in one row, images have a height cap, and heading levels are sequential (axe: 0 violations).
- Author profiles: new Content → Authors screen. Posts and Q&A show "By Bhavik Koradiya" with a photo, an "About the author" box (role, short bio, LinkedIn) and Person structured data.
- Footer: social media icon buttons (LinkedIn, Facebook, Instagram, X; YouTube and GitHub supported), picked from the links in Settings.
- 410 list: 14 empty archives added. Fixed two generator bugs that wrongly answered 410 for kept pages: `/contact-us/` and `/blog/ai-in-ecommerce/` (a removed variant of the same URL without the slash), and `/restaurant-management-applications/` (nginx matched a removed upper-case variant case-insensitively).
- `--refresh` now ignores JSON key order and publishing, and it keeps each record's status.
- Email: production SMTP settings documented in `backend/.env.example`; `php artisan cms:mail-test` sends a test email.
- `docs/media-alt-review.csv`: images whose alt text came from a file name. The 52 featured images and the author photo are fixed; 408 are listed for review.

## 2026-12-10: Phase 4 (content import)

- `php artisan cms:import-legacy` imports the kept content from the old-site crawl (docs/content-import.md). It never overwrites, `--refresh` skips anything edited in the admin, `--dry-run` writes nothing, and every record keeps its origin in `legacy`.
- Imported and published: 100 blog posts, 32 Q&A and 48 case studies. Case studies are now indexable and carry facts (industry, team, duration, country …), technologies, categories and tags. Blog and Q&A FAQ sections became FAQ blocks with FAQPage data.
- Imported as drafts, as the starting point for the planned rewrite: 80 pages (60 services and packages, 10 hire pages, 8 pages, 2 legal). They stay offline until published in /swbadmin.
- Taxonomies: 9 blog categories, 5 case-study categories and 4 case-study tags, each with a generated archive page. Categories and tags now have a scope (blog or case studies).
- Media: 1,095 files imported under `/media/yyyy/mm/` (459 MB). Every raster image has resized WebP copies (480, 768, 1200 and 1600 px), and admin uploads get them too. The front end builds `srcset` from them with no image server at runtime.
- New front end: article template (blog and Q&A) with author, dates, reading time, related items and BlogPosting/TechArticle data; case-study template with facts and technologies; listing pages `/blogs/`, `/case-study/` and `/qanda/` with pagination at `/page/2/`; category and tag archives. New admin block "Automatic list".
- Links to the old domain are now relative. Links to removed (410) pages are unwrapped.
- Performance: PHP-FPM runs a fixed pool of 16 workers, and opcache can hold all 15,000 PHP files. `llms.txt` uses one API call. The production build prerenders 214 pages in about 25 seconds.
- Checks: 45 tests; axe shows 0 violations on the new templates; Lighthouse (mobile): blog post 99/100/96/100, case study 99/100/96/100, blog listing 99/100/96/100, Q&A 97/100/96/100.

## 2026-12-10: Phase 3 (Laravel CMS, Filament admin, built-in CRM)

- Content models: pages (with kind), blog posts, categories, tags, case studies, Q&A, testimonials, media, menus, settings, forms, leads, lead notes, revisions. One shared URL namespace (no two records can use the same path).
- Admin at /swbadmin: page builder with all 18 blocks, preview links, history with restore, scheduling, SEO fields with length counters, media library with alt-text file names, menus, settings (incl. "Prices as published on" date), users and roles (Super admin, Editor, Author).
- CRM: leads from every site form, pipeline status, owner, notes, email/WhatsApp reply, CSV export, dashboard stats, new-lead badge and email alerts.
- API v1 for the Next.js server; per-page cache tags; Laravel refreshes changed pages within seconds through a queued call.
- Next.js now reads content, settings and menus from the CMS (lib/sample removed; Phase 2 content moved to backend/database/seeders/data). Added sitemap.xml, llms.txt and /preview.
- Forms: server validation per form, self-hosted proof-of-work spam check, honeypot, rate limits, hashed IPs.
- nginx: 410 Gone for 99 removed URLs and /wp-* paths, /media served with 1-year caching, revalidation hook blocked publicly, Livewire 4 asset path fixed.
- Queue worker and scheduler now start with the stack.
- 35 automated tests (API, forms, spam check, admin screens, roles, save round-trip, revisions, uploads).

## 2026-12-10: Phase 2 revision 4 (A to Z home, full header and footer)

- Header: six mega menus (Company setup, Visas & PRO, Tax & accounting, IT services, Resources, Company) with up to 5 columns, link descriptions and a bottom prompt strip with a call to action. The desktop menu shows from 1280px; the hamburger menu is used below that.
- Footer: five link columns (Company setup; Visas, PRO and banking; Tax and accounting; IT services; Company), contacts row, disclaimer unchanged.
- Home: 8 practice-area cards, "45+ free zones" directory by emirate (new `directory` block), six-step process, A to Z grid (38 services in 4 groups), 12 sectors, 10 FAQs.
- Free zone directory carries a note that we are not an authorised partner of any free zone.
- Planned Phase 5 URLs listed in docs/uae-sitemap.md.

## Phase 1: Crawl and audit (2026-12-09)
- Monorepo skeleton: `/frontend`, `/backend`, `/scripts`, `/docs`.
- `scripts/crawler`: WordPress REST dump, Playwright crawler (cheerio fallback), media downloader, audit generator.
- Crawled the live site; output in `scripts/output/`.
- `docs/seo-audit.md`, `docs/page-inventory.csv`, `docs/url-map.csv`, `docs/content-model.md`.

### Notes for later phases (from owner, 2026-12-09)
- Laravel + Filament: latest stable versions, pinned at the start of Phase 3.
- Database: MySQL 8.4 LTS (confirmed).
- Local dev: Docker only, local domain `silverwebbuzz.test` (confirmed).
- Admin panel at `/swbadmin` on the same domain as the site.
- Keep the current logo unchanged.

## Phase 2: Design system (2026-12-09)
- Reference crawl finished: avyanco.com and virtuzone.com (structure only), notes in `docs/reference-sites.md`. Topic gap for UAE setup content: `docs/reference-topic-gap.md`.
- Design tokens extracted from /portfolio/ (`scripts/crawler/design-tokens.mjs`) into Tailwind 4 theme tokens (`frontend/app/globals.css`).
- Next.js 16.5 front end: UI primitives, 17 blocks plus `BlockRenderer`, sticky header with accessible mega menus and mobile drawer, footer with the UAE referral disclaimer, breadcrumbs, Organization, BreadcrumbList and FAQPage JSON-LD.
- Sample pages: home, `/services/shopify-development-company/` (live-site text) and a noindex `/design-system/` block gallery.
- Real 404 status for unknown URLs via `proxy.ts`; trailing-slash URLs as on the old site; `robots.txt` with the agreed AI-bot policy.
- Docker: `frontend` service (Node 24, Next dev server) behind nginx at silverwebbuzz.test:8090.
- QA: axe-core shows 0 WCAG 2.1 AA violations. Lighthouse home 93/100/96/100 (mobile), Shopify page 99/100/96/100. `scripts/qa/axe.mjs`; `docs/design-system.md`.

### Phase 2 revision (2026-12-10, owner feedback)
- Home page reworked as a mix of all services, with **UAE business setup as the lead offer** and IT services alongside: "What do you need help with?" path card in the hero, combined UAE + IT services grid, 4-step "how UAE setup works", "on your own vs with us" comparison, "setup plus IT" panels (launch online after setup; free zone software), IT services, work, testimonials, mixed FAQ, contact.
- Menu reordered: UAE business setup first, then IT services; header button "Free consultation"; footer leads with UAE business setup.
- Legal wording kept throughout: advisory and referral service; registration by licensed partners and the relevant free zone authority.
- Checks: axe 0 violations; Lighthouse home mobile 96–97 / desktop 94+, accessibility 100, SEO 100.
 (started early at owner's request, 2026-12-09)
- Docker stack: PHP 8.5-FPM (gd with WebP/AVIF, imagick, redis), nginx 1.29, MySQL 8.4, Redis 7, Mailpit; queue + scheduler under the `workers` profile. Site on http://silverwebbuzz.test:8090.
- Laravel 13.46 + Filament 5.12 admin at `/swbadmin`, using the current SVG logo (unchanged) and favicon.
- Security: Filament app-based 2FA with recovery codes (required, `ADMIN_REQUIRE_MFA`), password reset, profile page, strong-password policy (12+ chars, mixed case, numbers, symbols; breached-password check in production), built-in login throttling, login and failed-login audit via spatie/laravel-activitylog.
- Roles via spatie/laravel-permission: Super admin, Editor, Author (`RolesAndAdminSeeder`, idempotent). Super admin bypasses permission checks.
- Sanctum API scaffolding; API guests get JSON 401.
- Laravel Boost (dev) guidelines + skills installed; its MCP server is skipped because PHP runs only in Docker.
- Feature tests: `AdminAccessTest` (10 passing).
- Content models (pages, blocks, blog, SEO, redirects, leads) are deliberately not built yet; they wait for approval of `docs/content-model.md`.

- Owner requirements recorded in `docs/requirements.md`: responsive/fast, secure (including email/form abuse), SEO + AI search + sitemaps.

### Owner decisions after Phase 1 (2026-12-09)
- Build the complete new site first, then swap it in for the live site.
- Fresh, clean site: remove pages that aren't needed or have issues; owner prefers no redirects (see open recommendation on 410/minimal 301s).
- Case studies: index them in the new site if the content supports it.
- Web stories: keep if useful, otherwise drop.
- Leads: built-in CRM in Laravel; minimise third-party data handling.
- Contact email: info@silverwebbuzz.com, managed in admin settings.
- `/case-study/fake-id-de/`: skipped (not migrated).
- Reference research: structural crawl of avyanco.com and virtuzone.com (layout/IA only, no text or images reused).

### Content and media scope (owner, 2026-12-09)
- Keep all 100 blog posts and 32 Q&A; remove all 14 landing pages (410). Final plan: 300 kept URLs, 86 removed (`docs/content-plan.csv`).
- Media pruned to the 1,706 files used by kept content (489 MB). 1,728 unused files and the 2.4 GB uploads backup deleted on owner request. Search Console export kept in `scripts/input/gsc/`.
- New media URL scheme `/media/{yyyy}/{mm}/{slug}-{hash}.{ext}` with AVIF/WebP variants; the old `/wp-content/*` and other WP paths return 410 after launch (old server wiped).
