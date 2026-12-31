import { Eyebrow, Section } from '@/components/ui/Section';
import { Icon } from '@/components/ui/Icon';
import type { ContactFormBlock, IconName } from '@/lib/types';
import { LeadForm } from './LeadForm';

function asideIcon(href?: string): IconName {
  if (!href) return 'globe';
  if (href.startsWith('tel:')) return 'phone';
  if (href.startsWith('mailto:')) return 'mail';
  if (href.includes('wa.me')) return 'whatsapp';
  return 'globe';
}

/** Dark contact section: label/value contact rows beside the lead form (portfolio "contact" layout). */
export function ContactForm({ id, data, settings, number }: ContactFormBlock & { number?: number }) {
  const tone = settings?.tone ?? 'dark';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor ?? 'contact'} labelledBy={headingId} background={data.background}>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          {settings?.eyebrow ? <Eyebrow number={number} dark={dark} className="mb-5">{settings.eyebrow}</Eyebrow> : null}
          <h2 id={headingId} className={dark ? 'text-h2 text-white' : 'text-h2'}>
            {data.title}
          </h2>
          {data.intro ? <p className={dark ? 'mt-5 text-lead text-ink-200' : 'mt-5 text-lead text-ink-600'}>{data.intro}</p> : null}
          {data.aside?.length ? (
            <dl className={dark ? 'mt-10 divide-y divide-white/12 border-y border-white/12' : 'mt-10 divide-y divide-line border-y border-line'}>
              {data.aside.map((row) => (
                <div key={row.label} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-0.5 py-4 sm:grid-cols-[auto_7rem_1fr]">
                  <Icon name={asideIcon(row.href)} className={dark ? 'row-span-2 size-5 text-brand-300 sm:row-span-1' : 'row-span-2 size-5 text-brand-600 sm:row-span-1'} />
                  <dt className={dark ? 'text-sm text-ink-300' : 'text-sm text-ink-500'}>{row.label}</dt>
                  <dd className="font-medium">
                    {row.href ? (
                      <a href={row.href} className="break-words hover:underline" {...(row.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                        {row.value}
                      </a>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        <div className="rounded-2xl bg-white p-6 text-ink-850 shadow-lift sm:p-9">
          <LeadForm formKey={data.formKey} fields={data.fields} submitLabel={data.submitLabel} consent={data.consent} successMessage={data.successMessage} />
        </div>
      </div>
    </Section>
  );
}
