import { Icon } from '@/components/ui/Icon';
import { buttonClasses } from '@/components/ui/Button';

/** Site search box: a plain GET form to /search/, so it works without JavaScript. */
export function SearchForm({ defaultValue, className }: { defaultValue?: string; className?: string }) {
  return (
    <form action="/search/" method="get" role="search" className={className}>
      <label htmlFor="site-search" className="sr-only">
        Search the site
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-500" />
          <input
            id="site-search"
            name="q"
            type="search"
            required
            minLength={2}
            maxLength={100}
            defaultValue={defaultValue}
            placeholder="Search services, guides and articles"
            className="h-12 w-full rounded-full border border-line-strong bg-white pr-4 pl-12 text-base text-ink-850 placeholder:text-ink-500"
          />
        </div>
        <button type="submit" className={buttonClasses('primary', 'md', 'h-12')}>
          Search
        </button>
      </div>
    </form>
  );
}
