import Link from 'next/link';
import { CtaGroup } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { DirectoryBlock } from '@/lib/types';

/**
 * Directory of places with headline figures: the home "45+ free zones" section.
 * Groups render as cards of name chips; chips with an href link to their own page.
 */
export function Directory({ id, data, settings, number }: DirectoryBlock & { number?: number }) {
  const tone = settings?.tone ?? 'dark';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId} background={data.background}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} dark={dark} layout="split" />

      {data.stats?.length ? (
        <dl className="mb-10 grid gap-4 sm:grid-cols-3">
          {data.stats.map((s) => (
            <div key={s.label} className={cn('flex flex-col-reverse justify-end rounded-xl border p-6', dark ? 'border-white/12 bg-white/[0.04]' : 'border-line bg-white')}>
              <dt className={cn('mt-2 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>{s.label}</dt>
              <dd className="font-display text-[clamp(2.5rem,2rem+2vw,3.5rem)] leading-none font-semibold tracking-[-0.035em]">
                {s.value.replace(/\+$/, '')}
                {s.value.endsWith('+') ? <span className="text-[#ff6b73]">+</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.groups.map((g) => (
          <li key={g.title} className={cn('rounded-xl border p-6', dark ? 'border-white/12' : 'border-line bg-white')}>
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-[-0.015em]">
              <Icon name="map-pin" className={cn('size-4', dark ? 'text-[#ff6b73]' : 'text-[#b3121d]')} />
              {g.title}
              <span className={cn('text-sm font-medium tabular-nums', dark ? 'text-ink-300' : 'text-ink-500')}>{g.items.length}</span>
            </h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {g.items.map((it) => {
                const cls = cn(
                  'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm',
                  dark ? 'border-white/15 text-ink-100' : 'border-line text-ink-700',
                );
                return (
                  <li key={it.label}>
                    {it.href ? (
                      <Link href={it.href} className={cn(cls, dark ? 'hover:border-white/50 hover:text-white' : 'hover:border-ink-300 hover:text-brand-700')}>
                        {it.label}
                        <Icon name="arrow-up-right" className="size-3" />
                      </Link>
                    ) : (
                      <span className={cls}>{it.label}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      {data.note ? <p className={cn('mt-8 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>{data.note}</p> : null}
      <CtaGroup ctas={data.ctas} className="mt-8" />
    </Section>
  );
}
