import { SITE_URL } from '@/lib/config';
import { getPage, listSitemapEntries } from '@/lib/content';
import { getSite } from '@/lib/site';

/**
 * /llms.txt (llmstxt.org): a plain-language map of the site for AI assistants and answer engines.
 * Built from the CMS, so it updates whenever pages are published.
 */
export async function GET() {
  const [{ settings }, entries] = await Promise.all([getSite(), listSitemapEntries()]);
  const pages = (await Promise.all(entries.map((e) => getPage(e.path)))).filter((p) => p !== null);
  const home = pages.find((p) => p.path === '/');

  const lines = [
    `# ${settings.name}`,
    '',
    `> ${home?.seo.description ?? ''}`,
    '',
    settings.disclaimer,
    '',
    `Contact: ${settings.email}${settings.phones.map((p) => `, ${p.label} ${p.value}`).join('')}`,
    '',
    '## Pages',
    '',
    ...pages.map((p) => `- [${p.seo.title}](${SITE_URL}${p.path}): ${p.seo.description}`),
    '',
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
