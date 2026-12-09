import { CtaGroup } from '@/components/ui/Button';
import { Container } from '@/components/ui/Section';
import type { CtaBannerBlock } from '@/lib/types';

/** Closing call to action: dark rounded panel with a soft brand glow. */
export function CtaBanner({ id, data, settings }: CtaBannerBlock) {
  const headingId = `${id}-title`;
  return (
    <section className="bg-surface py-16 md:py-24" id={settings?.anchor} aria-labelledby={headingId}>
      <Container>
        <div className="dark-tone relative isolate overflow-hidden rounded-2xl bg-ink-900 px-7 py-14 text-white md:px-16 md:py-20">
          <div aria-hidden className="absolute -top-40 -right-24 -z-10 size-[32rem] rounded-full bg-brand-600/30 blur-3xl" />
          <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              {settings?.eyebrow ? <p className="mb-4 text-eyebrow font-semibold text-brand-300 uppercase">{settings.eyebrow}</p> : null}
              <h2 id={headingId} className="text-h2 text-white">
                {data.title}
              </h2>
              {data.text ? <p className="mt-5 max-w-xl text-lead text-ink-200">{data.text}</p> : null}
            </div>
            <CtaGroup ctas={data.ctas} size="lg" className="lg:justify-end" />
          </div>
        </div>
      </Container>
    </section>
  );
}
