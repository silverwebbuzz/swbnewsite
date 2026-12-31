import { Section, SectionHeading } from '@/components/ui/Section';
import type { EligibilityBlock } from '@/lib/types';
import { EligibilityTool } from './EligibilityTool';

/**
 * Eligibility check (golden visa): pick a route, answer its questions, see how the answers compare
 * with the published rules. Routes, questions and reasons are edited in the CMS.
 */
export function Eligibility({ id, data, settings, number }: EligibilityBlock & { number?: number }) {
  const headingId = `${id}-title`;
  if (!data.routes?.length) return null;
  return (
    <Section tone={settings?.tone ?? 'muted'} id={settings?.anchor ?? 'eligibility'} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} layout="split" />
      <EligibilityTool
        question={data.question ?? 'Which sounds most like you?'}
        service={data.service ?? data.title}
        routes={data.routes}
        form={data.formKey && data.fields?.length ? { key: data.formKey, fields: data.fields, submitLabel: data.submitLabel ?? 'Send my answers', consent: data.consent } : undefined}
      />
      {data.note ? <p className="mt-6 max-w-3xl text-sm text-ink-500">{data.note}</p> : null}
    </Section>
  );
}
