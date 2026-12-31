import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

/** Shared parts of the step-by-step tools: the cost calculator and the eligibility check. */

export const DEFAULT_CONSENT = 'We use your details only to reply to this enquiry. See our privacy policy.';

export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-8">
      <p className="text-sm font-medium text-ink-500">
        Step {step} of {total}
      </p>
      <div aria-hidden className="mt-3 flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i < step ? 'bg-brand-600' : 'bg-line')} />
        ))}
      </div>
    </div>
  );
}

export function BackButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <Button type="button" variant="ghost" size="lg" onClick={onClick} className={className}>
      <Icon name="arrow-right" className="size-4 rotate-180" />
      Back
    </Button>
  );
}

type ChoiceProps = {
  legend: string;
  hideLegend?: boolean;
  name: string;
  columns: string;
  options: { key: string; label: string; text?: string }[];
  value: string;
  onChange: (value: string) => void;
};

/** Radio buttons as cards. */
export function Choice({ legend, hideLegend, name, columns, options, value, onChange }: ChoiceProps) {
  return (
    <fieldset className="mt-7">
      <legend className={hideLegend ? 'sr-only' : 'mb-4 font-semibold'}>{legend}</legend>
      <div className={cn('grid gap-2.5', columns)}>
        {options.map((option) => (
          <label
            key={option.key}
            className={cn(
              'relative flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 text-[0.9375rem] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600',
              value === option.key ? 'border-brand-600 bg-brand-50 text-ink-900' : 'border-line-strong text-ink-700 hover:bg-surface-muted',
            )}
          >
            <input type="radio" name={name} value={option.key} checked={value === option.key} onChange={() => onChange(option.key)} className="sr-only" />
            <span aria-hidden className={cn('mt-1 grid size-4 shrink-0 place-items-center rounded-full border', value === option.key ? 'border-brand-600' : 'border-line-strong')}>
              {value === option.key ? <span className="size-2 rounded-full bg-brand-600" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{option.label}</span>
              {option.text ? <span className="mt-0.5 block text-sm text-ink-500">{option.text}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
