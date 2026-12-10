// Accessibility check: runs axe-core (WCAG 2.0/2.1 A + AA rules) on each URL, desktop and mobile,
// and also with the mobile menu and a desktop mega menu open.
// Usage: node qa/axe.mjs http://localhost:3100 / /services/shopify-development-company/
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const [base, ...paths] = process.argv.slice(2);
const browser = await chromium.launch();
let failures = 0;

async function audit(page, label) {
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(() =>
    // eslint-disable-next-line no-undef
    axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }),
  );
  const v = res.violations;
  failures += v.length;
  console.log(`${label}: ${v.length ? v.length + ' issue type(s)' : 'no violations'} (${res.passes.length} rules passed)`);
  for (const x of v) {
    console.log(`  [${x.impact}] ${x.id}: ${x.help}`);
    for (const n of x.nodes.slice(0, 4)) console.log(`     ${n.target.join(' ')}  ${n.failureSummary?.split('\n')[1]?.trim() ?? ''}`);
  }
}

for (const [vp, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  for (const p of paths) {
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await audit(page, `${vp} ${p}`);
  }
  await page.goto(base + paths[0], { waitUntil: 'networkidle' });
  if (vp === 'desktop') {
    await page.getByRole('button', { name: 'IT services' }).click();
    await audit(page, `${vp} ${paths[0]} (mega menu open)`);
  } else {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await audit(page, `${vp} ${paths[0]} (mobile menu open)`);
  }
  await page.close();
}
await browser.close();
process.exit(failures ? 1 : 0);
