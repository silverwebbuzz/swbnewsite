# Silver WebBuzz front end (Next.js)

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, TypeScript (strict).

## Run

- In Docker (normal): `docker compose up -d frontend`, then open http://silverwebbuzz.test:8090
- On the host: `npm install && npm run dev` → http://localhost:3000
- Production check: `npm run build && npm start`

## Layout

- `app/`: routes. `app/[...slug]` renders every CMS page from its blocks; `proxy.ts` returns a real 404 for unknown paths.
- `components/ui`: primitives. `components/blocks`: the 17 page blocks plus `BlockRenderer`. `components/layout`: header, footer, breadcrumbs.
- `lib/types.ts`: block and page types shared with the CMS API. `lib/content.ts`: content access (sample data now, Laravel API in Phase 3).
- `lib/sample/`: Phase 2 sample content (text from the live site; `[PLACEHOLDER]` marks facts the owner still has to supply).

See `docs/design-system.md` for tokens, blocks and quality checks.
