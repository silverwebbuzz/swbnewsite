import Link from 'next/link';
import { CmsImage } from '@/components/ui/CmsImage';
import { CtaGroup } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { ServiceGridBlock, ServiceGridItem } from '@/lib/types';

type Props = ServiceGridBlock & { number?: number };

const colClasses = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' } as const;

/**
 * Three looks:
 * - cards: bordered card grid with icon (portfolio "expertise" cards)
 * - lists: hairline-divided columns with link lists (portfolio "services" section)
 * - feature: two large panels with badge and CTAs (used for the UAE offers)
 * - tiles: compact one-stop grid, optionally in headed groups (home "What we do")
 */
export function ServiceGrid({ id, data, settings, number }: Props) {
  const tone = settings?.tone ?? 'light';
  const dark = tone === 'dark';
  const variant = data.variant ?? 'cards';
  const headingId = `${id}-title`;

  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />

      {variant === 'tiles' ? (
        <div className="space-y-12 md:space-y-16">
          {(data.groups?.length ? data.groups : [{ title: '', items: data.items, tone: 'brand' as const }]).map((g) => (
            <div key={g.title || 'all'}>
              {g.title ? (
                <div className={cn('mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b pb-4', dark ? 'border-white/12' : 'border-line')}>
                  <h3 className="flex items-center gap-3 text-xl font-semibold tracking-[-0.015em] md:text-2xl">
                    <span aria-hidden className={cn('h-5 w-1 rounded-full', g.tone === 'neutral' ? 'bg-brand-600' : 'bg-logo-red')} />
                    {g.title}
                    <span className={cn('text-sm font-medium tabular-nums', dark ? 'text-ink-300' : 'text-ink-500')}>{g.items.length} {('unit' in g && g.unit) || 'services'}</span>
                  </h3>
                  {g.intro ? <p className={cn('text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{g.intro}</p> : null}
                </div>
              ) : null}
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {g.items.map((item) => (
                  <li key={item.title}>
                    <Tile item={item} dark={dark} accent={g.tone === 'neutral' ? 'brand' : 'red'} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : variant === 'lists' ? (
        <div className={cn('grid border-t', dark ? 'border-white/12' : 'border-line', colClasses[data.columns ?? 4])}>
          {data.items.map((item, i) => (
            <div
              key={item.title}
              className={cn(
                'border-b py-8 sm:pr-8 lg:border-b-0 lg:py-10',
                dark ? 'border-white/12' : 'border-line',
                i > 0 && (dark ? 'lg:border-l lg:border-white/12 lg:pl-8' : 'lg:border-l lg:border-line lg:pl-8'),
              )}
            >
              {item.icon ? <Icon name={item.icon} className={cn('mb-5 size-6', dark ? 'text-brand-300' : 'text-brand-600')} /> : null}
              <h3 className="text-h3">{item.href ? <Link href={item.href} className="hover:text-brand-600">{item.title}</Link> : item.title}</h3>
              {item.text ? <p className={cn('mt-3 text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{item.text}</p> : null}
              {item.links?.length ? (
                <ul className="mt-5 space-y-2.5">
                  {item.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={cn('group inline-flex items-start gap-2 text-[0.9375rem] font-medium', dark ? 'text-ink-100 hover:text-white' : 'text-ink-700 hover:text-brand-600')}>
                        <Icon name="arrow-right" className="mt-1 size-3.5 shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5" />
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      ) : variant === 'feature' ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {data.items.map((item) => (
            <article
              key={item.title}
              className={cn(
                'flex flex-col rounded-2xl border p-8 md:p-10',
                dark ? 'border-white/12 bg-white/[0.03]' : 'border-line bg-white shadow-card',
              )}
            >
              <div className="flex items-start justify-between gap-4">
                {item.icon ? (
                  <span className={cn('grid size-12 place-items-center rounded-xl', dark ? 'bg-brand-600/20 text-brand-300' : 'bg-brand-50 text-brand-600')}>
                    <Icon name={item.icon} className="size-6" />
                  </span>
                ) : null}
                {item.badge ? (
                  <span className={cn('rounded-full px-3 py-1 text-xs font-semibold', dark ? 'bg-white/10 text-ink-100' : 'bg-surface-subtle text-ink-600')}>{item.badge}</span>
                ) : null}
              </div>
              <h3 className="mt-7 text-h3">{item.title}</h3>
              {item.text ? <p className={cn('mt-3', dark ? 'text-ink-300' : 'text-ink-600')}>{item.text}</p> : null}
              {item.links?.length ? (
                <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                  {item.links.map((l) => (
                    <li key={l.label} className={cn('flex items-start gap-2 text-[0.9375rem]', dark ? 'text-ink-100' : 'text-ink-700')}>
                      <Icon name="check" className="mt-1 size-4 shrink-0 text-brand-500" />
                      {l.label}
                    </li>
                  ))}
                </ul>
              ) : null}
              <CtaGroup ctas={item.ctas} className="mt-auto pt-8" />
            </article>
          ))}
        </div>
      ) : (
        <ul className={cn('grid gap-5', colClasses[data.columns ?? 3])}>
          {data.items.map((item) => (
            <li key={item.title}>
              <article
                className={cn(
                  'group relative flex h-full flex-col rounded-xl border p-7 transition-[border-color,box-shadow] duration-200',
                  item.image && 'overflow-hidden pt-0',
                  dark ? 'border-white/12 bg-white/[0.03] hover:border-white/30' : 'border-line bg-white hover:border-ink-200 hover:shadow-card',
                )}
              >
                {item.image ? (
                  <div className="relative -mx-7 mb-0 aspect-[16/10] overflow-hidden bg-surface-subtle">
                    <CmsImage
                      src={item.image.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                ) : null}
                {item.icon ? (
                  <span
                    className={cn(
                      'grid size-11 place-items-center rounded-lg',
                      item.image ? 'relative -mt-5.5 mb-5 shadow-card ring-4' : 'mb-6',
                      item.image && (dark ? 'ring-ink-900' : 'ring-white'),
                      dark ? 'bg-brand-600/20 text-brand-300' : 'bg-brand-50 text-brand-600',
                    )}
                  >
                    <Icon name={item.icon} className="size-5" />
                  </span>
                ) : item.image ? (
                  <span className="mb-6" />
                ) : null}
                {item.badge ? (
                  <span className={cn('mb-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', item.badge.startsWith('UAE') ? 'bg-logo-red/10 text-[#b3121d]' : dark ? 'bg-white/10 text-ink-100' : 'bg-surface-subtle text-ink-600')}>
                    {item.badge}
                  </span>
                ) : null}
                <h3 className="text-lg leading-snug font-semibold tracking-[-0.015em]">
                  {item.href && !item.links?.length ? (
                    <Link href={item.href} className="after:absolute after:inset-0 after:rounded-xl">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h3>
                {item.text ? <p className={cn('mt-2.5 text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{item.text}</p> : null}
                {item.links?.length ? (
                  <ul className={cn('mt-5 space-y-2 border-t pt-5', dark ? 'border-white/12' : 'border-line')}>
                    {item.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className={cn('group/l inline-flex items-start gap-2 text-[0.9375rem]', dark ? 'text-ink-100 hover:text-white' : 'text-ink-700 hover:text-brand-600')}>
                          <Icon name="chevron-down" className="mt-1 size-3.5 shrink-0 -rotate-90 text-[#b3121d]" />
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {item.href && item.links?.length ? (
                  <Link href={item.href} className={cn('mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold tracking-[0.08em] uppercase', dark ? 'text-white hover:text-brand-300' : 'text-ink-850 hover:text-brand-600')}>
                    Explore<span className="sr-only"> {item.title.toLowerCase()}</span>
                    <Icon name="arrow-right" className="size-4" />
                  </Link>
                ) : item.href && item.image ? (
                  <span aria-hidden className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-white/90 text-ink-700 shadow-card transition group-hover:bg-white group-hover:text-brand-600">
                    <Icon name="arrow-up-right" className="size-4" />
                  </span>
                ) : item.href ? (
                  <Icon name="arrow-up-right" className="absolute top-7 right-7 size-4 text-ink-400 transition group-hover:text-brand-600" />
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
      {data.note ? <p className={cn('mt-8 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>{data.note}</p> : null}
    </Section>
  );
}

/** Compact service tile: icon, title, one line. The whole tile is the link. */
function Tile({ item, dark, accent }: { item: ServiceGridItem; dark: boolean; accent: 'red' | 'brand' }) {
  const body = (
    <>
      {item.icon ? (
        <span
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-lg',
            accent === 'red' ? 'bg-logo-red/10 text-[#b3121d]' : dark ? 'bg-brand-600/20 text-brand-300' : 'bg-brand-50 text-brand-600',
          )}
        >
          <Icon name={item.icon} className="size-5" />
        </span>
      ) : null}
      <span className="min-w-0">
        <span className={cn('block font-semibold leading-snug', dark ? 'text-white' : 'text-ink-850')}>{item.title}</span>
        {item.text ? <span className={cn('mt-1 block text-sm leading-snug', dark ? 'text-ink-300' : 'text-ink-500')}>{item.text}</span> : null}
      </span>
    </>
  );
  const cls = cn(
    'flex h-full items-start gap-3.5 rounded-xl border p-4 transition-[border-color,box-shadow] duration-200',
    dark ? 'border-white/12 bg-white/[0.03]' : 'border-line bg-white',
    item.href && (dark ? 'hover:border-white/30' : 'hover:border-ink-200 hover:shadow-card'),
  );
  return item.href ? (
    <Link href={item.href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
