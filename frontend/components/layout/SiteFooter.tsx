import { cacheLife } from 'next/cache';
import Image from 'next/image';
import Link from 'next/link';
import { Container } from '@/components/ui/Section';
import { Icon } from '@/components/ui/Icon';
import { SocialIcon } from '@/components/ui/SocialIcon';
import { getSite } from '@/lib/site';

export async function SiteFooter() {
  'use cache';
  cacheLife('days');
  const { settings: site, menus } = await getSite();
  return (
    <footer className="dark-tone bg-ink-950 text-ink-200" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        Site footer
      </h2>
      <Container className="pt-16 pb-10 md:pt-20">
        <div className="grid gap-10 border-b border-white/10 pb-12 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Link href="/" aria-label={`${site.name} home`} className="inline-block">
              <Image src="/brand/swb-logo-on-dark.svg" alt="" width={site.logo.width} height={site.logo.height} className="h-9 w-auto" />
            </Link>
            <p className="mt-6 max-w-xl text-[0.9375rem] text-ink-300">
              UAE company setup, visas, PRO, tax and accounting guidance, plus websites, apps and software: one team for founders worldwide, based in {site.address}.
            </p>
            {site.social.length ? (
              <ul aria-label="Follow us" className="mt-6 flex flex-wrap gap-3">
                {site.social.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      aria-label={`${s.label} (opens in a new tab)`}
                      className="grid size-11 place-items-center rounded-full border border-white/15 text-ink-200 transition-colors hover:border-white hover:bg-white hover:text-ink-950"
                    >
                      <SocialIcon href={s.href} className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[0.9375rem]">
            {site.phones.map((p) => (
              <li key={p.href}>
                <a href={p.href} className="inline-flex items-center gap-2.5 hover:text-white">
                  <Icon name="phone" className="size-4 text-brand-300" />
                  <span>
                    <span className="text-ink-300">{p.label}:</span> {p.value}
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2.5 hover:text-white">
                <Icon name="mail" className="size-4 text-brand-300" />
                {site.email}
              </a>
            </li>
            {site.whatsapp ? (
              <li>
                <a href={site.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 hover:text-white">
                  <Icon name="whatsapp" className="size-4 text-brand-300" />
                  WhatsApp us
                </a>
              </li>
            ) : null}
          </ul>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 pt-12 md:grid-cols-3 lg:grid-cols-5">
          {menus.footer.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold tracking-[0.14em] text-[#ff6b73] uppercase">{col.title}</h3>
              <ul className="mt-5 space-y-2.5 text-[0.9375rem]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="group inline-flex items-start gap-2 hover:text-white">
                      <Icon name="chevron-down" className="mt-1 size-3.5 shrink-0 -rotate-90 text-ink-400 group-hover:text-white" />
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className="mt-14 border-t border-white/10 pt-8 text-sm leading-relaxed text-ink-300">{site.disclaimer}</p>

        <div className="mt-8 flex flex-col gap-6 text-sm text-ink-300 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {site.legalName}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {menus.legal.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
