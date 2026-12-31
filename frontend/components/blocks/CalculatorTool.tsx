'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { CalculatorLine, CalculatorOption, FormField } from '@/lib/types';
import { LeadForm } from './LeadForm';
import { BackButton, Choice, DEFAULT_CONSENT, StepProgress } from './wizard';

type Props = {
  currency: string;
  routes: CalculatorOption[];
  offices: CalculatorOption[];
  lines: CalculatorLine[];
  activities: { label: string; text?: string }[];
  reasons: string[];
  publishedOn?: string;
  /** Contact form elsewhere on the page, used when the last step has no form of its own. */
  formHref: string;
  form?: { key: string; fields: FormField[]; submitLabel: string; consent?: string };
};

type StepId = 'activity' | 'company' | 'route' | 'visas' | 'result';

const MAX_VISAS = 10;
const MAX_OWNERS = 10;

/** Step-by-step setup calculator: a few questions, then the cost items and a short contact form. */
export function CalculatorTool({ currency, routes, offices, lines, activities, reasons, publishedOn, formHref, form }: Props) {
  const uid = useId();
  const [current, setCurrent] = useState<StepId>(activities.length ? 'activity' : 'company');
  const [activity, setActivity] = useState('');
  const [reason, setReason] = useState('');
  const [owners, setOwners] = useState(1);
  const [route, setRoute] = useState('');
  const [office, setOffice] = useState(offices[0]?.key ?? '');
  const [visas, setVisas] = useState(1);
  const [error, setError] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // After a step change, move focus to its heading: screen readers read it and the page scrolls to it.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
    moved.current = false;
  }, [current]);

  // Choices that change the cost list for this route (offshore has neither offices nor visas).
  const routeLines = lines.filter((line) => appliesToRoute(line, route));
  const routeOffices = offices.filter((o) => routeLines.some((line) => line.offices?.includes(o.key)));
  const visaRoute = routeLines.some((line) => line.per === 'visa');
  const activeOffice = routeOffices.find((o) => o.key === office) ?? routeOffices[0];
  const visaCount = visaRoute ? visas : 0;

  // Until a route is chosen the visa step counts as part of the way, so the total does not grow later.
  const steps: StepId[] = [...(activities.length ? (['activity'] as const) : []), 'company', 'route', ...(visaRoute || !route ? (['visas'] as const) : []), 'result'];
  const index = steps.indexOf(current);

  const go = (step: StepId) => {
    moved.current = true;
    setError('');
    setCurrent(step);
  };
  const next = (event: FormEvent) => {
    event.preventDefault();
    const missing =
      (current === 'activity' && !activity && 'Please choose the activity closest to yours.') ||
      (current === 'company' && reasons.length > 0 && !reason && 'Please choose your main reason.') ||
      (current === 'route' && !route && 'Please choose a route, or "Not sure yet".');
    if (missing) setError(missing);
    else go(steps[index + 1]);
  };
  const choose = (set: (value: string) => void) => (value: string) => {
    set(value);
    setError('');
  };

  const routeLabel = routes.find((r) => r.key === route)?.label ?? '';
  const summary: { label: string; value: string; step: StepId }[] = [
    ...(activity ? [{ label: 'Activity', value: activity, step: 'activity' as const }] : []),
    ...(reason ? [{ label: 'Reason', value: reason, step: 'company' as const }] : []),
    { label: 'Owners', value: String(owners), step: 'company' },
    { label: 'Route', value: routeLabel, step: 'route' },
    ...(activeOffice ? [{ label: 'Office', value: activeOffice.label, step: 'route' as const }] : []),
    ...(visaRoute ? [{ label: 'Visas', value: String(visas), step: 'visas' as const }] : []),
  ];
  // Field names of the "Setup calculator" form (CRM → Forms).
  const answers = {
    service: 'UAE company setup',
    business_activity: activity,
    setup_reason: reason,
    owners: String(owners),
    setup_route: routeLabel,
    office_type: activeOffice?.label ?? '',
    residence_visas: String(visaCount),
  };

  const heading = (text: string) => (
    <h3 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-h3 focus:outline-none">
      {text}
    </h3>
  );

  return (
    <div className="rounded-2xl border border-line bg-white p-5 text-ink-850 shadow-card sm:p-8 md:p-10">
      <StepProgress step={index + 1} total={steps.length} />

      {current === 'result' ? (
        <>
          {heading('Your first-year cost items')}
          <dl className="mt-5 flex flex-wrap gap-2 text-sm">
            {summary.map((item) => (
              <div key={item.label} className="flex flex-wrap items-center gap-x-1.5 rounded-xl bg-surface-muted py-1 pr-1 pl-3">
                <dt className="text-ink-500">{item.label}:</dt>
                <dd className="flex items-center gap-1 font-medium text-ink-850">
                  {item.value}
                  <button type="button" onClick={() => go(item.step)} className="rounded-lg px-2 py-1 text-brand-700 underline underline-offset-2 hover:text-brand-800">
                    Edit<span className="sr-only"> {item.label.toLowerCase()}</span>
                  </button>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
            <CostList lines={routeLines} office={activeOffice?.key} visas={visaCount} currency={currency} publishedOn={publishedOn} unsure={route === 'unsure'} />
            <div className="self-start rounded-2xl border border-line p-5 sm:p-7">
              <h4 className="text-lg font-semibold">Get this as a written quote</h4>
              <p className="mt-2 mb-6 text-[0.9375rem] text-ink-600">We reply with each fee as published and the date we checked it. Your answers are sent with the form.</p>
              {form ? (
                <LeadForm formKey={form.key} fields={form.fields} submitLabel={form.submitLabel} consent={form.consent ?? DEFAULT_CONSENT} answers={answers} />
              ) : (
                <ButtonLink href={formHref} icon="arrow-right">
                  Get my written quote
                </ButtonLink>
              )}
            </div>
          </div>
          <BackButton onClick={() => go(steps[index - 1])} className="mt-8" />
        </>
      ) : (
        <form onSubmit={next} noValidate>
          {current === 'activity' ? (
            <>
              {heading('What will your business do?')}
              <p className="mt-2 text-ink-600">Pick the closest match. The activity decides which authorities can license you.</p>
              <Choice legend="Business activity" hideLegend name={`${uid}-activity`} columns="sm:grid-cols-2 lg:grid-cols-3" options={activities.map((a) => ({ key: a.label, ...a }))} value={activity} onChange={choose(setActivity)} />
            </>
          ) : null}

          {current === 'company' ? (
            <>
              {heading('Tell us about the company')}
              {reasons.length ? (
                <Choice legend="What is your main reason for setting up?" name={`${uid}-reason`} columns="sm:grid-cols-2" options={reasons.map((r) => ({ key: r, label: r }))} value={reason} onChange={choose(setReason)} />
              ) : null}
              <Counter id={`${uid}-owners`} label="How many owners will it have?" hint="Count every person or company that will hold shares." unit="owner" min={1} max={MAX_OWNERS} value={owners} onChange={setOwners} />
            </>
          ) : null}

          {current === 'route' ? (
            <>
              {heading('Where will you register?')}
              <Choice legend="Setup route" hideLegend name={`${uid}-route`} columns="sm:grid-cols-2 lg:grid-cols-4" options={routes} value={route} onChange={choose(setRoute)} />
              {route && routeOffices.length > 1 ? (
                <Choice legend="What kind of office?" name={`${uid}-office`} columns="sm:grid-cols-2" options={routeOffices} value={activeOffice?.key ?? ''} onChange={setOffice} />
              ) : null}
              {route && !visaRoute ? <p className="mt-6 text-sm text-ink-600">Offshore companies cannot sponsor UAE residence visas.</p> : null}
            </>
          ) : null}

          {current === 'visas' ? (
            <>
              {heading('How many residence visas do you need?')}
              <Counter id={`${uid}-visas`} label="Residence visas" hint="Include yourself, partners and staff for the first year." unit="visa" min={0} max={MAX_VISAS} value={visas} onChange={setVisas} />
            </>
          ) : null}

          <p role="alert" className="mt-6 text-sm font-medium text-danger-600 empty:hidden">
            {error}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            {index > 0 ? <BackButton onClick={() => go(steps[index - 1])} /> : null}
            <Button type="submit" size="lg" className="ml-auto max-sm:flex-1">
              {steps[index + 1] === 'result' ? 'See my cost items' : 'Continue'}
              <Icon name="arrow-right" className="size-4" />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

/** "Not sure yet" shows the items that free zone and mainland companies share. */
function appliesToRoute(line: CalculatorLine, route: string): boolean {
  if (!line.routes?.length) return true;
  return route === 'unsure' ? line.routes.includes('freezone') && line.routes.includes('mainland') : line.routes.includes(route);
}

function CostList({ lines, office, visas, currency, publishedOn, unsure }: { lines: CalculatorLine[]; office?: string; visas: number; currency: string; publishedOn?: string; unsure: boolean }) {
  const items = lines
    .filter((line) => !line.offices?.length || (office !== undefined && line.offices.includes(office)))
    .filter((line) => (!line.visasOnly && line.per !== 'visa') || visas > 0)
    .map((line) => {
      const quantity = line.per === 'visa' ? visas : 1;
      return { ...line, quantity, total: typeof line.amount === 'number' ? line.amount * quantity : undefined };
    });
  const priced = items.filter((item) => item.total !== undefined);
  const knownTotal = priced.reduce((sum, item) => sum + (item.total ?? 0), 0);
  const money = (value: number) => `${currency} ${new Intl.NumberFormat('en-GB').format(value)}`;

  return (
    <div className="dark-tone self-start rounded-2xl bg-ink-900 p-5 text-white sm:p-7">
      <h4 className="text-lg font-semibold">What you will pay for</h4>
      <ul className="mt-5 divide-y divide-white/12 border-y border-white/12 text-[0.9375rem]">
        {items.map((item) => (
          <li key={item.label} className="flex items-baseline justify-between gap-4 py-3">
            <span className="min-w-0 text-ink-100">
              {item.label}
              {item.per === 'visa' ? <span className="text-ink-300">{` ×\u00a0${item.quantity}`}</span> : null}
            </span>
            <span className={cn('shrink-0 tabular-nums', item.total === undefined ? 'text-ink-300' : 'font-semibold text-white')}>{item.total === undefined ? 'In your quote' : money(item.total)}</span>
          </li>
        ))}
      </ul>
      {unsure ? <p className="mt-5 text-sm text-ink-300">These items apply to both free zone and mainland companies. Mainland adds a few of its own; we compare the two in your quote.</p> : null}
      <p className="mt-5 text-sm text-ink-300">
        {priced.length > 0 && publishedOn ? (
          <>
            Priced items total {money(knownTotal)}, as published on {formatDate(publishedOn)}.{' '}
            {priced.length < items.length ? `${items.length - priced.length} more items are confirmed in your written quote.` : null}
          </>
        ) : (
          <>{items.length} cost items apply to your answers. We confirm each one, with the date its fee was published, in a written quote.</>
        )}
      </p>
    </div>
  );
}

function Counter({ id, label, hint, unit, min, max, value, onChange }: { id: string; label: string; hint: string; unit: string; min: number; max: number; value: number; onChange: (value: number) => void }) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Math.trunc(n) || 0)));
  const button = 'grid size-11 place-items-center rounded-full border border-line-strong text-xl text-ink-700 hover:bg-surface-muted disabled:opacity-40';
  return (
    <div className="mt-7">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <p id={`${id}-hint`} className="mt-1 text-sm text-ink-500">
        {hint}
      </p>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className={button} onClick={() => set(value - 1)} disabled={value <= min} aria-label={`One ${unit} fewer`}>
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={value}
          aria-describedby={`${id}-hint`}
          onChange={(event) => set(Number(event.target.value))}
          className="h-11 w-20 rounded-lg border border-line-strong text-center text-lg font-semibold tabular-nums"
        />
        <button type="button" className={button} onClick={() => set(value + 1)} disabled={value >= max} aria-label={`One ${unit} more`}>
          <Icon name="plus" className="size-4.5" />
        </button>
      </div>
    </div>
  );
}
