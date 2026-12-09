'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import type { FormField } from '@/lib/types';

type State = { status: 'idle' | 'sent' | 'error'; message?: string; errors?: Record<string, string> };

/**
 * Lead form. Posts to the Laravel CRM endpoint (`/api/forms/{formKey}`, built in Phase 3), which
 * validates again server-side, rate-limits, checks the honeypot and proof-of-work captcha and stores the lead.
 * Browser validation runs first so most mistakes never leave the page.
 */
export function LeadForm({ formKey, fields, submitLabel, consent }: { formKey: string; fields: FormField[]; submitLabel: string; consent?: string }) {
  const [state, action, pending] = useActionState<State, FormData>(async (_prev, formData) => {
    try {
      const res = await fetch(`/api/forms/${encodeURIComponent(formKey)}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      if (res.ok) return { status: 'sent' };
      if (res.status === 422) {
        const body = (await res.json()) as { errors?: Record<string, string[]> };
        const errors = Object.fromEntries(Object.entries(body.errors ?? {}).map(([k, v]) => [k, v[0]]));
        return { status: 'error', message: 'Please check the highlighted fields.', errors };
      }
      if (res.status === 429) return { status: 'error', message: 'Too many attempts. Please wait a minute and try again.' };
      throw new Error(String(res.status));
    } catch {
      return { status: 'error', message: 'We could not send your message. Please email info@silverwebbuzz.com or try again shortly.' };
    }
  }, { status: 'idle' });

  if (state.status === 'sent') {
    return (
      <div role="status" className="py-10 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-600">
          <Icon name="check" className="size-7" />
        </span>
        <h3 className="mt-6 text-h3">Thank you, we have your message</h3>
        <p className="mt-3 text-ink-600">We will get back to you shortly at the email you gave us.</p>
      </div>
    );
  }

  return (
    <form action={action} className="relative grid gap-5 sm:grid-cols-2">
      {fields.map((f) => (
        <Field key={f.name} field={f} error={state.errors?.[f.name]} />
      ))}
      {/* Honeypot: hidden from people and assistive tech; bots that fill it are dropped server-side. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {consent ? <p className="text-sm text-ink-500 sm:col-span-2">{consent}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending ? 'Sending…' : submitLabel}
          {!pending ? <Icon name="arrow-right" className="size-4" /> : null}
        </Button>
      </div>
      <p aria-live="polite" className="text-sm text-danger-600 sm:col-span-2 empty:hidden">
        {state.status === 'error' ? state.message : ''}
      </p>
    </form>
  );
}
