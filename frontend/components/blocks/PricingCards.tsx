import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { PricingCardsBlock } from '@/lib/types';

/**
 * Plan cards. Prices are only ever shown with their "as published on" date (set in the admin),
 * so readers know they are not a live quote.
 */
export function PricingCards({ id, data, settings, number }: PricingCardsBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} layout="split" />
      <ul className={cn('grid gap-5 md:grid-cols-2', data.plans.length >= 3 && 'lg:grid-cols-3')}>
        {data.plans.map((plan) => (
          <li
            key={plan.name}
            className={cn(
              'relative flex flex-col rounded-2xl border p-6 sm:p-8',
              plan.featured ? 'dark-tone border-ink-900 bg-ink-900 text-white shadow-lift' : 'border-line bg-white',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h3 className={cn('text-lg font-semibold', plan.featured && 'text-white')}>{plan.name}</h3>
              {plan.featured ? <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">Most chosen</span> : null}
            </div>
            {plan.description ? <p className={cn('mt-2 text-[0.9375rem]', plan.featured ? 'text-ink-300' : 'text-ink-600')}>{plan.description}</p> : null}
            {plan.price ? (
              <p className="mt-7 flex items-baseline gap-1.5">
                <span className="font-display text-[2.75rem] leading-none font-semibold tracking-[-0.035em]">
                  {data.currency ? <span className="mr-1 align-top text-xl">{data.currency}</span> : null}
                  {plan.price}
                </span>
                {plan.period ? <span className={plan.featured ? 'text-ink-300' : 'text-ink-500'}>/ {plan.period}</span> : null}
              </p>
            ) : null}
            <ul className={cn('mt-7 space-y-3 border-t pt-7 text-[0.9375rem]', plan.featured ? 'border-white/12' : 'border-line')}>
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Icon name="check" className={cn('mt-0.5 size-4.5 shrink-0', plan.featured ? 'text-brand-300' : 'text-brand-600')} />
                  <span className={plan.featured ? 'text-ink-100' : 'text-ink-700'}>{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <ButtonLink href={plan.cta.href} variant={plan.cta.variant ?? (plan.featured ? 'light' : 'ghost')} className="w-full">
                {plan.cta.label}
              </ButtonLink>
            </div>
          </li>
        ))}
      </ul>
      {data.publishedOn || data.disclaimer ? (
        <p className="mt-6 text-sm text-ink-500">
          {data.publishedOn ? <>Prices as published on {formatDate(data.publishedOn)}. </> : null}
          {data.disclaimer}
        </p>
      ) : null}
    </Section>
  );
}
