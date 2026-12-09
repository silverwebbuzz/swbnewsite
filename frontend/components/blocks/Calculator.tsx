import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import type { CalculatorBlock } from '@/lib/types';

/**
 * Placeholder for the UAE setup cost calculator (Phase 5). It reserves the slot in the layout
 * and sends visitors to the recommendation form until the real calculator is built.
 */
export function Calculator({ id, data, settings, number }: CalculatorBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor ?? 'calculator'} labelledBy={headingId}>
      <div className="grid items-center gap-10 rounded-2xl border border-dashed border-line-strong bg-white p-8 md:p-12 lg:grid-cols-[1fr_auto]">
        <div>
          <span className="mb-6 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Icon name="calculator" className="size-6" />
          </span>
          <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} flush />
          {data.note ? <p className="mt-4 text-sm text-ink-500">{data.note}</p> : null}
        </div>
        <ButtonLink href="#recommendation" icon="arrow-right" size="lg">
          Get a free zone recommendation
        </ButtonLink>
      </div>
    </Section>
  );
}
