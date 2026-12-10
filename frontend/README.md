# Silver WebBuzz front end (Next.js)

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, TypeScript (strict).

## Run

- In Docker (normal): `docker compose up -d frontend`, then open http://silverwebbuzz.test:8090
- On the host: `npm install && npm run dev` → http://localhost:3000
- Production check: `npm run build && npm start`

## Layout

- `app/`: routes. `app/[...slug]` renders every CMS page from its blocks; `proxy.ts` returns a real 404 for unknown paths.
- `components/ui`: primitives. `components/blocks`: the 17 page blocks plus `BlockRenderer`. `components/layout`: header, footer, breadcrumbs.
- `lib/types.ts`: block and page types shared with the CMS API. `lib/content.ts` and `lib/site.ts`: cached reads from the Laravel API (`CMS_API_URL`), revalidated by tag through `POST /revalidate/` (needs `REVALIDATE_SECRET`). See docs/cms.md.
- Content, settings and menus live in the CMS (/swbadmin). The Phase 2 content is seeded from `backend/database/seeders/data/`.

See `docs/design-system.md` for tokens, blocks and quality checks.
