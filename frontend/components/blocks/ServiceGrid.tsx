import Link from 'next/link';
import { CtaGroup } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { ServiceGridBlock } from '@/lib/types';

type Props = ServiceGridBlock & { number?: number };

const colClasses = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' } as const;

/**
 * Three looks:
 * - cards: bordered card grid with icon (portfolio "expertise" cards)
 * - lists: hairline-divided columns with link lists (portfolio "services" section)
 * - feature: two large panels with badge and CTAs (used for the UAE offers)
 */
export function ServiceGrid({ id, data, settings, number }: Props) {
  const tone = settings?.tone ?? 'light';
  const dark = tone === 'dark';
  const variant = data.variant ?? 'cards';
  const headingId = `${id}-title`;

  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />

      {variant === 'lists' ? (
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
                  'group relative h-full rounded-xl border p-7 transition-[border-color,box-shadow] duration-200',
                  dark ? 'border-white/12 bg-white/[0.03] hover:border-white/30' : 'border-line bg-white hover:border-ink-200 hover:shadow-card',
                )}
              >
                {item.icon ? (
                  <span className={cn('mb-6 grid size-11 place-items-center rounded-lg', dark ? 'bg-brand-600/20 text-brand-300' : 'bg-brand-50 text-brand-600')}>
                    <Icon name={item.icon} className="size-5" />
                  </span>
                ) : null}
                {item.badge ? (
                  <span className={cn('mb-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', item.badge.startsWith('UAE') ? 'bg-logo-red/10 text-[#b3121d]' : dark ? 'bg-white/10 text-ink-100' : 'bg-surface-subtle text-ink-600')}>
                    {item.badge}
                  </span>
                ) : null}
                <h3 className="text-lg leading-snug font-semibold tracking-[-0.015em]">
                  {item.href ? (
                    <Link href={item.href} className="after:absolute after:inset-0 after:rounded-xl">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </h3>
                {item.text ? <p className={cn('mt-2.5 text-[0.9375rem]', dark ? 'text-ink-300' : 'text-ink-600')}>{item.text}</p> : null}
                {item.href ? (
                  <Icon name="arrow-up-right" className="absolute top-7 right-7 size-4 text-ink-400 transition group-hover:text-brand-600" />
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
