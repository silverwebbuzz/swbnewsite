import { SITE_URL } from '@/lib/config';
import { listSitemapEntries } from '@/lib/content';
import { getSite } from '@/lib/site';

/**
 * /llms.txt (llmstxt.org): a plain-language map of the site for AI assistants and answer engines.
 * Built from the CMS, so it updates whenever pages are published.
 */
export async function GET() {
  const [{ settings }, entries] = await Promise.all([getSite(), listSitemapEntries()]);
  // One request for the whole list (title + description per page), not one per page.
  const home = entries.find((e) => e.path === '/');
  const section = (title: string, type: string) => {
    const items = entries.filter((e) => e.type === type);
    return items.length ? [`## ${title}`, '', ...items.map((e) => `- [${e.title}](${SITE_URL}${e.path}): ${e.description}`), ''] : [];
  };

  const lines = [
    `# ${settings.name}`,
    '',
    `> ${home?.description ?? ''}`,
    '',
    settings.disclaimer,
    '',
    `Contact: ${settings.email}${settings.phones.map((p) => `, ${p.label} ${p.value}`).join('')}`,
    '',
    ...section('Pages', 'page'),
    ...section('Case studies', 'caseStudy'),
    ...section('Blog', 'post'),
    ...section('Developer Q&A', 'question'),
  ];

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
