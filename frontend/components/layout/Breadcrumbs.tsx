import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { cn } from '@/lib/cn';
import { site } from '@/lib/sample/settings';

type Crumb = { label: string; href?: string };

/** Breadcrumb trail with BreadcrumbList structured data. The last item is the current page. */
export function Breadcrumbs({ items, dark, className }: { items: Crumb[]; dark?: boolean; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>
        {items.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 ? <span aria-hidden>/</span> : null}
            {c.href && i < items.length - 1 ? (
              <Link href={c.href} className={cn('hover:underline', dark ? 'hover:text-white' : 'hover:text-ink-850')}>
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className={dark ? 'text-ink-100' : 'text-ink-700'}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: items.map((c, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: c.label,
            ...(c.href ? { item: new URL(c.href, site.url).toString() } : {}),
          })),
        }}
      />
    </nav>
  );
}
