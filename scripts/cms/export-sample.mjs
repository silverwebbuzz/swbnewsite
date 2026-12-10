// One-off: writes the Phase 2 sample content to backend/database/seeders/data/*.json for the CMS seeder.
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
register('./ts-hooks.mjs', import.meta.url);

const out = new URL('../../backend/database/seeders/data/', import.meta.url);
const { samplePages } = await import('../../frontend/lib/sample/pages.ts');
const { site, mainMenu, footerMenu, legalLinks } = await import('../../frontend/lib/sample/settings.ts');

writeFileSync(new URL('pages.json', out), JSON.stringify(Object.values(samplePages), null, 2) + '\n');
writeFileSync(new URL('site.json', out), JSON.stringify({ settings: site, menus: { header: mainMenu, footer: footerMenu, legal: legalLinks } }, null, 2) + '\n');
console.log('pages:', Object.keys(samplePages).join(', '));
