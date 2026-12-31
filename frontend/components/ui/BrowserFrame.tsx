import { CmsImage as Image } from '@/components/ui/CmsImage';
import { cn } from '@/lib/cn';
import type { ImageRef } from '@/lib/types';

/** Project screenshot in a browser window, with an optional phone overlay (portfolio style). */
export function BrowserFrame({
  desktop,
  mobile,
  domain,
  sizes = '(min-width: 1024px) 560px, 100vw',
  priority,
  className,
}: {
  desktop: ImageRef;
  mobile?: ImageRef;
  domain?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('relative', mobile && 'pr-6 pb-6 sm:pr-8 sm:pb-8', className)}>
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
        <div className="flex h-9 items-center gap-1.5 border-b border-line bg-surface-subtle px-4" aria-hidden>
          <span className="size-2 rounded-full bg-ink-200" />
          <span className="size-2 rounded-full bg-ink-200" />
          <span className="size-2 rounded-full bg-ink-200" />
          {domain ? <span className="mx-auto truncate rounded-md bg-white px-4 py-0.5 sm:px-10 text-xs text-ink-500">{domain}</span> : null}
        </div>
        <Image
          src={desktop.src}
          alt={desktop.alt}
          width={desktop.width}
          height={desktop.height}
          sizes={sizes}
          priority={priority}
          className="aspect-[16/10] w-full object-cover object-top"
        />
      </div>
      {mobile ? (
        <div className="absolute right-0 bottom-0 w-[22%] min-w-20 overflow-hidden rounded-[14px] border-[3px] border-ink-900 bg-ink-900 shadow-lift">
          <Image
            src={mobile.src}
            alt={mobile.alt}
            width={mobile.width}
            height={mobile.height}
            sizes="140px"
            className="aspect-[9/19] w-full object-cover object-top"
          />
        </div>
      ) : null}
    </div>
  );
}
