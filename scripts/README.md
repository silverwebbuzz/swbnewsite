# scripts/

| Folder | What |
|---|---|
| `ops/` | Run on the live server: setup, deploy, backup, restore, Apache routing, PM2 (see docs/launch.md) |
| `qa/` | Checks run from the build machine: `site-check.mjs` (links, images, every sitemap page), `responsive.mjs` (layout at 7 widths), `axe.mjs` (accessibility) |
| `cms/build-gone-map.mjs` | Rebuilds the list of removed URLs (410) from `docs/content-plan.csv` |

The checks need Node 20+: `cd scripts && npm install && npx playwright install chromium`.

The crawler that copied the old WordPress site has finished its job. It stays on the build machine and in git history.
