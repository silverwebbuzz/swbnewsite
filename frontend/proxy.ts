import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { after, NextResponse, type NextRequest } from 'next/server';
import { canonicalRedirect, isKnownPath, reportNotFound } from '@/lib/routes';

/**
 * Real 404 status for unknown URLs.
 * With Cache Components the page shell streams before the page can call notFound(), which would
 * leave unknown URLs as "200 + noindex" (soft 404). Checking the path here, before rendering
 * starts, lets us answer with a true 404 and the normal not-found page.
 * Unknown URLs that are a variant of a real page (capitals, trailing spaces or %20, doubled
 * slashes) get a 301 to that page instead. Real 404s are recorded in the admin's 404 log.
 * Removed old URLs never reach Next.js: nginx answers them with 410 Gone.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // A URL ending in a file name (".pdf", ".png" …) is either a file in public/ or missing. Without
  // this, a missing file would reach the page route and answer "200 + error page".
  if (FILE_NAME.test(pathname)) {
    if (publicFiles().has(pathname)) return NextResponse.next();
    after(() => reportNotFound(pathname, request.headers.get('referer')));
    return new NextResponse('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (await isKnownPath(pathname)) return NextResponse.next();

  const target = await canonicalRedirect(pathname);
  if (target) return NextResponse.redirect(new URL(target + search, request.url), 301);

  after(() => reportNotFound(pathname, request.headers.get('referer')));
  return NextResponse.rewrite(new URL('/_not-found', request.url), { status: 404 });
}

const FILE_NAME = /\/[^/]*\.[a-zA-Z0-9]+$/;

let files: Set<string> | undefined;
/** Paths of the files in public/, read once per server start (deploys start a new server). */
function publicFiles(): Set<string> {
  if (!files) {
    const root = join(process.cwd(), 'public');
    files = new Set(
      readdirSync(root, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => '/' + join(entry.parentPath, entry.name).slice(root.length + 1).split('\\').join('/')),
    );
  }
  return files;
}

export const config = {
  // Skip Next internals, paths nginx sends to Laravel, and the files the app itself generates
  // (icons, robots.txt, sitemaps, llms.txt). Everything else, file names included, is checked above.
  matcher: [
    '/((?!_next/|api/|revalidate|swbadmin|livewire|sanctum/|storage/|media/|sitemaps/|sitemap\\.xml$|robots\\.txt$|llms\\.txt$|icon\\.png$|apple-icon\\.png$).*)',
  ],
};
