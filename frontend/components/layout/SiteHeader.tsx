import Image from 'next/image';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { getSite } from '@/lib/site';
import { MainNav } from './MainNav';

export async function SiteHeader() {
  const { settings: site, menus } = await getSite();
  return (
    <header className="dark-tone sticky top-0 z-50 border-b border-white/10 bg-ink-950 text-white">
      <a
        href="#main"
        className="sr-only rounded-full bg-white px-4 py-2 font-semibold text-ink-900 focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[60]"
      >
        Skip to content
      </a>
      <div className="relative mx-auto flex h-[4.5rem] max-w-[calc(var(--container-site)+4rem)] items-center gap-3 px-5 max-[359px]:gap-2 max-[359px]:px-4 sm:px-8 xl:gap-6">
        <Link href="/" className="shrink-0" aria-label={`${site.name} home`}>
          <Image src="/brand/swb-logo-on-dark.svg" alt="" width={site.logo.width} height={site.logo.height} priority className="h-8 w-auto md:h-9" />
        </Link>
        <MainNav
          items={menus.header}
          contacts={{ phones: site.phones, email: site.email, cta: site.primaryCta }}
          cta={
            <ButtonLink href={site.primaryCta.href} size="sm" className="whitespace-nowrap max-[359px]:px-3">
              {site.primaryCta.label}
            </ButtonLink>
          }
        />
      </div>
    </header>
  );
}
