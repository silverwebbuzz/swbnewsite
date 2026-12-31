import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { BrowserFrame } from '@/components/ui/BrowserFrame';
import { Section, SectionHeading } from '@/components/ui/Section';
import type { PortfolioGridBlock } from '@/lib/types';

/** Selected work: browser-framed screenshots with phone overlay (portfolio "work" section). */
export function PortfolioGrid({ id, data, settings, number }: PortfolioGridBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} layout="split" />
      <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
        {data.items.map((item) => (
          <li key={item.name}>
            <article className="group">
              <BrowserFrame desktop={item.desktop} mobile={item.mobile} domain={item.domain} sizes="(min-width: 768px) 600px, 100vw" className="transition-transform duration-300 group-hover:-translate-y-1" />
              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="text-xl font-semibold tracking-[-0.015em]">
                  {item.href ? (
                    <Link href={item.href} className="hover:text-brand-600">
                      {item.name}
                    </Link>
                  ) : (
                    item.name
                  )}
                </h3>
                <p className="text-sm text-ink-500">{item.category}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
      {data.cta ? (
        <div className="mt-14 flex justify-center">
          <ButtonLink href={data.cta.href} variant={data.cta.variant ?? 'ghost'} icon="arrow-right">
            {data.cta.label}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  );
}
