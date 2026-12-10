import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { forgetKnownPaths } from '@/lib/routes';

/**
 * Called by Laravel (directly on the Next.js port, never through nginx) after content changes.
 * Body: { tags: ["site" | "paths" | "sitemap" | "pages" | "page:/path/"] }
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? '';
  const given = request.headers.get('x-revalidate-secret') ?? '';
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ message: 'Forbidden' }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && /^[\w:/.-]{1,300}$/.test(t)) : [];
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  if (tags.includes('paths')) forgetKnownPaths();
  return Response.json({ revalidated: tags });
}
