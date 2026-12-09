import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { Tone } from '@/lib/types';

const tones: Record<Tone, string> = {
  light: 'bg-surface text-ink-850',
  muted: 'bg-surface-muted text-ink-850',
  dark: 'dark-tone bg-ink-900 text-white',
};

export function Container({ children, className, narrow }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return (
    <div className={cn('mx-auto w-full px-5 sm:px-8', narrow ? 'max-w-(--container-prose)' : 'max-w-[calc(var(--container-site)+4rem)]', className)}>
      {children}
    </div>
  );
}

type SectionProps = {
  children: ReactNode;
  tone?: Tone;
  id?: string;
  className?: string;
  /** Reduce top padding when two sections of the same tone follow each other. */
  tight?: 'top' | 'bottom' | 'both';
  labelledBy?: string;
};

export function Section({ children, tone = 'light', id, className, tight, labelledBy }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        tones[tone],
        'py-(--spacing-section)',
        (tight === 'top' || tight === 'both') && 'pt-12 md:pt-16',
        (tight === 'bottom' || tight === 'both') && 'pb-12 md:pb-16',
        className,
      )}
    >
      <Container>{children}</Container>
    </section>
  );
}

/** "03 | OUR SERVICES": numbered eyebrow from the portfolio design. */
export function Eyebrow({ children, number, dark, className }: { children: ReactNode; number?: number; dark?: boolean; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3 text-eyebrow font-semibold uppercase', className)}>
      {number ? (
        <>
          <span className={cn('tabular-nums tracking-[0.14em]', dark ? 'text-ink-300' : 'text-ink-500')}>{String(number).padStart(2, '0')}</span>
          <span aria-hidden className={cn('h-4 w-px', dark ? 'bg-white/25' : 'bg-line-strong')} />
        </>
      ) : null}
      <span className={dark ? 'text-brand-300' : 'text-brand-600'}>{children}</span>
    </p>
  );
}

type HeadingProps = {
  eyebrow?: string;
  number?: number;
  title: string;
  intro?: string;
  id?: string;
  dark?: boolean;
  /** "split" puts the intro beside the title on wide screens (portfolio style). */
  layout?: 'stacked' | 'split' | 'center';
  as?: 'h1' | 'h2';
  /** No bottom margin (when the heading sits in a row with other content). */
  flush?: boolean;
  className?: string;
};

export function SectionHeading({ eyebrow, number, title, intro, id, dark, layout = 'stacked', as: Tag = 'h2', flush, className }: HeadingProps) {
  return (
    <div
      className={cn(
        !flush && 'mb-10 md:mb-14',
        layout === 'split' && 'grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16',
        layout === 'center' && 'mx-auto max-w-3xl text-center',
        className,
      )}
    >
      <div>
        {eyebrow ? <Eyebrow number={number} dark={dark} className={cn('mb-5', layout === 'center' && 'justify-center')}>{eyebrow}</Eyebrow> : null}
        <Tag id={id} className={cn(Tag === 'h1' ? 'text-display' : 'text-h2', dark && 'text-white')}>
          {title}
        </Tag>
      </div>
      {intro ? (
        <p className={cn('text-lead', layout === 'stacked' && 'mt-5 max-w-2xl', layout === 'center' && 'mt-5', dark ? 'text-ink-200' : 'text-ink-600')}>{intro}</p>
      ) : null}
    </div>
  );
}
