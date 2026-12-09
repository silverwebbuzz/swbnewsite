# Content model (proposal)

Based on the Phase 1 crawl of the current WordPress site (Astra theme + Elementor + ElementsKit + Yoast SEO) and its public REST API. Counts are the live counts found on 2026-12-09.

## 1. What exists today

| Current WordPress type | Live URL pattern | Count | Notes |
|---|---|---|---|
| Page (`page`) | `/{slug}/` and `/services/{slug}/` (parent/child) | 101 | Elementor-built. Includes services, "hire" pages, packages, app-solution pages, landing pages (GITEX, Expo), legal pages |
| Blog post (`blog_post`, custom) | `/blog/{slug}/` | 100 | Not exposed in REST. Astra single template with right sidebar. Uses the core `category`/`post_tag` taxonomies |
| Case study (`case_study`) | `/case-study/{slug}/` | 49 | Elementor. Taxonomies: `categories` (technology: Magento, Python, Shopify…), `tag-casestudy` (industry) |
| Portfolio item (`portfolio-new`) | `/portfolio-new/{slug}/` | 25 | Body is empty: title, featured image and category only. Listed on `/portfolio/` |
| Q&A (`qa`) | `/qanda/{slug}/` | 32 | Developer Q&A articles (Python, Git…). Taxonomy `qanda-category` (empty) |
| Web story (`web-story`) | `/web-stories/{slug}/` | 20 | Google Web Stories plugin (AMP). Not in REST |
| Blog category | `/{slug}/` (category base removed) | 14 | e.g. `/e-commerce/`, `/artificial-intelligence/` |
| Blog tag | `/tag/{slug}/` | 8 | |
| Tech category (case studies) | `/categories/{slug}/` | 5 in sitemap | |
| Portfolio category | `/portfolio-category/{slug}/` | 2 | |
| ElementsKit mega-menu fragments | `/elementskit-content/…/` | 7 | Builder internals that are publicly reachable. Not real pages: model them as menu content, don't migrate as pages |
| Media library | `/wp-content/uploads/YYYY/MM/…` | 1,994 public (2,647 total) | Alt text often missing |

Global items: one header with a mega menu (Home · Company · Services · Hire · Packages · Our Works · Contact us), one footer (CTA, contacts, social links, ~40 certification/partner badges), the SVG logo (**kept unchanged**), favicons, and contact details: +91 82004 55497, +1 415 792 1109, info@silverwebbuzz.com, WhatsApp. Tracking: 3 GTM containers, legacy UA, Clarity, HubSpot.

## 2. Proposed model for the Laravel CMS

### Routing principle: the path is the key
Every public record has a **`path`** column (unique, e.g. `/services/laravel-development/`) stored in a single `routes` table (`path → model_type, model_id`). The Next.js catch-all route resolves any path through `GET /api/resolve?path=`. This lets every legacy URL be kept exactly, including the root-level blog categories and `/services/` children, without per-type routing rules. When a slug changes, the old path becomes a 301 automatically.

### Shared traits (all routable content)
| Field | Type | Notes |
|---|---|---|
| title | string | |
| slug / path | string | path unique; slug editable, path derived from parent + slug or set manually |
| status | enum draft / scheduled / published / archived | `publish_at` for scheduling |
| blocks | ordered list (JSON, versioned) | see §3 |
| featured_image_id | media FK | |
| excerpt | text | listing cards, fallback description |
| seo | morphOne `seo_meta` | see §4 |
| legacy | json | old WP id, old URL, crawl hash: used by import and the migration report |
| author_id, timestamps, revisions | | revisions with restore |

### Content types
| Model | Used for | Extra fields |
|---|---|---|
| **Page** | Home, About, Team, Process, Life @, Contact, legal pages, landing pages, packages, app-solution pages | `template` (default / landing / product / legal), `parent_id`, `show_in_sitemap` |
| **Service** | `/services/*` and `/hire-*` pages | `service_group` (Web, Mobile, eCommerce, AI/ML, Marketing, Hire developers…: drives the mega menu), `icon`, `summary`, related services, FAQs, CTA override |
| **Post** (blog) | `/blog/*` | `published_at`, `updated_at`, `author_id`, categories, tags, reading time (auto), table of contents (auto from H2/H3), FAQs |
| **Category / Tag** | Blog taxonomies | `name`, `slug`, `path` (root-level for categories to keep URLs), `description`, SEO |
| **CaseStudy** | `/case-study/*` | `client`, `industry` (taxonomy), `technologies` (taxonomy), `challenge`, `solution`, `results` (stats), gallery, testimonial FK, external URL |
| **Project** (portfolio) | `/portfolio-new/*` | `category`, `thumbnail`, `website_url`, `technologies`, optional case-study link |
| **Question** (Q&A) | `/qanda/*` | question, answer (rich text with code blocks), category; QAPage/FAQPage schema |
| **WebStory** | `/web-stories/*` | stored and served as raw AMP HTML (pass-through), poster image, publish date; see open question |
| **Testimonial** | reusable | name, role, company, quote, rating, photo, source (Clutch/Google), video URL |
| **Faq** | reusable, attachable to any page/service/post | question, answer, group |
| **TeamMember** | `/team/` | name, role, photo, bio, social |
| **Badge / ClientLogo** | footer certifications, logo strips | name, image, link, group |
| **Author** | blog bylines | name, slug, bio, avatar, social links |

### Site-wide
| Model | Fields |
|---|---|
| **Menu / MenuItem** | location (header, footer columns, mobile), label, link (internal record or URL), target, parent, order, mega-menu column + icon + description |
| **Settings** | logo (current SVG, locked), favicon set, company name, addresses, phones, emails, WhatsApp, social links, default OG image, header/footer scripts (GTM etc.), disclaimer text, "prices as published on" date |
| **Redirect** | from_path, to_path, code (301/302), hits, last_hit_at, source (import / slug-change / manual) |
| **NotFoundLog** | path, referrer, hits, last_seen |
| **Form / Lead** | form definition (fields JSON), submissions (data, page, UTM, IP hash), status, notes |
| **Media** | file, alt (required), title, caption, width/height, focal point, generated WebP/AVIF sizes, `legacy_url` (for link rewriting) |

## 3. Blocks (page builder)
Mapped from the Elementor widgets found on the current site and the Phase 2 list:

| Block | Replaces Elementor/ElementsKit widgets |
|---|---|
| Hero | heading + text-editor + button + image sections at the top of pages |
| LogoStrip | client/certification image carousels |
| ServiceGrid | icon-box, image-box grids |
| Steps | process timelines ("How we work") |
| Stats | counters |
| ComparisonTable | tables, price comparisons |
| PricingCards | package price tables (`*-packages` pages) |
| Testimonials | testimonial carousels |
| FAQ (+FAQPage schema) | accordion / toggle widgets |
| CTA banner | call-to-action sections |
| RichText | text-editor, heading, icon-list, any unmapped content (fallback that keeps every heading and link) |
| ImageText | image + text two-column sections |
| Gallery | image gallery / carousel |
| PortfolioGrid | portfolio/case-study listings |
| BlogList | post listings |
| ContactForm | CF7 forms (selects a Form definition) |
| Calculator (placeholder) | new |
| Tabs, Video, CodeBlock, TableOfContents | found on Q&A/blog/service pages |

## 4. SEO fields (`seo_meta`, on every routable model)
meta_title, meta_description, canonical (default = self), robots (index/noindex, follow/nofollow), og_title, og_description, og_image, twitter_title/description/image, schema_type (auto: Organization, WebSite, BreadcrumbList, Article, FAQPage, Service, QAPage), custom_jsonld, breadcrumb_title, exclude_from_sitemap. Imported 1:1 from the crawl (Yoast output), so the titles and descriptions on day one are identical to today's.

## 5. Decisions needed
See "Open questions" in the Phase 1 summary (web stories, portfolio-new URLs, test pages, CF7 vs HubSpot forms, tracking clean-up).
