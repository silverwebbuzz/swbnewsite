'use client';

import Link from 'next/link';
import { useActionState, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { solveAltcha } from '@/lib/altcha';
import type { FormField } from '@/lib/types';

type State = { status: 'idle' | 'sent' | 'error'; message?: string; errors?: Record<string, string> };

/**
 * Lead form. Posts to the Laravel CRM endpoint (`/api/v1/forms/{formKey}`), which validates again
 * server-side, rate-limits, checks the honeypot and the proof-of-work answer, stores the lead and
 * emails the team. Browser validation runs first so most mistakes never leave the page.
 */
const UTM_KEYS = ['source', 'medium', 'campaign', 'term', 'content'] as const;
type Props = {
  formKey: string;
  fields: FormField[];
  submitLabel: string;
  consent?: string;
  /** Answers collected elsewhere (the cost calculator steps), sent along with the visible fields. */
  answers?: Record<string, string>;
  /** Shown under the thank-you heading once the form is sent. */
  successMessage?: string;
};

export function LeadForm({ formKey, fields, submitLabel, consent, answers = {}, successMessage }: Props) {
  const proof = useRef<Promise<string> | null>(null);
  const startProof = () => {
    proof.current ??= solveAltcha().catch((e: unknown) => {
      proof.current = null;
      throw e;
    });
  };

  const [state, action, pending] = useActionState<State, FormData>(async (_prev, formData) => {
    try {
      startProof();
      formData.set('altcha', await proof.current!);
      proof.current = null; // each answer works once
      for (const [name, value] of Object.entries(answers)) formData.set(name, value);
      formData.set('page_url', window.location.href);
      if (document.referrer) formData.set('referrer', document.referrer);
      const query = new URLSearchParams(window.location.search);
      for (const k of UTM_KEYS) {
        const v = query.get(`utm_${k}`);
        if (v) formData.set(`utm[${k}]`, v);
      }
      const res = await fetch(`/api/v1/forms/${encodeURIComponent(formKey)}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      if (res.ok) return { status: 'sent' };
      if (res.status === 422) {
        const body = (await res.json()) as { errors?: Record<string, string[]> };
        const errors = Object.fromEntries(Object.entries(body.errors ?? {}).map(([k, v]) => [k, v[0]]));
        if (errors.altcha) return { status: 'error', message: errors.altcha };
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
        <p className="mt-3 text-ink-600">{successMessage || 'We will get back to you shortly at the email you gave us.'}</p>
      </div>
    );
  }

  return (
    <form action={action} onFocus={startProof} className="relative grid gap-5 sm:grid-cols-2">
      {fields.filter((f) => !(f.name in answers)).map((f) => (
        <Field key={f.name} field={f} error={state.errors?.[f.name]} />
      ))}
      {/* Honeypot: hidden from people and assistive tech; bots that fill it are dropped server-side. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {consent ? <p className="text-sm text-ink-500 sm:col-span-2"><ConsentText text={consent} /></p> : null}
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

/** Consent is plain text from the CMS; the words "privacy policy" become a link to the policy page. */
function ConsentText({ text }: { text: string }) {
  return text.split(/(privacy policy)/i).map((part, index) =>
    part.toLowerCase() === 'privacy policy' ? (
      <Link key={index} href="/privacy-policy/" className="font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800">
        {part}
      </Link>
    ) : (
      part
    ),
  );
}
