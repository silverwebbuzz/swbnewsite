# Content import (Phase 4)

`php artisan cms:import-legacy` brings the content that `docs/content-plan.md` keeps from the crawl of the old WordPress site (`scripts/output/`) into the CMS. The crawl folder is mounted read-only in the PHP containers at `/var/www/import`.

```
docker compose exec php php artisan cms:import-legacy --dry-run -v     # what would happen
docker compose exec php php artisan cms:import-legacy                  # import everything
docker compose exec php php artisan cms:import-legacy --only=posts --limit=5
docker compose exec php php artisan cms:import-legacy --refresh        # re-import records nobody has edited
```

Steps, in order: `taxonomies`, `posts`, `questions`, `case-studies`, `pages`, `listings`, `authors`.

## Safety rules

- **Never overwrites.** A path that already exists is skipped. With `--refresh`, a record is re-imported only if its title, text, SEO and other imported fields still match what the importer wrote, as recorded in `legacy.checksum`. The check ignores key order, because MySQL re-orders JSON keys. Anything edited in /swbadmin stays as it is. Publishing or unpublishing does not count as an edit, and a refresh keeps the record's current status.
- The scraped data is only read and never changed. Every record keeps its origin in `legacy`: old URL, WordPress id, plan decision, clicks and impressions, old title and author.
- The visible wording is not rewritten. Only markup and site-wide repeated sections are removed.

## What is imported and how

| Old content | New record | Status |
|---|---|---|
| 100 blog posts (`/blog/…`) | Post: rich text body, FAQ block, category from the old breadcrumb, author, reading time | Published |
| 32 Q&A (`/qanda/…`) | Question: rich text body, FAQ block | Published |
| 48 case studies (`/case-study/…`) | Case study: summary, facts (industry, team, duration, launched, country, rating), technologies, categories and tags, hero image | Published, and indexable (the old site set them to noindex) |
| Pages, services, hire pages, packages | Page (kind page, service, hire or legal): hero plus the migrated text | Imported as drafts. **Published on 2026-12-10 at the owner's request**, and still the starting point for the planned rewrite |
| Author by-line (author box on posts and Q&A) | Author profile (Content → Authors): name, role, short bio, photo, LinkedIn, linked to the 100 posts and 32 Q&A | Bio rewritten from the facts in the old author box; editable |
| `/blogs/`, `/case-study/`, `/qanda/` | Listing page: hero plus an automatic, paginated list (12 per page, `/page/2/` …) | Published |
| Blog categories (`/marketing/` …), case-study categories (`/categories/shopify/` …) and tags (`/tag-casestudy/fashion/` …) | Category or tag with a scope (`post` or `case_study`); its archive page is generated | Live while it lists at least one item |

Clean-up applied to every body:
- removed: breadcrumbs, the H1 (the template shows the title), the share bar, by-lines, contact-form captions, shortcodes, previous/next links, the author box and everything after it (related posts), and "book a call" anchors;
- removed on case studies: the "Key Phases" block (identical on all 48) and the trailing call to action;
- removed on pages: repeated sections ("Our Success Stories", testimonials, "Ready To Start Your Project" and similar), plus images with empty alt text (icons, badges and dividers the old editors marked as decorative);
- client logo walls (4+ images in a row) are grouped into one paragraph, which the prose styles show as a single row of small logos;
- heading levels are made sequential (h2 followed by h4 becomes h2 then h3), and the body starts at h2 below the template's h1, so screen readers get a clean outline;
- FAQ accordions become FAQ blocks, so the pages also get FAQPage structured data.

Links to the old domain become relative. Links to removed (410) pages are unwrapped, so their text stays but the link goes.

## Media

- Each original upload becomes one library record under `/media/{yyyy}/{mm}/{name}-{hash6}.{ext}`, keeping the original upload month. WordPress size variants (`-1024x576`) and duplicate files map to the same record.
- Every JPEG, PNG, WebP and AVIF gets resized WebP copies next to it: `.w480.webp`, `.w768.webp`, `.w1200.webp` and `.w1600.webp`. Copies are never upscaled. This also happens to uploads made in the admin.
- The front end loads library images through `lib/image-loader.ts`, which builds `srcset` from those copies. Images inside rich text get a ready-made `srcset`. nginx serves everything as static files with 1-year caching, so no image server runs at request time.
- Images that are not in the crawl are dropped from the content. The command reports how many.

## Not imported (from the old site's data)

- 14 empty archives (8 `/tag/…`, 2 `/portfolio-category/…`, `/uncategorized/`, `/data-analysis/`, `/wordpress-development/` and `/web-stories/`). No post is linked to them and none had search impressions, so `docs/content-plan.csv` now marks them `remove-410` (owner, 2026-12-10).
- `/mobile-app-development/` is a removed URL (410). Its 8 posts moved to the kept category `/mobile-development/` (owner OK).

## Alt text review

`docs/media-alt-review.csv` lists the 460 images in use whose alt text came from a file name ("donnabella-banner", "Mortadella 5 (1)"), with the pages that use them. The 52 featured images and the author photo already have proper alt text: the article title, or "Photo of …". The other 408, mostly logos and screenshots on the migrated service pages, are marked "to review". Fix them in /swbadmin under Media, or during the page rewrites.
