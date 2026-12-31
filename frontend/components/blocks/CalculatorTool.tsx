'use client';

import { useId, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import type { CalculatorLine, CalculatorOption } from '@/lib/types';

type Props = {
  currency: string;
  routes: CalculatorOption[];
  offices: CalculatorOption[];
  lines: CalculatorLine[];
  publishedOn?: string;
  formHref: string;
};

const MAX_VISAS = 10;

export function CalculatorTool({ currency, routes, offices, lines, publishedOn, formHref }: Props) {
  const uid = useId();
  const [route, setRoute] = useState(routes[0].key);
  // Office choices that change the cost list for this route (none for offshore).
  const routeOffices = offices.filter((office) => lines.some((line) => line.offices?.includes(office.key) && appliesToRoute(line, route)));
  const visaRoute = lines.some((line) => line.per === 'visa' && appliesToRoute(line, route));
  const [office, setOffice] = useState(offices[0]?.key ?? 'none');
  const [visas, setVisas] = useState(1);

  const activeOffice = routeOffices.some((o) => o.key === office) ? office : (routeOffices[0]?.key ?? 'none');
  const visaCount = visaRoute ? visas : 0;

  const items = lines
    .filter((line) => appliesToRoute(line, route))
    .filter((line) => !line.offices?.length || line.offices.includes(activeOffice))
    .filter((line) => !line.visasOnly || visaCount > 0)
    .filter((line) => line.per !== 'visa' || visaCount > 0)
    .map((line) => {
      const quantity = line.per === 'visa' ? visaCount : 1;
      return { ...line, quantity, total: typeof line.amount === 'number' ? line.amount * quantity : undefined };
    });

  const priced = items.filter((item) => item.total !== undefined);
  const knownTotal = priced.reduce((sum, item) => sum + (item.total ?? 0), 0);
  const money = (value: number) => `${currency} ${new Intl.NumberFormat('en-GB').format(value)}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form className="space-y-8 self-start rounded-2xl border border-line bg-white p-6 md:p-8" onSubmit={(event) => event.preventDefault()}>
        <Choice legend="1. Where will you register?" name={`${uid}-route`} options={routes} value={route} onChange={setRoute} />
        {routeOffices.length > 1 ? (
          <Choice legend="2. What kind of office?" name={`${uid}-office`} options={routeOffices} value={activeOffice} onChange={setOffice} />
        ) : null}
        {visaRoute ? (
          <div>
            <label htmlFor={`${uid}-visas`} className="block font-semibold text-ink-850">
              3. How many residence visas?
            </label>
            <p className="mt-1 text-sm text-ink-500">Include yourself, partners and staff for the first year.</p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full border border-line-strong text-xl text-ink-700 hover:bg-surface-muted disabled:opacity-40"
                onClick={() => setVisas((v) => Math.max(0, v - 1))}
                disabled={visas <= 0}
                aria-label="One visa fewer"
              >
                −
              </button>
              <input
                id={`${uid}-visas`}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_VISAS}
                value={visas}
                onChange={(event) => setVisas(Math.min(MAX_VISAS, Math.max(0, Number(event.target.value) || 0)))}
                className="h-11 w-20 rounded-lg border border-line-strong text-center text-lg font-semibold tabular-nums"
              />
              <button
                type="button"
                className="grid size-11 place-items-center rounded-full border border-line-strong text-ink-700 hover:bg-surface-muted disabled:opacity-40"
                onClick={() => setVisas((v) => Math.min(MAX_VISAS, v + 1))}
                disabled={visas >= MAX_VISAS}
                aria-label="One visa more"
              >
                <Icon name="plus" className="size-4.5" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-600">Offshore companies cannot sponsor UAE residence visas.</p>
        )}
      </form>

      <div className="rounded-2xl border border-ink-900 bg-ink-900 p-6 text-white md:p-8" aria-live="polite">
        <h3 className="text-lg font-semibold text-white">Your first-year cost items</h3>
        <ul className="mt-6 divide-y divide-white/12 border-y border-white/12 text-[0.9375rem]">
          {items.map((item) => (
            <li key={item.label} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-ink-100">
                {item.label}
                {item.per === 'visa' && item.quantity > 0 ? <span className="text-ink-300"> × {item.quantity}</span> : null}
              </span>
              <span className={cn('shrink-0 tabular-nums', item.total === undefined ? 'text-ink-300' : 'font-semibold text-white')}>
                {item.total === undefined ? 'In your quote' : money(item.total)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-300">
          {priced.length > 0 && publishedOn ? (
            <>
              Priced items total {money(knownTotal)}, as published on {formatDate(publishedOn)}.{' '}
              {priced.length < items.length ? `${items.length - priced.length} more items are confirmed in your written quote.` : null}
            </>
          ) : (
            <>{items.length} cost items apply to your choices. We confirm each one, with the date its fee was published, in a written quote.</>
          )}
        </p>
        <ButtonLink href={formHref} variant="light" icon="arrow-right" className="mt-6">
          Get my written quote
        </ButtonLink>
      </div>
    </div>
  );
}

function appliesToRoute(line: CalculatorLine, route: string): boolean {
  return !line.routes?.length || line.routes.includes(route);
}

function Choice({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: CalculatorOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="font-semibold text-ink-850">{legend}</legend>
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.key}
            className={cn(
              'flex flex-auto cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 sm:whitespace-nowrap text-[0.9375rem] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brand-600',
              value === option.key ? 'border-brand-600 bg-brand-50 font-semibold text-ink-900' : 'border-line-strong text-ink-700 hover:bg-surface-muted',
            )}
          >
            <input type="radio" name={name} value={option.key} checked={value === option.key} onChange={() => onChange(option.key)} className="sr-only" />
            <span aria-hidden className={cn('grid size-4 shrink-0 place-items-center rounded-full border', value === option.key ? 'border-brand-600' : 'border-line-strong')}>
              {value === option.key ? <span className="size-2 rounded-full bg-brand-600" /> : null}
            </span>
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
