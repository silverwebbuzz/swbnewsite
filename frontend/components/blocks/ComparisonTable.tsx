import { Icon } from '@/components/ui/Icon';
import { Section, SectionHeading } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { ComparisonTableBlock } from '@/lib/types';

/** Comparison table (e.g. free zones side by side). Scrolls horizontally on small screens; row headers stay visible. */
export function ComparisonTable({ id, data, settings, number }: ComparisonTableBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = `${id}-title`;
  const hl = data.highlightColumn;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} layout="split" />
      {/* relative: keeps the visually hidden "No" labels inside the scroll box. */}
      <div className="relative overflow-x-auto rounded-xl border border-line bg-white" role="region" aria-label={`${data.title} (table, scrolls sideways)`} tabIndex={0}>
        <table className="w-full min-w-[40rem] border-collapse text-left text-[0.9375rem]">
          <thead>
            <tr className="border-b border-line">
              <td className="sticky left-0 bg-white p-5" />
              {data.columns.map((c, i) => (
                <th key={c} scope="col" className={cn('p-5 font-display text-base font-semibold text-ink-850', i === hl && 'bg-brand-50 text-brand-800')}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.label} className="border-b border-line last:border-b-0">
                <th scope="row" className="sticky left-0 bg-white p-5 font-medium text-ink-700">
                  {row.label}
                </th>
                {row.values.map((v, i) => (
                  <td key={i} className={cn('p-5 text-ink-600', i === hl && 'bg-brand-50/60')}>
                    {typeof v === 'boolean' ? (
                      v ? (
                        <Icon name="check" className="size-5 text-success-600" title="Yes" />
                      ) : (
                        <span className="text-ink-400">
                          <span aria-hidden>—</span>
                          <span className="sr-only">No</span>
                        </span>
                      )
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.note ? <p className="mt-4 text-sm text-ink-500">{data.note}</p> : null}
    </Section>
  );
}
