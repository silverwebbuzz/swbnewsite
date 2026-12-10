# Content import (Phase 4)

`php artisan cms:import-legacy` brings the content that `docs/content-plan.md` keeps from the crawl of the old WordPress site (`scripts/output/`) into the CMS. The crawl folder is mounted read-only in the PHP containers at `/var/www/import`.

```
docker compose exec php php artisan cms:import-legacy --dry-run -v     # what would happen
docker compose exec php php artisan cms:import-legacy                  # import everything
docker compose exec php php artisan cms:import-legacy --only=posts --limit=5
docker compose exec php php artisan cms:import-legacy --refresh        # re-import records nobody has edited
```

Steps, in order: `taxonomies`, `posts`, `questions`, `case-studies`, `pages`, `listings`.

## Safety rules

- **Never overwrites.** A path that already exists is skipped. With `--refresh`, a record is re-imported only if its title, text, SEO and other imported fields still match what the importer wrote, as recorded in `legacy.checksum`. Anything edited in /swbadmin stays as it is.
- The scraped data is only read and never changed. Every record keeps its origin in `legacy`: old URL, WordPress id, plan decision, clicks and impressions, old title and author.
- The visible wording is not rewritten. Only markup and site-wide repeated sections are removed.

## What is imported and how

| Old content | New record | Status |
|---|---|---|
| 100 blog posts (`/blog/…`) | Post: rich text body, FAQ block, category from the old breadcrumb, author, reading time | Published |
| 32 Q&A (`/qanda/…`) | Question: rich text body, FAQ block | Published |
| 48 case studies (`/case-study/…`) | Case study: summary, facts (industry, team, duration, launched, country, rating), technologies, categories and tags, hero image | Published, and indexable (the old site set them to noindex) |
| Pages, services, hire pages, packages | Page (kind page, service, hire or legal): hero plus the migrated text | **Draft**, the starting point for the planned rewrite |
| `/blogs/`, `/case-study/`, `/qanda/` | Listing page: hero plus an automatic, paginated list (12 per page, `/page/2/` …) | Published |
| Blog categories (`/marketing/` …), case-study categories (`/categories/shopify/` …) and tags (`/tag-casestudy/fashion/` …) | Category or tag with a scope (`post` or `case_study`); its archive page is generated | Live while it lists at least one item |

Clean-up applied to every body:
- removed: breadcrumbs, the H1 (the template shows the title), the share bar, by-lines, contact-form captions, shortcodes, previous/next links, the author box and everything after it (related posts), and "book a call" anchors;
- removed on case studies: the "Key Phases" block (identical on all 48) and the trailing call to action;
- removed on pages: repeated sections ("Our Success Stories", testimonials, "Ready To Start Your Project" and similar), plus decorative icons that have no alt text;
- FAQ accordions become FAQ blocks, so the pages also get FAQPage structured data.

Links to the old domain become relative. Links to removed (410) pages are unwrapped, so their text stays but the link goes.

## Media

- Each original upload becomes one library record under `/media/{yyyy}/{mm}/{name}-{hash6}.{ext}`, keeping the original upload month. WordPress size variants (`-1024x576`) and duplicate files map to the same record.
- Every JPEG, PNG, WebP and AVIF gets resized WebP copies next to it: `.w480.webp`, `.w768.webp`, `.w1200.webp` and `.w1600.webp`. Copies are never upscaled. This also happens to uploads made in the admin.
- The front end loads library images through `lib/image-loader.ts`, which builds `srcset` from those copies. Images inside rich text get a ready-made `srcset`. nginx serves everything as static files with 1-year caching, so no image server runs at request time.
- Images that are not in the crawl are dropped from the content. The command reports how many.

## Not imported (from the old site's data)

- 8 blog tag archives (`/tag/php/` and others) and 2 portfolio-category archives: no post or project is linked to them in the WordPress data, so the pages would be empty. They currently answer 404.
- Empty blog categories (for example `/uncategorized/` and `/wordpress-development/`).
- `/mobile-app-development/` is a removed URL (410). Its 8 posts moved to the kept category `/mobile-development/`.
