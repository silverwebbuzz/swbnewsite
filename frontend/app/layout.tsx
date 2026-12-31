import type { Metadata, Viewport } from 'next';
import { Inter, Inter_Tight } from 'next/font/google';
import { QuickContact } from '@/components/layout/QuickContact';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_URL } from '@/lib/config';
import { DEFAULT_SHARE_IMAGE } from '@/lib/seo';
import { getSite } from '@/lib/site';
import './globals.css';

// next/font downloads the font files at build time and serves them from our own domain:
// no request to Google from visitors' browsers.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const interTight = Inter_Tight({ subsets: ['latin'], variable: '--font-inter-tight', display: 'swap', weight: ['500', '600', '700'] });

export async function generateMetadata(): Promise<Metadata> {
  const { settings: site } = await getSite();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${site.name} | UAE business setup and IT services`, template: `%s` },
    applicationName: site.name,
    formatDetection: { telephone: false },
    openGraph: { siteName: site.name, type: 'website', locale: 'en_GB', images: [DEFAULT_SHARE_IMAGE] },
    twitter: { card: 'summary_large_image', site: '@silverwebbuzz' },
  };
}

export const viewport: Viewport = {
  themeColor: '#081120',
  colorScheme: 'light',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const { settings: site } = await getSite();
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
        <QuickContact whatsapp={site.whatsapp} />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            name: site.name,
            url: SITE_URL,
            inLanguage: 'en',
            publisher: { '@id': `${SITE_URL}/#organization` },
          }}
        />
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': `${SITE_URL}/#organization`,
            name: site.name,
            legalName: site.legalName,
            url: SITE_URL,
            logo: `${SITE_URL}${site.logo.src}`,
            email: site.email,
            address: { '@type': 'PostalAddress', addressLocality: 'Ahmedabad', addressRegion: 'Gujarat', addressCountry: 'IN' },
            contactPoint: site.phones.map((p) => ({ '@type': 'ContactPoint', telephone: p.href.replace('tel:', ''), contactType: 'sales', areaServed: p.label === 'USA' ? 'US' : 'IN' })),
            sameAs: site.social.map((s) => s.href),
          }}
        />
      </body>
    </html>
  );
}
