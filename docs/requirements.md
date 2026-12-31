# Non-functional requirements (owner notes, 2026-12-09)

These apply to every phase and are checked again at launch (Phase 6).

## 1. Responsive and fast
- Mobile-first, fully responsive from 360 px to wide desktop. No horizontal scroll, tap targets ≥ 44 px.
- Core Web Vitals on mobile (field and lab): **LCP < 2.5 s, INP < 200 ms, CLS < 0.1**. Lighthouse ≥ 90 on Performance, Accessibility, Best Practices and SEO.
- All public pages are static (SSG/ISR) and served from cache/CDN. Pages are revalidated on publish.
- Images: `next/image` with AVIF/WebP, correct sizes/srcset, width/height always set, lazy below the fold, LCP image preloaded.
- Fonts self-hosted (`next/font`), subset, `font-display: swap`. No render-blocking third-party CSS.
- Minimal JavaScript: server components by default; chat, analytics and HubSpot loaded after interaction/idle (Partytown or `next/script` `lazyOnload`).
- One GTM container instead of three (see audit). Legacy UA removed.
- API responses cached (Redis + HTTP cache headers); DB queries indexed; no N+1.
- Budgets checked in CI: JS per page, image weight, Lighthouse CI.

## 2. Secure: application, server and email
**Application**
- Admin: 2FA (done), strong passwords (done), login throttling (done), audit log (done), roles/permissions (done), non-default path `/swbadmin` (done), session encryption (done).
- OWASP Top 10: CSRF, XSS (rich text sanitised with an allow-list), SQL injection (Eloquent/bindings only), mass-assignment guards, IDOR checks via policies.
- Security headers: CSP (nonce-based), HSTS (preload), X-Content-Type-Options, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy.
- File uploads: MIME + extension allow-list, size limits, images re-encoded (strips embedded payloads/EXIF), SVG sanitised or admin-only, served from a non-executable path.
- Public API read-only and rate-limited; write endpoints Sanctum + admin only. CORS restricted to the site domain.
- Dependencies: `composer audit` / `npm audit` in CI, Dependabot/Renovate.
- Daily DB + media backups, off-server, tested restore. Secrets only in env, never committed.
- Cloudflare (already in front of the site, free plan): WAF managed rules, bot fight mode, rate limiting on `/swbadmin` and form endpoints, DDoS protection.

**Forms and email (spam, abuse, spoofing)**
- Every form: honeypot + minimum fill time + self-hosted proof-of-work captcha (ALTCHA, open source, no third party) + per-IP rate limit + server-side validation.
- No email header injection: user input never goes into To/From/Subject headers; reply-to validated.
- No auto-reply to arbitrary addresses, so the site can't be used to email-bomb third parties. Confirmation only after validation, rate-limited per recipient.
- Outbound mail through an authenticated provider via the queue. Domain protected with **SPF, DKIM, DMARC (p=quarantine → reject)**, plus MTA-STS and TLS-RPT, so nobody can spoof @silverwebbuzz.com.
- Email addresses on the site published deliberately (one contact address; personal/Gmail addresses removed, see audit).
- Leads stored in DB first (no loss if mail fails), with spam score and IP hash, in the **built-in CRM** (no HubSpot or other third-party lead store).

## 3. SEO and AI search
**Classic SEO**
- Every legacy URL kept or 301'd. Titles, descriptions, H1s and canonicals carried over 1:1, then improved where the audit flags issues.
- One H1 per page, logical heading outline, descriptive alt text (required in the CMS).
- JSON-LD: Organization, WebSite, BreadcrumbList, Article/BlogPosting, FAQPage, Service, QAPage, plus a custom field. Validated in CI.
- Clean canonical URLs (lowercase, trailing slash as today); duplicates (uppercase, `%20`) 301 to canonical.
- Open Graph + Twitter cards on every page.
- Internal links point to final URLs (no redirect hops).
- Custom 404 with search and links; 404 log in admin.
- hreflang not needed now (single language); the model allows it later.

**Sitemaps and robots**
- Auto-generated **sitemap index** split by type (pages, services, blog, case studies, portfolio, Q&A, web stories, categories) with accurate `lastmod`, plus an **image sitemap**. Noindex pages excluded automatically.
- Regenerated on publish. Submitted to Google Search Console and Bing Webmaster Tools. **IndexNow** ping on publish (Bing, Yandex and others; free).
- `robots.txt` editable in admin, with a valid default (the current stray line removed).

**AI search engines (answer engines / GEO)**
- Server-rendered, semantic HTML: content readable without JavaScript.
- `llms.txt` (and `llms-full.txt`) generated from the CMS: a site summary plus links to key pages.
- robots.txt policy for AI crawlers, editable in admin. **Owner decision (2026-12-09): allow AI search/answer bots, block AI training bots.**
  - Allow (search / user-triggered fetch): OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, plus regular Googlebot, Bingbot and Applebot (classic search, unaffected).
  - Block (model training / dataset collection): GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent, Bytespider, Amazonbot, cohere-training-data-crawler, Diffbot.
  - Agent names are kept as a list in admin settings so new bots can be added without a deploy. robots.txt is honour-based, so Cloudflare's AI-crawler blocking (free) enforces the training-bot block at the edge as well.
- Answer-first content patterns: FAQ blocks with FAQPage schema, clear definitions, comparison tables, dates ("updated on") and author bylines (E-E-A-T).
- Entity consistency: same company name, address, phone and `sameAs` links everywhere (Organization schema, footer, Google Business Profile).
- Bing Webmaster Tools verified (Bing data powers several AI assistants).

## 4. Data ownership (owner decision, 2026-12-09)
- Leads are managed in a **built-in CRM inside the Laravel admin**: pipeline stages, notes, follow-ups, assignment, source/UTM, CSV export. No HubSpot or other third-party CRM.
- Avoid third-party services that receive visitor or lead data wherever practical: no HubSpot, Crisp or third-party chat; self-hosted captcha. Email still needs an outbound mail provider/SMTP.
- Contact details (email only since 31 December 2026: info@silverwebbuzz.com) are managed in admin → Settings.
