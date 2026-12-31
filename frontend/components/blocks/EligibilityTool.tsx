'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { EligibilityOption, EligibilityRoute, FormField } from '@/lib/types';
import { LeadForm } from './LeadForm';
import { BackButton, Choice, DEFAULT_CONSENT, StepProgress } from './wizard';

type Props = {
  question: string;
  service: string;
  routes: EligibilityRoute[];
  form?: { key: string; fields: FormField[]; submitLabel: string; consent?: string };
};

type StepId = 'route' | 'questions' | 'result';
type Outcome = EligibilityOption['result'] | 'unsure';

// Careful wording on purpose: only the authorities can approve an application.
const outcomes: Record<Outcome, { title: string; text: string; badge: string; className: string }> = {
  yes: { title: 'You may qualify', text: 'Your answers match the published rules for this route. The next step is to check your documents.', badge: 'Matches the published rules', className: 'bg-success-600 text-white' },
  maybe: { title: 'This needs a closer look', text: 'You may still qualify, but some points have to be checked first.', badge: 'Some points to check', className: 'bg-brand-600 text-white' },
  no: { title: 'Probably not yet on this route', text: 'At least one answer does not meet the published rules today. Another route may fit you better.', badge: 'Does not meet a rule today', className: 'bg-ink-700 text-white' },
  unsure: { title: 'Let us suggest a route', text: 'Tell us a little about yourself, such as your work, property or investments, and we reply with the route that fits best.', badge: 'We check it for you', className: 'bg-brand-600 text-white' },
};

export function EligibilityTool({ question, service, routes, form }: Props) {
  const uid = useId();
  const [current, setCurrent] = useState<StepId>('route');
  const [routeLabel, setRouteLabel] = useState('');
  // Answers by route and question, so switching routes and back keeps them.
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // After a step change, move focus to its heading: screen readers read it and the page scrolls to it.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
    moved.current = false;
  }, [current]);

  const route = routes.find((r) => r.label === routeLabel);
  const questions = route?.questions ?? [];
  const steps: StepId[] = route && !questions.length ? ['route', 'result'] : ['route', 'questions', 'result'];
  const index = steps.indexOf(current);
  const keyOf = (label: string) => `${routeLabel}|${label}`;
  const answered = questions.flatMap((q) => {
    const option = q.options.find((o) => o.label === picked[keyOf(q.label)]);
    return option ? [{ question: q.label, option }] : [];
  });

  // The lowest answer decides.
  const has = (result: EligibilityOption['result']) => answered.some((a) => a.option.result === result);
  const outcome: Outcome = !questions.length ? 'unsure' : has('no') ? 'no' : has('maybe') ? 'maybe' : 'yes';
  const verdict = outcomes[outcome];
  const reasons = answered.filter((a) => a.option.result !== 'yes' && a.option.note);

  const go = (step: StepId) => {
    moved.current = true;
    setError('');
    setCurrent(step);
  };
  const next = (event: FormEvent) => {
    event.preventDefault();
    if (current === 'route' && !route) setError('Please choose the option closest to you.');
    else if (current === 'questions' && answered.length < questions.length) setError(`Please answer every question (${questions.length - answered.length} left).`);
    else go(steps[index + 1]);
  };

  const heading = (text: string) => (
    <h3 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-h3 focus:outline-none">
      {text}
    </h3>
  );

  return (
    <div className="rounded-2xl border border-line bg-white p-5 text-ink-850 shadow-card sm:p-8 md:p-10">
      <StepProgress step={index + 1} total={steps.length} />

      {current === 'result' && route ? (
        <>
          <p className={cn('mb-4 inline-block rounded-full px-3 py-1 text-xs font-semibold', verdict.className)}>{verdict.badge}</p>
          {heading(verdict.title)}
          <p className="mt-3 max-w-2xl text-ink-600">{verdict.text}</p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
            <div className="space-y-7">
              {reasons.length ? (
                <div>
                  <h4 className="text-lg font-semibold">What to look at</h4>
                  <ul className="mt-3 space-y-3 text-[0.9375rem]">
                    {reasons.map((r) => (
                      <li key={r.question} className="rounded-xl bg-surface-muted p-4">
                        <span className="block text-sm text-ink-500">{r.question}</span>
                        <span className="block font-medium">{r.option.label}</span>
                        <span className="mt-1 block text-ink-600">{r.option.note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {route.documents?.length ? (
                <div>
                  <h4 className="text-lg font-semibold">Documents usually needed</h4>
                  <ul className="mt-3 space-y-2.5 text-[0.9375rem] text-ink-700">
                    {route.documents.map((d) => (
                      <li key={d} className="flex gap-2.5">
                        <Icon name="check" className="mt-1 size-4 shrink-0 text-brand-600" />
                        <span className="min-w-0">{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {route.term ? (
                <div>
                  <h4 className="text-lg font-semibold">How long it lasts</h4>
                  <p className="mt-2 text-[0.9375rem] text-ink-600">{route.term}</p>
                </div>
              ) : null}
              {!questions.length ? (
                <div>
                  <h4 className="text-lg font-semibold">Routes we check for you</h4>
                  <ul className="mt-3 space-y-2.5 text-[0.9375rem] text-ink-700">
                    {routes.filter((r) => r.questions?.length).map((r) => (
                      <li key={r.label} className="flex gap-2.5">
                        <Icon name="check" className="mt-1 size-4 shrink-0 text-brand-600" />
                        <span className="min-w-0">{r.text ?? r.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            <div className="self-start rounded-2xl border border-line p-5 sm:p-7">
              <h4 className="text-lg font-semibold">Have us check it properly</h4>
              <p className="mt-2 mb-6 text-[0.9375rem] text-ink-600">We compare your case with the current rules and reply with the next steps. Your answers are sent with the form.</p>
              {form ? (
                <LeadForm
                  formKey={form.key}
                  fields={form.fields}
                  submitLabel={form.submitLabel}
                  consent={form.consent ?? DEFAULT_CONSENT}
                  // Field names of the "Golden visa check" form (CRM → Forms).
                  answers={{
                    service,
                    visa_route: route.label,
                    check_result: verdict.title,
                    check_answers: answered.map((a) => `${a.question} ${a.option.label}`).join(' | '),
                  }}
                />
              ) : (
                <ButtonLink href="/contact-us/" icon="arrow-right">
                  Contact us
                </ButtonLink>
              )}
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <BackButton onClick={() => go(steps[index - 1])} />
            {questions.length ? (
              <Button type="button" variant="ghost" size="lg" onClick={() => go('route')}>
                Try another route
              </Button>
            ) : null}
          </div>
        </>
      ) : (
        <form onSubmit={next} noValidate>
          {current === 'route' ? (
            <>
              {heading(question)}
              <Choice
                legend={question}
                hideLegend
                name={`${uid}-route`}
                columns="sm:grid-cols-2 lg:grid-cols-3"
                options={routes.map((r) => ({ key: r.label, label: r.label, text: r.text }))}
                value={routeLabel}
                onChange={(value) => {
                  setRouteLabel(value);
                  setError('');
                }}
              />
            </>
          ) : (
            <>
              {heading('A few details')}
              {questions.map((q, i) => (
                <Choice
                  key={keyOf(q.label)}
                  legend={q.label}
                  name={`${uid}-q${i}`}
                  columns="sm:grid-cols-2"
                  options={q.options.map((o) => ({ key: o.label, label: o.label }))}
                  value={picked[keyOf(q.label)] ?? ''}
                  onChange={(value) => {
                    setPicked((all) => ({ ...all, [keyOf(q.label)]: value }));
                    setError('');
                  }}
                />
              ))}
            </>
          )}
          <p role="alert" className="mt-6 text-sm font-medium text-danger-600 empty:hidden">
            {error}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            {index > 0 ? <BackButton onClick={() => go(steps[index - 1])} /> : null}
            <Button type="submit" size="lg" className="ml-auto max-sm:flex-1">
              {steps[index + 1] === 'result' && current === 'questions' ? 'See result' : 'Continue'}
              <Icon name="arrow-right" className="size-4" />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
