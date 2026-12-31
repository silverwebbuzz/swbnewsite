import { useId } from 'react';
import { cn } from '@/lib/cn';
import type { FormField } from '@/lib/types';

// 16px text: iOS zooms the page when a smaller field gets focus.
const control =
  'block w-full rounded-lg border bg-white px-4 text-base text-ink-850 placeholder:text-ink-400 transition-colors ' +
  'border-line-strong hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none ' +
  'aria-[invalid=true]:border-danger-600';

/** Accessible form field: visible label, required marker, hint and error wired with aria-describedby. */
export function Field({ field, error, dark }: { field: FormField; error?: string; dark?: boolean }) {
  const id = useId();
  const errId = `${id}-err`;
  const common = {
    id,
    name: field.name,
    required: field.required,
    placeholder: field.placeholder,
    autoComplete: field.autoComplete,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errId : undefined,
  } as const;
  return (
    <div className={cn(field.half ? 'sm:col-span-1' : 'sm:col-span-2')}>
      <label htmlFor={id} className={cn('mb-1.5 block text-sm font-medium', dark ? 'text-ink-100' : 'text-ink-700')}>
        {field.label}
        {field.required ? <span className="text-danger-600" aria-hidden> *</span> : <span className={dark ? 'text-ink-300' : 'text-ink-500'}> (optional)</span>}
      </label>
      {field.type === 'textarea' ? (
        <textarea {...common} rows={4} className={cn(control, 'py-3')} />
      ) : field.type === 'select' ? (
        <select {...common} defaultValue="" className={cn(control, 'h-12 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235f6b80%27 stroke-width=%272%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10')}>
          <option value="" disabled>
            Select…
          </option>
          {field.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input {...common} type={field.type} inputMode={field.type === 'tel' ? 'tel' : undefined} className={cn(control, 'h-12')} />
      )}
      {error ? (
        <p id={errId} className="mt-1.5 text-sm text-danger-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
