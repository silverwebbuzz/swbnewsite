import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import type { CalculatorBlock } from '@/lib/types';
import { CalculatorTool } from './CalculatorTool';

/**
 * UAE setup cost calculator. Visitors answer a few questions step by step and see the cost items
 * that apply, then can send their answers to us as a lead. Amounts appear only for items the admin has priced, always with the
 * "as published on" date; every other item is confirmed in a written quote.
 * Without cost lines it falls back to a simple call to action.
 */
export function Calculator({ id, data, settings, number }: CalculatorBlock & { number?: number }) {
  const tone = settings?.tone ?? 'muted';
  const headingId = `${id}-title`;
  const formHref = `#${data.formAnchor ?? 'recommendation'}`;

  if (!data.lines?.length || !data.routes?.length) {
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
          <ButtonLink href={formHref} icon="arrow-right" size="lg">
            Get a free zone recommendation
          </ButtonLink>
        </div>
      </Section>
    );
  }

  return (
    <Section tone={tone} id={settings?.anchor ?? 'calculator'} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} layout="split" />
      <CalculatorTool
        currency={data.currency ?? 'AED'}
        routes={data.routes}
        offices={data.offices ?? []}
        lines={data.lines}
        publishedOn={data.publishedOn}
        formHref={formHref}
        activities={data.activities ?? []}
        reasons={data.reasons ?? []}
        form={data.formKey && data.fields?.length ? { key: data.formKey, fields: data.fields, submitLabel: data.submitLabel ?? 'Send my answers', consent: data.consent } : undefined}
      />
      {data.note ? <p className="mt-6 max-w-3xl text-sm text-ink-500">{data.note}</p> : null}
    </Section>
  );
}
