import { CmsImage as Image } from '@/components/ui/CmsImage';
import { Container } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { LogoStripBlock } from '@/lib/types';

/** Trust strip: client or platform logos, or wordmarks when no logo file is set. */
export function LogoStrip({ data, settings }: LogoStripBlock) {
  const dark = settings?.tone === 'dark';
  return (
    <section className={cn('border-y py-10 md:py-12', dark ? 'dark-tone border-white/10 bg-ink-900' : 'border-line bg-surface')} aria-label={data.title ?? 'Platforms and partners'}>
      <Container className="flex flex-col gap-6 md:flex-row md:items-center md:gap-12">
        {data.title ? (
          <p className={cn('shrink-0 text-sm font-medium md:max-w-48', dark ? 'text-ink-300' : 'text-ink-500')}>{data.title}</p>
        ) : null}
        <ul className="flex flex-1 flex-wrap items-center gap-x-10 gap-y-5 md:justify-between">
          {data.items.map((item) => (
            <li key={item.name}>
              {item.image ? (
                <Image
                  src={item.image.src}
                  alt={item.image.alt || item.name}
                  width={item.image.width}
                  height={item.image.height}
                  className="h-8 w-auto opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0"
                />
              ) : (
                <span className={cn('font-display text-lg font-semibold tracking-[-0.02em]', dark ? 'text-ink-200' : 'text-ink-600')}>{item.name}</span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
