import { cacheLife, cacheTag } from 'next/cache';
import { cmsGet } from '@/lib/cms';
import type { MenuItem, SiteSettings } from '@/lib/types';

export type FooterColumn = { title: string; links: { label: string; href: string }[] };

export type Site = {
  settings: SiteSettings & { pricesPublishedOn?: string };
  menus: { header: MenuItem[]; footer: FooterColumn[]; legal: { label: string; href: string }[] };
};

/** Settings and menus from /swbadmin (Settings, Menus). Cached until the CMS revalidates "site". */
export async function getSite(): Promise<Site> {
  'use cache';
  cacheTag('site');
  cacheLife('max');
  const site = await cmsGet<{ settings: Site['settings']; menus: Partial<Site['menus']> }>('site');
  if (!site) throw new Error('CMS returned no site settings');
  const { header = [], footer = [], legal = [] } = site.menus;
  return { settings: site.settings, menus: { header, footer, legal } };
}
