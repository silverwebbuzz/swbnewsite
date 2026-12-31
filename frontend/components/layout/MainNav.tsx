'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { Cta, MenuItem, SiteSettings } from '@/lib/types';

/**
 * Main navigation. Desktop: disclosure buttons that open mega panels (not an ARIA "menu", which
 * would force arrow-key-only navigation). Escape closes and returns focus; clicking outside closes.
 * Mobile: a full-height drawer with nested <details> groups.
 * All links are real <a href> in the server HTML, so crawlers see the full menu.
 */
type Contacts = { phones: SiteSettings['phones']; email: string; cta: Cta };

export function MainNav({ items, cta, contacts }: { items: MenuItem[]; cta?: ReactNode; contacts: Contacts }) {
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const baseId = useId();

  // Close everything on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(null);
    setDrawer(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const btn = document.getElementById(`${baseId}-btn-${open}`);
        setOpen(null);
        btn?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open, baseId]);

  useEffect(() => {
    document.documentElement.style.overflow = drawer ? 'hidden' : '';
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    // Turning a tablet can switch to the desktop menu: close the drawer so the page scrolls again.
    const desktop = window.matchMedia('(min-width: 80rem)');
    const onDesktop = () => desktop.matches && setDrawer(false);
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onDesktop);
    return () => {
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onDesktop);
    };
  }, [drawer]);

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <>
      <nav ref={navRef} aria-label="Main" className="hidden flex-1 xl:block">
        <ul className="flex items-center gap-0.5">
          {items.map((item, idx) => {
            const key = String(idx);
            const panelId = `${baseId}-panel-${key}`;
            const expanded = open === key;
            // Panels with several columns span the whole header container; small ones hang under their button.
            const wide = (item.groups?.length ?? 0) > 2;
            if (!item.groups?.length) {
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className="flex rounded-full px-3 py-2 text-[0.9375rem] font-medium text-ink-200 transition-colors hover:text-white aria-[current=page]:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              );
            }
            return (
              <li key={item.label} className={cn(!wide && 'relative')} onMouseLeave={() => expanded && setOpen(null)}>
                <button
                  type="button"
                  id={`${baseId}-btn-${key}`}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpen(expanded ? null : key)}
                  onMouseEnter={() => setOpen(key)}
                  className={cn(
                    'flex items-center gap-1 rounded-full px-3 py-2 text-[0.9375rem] font-medium transition-colors hover:text-white',
                    expanded || isActive(item.href) ? 'text-white' : 'text-ink-200',
                  )}
                >
                  {item.label}
                  <Icon name="chevron-down" className={cn('size-4 transition-transform', expanded && 'rotate-180')} />
                </button>
                <div
                  id={panelId}
                  hidden={!expanded}
                  className={cn(
                    // The top padding bridges the gap under the button so the pointer can travel into the panel.
                    wide ? 'absolute inset-x-5 top-[3.25rem] pt-7 sm:inset-x-8' : 'absolute top-full left-0 pt-3',
                    !wide && (item.featured ? 'w-[36rem]' : 'w-[22rem]'),
                  )}
                >
                  <MegaPanel item={item} />
                </div>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="ml-auto">{cta}</div>

      <button
        type="button"
        className="-mr-2 grid size-11 place-items-center rounded-full text-white hover:bg-white/10 xl:hidden"
        aria-expanded={drawer}
        aria-controls={`${baseId}-drawer`}
        onClick={() => setDrawer((d) => !d)}
      >
        <span className="sr-only">{drawer ? 'Close menu' : 'Open menu'}</span>
        <Icon name={drawer ? 'close' : 'menu'} className="size-6" />
      </button>

      <div
        id={`${baseId}-drawer`}
        hidden={!drawer}
        className="fixed inset-x-0 top-[4.5rem] bottom-0 z-40 overflow-y-auto border-t border-white/10 bg-ink-950 px-5 pt-4 pb-10 xl:hidden"
      >
        <nav aria-label="Main mobile">
          <ul className="divide-y divide-white/10">
            {items.map((item) => (
              <li key={item.label}>
                {item.groups?.length ? (
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-lg font-medium text-white [&::-webkit-details-marker]:hidden">
                      {item.label}
                      <Icon name="chevron-down" className="size-5 text-ink-300 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="space-y-5 pb-5">
                      {item.groups.map((g) => (
                        <div key={g.title}>
                          <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-ink-300 uppercase">{g.title}</p>
                          <ul className="space-y-1">
                            {g.links.map((l) => (
                              <li key={l.href}>
                                <Link href={l.href} className="block py-1.5 text-ink-100 hover:text-white">
                                  {l.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <Link href={item.footer?.cta.href ?? item.href} className="inline-flex items-center gap-1.5 font-semibold text-brand-300">
                        {item.footer?.cta.label ?? item.featured?.cta ?? `All ${item.label.toLowerCase()}`}
                        <Icon name="arrow-right" className="size-4" />
                      </Link>
                    </div>
                  </details>
                ) : (
                  <Link href={item.href} className="block py-4 text-lg font-medium text-white">
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <ButtonLink href={contacts.cta.href} size="lg" className="mt-8 w-full">
            {contacts.cta.label}
          </ButtonLink>
          <ButtonLink href="/uae/request-a-call/" size="lg" variant="outline-light" className="mt-3 w-full">
            Request a call
          </ButtonLink>
          <ul className="mt-8 space-y-2 text-sm text-ink-300">
            {contacts.phones.map((p) => (
              <li key={p.href}>
                <a href={p.href} className="hover:text-white">
                  {p.label}: {p.value}
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${contacts.email}`} className="hover:text-white">
                {contacts.email}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}

const panelCols = ['grid-cols-1', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4', 'grid-cols-5'] as const;

function MegaPanel({ item }: { item: MenuItem }) {
  const groups = item.groups ?? [];
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white text-ink-850 shadow-lift">
      <div className={cn('grid', item.featured && 'grid-cols-[1fr_15rem]')}>
        <div className={cn('grid max-h-[calc(100vh-11rem)] gap-x-8 gap-y-6 overflow-y-auto p-7', panelCols[Math.min(groups.length, 5)])}>
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-3 border-b border-line pb-2.5 text-xs font-semibold tracking-[0.12em] text-[#b3121d] uppercase">{g.title}</p>
              <ul className="space-y-0.5">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="-mx-2 block rounded-md px-2 py-1.5 text-[0.9375rem] leading-snug text-ink-700 hover:bg-surface-muted hover:text-brand-700">
                      <span className="font-medium">{l.label}</span>
                      {l.description ? <span className="mt-0.5 block text-[0.8125rem] text-ink-500">{l.description}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {item.featured ? (
          <div className="flex flex-col border-l border-line bg-surface-muted p-7">
            <p className="font-display text-lg font-semibold">{item.featured.title}</p>
            <p className="mt-2 text-sm text-ink-600">{item.featured.text}</p>
            <Link href={item.featured.href} className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-brand-600 hover:text-brand-700">
              {item.featured.cta}
              <Icon name="arrow-right" className="size-4" />
            </Link>
          </div>
        ) : null}
      </div>
      {item.footer ? (
        <div className="flex items-center justify-between gap-6 border-t border-line bg-surface-muted px-7 py-4">
          <p className="text-sm text-ink-600">{item.footer.text}</p>
          <ButtonLink href={item.footer.cta.href} size="sm">
            {item.footer.cta.label}
          </ButtonLink>
        </div>
      ) : null}
    </div>
  );
}
