import { CmsImage as Image } from '@/components/ui/CmsImage';
import { CtaGroup } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Eyebrow, Section } from '@/components/ui/Section';
import { cn } from '@/lib/cn';
import type { ImageTextBlock } from '@/lib/types';

/** Two-column copy and image. */
export function ImageText({ id, data, settings, number }: ImageTextBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const dark = tone === 'dark';
  const headingId = `${id}-title`;
  const imageLeft = data.imageSide === 'left';
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className={cn(imageLeft && 'lg:order-2')}>
          {settings?.eyebrow ? <Eyebrow number={number} dark={dark} className="mb-5">{settings.eyebrow}</Eyebrow> : null}
          <h2 id={headingId} className={cn('text-h2', dark && 'text-white')}>
            {data.title}
          </h2>
          <div className={cn('mt-6 space-y-4', dark ? 'text-ink-200' : 'text-ink-600')}>
            {data.body.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          {data.bullets?.length ? (
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {data.bullets.map((b) => (
                <li key={b} className={cn('flex gap-2.5 text-[0.9375rem] font-medium', dark ? 'text-ink-100' : 'text-ink-850')}>
                  <Icon name="check" className="mt-0.5 size-4.5 shrink-0 text-brand-600" />
                  {b}
                </li>
              ))}
            </ul>
          ) : null}
          <CtaGroup ctas={data.ctas} className="mt-9" />
        </div>
        <div className={cn(imageLeft && 'lg:order-1')}>
          <Image
            src={data.image.src}
            alt={data.image.alt}
            width={data.image.width}
            height={data.image.height}
            sizes="(min-width: 1024px) 560px, 100vw"
            className={cn('w-full rounded-2xl border object-cover', dark ? 'border-white/10 shadow-shot' : 'border-line shadow-card')}
          />
        </div>
      </div>
    </Section>
  );
}
