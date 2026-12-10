import { NextResponse, type NextRequest } from 'next/server';
import { isKnownPath } from '@/lib/routes';

/**
 * Real 404 status for unknown URLs.
 * With Cache Components the page shell streams before the page can call notFound(), which would
 * leave unknown URLs as "200 + noindex" (soft 404). Checking the path here, before rendering
 * starts, lets us answer with a true 404 and the normal not-found page.
 * Removed old URLs never reach Next.js: nginx answers them with 410 Gone.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (await isKnownPath(pathname)) return NextResponse.next();
  return NextResponse.rewrite(new URL('/_not-found', request.url), { status: 404 });
}

export const config = {
  // Page URLs only: skip Next internals, files with an extension, and paths nginx sends to Laravel.
  matcher: ['/((?!_next/|api/|revalidate|swbadmin|livewire|sanctum/|storage/|media/|.*\\.[a-zA-Z0-9]+$).*)'],
};
