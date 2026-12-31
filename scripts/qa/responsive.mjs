// Responsive check. Loads every page in the sitemap once and resizes it through phone, tablet and
// desktop widths. Reports: sideways page scroll, content cut off by the screen edge or by its own box,
// text under 12px, small tap targets (under 24px, WCAG 2.5.8), form fields under 16px (iOS zooms in),
// broken images and pages that do not load.
// Usage: node qa/responsive.mjs [base] [--only=/a/,/b/] [--extra=/search/?q=visa] [--widths=320,390] [--shard=1/2] [--tabs=4]
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (name, fallback) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = (args.find((a) => !a.startsWith('--')) ?? 'http://silverwebbuzz.test:8090').replace(/\/$/, '');
const widths = opt('widths', '320,390,600,768,1024,1280,1440').split(',').map(Number);
const [shard, shards] = opt('shard', '1/1').split('/').map(Number);
const TABS = Number(opt('tabs', 4));
const list = (s) => s.split(',').filter(Boolean);

const locs = async (path) => [...(await (await fetch(base + path)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
let paths = list(opt('only', ''));
if (!paths.length) {
  const files = (await locs('/sitemap.xml'));
  paths = [...new Set((await Promise.all(files.map(locs))).flat())].filter((p) => !/\.\w+$/.test(p));
  paths.push(...list(opt('extra', '/search/,/search/?q=visa,/this-page-does-not-exist/')));
}
paths = paths.filter((_, i) => i % shards === shard - 1);

function measure() {
  const vw = document.documentElement.clientWidth;
  const out = [];
  const name = (el) => {
    const cls = typeof el.className === 'string' ? el.className.split(/\s+/).slice(0, 4).join('.') : '';
    return `${el.closest('section[id],header,footer')?.tagName.toLowerCase() ?? ''} ${el.tagName.toLowerCase()}.${cls} "${(el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  };
  const add = (kind, el, detail) => out.push({ kind, el: el ? name(el) : '', detail });
  const scrollW = document.documentElement.scrollWidth;
  if (scrollW > vw) add('page-scrolls-sideways', null, `${scrollW - vw}px`);
  // Inside a box that scrolls sideways on purpose (wide tables), being off-screen is fine.
  const inScroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
    }
    return false;
  };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName !== 'svg') continue;
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('.sr-only,[aria-hidden="true"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const media = /^(IMG|VIDEO|IFRAME|TABLE|INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName);
    if ((hasText || media) && (r.right > vw + 1 || r.left < -1) && !inScroller(el)) add('off-screen', el, `${Math.round(r.left)}..${Math.round(r.right)} of ${vw}`);
    if (hasText && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && cs.overflowX !== 'visible' && !/auto|scroll/.test(cs.overflowX)) add('text-cut-off', el, `${el.scrollWidth} in ${el.clientWidth}`);
    if (hasText && cs.display !== 'inline' && cs.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) add('text-overflows-box', el, `${el.scrollWidth} in ${el.clientWidth}`);
    if (hasText && parseFloat(cs.fontSize) < 12) add('tiny-text', el, cs.fontSize);
    if (vw < 768 && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/checkbox|radio|range|hidden/.test(el.type) && parseFloat(cs.fontSize) < 16) add('field-zooms-ios', el, cs.fontSize);
    // WCAG 2.5.8 exempts links inside a sentence.
    if (vw < 1024 && el.matches('a,button,summary,select,input:not([type=hidden])') && cs.display !== 'inline' && Math.min(r.width, r.height) < 24) add('small-tap-target', el, `${Math.round(r.width)}x${Math.round(r.height)}`);
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth && el.currentSrc) add('broken-image', el, el.currentSrc.slice(-80));
  }
  return out;
}

const browser = await chromium.launch();
// One context, so all tabs share the browser cache; link prefetches only add load.
const context = await browser.newContext();
await context.route((url) => url.searchParams.has('_rsc'), (route) => route.abort());
// The server HTML already has the full layout, so the app script files are not needed.
await context.route((url) => url.pathname.endsWith('.js'), (route) => route.abort());
const found = new Map();
let done = 0;
const queue = [...paths];
await Promise.all(Array.from({ length: TABS }, async () => {
  const page = await context.newPage();
  while (queue.length) {
    const path = queue.shift();
    const note = (kind, el, detail, w) => {
      const key = `${kind} | ${el}`;
      const f = found.get(key) ?? { kind, el, detail, pages: new Set(), widths: new Set() };
      f.pages.add(path); f.widths.add(w); found.set(key, f);
    };
    try {
      await page.setViewportSize({ width: widths[0], height: 844 });
      const open = () => page.goto(base + path, { waitUntil: 'load', timeout: 15000 });
      const res = await open().catch(open); // one retry

      if (res.status() >= 400 && !path.includes('does-not-exist')) note('bad-status', path, String(res.status()), 0);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      for (const w of widths) {
        await page.setViewportSize({ width: w, height: w < 768 ? 844 : 900 });
        for (const f of await page.evaluate(measure)) note(f.kind, f.el, f.detail, w);
      }
    } catch (e) { note('did-not-load', path, e.message.split('\n')[0], 0); }
    done++;
  }
}));
await browser.close();
const rows = [...found.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.pages.size - a.pages.size);
console.log(`${done} pages x ${widths.length} widths, ${rows.length} distinct findings`);
for (const f of rows) console.log(`${f.kind} | ${f.el} | ${f.detail} | widths ${[...f.widths].join(',')} | ${f.pages.size} page(s), e.g. ${[...f.pages].slice(0, 2).join(' ')}`);
process.exit(rows.length ? 1 : 0);
