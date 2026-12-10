import Link from 'next/link';
import { CmsImage } from '@/components/ui/CmsImage';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { ContentCard, ContentListBlock } from '@/lib/types';

/** One card: image, label, title (whole card is the link), excerpt, date and reading time. */
export function ContentCardItem({ item, priority, as: Heading = 'h3' }: { item: ContentCard; priority?: boolean; as?: 'h2' | 'h3' }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-card">
      {item.image ? (
        <div className="aspect-[16/9] overflow-hidden bg-surface-muted">
          <CmsImage
            src={item.image.src}
            alt=""
            width={item.image.width}
            height={item.image.height}
            sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"
            priority={priority}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        {item.label ? <p className="text-xs font-semibold tracking-[0.12em] text-brand-600 uppercase">{item.label}</p> : null}
        <Heading className="mt-3 text-lg leading-snug font-semibold tracking-[-0.015em]">
          <Link href={item.href} className="after:absolute after:inset-0 group-hover:text-brand-600">
            {item.title}
          </Link>
        </Heading>
        {item.excerpt ? <p className="mt-3 line-clamp-3 flex-1 text-[0.9375rem] text-ink-600">{item.excerpt}</p> : <div className="flex-1" />}
        {item.date ? (
          <p className="mt-5 flex gap-3 border-t border-line pt-4 text-sm text-ink-500">
            <time dateTime={item.date}>{formatDate(item.date)}</time>
            {item.readingMinutes ? (
              <>
                <span aria-hidden>·</span>
                <span>{item.readingMinutes} min read</span>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function CardGrid({ items, eager = 0, as }: { items: ContentCard[]; eager?: number; as?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((item, i) => (
        <li key={item.href}>
          <ContentCardItem item={item} priority={i < eager} as={as} />
        </li>
      ))}
    </ul>
  );
}

const pageHref = (base: string, page: number) => (page <= 1 ? base : `${base}page/${page}/`);

/** Numbered pages with previous/next; long runs collapse to 1 … 4 5 6 … 12. */
function Pagination({ basePath, page, lastPage }: { basePath: string; page: number; lastPage: number }) {
  if (lastPage <= 1) return null;
  const numbers = Array.from({ length: lastPage }, (_, i) => i + 1).filter((n) => n === 1 || n === lastPage || Math.abs(n - page) <= 1);
  const link = 'grid h-11 min-w-11 place-items-center rounded-full border px-3 text-sm font-medium transition-colors';
  return (
    <nav aria-label="Pagination" className="mt-14 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={pageHref(basePath, page - 1)} rel="prev" className={cn(link, 'border-line hover:border-ink-850')} aria-label="Previous page">
          <Icon name="arrow-right" className="size-4 rotate-180" />
        </Link>
      ) : null}
      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - numbers[i - 1] > 1 ? <span aria-hidden className="px-1 text-ink-500">…</span> : null}
          {n === page ? (
            <span aria-current="page" className={cn(link, 'border-ink-850 bg-ink-850 text-white')}>
              {n}
            </span>
          ) : (
            <Link href={pageHref(basePath, n)} className={cn(link, 'border-line hover:border-ink-850')}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < lastPage ? (
        <Link href={pageHref(basePath, page + 1)} rel="next" className={cn(link, 'border-line hover:border-ink-850')} aria-label="Next page">
          <Icon name="arrow-right" className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}

/** Listing pages and archives: cards for every published item, 12 per page. */
export function ContentList({ id, data, settings, number, basePath = '/' }: ContentListBlock & { number?: number; basePath?: string }) {
  const headingId = data.title ? `${id}-title` : undefined;
  return (
    <Section tone={settings?.tone ?? 'light'} id={settings?.anchor} labelledBy={headingId} tight="top">
      {data.title ? <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} /> : null}
      {data.items.length ? <CardGrid items={data.items} eager={3} as={data.title ? 'h3' : 'h2'} /> : <p className="text-ink-600">Nothing published here yet.</p>}
      <Pagination basePath={basePath} page={data.pagination.page} lastPage={data.pagination.lastPage} />
    </Section>
  );
}
