import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { isExternal } from '@/lib/format';
import type { Cta, IconName } from '@/lib/types';
import { Icon } from './Icon';

type Variant = NonNullable<Cta['variant']>;
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800',
  secondary: 'bg-ink-850 text-white hover:bg-ink-700',
  ghost: 'border border-line-strong bg-white text-ink-850 hover:border-ink-850',
  light: 'bg-white text-ink-900 hover:bg-brand-50',
  'outline-light': 'border border-white/30 text-white hover:border-white hover:bg-white/5',
};
const sizes: Record<Size, string> = {
  sm: 'min-h-10 px-4 py-1.5 text-sm gap-2',
  md: 'min-h-12 px-5.5 py-2 text-[0.9375rem] gap-2',
  lg: 'min-h-14 px-7 py-2.5 text-base gap-2.5',
};

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex max-w-full shrink-0 items-center justify-center rounded-full text-center font-semibold sm:whitespace-nowrap transition-colors duration-200',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  );
}

type LinkButtonProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  className?: string;
  external?: boolean;
};

/** A link that looks like a button (all CTAs are links to real URLs). */
export function ButtonLink({ href, children, variant, size, icon, className, external }: LinkButtonProps) {
  const ext = external ?? isExternal(href);
  const content = (
    <>
      {children}
      {icon ? <Icon name={icon} className="size-4" /> : null}
    </>
  );
  if (ext || href.startsWith('tel:') || href.startsWith('mailto:')) {
    return (
      <a href={href} className={buttonClasses(variant, size, className)} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={buttonClasses(variant, size, className)}>
      {content}
    </Link>
  );
}

export function CtaGroup({ ctas, className, size }: { ctas?: Cta[]; className?: string; size?: Size }) {
  if (!ctas?.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {ctas.map((c) => (
        <ButtonLink key={c.label + c.href} href={c.href} variant={c.variant} size={size} external={c.external}>
          {c.label}
        </ButtonLink>
      ))}
    </div>
  );
}

export function Button({ variant, size, className, ...rest }: ComponentProps<'button'> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClasses(variant, size, className)} {...rest} />;
}

/** Inline text link with arrow, e.g. "View all insights →". */
export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn('group inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700', className)}>
      {children}
      <Icon name="arrow-right" className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
