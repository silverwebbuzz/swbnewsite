import { CmsImage as Image } from '@/components/ui/CmsImage';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { CtaGroup } from '@/components/ui/Button';
import { BackgroundPhoto, Container, Eyebrow } from '@/components/ui/Section';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { cn } from '@/lib/cn';
import type { HeroBlock, ImageRef } from '@/lib/types';

/** Page hero. Dark by default; "showcase" media is a tilted collage of project screenshots (portfolio style). */
export function Hero({ data, settings }: HeroBlock) {
  const dark = (settings?.tone ?? 'dark') === 'dark';
  const showcase = data.media?.kind === 'showcase' ? data.media.images : null;
  const image = data.media?.kind === 'image' ? data.media.image : null;
  const paths = data.media?.kind === 'paths' ? data.media : null;
  const side = Boolean(image || paths);

  return (
    <section
      className={cn('relative isolate overflow-hidden', dark ? 'dark-tone bg-ink-950 text-white' : 'bg-surface-muted text-ink-850')}
      aria-labelledby="page-title"
    >
      {dark && data.background ? <BackgroundPhoto image={data.background} wash="hero" priority /> : null}
      {showcase ? <Showcase images={showcase} /> : null}
      {paths && !data.background ? (
        // Soft brand glow as plain gradients (cheaper to paint than blur filters).
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40rem_32rem_at_85%_10%,rgb(47_98_216/0.28),transparent_70%),radial-gradient(30rem_24rem_at_0%_100%,rgb(254_103_38/0.10),transparent_70%)]"
        />
      ) : null}

      <Container className={cn('relative pt-14 pb-16 md:pt-24 md:pb-24', side && 'grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16')}>
        <div className={cn(showcase && 'max-w-[40rem]')}>
          {data.breadcrumbs?.length ? <Breadcrumbs items={data.breadcrumbs} dark={dark} className="mb-8" /> : null}
          {settings?.eyebrow ? (
            <Eyebrow dark={dark} className="mb-6 animate-fade-up">
              {settings.eyebrow}
            </Eyebrow>
          ) : null}
          <h1 id="page-title" className={cn('text-display', dark && 'text-white')}>
            {data.title}
          </h1>
          {data.lead ? <p className={cn('mt-6 max-w-[36rem] text-lead', dark ? 'text-ink-200' : 'text-ink-600')}>{data.lead}</p> : null}
          <CtaGroup ctas={data.ctas} size="lg" className="mt-9" />
          {data.note ? <p className={cn('mt-5 text-sm', dark ? 'text-ink-300' : 'text-ink-500')}>{data.note}</p> : null}
        </div>

        {image ? (
          <div className="relative">
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              priority
              sizes="(min-width: 1024px) 520px, 100vw"
              className="w-full rounded-2xl border border-white/10 shadow-shot"
            />
          </div>
        ) : null}

        {paths ? (
          <nav aria-labelledby="paths-title" className="rounded-2xl bg-white p-6 text-ink-850 shadow-lift sm:p-8">
            <h2 id="paths-title" className="text-xl font-semibold tracking-[-0.015em] text-ink-850">
              {paths.title}
            </h2>
            <ul className="mt-5 divide-y divide-line border-t border-line">
              {paths.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="group -mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors hover:bg-surface-muted">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                      <Icon name={item.icon} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-ink-850 group-hover:text-brand-700">
                        {item.label}
                        {item.badge ? <span className="rounded-full bg-[#c8101b] px-2 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-white uppercase">{item.badge}</span> : null}
                      </span>
                      <span className="mt-0.5 block text-sm text-ink-500">{item.text}</span>
                    </span>
                    <Icon name="arrow-right" className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {data.stats?.length ? (
          <dl
            className={cn(
              'mt-14 grid max-w-[51rem] grid-cols-2 gap-x-6 gap-y-8 border-t pt-8 sm:grid-cols-4',
              dark ? 'border-white/12' : 'border-line',
              side && 'mt-4 lg:col-span-2 lg:mt-6',
            )}
          >
            {data.stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className={cn('font-display text-[2.5rem] leading-none font-semibold tracking-[-0.03em]', dark ? 'text-white' : 'text-ink-850')}>
                  {s.value}
                </dd>
                <dd aria-hidden className={cn('mt-3 text-sm leading-snug', dark ? 'text-ink-300' : 'text-ink-500')}>
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </Container>
    </section>
  );
}

/** Decorative tilted screenshot wall behind the hero copy. Hidden from assistive tech. */
function Showcase({ images }: { images: ImageRef[] }) {
  const cols = [images.filter((_, i) => i % 2 === 0), images.filter((_, i) => i % 2 === 1)];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden md:block">
      <div className="absolute top-[-6%] right-[-14%] flex w-[62%] max-w-[56rem] rotate-[-8deg] skew-x-[6deg] gap-6 opacity-55 lg:right-[-6%] lg:w-[54%]">
        {cols.map((col, c) => (
          <div key={c} className={cn('flex flex-1 flex-col gap-6', c === 1 && 'mt-24')}>
            {col.map((img) => (
              <Image
                key={img.src}
                src={img.src}
                alt=""
                width={img.width}
                height={img.height}
                sizes="420px"
                className="aspect-[16/10] w-full rounded-lg object-cover object-top shadow-shot"
              />
            ))}
          </div>
        ))}
      </div>
      {/* Fade the collage into the background so the copy stays readable (contrast checked on the text side). */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-ink-950)_0%,var(--color-ink-950)_40%,rgb(8_17_32/0.55)_70%,rgb(8_17_32/0.25)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
    </div>
  );
}
