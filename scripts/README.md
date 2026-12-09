# scripts/

Crawler, audit and (later) migration tooling for the silverwebbuzz.com rebuild.

Requires Node 20+ (`~/.local/node/bin` on this machine).

```bash
cd scripts
npm install && npx playwright install chromium
npm run rest     # 1. dump public WordPress REST collections  -> output/wp-rest/
npm run crawl    # 2. crawl sitemaps + REST seeds + links      -> output/pages/, output/raw/, output/global/
npm run media    # 3. download library + every referenced file -> output/media/ (+ manifest.json/.csv)
npm run reextract # (optional) rebuild page JSON from saved raw HTML after extractor changes, no network
npm run audit    # 4. write docs/seo-audit.md, docs/page-inventory.csv, docs/url-map.csv
```

All steps are polite (robots.txt respected, 1 s between requests to our host) and resumable:
re-running skips what is already on disk. `node crawler/crawl.mjs --fresh` forces a re-crawl.

## Output layout

| Path | What |
|---|---|
| `output/pages/<slug>.json` | One record per URL: SEO tags, JSON-LD, headings, clean HTML + Markdown, images, links, forms, dates, author, terms |
| `output/raw/<slug>.{server,rendered}.html.gz` | Untouched server HTML and Playwright-rendered DOM (source of truth for re-extraction) |
| `output/wp-rest/*.json` | Raw WordPress REST data (pages, case_study, qa, portfolio-new, media, taxonomies) incl. Yoast fields |
| `output/global/` | robots.txt, sitemaps (raw + parsed), globals.json (menus, footer, logo, contacts, social, tracking), redirects.json, crawl-log.json |
| `output/media/` | Downloaded files mirroring the original paths + `manifest.json` / `manifest.csv` (old URL → local file) |

Binary media and raw HTML are git-ignored (large) but must never be deleted.
