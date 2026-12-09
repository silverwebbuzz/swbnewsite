// Extract the visual language of a page (default: silverwebbuzz.com/portfolio/) into raw design data:
// colour usage, typography scale, spacing, radii, shadows, buttons, cards, containers + screenshots.
//   node crawler/design-tokens.mjs [url]
import path from 'node:path';
import { chromium } from 'playwright';
import { OUT, UA, ensureDir, writeJson, log } from './lib.mjs';

const url = process.argv[2] || 'https://www.silverwebbuzz.com/portfolio/';
const DIR = ensureDir(path.join(OUT, 'design'));
const browser = await chromium.launch();
const TRACK = /google|clarity|hubspot|hs-|facebook|crisp|doubleclick/i;

async function analyse(width) {
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width, height: 900 }, deviceScaleFactor: width < 500 ? 2 : 1 });
  await ctx.route('**/*', (r) => (TRACK.test(new URL(r.request().url()).hostname) ? r.abort() : r.continue()));
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } scrollTo(0, 0); });
  await page.waitForTimeout(800);
  const tag = width < 500 ? 'mobile' : 'desktop';
  await page.screenshot({ path: path.join(DIR, `portfolio.${tag}.jpg`), fullPage: true, type: 'jpeg', quality: 70 });
  await page.screenshot({ path: path.join(DIR, `portfolio.${tag}.fold.png`) });
  const data = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0; };
    const all = [...document.querySelectorAll('body *')].filter(vis);
    const tally = (fn) => { const m = {}; for (const e of all) { const v = fn(e); if (v) m[v] = (m[v] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const area = (fn) => { const m = {}; for (const e of all) { const v = fn(e); if (!v) continue; const r = e.getBoundingClientRect(); m[v] = (m[v] || 0) + Math.round(r.width * r.height / 1000); } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const cs = (e) => getComputedStyle(e);
    const hasText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const pick = (e) => { const s = cs(e); return { tag: e.tagName.toLowerCase(), cls: (e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 80), text: (e.innerText || '').trim().slice(0, 50), font: s.fontFamily, size: s.fontSize, weight: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, color: s.color, bg: s.backgroundColor, bgImage: s.backgroundImage.slice(0, 120), radius: s.borderRadius, border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, shadow: s.boxShadow, padding: s.padding, transform: s.textTransform }; };
    const heads = {};
    for (const l of [1, 2, 3, 4, 5, 6]) heads[`h${l}`] = [...document.querySelectorAll(`h${l}`)].filter(vis).slice(0, 4).map(pick);
    const buttons = [...document.querySelectorAll('a[class*=button], a[class*=btn], button, .elementor-button, input[type=submit]')].filter(vis).slice(0, 20).map(pick);
    // Cards: repeated siblings with background/radius/shadow.
    const cards = all.filter((e) => { const s = cs(e); const r = e.getBoundingClientRect(); return r.width > 180 && r.width < 700 && r.height > 120 && (s.boxShadow !== 'none' || (s.borderRadius !== '0px' && s.backgroundColor !== 'rgba(0, 0, 0, 0)')); }).slice(0, 25).map((e) => ({ ...pick(e), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }));
    const images = [...document.querySelectorAll('img')].filter(vis).slice(0, 30).map((i) => { const s = cs(i); const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, w: Math.round(r.width), h: Math.round(r.height), radius: s.borderRadius, shadow: s.boxShadow, fit: s.objectFit, filter: s.filter, border: s.border }; });
    const containers = tally((e) => { const s = cs(e); return s.maxWidth !== 'none' && e.getBoundingClientRect().width > 600 ? s.maxWidth : null; }).slice(0, 8);
    const sectionPad = tally((e) => e.getBoundingClientRect().width >= innerWidth - 20 && e.getBoundingClientRect().height > 200 ? `${cs(e).paddingTop}/${cs(e).paddingBottom}` : null).slice(0, 10);
    const gaps = tally((e) => { const s = cs(e); return (s.display.includes('flex') || s.display.includes('grid')) && s.gap !== 'normal' ? s.gap : null; }).slice(0, 10);
    return {
      title: document.title,
      textColors: tally((e) => hasText(e) ? cs(e).color : null).slice(0, 15),
      bgColorsByArea: area((e) => { const b = cs(e).backgroundColor; return b !== 'rgba(0, 0, 0, 0)' ? b : null; }).slice(0, 15),
      gradients: tally((e) => cs(e).backgroundImage.includes('gradient') ? cs(e).backgroundImage.slice(0, 200) : null).slice(0, 8),
      borderColors: tally((e) => cs(e).borderTopStyle !== 'none' && cs(e).borderTopWidth !== '0px' ? cs(e).borderTopColor : null).slice(0, 8),
      fonts: tally((e) => hasText(e) ? cs(e).fontFamily : null).slice(0, 6),
      fontSizes: tally((e) => hasText(e) ? `${cs(e).fontSize}/${cs(e).fontWeight}` : null).slice(0, 20),
      radii: tally((e) => cs(e).borderRadius !== '0px' ? cs(e).borderRadius : null).slice(0, 10),
      shadows: tally((e) => cs(e).boxShadow !== 'none' ? cs(e).boxShadow : null).slice(0, 8),
      containers, sectionPad, gaps, headings: heads, buttons, cards, images,
      fontFaces: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`).filter((v, i, a) => a.indexOf(v) === i),
      cssVars: (() => { const out = {}; const s = getComputedStyle(document.documentElement); for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.selectorText === ':root' || r.selectorText?.includes('elementor-kit')) for (const p of r.style) if (p.startsWith('--e-global') || p.startsWith('--ast-global')) out[p] = s.getPropertyValue(p).trim() || r.style.getPropertyValue(p).trim(); } catch {} } return out; })(),
    };
  });
  await ctx.close();
  return data;
}

const result = { url, extractedAt: new Date().toISOString(), desktop: await analyse(1440), mobile: await analyse(390) };
writeJson(path.join(DIR, 'portfolio-design.json'), result);
await browser.close();
log('design data written to output/design/');
