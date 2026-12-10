# Design system (Phase 2)

The visual style matches silverwebbuzz.com/portfolio/. Tokens were extracted from that page on 2026-12-09 (`scripts/crawler/design-tokens.mjs` → `scripts/output/design/portfolio-design.json`).
The section flow follows the layout patterns noted in `docs/reference-sites.md` (hero → trust strip → services → how it works → proof → FAQ → contact). No text, images, icons or code were taken from reference sites.

## Tokens (`frontend/app/globals.css`, Tailwind 4 `@theme`)

| Token | Value | Use |
|---|---|---|
| `ink-950` / `ink-900` | #081120 / #0B1628 | Dark sections, header, footer |
| `ink-850` | #0E1726 | Body text and headings on light backgrounds |
| `ink-500` | #5F6B80 | Muted text (the portfolio's #6D788C was darkened to pass 4.5:1 contrast on #F5F7FA) |
| `brand-600` | #2F62D8 | Buttons, links, eyebrows |
| `surface-muted` | #F5F7FA | Alternate section background |
| `line` | #E3E7EE | Hairlines, card borders |
| `logo-red`, `logo-orange` | #EF1B28, #FE6726 | Logo only, plus the star rating |
| Fonts | Inter (body), Inter Tight (headings) | Self-hosted at build time by `next/font`; visitors' browsers make no requests to Google |
| Type scale | `text-display`, `text-h2`, `text-h3`, `text-lead`, `text-eyebrow` | Fluid `clamp()` sizes, tight heading tracking |
| Radius | 6 / 8 / 12 / 14 / 18 px | Buttons are pills (full radius) |
| Layout | 1240 px container, 780 px prose, section padding 72–136 px | |

## UI primitives (`frontend/components/ui`)

- `Button.tsx`: `ButtonLink` (every call to action is a real link), `Button`, `CtaGroup`, `ArrowLink`. Variants: primary, secondary, ghost, light, outline-light.
- `Section.tsx`: `Section` (tone light / muted / dark), `Container`, `Eyebrow` (numbered "03 | OUR SERVICES"), `SectionHeading` (stacked, split or centre layout).
- `Icon.tsx`: 22 inline SVG icons, with no icon font or library.
- `BrowserFrame.tsx`: a project screenshot in a browser window, with an optional phone overlay.
- `Field.tsx`: form field with a visible label, a required or optional marker, and the error linked by `aria-describedby`.

## Blocks (`frontend/components/blocks`)

The CMS stores each page as an ordered list of blocks: `{ id, type, data, settings }`. The types are in `frontend/lib/types.ts`. `BlockRenderer` maps each block to its component and numbers the sections where `settings.numbered` is set.

| Block | Notes |
|---|---|
| Hero | Dark or light, with breadcrumbs, stats row, and optional screenshot collage or single image |
| LogoStrip | Logos or text wordmarks |
| ServiceGrid | `cards`, `lists` (hairline columns with links) or `feature` (two large panels) |
| Steps | Numbered "how it works" steps |
| Stats | `row` (large figures) or `table` (label and value rows) |
| ComparisonTable | Scrolls sideways on mobile, keeps row headers visible, optional highlighted column |
| PricingCards | Always shows "Prices as published on <date>" when a date is set |
| Testimonials | Card grid with no carousel, so every quote is readable without interaction |
| FAQ | `<details>`/`<summary>` (works without JavaScript) plus FAQPage JSON-LD |
| CtaBanner | Dark closing panel |
| RichText | Sanitised CMS HTML styled by `.prose-swb` |
| ImageText | Two columns, image on either side |
| Gallery | Image grid with captions |
| PortfolioGrid | Browser-framed screenshots with phone overlay |
| BlogList | Three latest posts, no thumbnails (keeps the page light) |
| ContactForm | Dark section with contact rows and a lead form (honeypot field, proof-of-work spam check, server validation against the CMS form definition) |
| Calculator | Placeholder for the Phase 5 UAE cost calculator |

## Layout (`frontend/components/layout`)

- **Header**: sticky and dark. Mega menus use the disclosure pattern: buttons with `aria-expanded`, Escape closes the menu and returns focus, and a click outside closes it. On mobile the menu is a drawer with nested `<details>`. Every menu link is a real `<a href>` in the server HTML.
- **Footer**: contacts, three link columns, the UAE referral disclaimer (wording fixed by the brief), legal links and social links.
- **Breadcrumbs**: include BreadcrumbList JSON-LD. Organization JSON-LD is in the root layout.

## Routing and status codes

- URLs keep the trailing slash, as on the old site (`trailingSlash: true`).
- `proxy.ts` checks each page URL against the known path list before rendering starts. Unknown URLs get a **real 404** (not a "soft 404"). Removed old URLs get **410** from nginx (`docker/nginx/gone.map`).
- `robots.ts` allows AI search bots and blocks AI training bots (owner decision, `docs/requirements.md` §3).

## Quality checks (production build, 2026-12-09)

| Page | Performance (mobile / desktop) | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Home | 93 / 100 | 100 | 96 | 100 |
| /services/shopify-development-company/ | 99 / 100 | 100 | 96 | 100 |

- Best practices is 96 only because links to pages that don't exist yet (/portfolio/, /blog/, /contact-us/) return 404 when prefetched. This will clear once those pages are built.
- On the first cold run, the home page scored lower while Next.js generated the AVIF image variants. Warm runs are shown above.
- axe-core (WCAG 2.0/2.1 A and AA, plus best practice) finds **0 violations** on desktop and mobile, including with the mega menu and the mobile drawer open. Run it with `node qa/axe.mjs http://localhost:3100 / /services/shopify-development-company/` from `/scripts`.

## Sample content

- The Phase 2 pages are seeded into the CMS from `backend/database/seeders/data/`. Text comes from the live site, with only spelling and grammar fixed. Anything marked **[PLACEHOLDER]** needs facts from the owner.
- `/design-system/` is noindex and shows the blocks that the two sample pages don't use.
