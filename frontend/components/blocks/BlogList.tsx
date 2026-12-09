import Link from 'next/link';
import { ArrowLink } from '@/components/ui/Button';
import { Section, SectionHeading } from '@/components/ui/Section';
import { formatDate } from '@/lib/format';
import type { BlogListBlock } from '@/lib/types';

/** Latest articles: hairline list, no thumbnails (keeps the page light and fast). */
export function BlogList({ id, data, settings, number }: BlogListBlock & { number?: number }) {
  const tone = settings?.tone ?? 'light';
  const headingId = `${id}-title`;
  return (
    <Section tone={tone} id={settings?.anchor} labelledBy={headingId}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading id={headingId} eyebrow={settings?.eyebrow} number={number} title={data.title} intro={data.intro} flush />
        {data.cta ? <ArrowLink href={data.cta.href}>{data.cta.label}</ArrowLink> : null}
      </div>
      <ul className="mt-10 grid gap-5 md:mt-14 md:grid-cols-3">
        {data.posts.map((post) => (
          <li key={post.href}>
            <article className="group relative flex h-full flex-col rounded-xl border border-line bg-white p-7 transition-shadow hover:shadow-card">
              <p className="text-xs font-semibold tracking-[0.12em] text-brand-600 uppercase">{post.category}</p>
              <h3 className="mt-4 text-lg leading-snug font-semibold tracking-[-0.015em]">
                <Link href={post.href} className="after:absolute after:inset-0 after:rounded-xl group-hover:text-brand-600">
                  {post.title}
                </Link>
              </h3>
              <p className="mt-3 line-clamp-3 flex-1 text-[0.9375rem] text-ink-600">{post.excerpt}</p>
              <p className="mt-6 flex gap-3 border-t border-line pt-4 text-sm text-ink-500">
                <time dateTime={post.date}>{formatDate(post.date)}</time>
                {post.readingMinutes ? (
                  <>
                    <span aria-hidden>·</span>
                    <span>{post.readingMinutes} min read</span>
                  </>
                ) : null}
              </p>
            </article>
          </li>
        ))}
      </ul>
    </Section>
  );
}
