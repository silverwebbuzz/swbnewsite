// Turn one HTML document into the structured page record.
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { normalizeUrl, isInternal, isFileUrl, slugOf, sha1 } from './lib.mjs';

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', hr: '---' });
td.use(gfm);
td.keep(['iframe', 'video', 'audio']);

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
const SOCIAL = /(^|\.)(facebook|instagram|linkedin|twitter|x|youtube|youtu|pinterest|behance|dribbble|github|clutch|goodfirms|upwork|tiktok|threads|whatsapp|wa|t|medium|quora|reddit|designrush|glassdoor|crunchbase)\.(com|co|me|be|net|io)$/i;
export const TRACKING_PATTERNS = {
  gtm: /GTM-[A-Z0-9]{5,9}/g,
  ga4: /\bG-[A-Z0-9]{8,12}\b/g,
  ua: /\bUA-\d{4,10}-\d{1,4}\b/g,
  googleAds: /\bAW-\d{6,12}\b/g,
  metaPixel: /fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/g,
  clarity: /clarity\.ms\/tag\/([a-z0-9]{6,12})|clarity["']\s*,\s*["']script["']\s*,\s*["']([a-z0-9]{6,12})/gi,
  hubspot: /js(?:-[a-z0-9]+)?\.hs-scripts\.com\/(\d+)\.js/g,
  crisp: /CRISP_WEBSITE_ID\s*=\s*["']([0-9a-f-]{36})["']/g,
  linkedinInsight: /_linkedin_partner_id\s*=\s*["']?(\d+)/g,
  hotjar: /hjid\s*:\s*(\d+)/g,
  tawk: /embed\.tawk\.to\/([a-z0-9]+\/[a-z0-9]+)/gi,
  googleSiteVerification: /google-site-verification"\s+content="([^"]+)"/g,
  bingVerification: /msvalidate\.01"\s+content="([^"]+)"/g,
};

export function findTracking(html) {
  const out = {};
  for (const [k, re] of Object.entries(TRACKING_PATTERNS)) {
    const hits = new Set();
    for (const m of html.matchAll(re)) hits.add(m[2] || m[1] || m[0]);
    if (hits.size) out[k] = [...hits];
  }
  return out;
}

function regionOf($, el) {
  const $el = $(el);
  if ($el.closest('#masthead, header.site-header, [data-elementor-type="header"]').length) return 'header';
  if ($el.closest('#colophon, footer.site-footer, [data-elementor-type="footer"]').length) return 'footer';
  if ($el.closest('#secondary, aside.widget-area').length) return 'sidebar';
  if ($el.closest('main, #primary, #content').length) return 'main';
  return 'other';
}

function imgSrc($img) {
  const cands = ['data-lazy-src', 'data-src', 'data-original', 'src'];
  for (const a of cands) {
    const v = $img.attr(a);
    if (v && !v.startsWith('data:')) return v;
  }
  return null;
}

function largestFromSrcset(srcset) {
  if (!srcset) return null;
  let best = null;
  let bestW = -1;
  for (const part of srcset.split(',')) {
    const [u, d] = part.trim().split(/\s+/);
    const w = d ? parseFloat(d) : 1;
    if (u && !u.startsWith('data:') && w > bestW) {
      best = u;
      bestW = w;
    }
  }
  return best;
}

function collectJsonLd($) {
  const out = [];
  $('script[type="application/ld+json"]').each((_, s) => {
    const raw = $(s).html() || '';
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* keep raw */
    }
    out.push({ raw: raw.trim(), parsed, valid: parsed !== null, class: $(s).attr('class') || null });
  });
  return out;
}

function flattenLd(jsonLd) {
  const nodes = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (n['@type']) nodes.push(n);
    if (n['@graph']) walk(n['@graph']);
  };
  jsonLd.forEach((j) => walk(j.parsed));
  return nodes;
}

export function classifyPage(url, bodyClasses) {
  const p = new URL(url).pathname;
  const bc = bodyClasses;
  const has = (c) => bc.includes(c);
  if (/\/page\/\d+\/?$/.test(p)) return 'category';
  if (has('single-blog_post') || /^\/blog\/[^/]+\/?$/.test(p)) return 'blog';
  if (has('single-qa') || /^\/qanda\/[^/]+\/?$/.test(p)) return 'qa';
  if (has('single-web-story') || /^\/web-stories\/[^/]+\/?$/.test(p)) return 'web-story';
  if (has('single-portfolio-new') || has('single-case_study') || /^\/(portfolio|case-study|case_study|portfolio-new)\/[^/]+/.test(p)) return 'portfolio';
  if (has('archive') || has('blog') || has('tax-portfolio-category') || has('category') || has('tag') || has('author') ||
    /^\/(blog|qanda|web-stories|categories|category|tag|author|portfolio-category)(\/|$)/.test(p)) return 'category';
  if (/^\/services\//.test(p) || /^\/hire-/.test(p)) return 'service';
  if (/-(applications|application|packages)\/?$/.test(p)) return 'product';
  return 'page';
}

function extractForms($) {
  const forms = [];
  $('form').each((i, f) => {
    const $f = $(f);
    const cls = $f.attr('class') || '';
    const plugin = /wpforms/.test(cls) ? 'wpforms'
      : /elementor-form/.test(cls) ? 'elementor'
      : /wpcf7/.test(cls) || $f.closest('.wpcf7').length ? 'contact-form-7'
      : /hs-form/.test(cls) ? 'hubspot'
      : /gform/.test(cls) ? 'gravity'
      : /search-form/.test(cls) || $f.attr('role') === 'search' ? 'search'
      : /ekit|met-form|metform/.test(cls) ? 'metform' : 'unknown';
    const fields = [];
    $f.find('input, select, textarea').each((_, inp) => {
      const $i = $(inp);
      const type = inp.tagName === 'input' ? ($i.attr('type') || 'text') : inp.tagName;
      if (['hidden', 'submit', 'button'].includes(type) && !/^(form_id|post_id|_wpcf7)/.test($i.attr('name') || '')) {
        if (type === 'hidden') fields.push({ name: $i.attr('name') || null, type, value: $i.attr('value') ?? null });
        return;
      }
      const id = $i.attr('id');
      const label = norm((id && $f.find(`label[for="${id}"]`).first().text()) || $i.closest('label').text() || $i.attr('aria-label') || '');
      fields.push({
        name: $i.attr('name') || null,
        type,
        label: label || null,
        placeholder: $i.attr('placeholder') || null,
        required: $i.is('[required]') || $i.attr('aria-required') === 'true',
        options: inp.tagName === 'select' ? $i.find('option').map((_, o) => norm($(o).text())).get() : undefined,
      });
    });
    forms.push({
      index: i,
      id: $f.attr('id') || null,
      name: $f.attr('name') || $f.attr('aria-label') || $f.find('[name="form_id"]').attr('value') || null,
      plugin,
      action: $f.attr('action') || null,
      method: ($f.attr('method') || 'get').toLowerCase(),
      region: regionOf($, f),
      submitText: norm($f.find('button[type=submit], input[type=submit], button').first().text() || $f.find('input[type=submit]').attr('value') || '') || null,
      fields,
    });
  });
  // JS-injected HubSpot forms (not in DOM because third-party scripts are blocked).
  const html = $.html();
  for (const m of html.matchAll(/hbspt\.forms\.create\(\s*\{([^}]*)\}/g)) {
    const portal = m[1].match(/portalId\s*:\s*["']?(\d+)/)?.[1];
    const formId = m[1].match(/formId\s*:\s*["']([0-9a-f-]+)/)?.[1];
    forms.push({ index: forms.length, plugin: 'hubspot-embed', portalId: portal || null, formId: formId || null, fields: [] });
  }
  return forms;
}

/** Remove responsive duplicates, lazy placeholders and builder noise; keep semantic HTML only. */
export function cleanContentHtml(regionHtml, baseUrl) {
  const $ = cheerio.load(`<div id="__root">${regionHtml}</div>`, null, false);
  const $root = $('#__root');
  $root.find('script, style, noscript, link, meta, template, svg, .swiper-slide-duplicate, .slick-cloned, .screen-reader-text, .elementor-background-overlay').remove();

  // Responsive duplicates: drop desktop-hidden blocks only if their text also exists in the desktop view.
  const flags = { mobileOnlyBlocksKept: 0, mobileDuplicatesRemoved: 0 };
  const $mob = $root.find('.elementor-hidden-desktop');
  if ($mob.length) {
    const $clone = $root.clone();
    $clone.find('.elementor-hidden-desktop').remove();
    const desktopText = norm($clone.text());
    $mob.each((_, el) => {
      const t = norm($(el).text());
      if (!t || desktopText.includes(t)) {
        $(el).remove();
        flags.mobileDuplicatesRemoved++;
      } else flags.mobileOnlyBlocksKept++;
    });
  }

  $root.find('form').each((i, f) => $(f).replaceWith(`<!-- swb:form ${i} -->`));

  $root.find('img').each((_, img) => {
    const $i = $(img);
    const src = imgSrc($i) || largestFromSrcset($i.attr('data-srcset') || $i.attr('srcset'));
    if (!src) return void $i.remove();
    $i.attr('src', new URL(src, baseUrl).toString());
  });
  $root.find('a[href]').each((_, a) => {
    const h = $(a).attr('href');
    try {
      if (!/^(mailto:|tel:|#|javascript:)/i.test(h)) $(a).attr('href', new URL(h, baseUrl).toString());
    } catch { /* leave as-is */ }
  });

  const KEEP = {
    a: ['href', 'title', 'target', 'rel'], img: ['src', 'alt', 'width', 'height', 'title'],
    iframe: ['src', 'width', 'height', 'title', 'allow', 'allowfullscreen'], video: ['src', 'poster', 'controls'],
    source: ['src', 'type'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'], ol: ['start', 'type'],
    time: ['datetime'], blockquote: ['cite'],
  };
  $root.find('*').each((_, el) => {
    const keep = KEEP[el.tagName] || [];
    for (const name of Object.keys(el.attribs || {})) if (!keep.includes(name)) $(el).removeAttr(name);
  });

  $root.find('span, font, center, u:not(:has(*))').each((_, el) => $(el).replaceWith($(el).contents()));

  const BLOCKY = 'div, section, article, aside, main, header, footer, nav';
  const MEDIA = 'img, iframe, video, audio, table, hr';
  // Remove empty wrappers.
  for (let pass = 0; pass < 5; pass++) {
    let changed = false;
    $root.find(`${BLOCKY}, p, li, ul, ol, h1, h2, h3, h4, h5, h6, a, strong, em, b, i, figure`).each((_, el) => {
      const $e = $(el);
      if (!norm($e.text()) && !$e.find(MEDIA).length && !$e.is(MEDIA)) {
        $e.remove();
        changed = true;
      }
    });
    if (!changed) break;
  }
  // Collapse layout wrappers into semantic blocks (deepest first).
  const wrappers = $root.find(BLOCKY).get().reverse();
  for (const el of wrappers) {
    const $e = $(el);
    const directText = $e.contents().filter((_, n) => n.type === 'text' && norm(n.data)).length;
    const hasBlockChild = $e.children('p, h1, h2, h3, h4, h5, h6, ul, ol, table, blockquote, figure, pre, iframe, video, hr, div, section, dl').length;
    if (directText && !hasBlockChild) $e.replaceWith(`<p>${$e.html()}</p>`);
    else $e.replaceWith($e.contents());
  }
  const html = ($root.html() || '').replace(/\n\s*\n+/g, '\n').replace(/>\s+</g, '>\n<').trim();
  return { html, flags };
}

/** Cloudflare email obfuscation: first byte is the XOR key for the rest. */
export function decodeCfEmail(hex) {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = '';
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return out;
}

function undoCloudflareEmail($) {
  $('a[href*="/cdn-cgi/l/email-protection#"]').each((_, a) => {
    const hex = $(a).attr('href').split('#')[1];
    if (hex) $(a).attr('href', `mailto:${decodeCfEmail(hex)}`);
  });
  $('[data-cfemail]').each((_, el) => {
    $(el).replaceWith(decodeCfEmail($(el).attr('data-cfemail')));
  });
}

export function extractPage({ url, finalUrl, status, html, redirectChain = [], sitemapInfo = null, fetchedWith }) {
  const $ = cheerio.load(html);
  undoCloudflareEmail($);
  const base = finalUrl || url;
  const bodyClasses = ($('body').attr('class') || '').split(/\s+/).filter(Boolean);
  const meta = (sel) => $(sel).attr('content') ?? null;

  const og = {};
  $('meta[property^="og:"], meta[property^="article:"], meta[property^="fb:"]').each((_, m) => {
    const k = $(m).attr('property');
    og[k] = og[k] === undefined ? $(m).attr('content') : [].concat(og[k], $(m).attr('content'));
  });
  const twitter = {};
  $('meta[name^="twitter:"], meta[property^="twitter:"]').each((_, m) => {
    twitter[$(m).attr('name') || $(m).attr('property')] = $(m).attr('content');
  });
  const hreflang = $('link[rel="alternate"][hreflang]').map((_, l) => ({ hreflang: $(l).attr('hreflang'), href: $(l).attr('href') })).get();
  const jsonLd = collectJsonLd($);
  const ldNodes = flattenLd(jsonLd);

  const headings = $('h1, h2, h3, h4, h5, h6').map((_, h) => ({
    level: Number(h.tagName[1]), text: norm($(h).text()), region: regionOf($, h),
  })).get().filter((h) => h.text);

  const images = [];
  $('img').each((_, img) => {
    const $i = $(img);
    const raw = imgSrc($i);
    const srcset = $i.attr('data-srcset') || $i.attr('srcset') || null;
    const src = raw || largestFromSrcset(srcset);
    if (!src) return;
    images.push({
      src: new URL(src, base).toString(),
      alt: $i.attr('alt') ?? null,
      width: $i.attr('width') ? Number($i.attr('width')) || $i.attr('width') : null,
      height: $i.attr('height') ? Number($i.attr('height')) || $i.attr('height') : null,
      srcset,
      largestSrcset: srcset ? new URL(largestFromSrcset(srcset) || src, base).toString() : null,
      title: $i.attr('title') || null,
      loading: $i.attr('loading') || null,
      region: regionOf($, img),
    });
  });
  // CSS background images set inline (Elementor sections, sliders).
  $('[style*="background"], [data-bg], [data-background]').each((_, el) => {
    const s = `${$(el).attr('style') || ''} ${$(el).attr('data-bg') || ''} ${$(el).attr('data-background') || ''}`;
    for (const m of s.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)|^\s*(https?:\/\/\S+\.(?:jpe?g|png|webp|gif|svg))/gi)) {
      const u = m[1] || m[2];
      if (u && !u.startsWith('data:')) images.push({ src: new URL(u, base).toString(), alt: null, width: null, height: null, background: true, region: regionOf($, el) });
    }
  });
  // Elementor stores section background images in inline <style> blocks per post.
  const cssBg = new Set();
  $('style').each((_, s) => {
    for (const m of ($(s).html() || '').matchAll(/url\(\s*['"]?(https?:\/\/[^'")]+\.(?:jpe?g|png|webp|gif|svg|avif))['"]?\s*\)/gi)) cssBg.add(m[1]);
  });
  for (const u of cssBg) images.push({ src: u, alt: null, width: null, height: null, background: true, region: 'css' });

  const internal = [];
  const external = [];
  const contact = { tel: new Set(), mailto: new Set(), whatsapp: new Set() };
  $('a[href]').each((_, a) => {
    const $a = $(a);
    const href = ($a.attr('href') || '').trim();
    if (!href || href.startsWith('#') || /^javascript:/i.test(href)) return;
    if (/^tel:/i.test(href)) return void contact.tel.add(href.slice(4));
    if (/^mailto:/i.test(href)) return void contact.mailto.add(href.slice(7).split('?')[0]);
    const abs = normalizeUrl(href, base);
    if (!abs) return;
    if (/wa\.me|api\.whatsapp\.com|whatsapp:/i.test(abs)) contact.whatsapp.add(abs);
    const rec = {
      href: abs, raw: href, text: norm($a.text()) || $a.attr('aria-label') || $a.find('img').attr('alt') || null,
      rel: $a.attr('rel') || null, target: $a.attr('target') || null, region: regionOf($, a), isFile: isFileUrl(abs),
    };
    (isInternal(abs) ? internal : external).push(rec);
  });

  const pick = (k) => ldNodes.map((n) => n[k]).find(Boolean) ?? null;
  const authorLd = ldNodes.find((n) => [].concat(n['@type']).includes('Person'))?.name
    || (typeof pick('author') === 'object' ? pick('author')?.name : null);
  const categories = new Set();
  const tags = new Set();
  $('a[rel~="category"]').each((_, a) => categories.add(norm($(a).text())));
  $('a[rel~="tag"]').each((_, a) => tags.add(norm($(a).text())));
  bodyClasses.filter((c) => /^category-/.test(c)).forEach((c) => categories.add(c.replace(/^category-/, '')));
  bodyClasses.filter((c) => /^tag-/.test(c)).forEach((c) => tags.add(c.replace(/^tag-/, '')));
  [].concat(pick('articleSection') || []).forEach((c) => categories.add(c));
  [].concat(pick('keywords') || []).flatMap((k) => String(k).split(',')).map(norm).filter(Boolean).forEach((k) => tags.add(k));

  // Main content region.
  let $region = $('main#main, main.site-main').first();
  if (!$region.length) $region = $('#primary').first();
  if (!$region.length) $region = $('#content').first();
  let regionHtml;
  if ($region.length) regionHtml = $.html($region);
  else {
    const $b = $('body').clone();
    $b.find('#masthead, #colophon, header, footer').remove();
    regionHtml = $b.html() || '';
  }
  const { html: contentHtml, flags: contentFlags } = cleanContentHtml(regionHtml, base);
  const contentMarkdown = td.turndown(contentHtml || '');
  const contentText = norm(cheerio.load(contentHtml || '').text());
  const wordCount = contentText ? contentText.split(' ').length : 0;

  const header = $('#masthead').first();
  const footer = $('#colophon').first();
  const wpId = bodyClasses.map((c) => c.match(/^(?:postid|page-id)-(\d+)$/)?.[1]).find(Boolean);
  const scriptHosts = [...new Set($('script[src]').map((_, s) => { try { return new URL($(s).attr('src'), base).hostname; } catch { return null; } }).get().filter(Boolean))];

  return {
    url,
    finalUrl: finalUrl || url,
    slug: slugOf(finalUrl || url),
    status,
    redirectChain,
    fetchedWith,
    fetchedAt: new Date().toISOString(),
    pageType: classifyPage(finalUrl || url, bodyClasses),
    wp: {
      id: wpId ? Number(wpId) : null,
      postType: bodyClasses.find((c) => c.startsWith('single-'))?.replace('single-', '') || (bodyClasses.includes('page') ? 'page' : null),
      template: bodyClasses.find((c) => c.startsWith('page-template-')) || null,
      bodyClasses,
    },
    lang: $('html').attr('lang') || null,
    title: $('head > title').first().text().trim() || null,
    metaDescription: meta('meta[name="description"]'),
    metaRobots: meta('meta[name="robots"]'),
    metaGooglebot: meta('meta[name="googlebot"]'),
    metaKeywords: meta('meta[name="keywords"]'),
    canonical: $('link[rel="canonical"]').attr('href') || null,
    prevNext: { prev: $('link[rel="prev"]').attr('href') || null, next: $('link[rel="next"]').attr('href') || null },
    hreflang,
    openGraph: og,
    twitter,
    jsonLd,
    jsonLdTypes: [...new Set(ldNodes.flatMap((n) => [].concat(n['@type'])))],
    headings,
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    contentHtml,
    contentMarkdown,
    contentFlags,
    wordCount,
    images,
    links: { internal, external },
    contact: { tel: [...contact.tel], mailto: [...contact.mailto], whatsapp: [...contact.whatsapp] },
    socialLinks: [...new Set(external.filter((l) => { try { return SOCIAL.test(new URL(l.href).hostname.replace(/^www\./, '')); } catch { return false; } }).map((l) => l.href))],
    forms: extractForms($),
    dates: {
      published: og['article:published_time'] || pick('datePublished') || $('time.entry-date.published, time[itemprop="datePublished"]').attr('datetime') || null,
      modified: og['article:modified_time'] || meta('meta[property="og:updated_time"]') || pick('dateModified') || $('time.updated').attr('datetime') || null,
      sitemapLastmod: sitemapInfo?.lastmod || null,
    },
    author: meta('meta[name="author"]') || authorLd || norm($('.author.vcard, .entry-author, [rel="author"]').first().text()) || null,
    categories: [...categories].filter(Boolean),
    tags: [...tags].filter(Boolean),
    sitemap: sitemapInfo,
    layout: {
      headerHash: header.length ? sha1(norm(header.text())) : null,
      footerHash: footer.length ? sha1(norm(footer.text())) : null,
    },
    tracking: findTracking(html),
    scriptHosts,
    favicons: $('link[rel*="icon"], link[rel="manifest"], link[rel="mask-icon"]').map((_, l) => ({ rel: $(l).attr('rel'), href: $(l).attr('href'), sizes: $(l).attr('sizes') || null, type: $(l).attr('type') || null })).get(),
  };
}

/** Header menu tree: nested <ul>/<li> under the header nav. */
export function extractMenus($) {
  const parseList = ($ul) => $ul.children('li').map((_, li) => {
    const $li = $(li);
    const $a = $li.children('a').first().length ? $li.children('a').first() : $li.find('a').first();
    const $sub = $li.children('ul').first().length ? $li.children('ul').first() : $li.children('div').find('> ul, ul.elementskit-dropdown').first();
    const mega = $li.find('.elementskit-megamenu-panel, .elementskit-megamenu-holder').first();
    return {
      label: norm($a.clone().children('.elementskit-submenu-indicator, i, svg').remove().end().text()) || null,
      href: $a.attr('href') || null,
      target: $a.attr('target') || null,
      children: $sub.length ? parseList($sub) : [],
      megaMenuLinks: mega.length ? mega.find('a[href]').map((_, a) => ({ label: norm($(a).text()) || $(a).find('img').attr('alt') || null, href: $(a).attr('href') })).get() : [],
    };
  }).get();
  const navs = [];
  $('#masthead nav, #masthead .elementskit-menu-container, #masthead ul.menu').each((i, nav) => {
    const $ul = $(nav).is('ul') ? $(nav) : $(nav).find('ul').first();
    if (!$ul.length) return;
    navs.push({ index: i, id: $(nav).attr('id') || null, class: $(nav).attr('class') || null, items: parseList($ul) });
  });
  return navs;
}

/** Footer links grouped by the nearest heading before them, in document order. */
export function extractFooter($) {
  const $f = $('#colophon').first();
  const groups = [];
  let cur = { heading: null, links: [], text: [] };
  $f.find('h1, h2, h3, h4, h5, h6, .elementor-heading-title, a[href], p, li').each((_, el) => {
    const $e = $(el);
    if (/^h[1-6]$/.test(el.tagName) || $e.hasClass('elementor-heading-title')) {
      const t = norm($e.text());
      if (t && !$e.find('a').length) {
        if (cur.heading || cur.links.length) groups.push(cur);
        cur = { heading: t, links: [], text: [] };
        return;
      }
    }
    if (el.tagName === 'a') cur.links.push({ label: norm($e.text()) || $e.attr('aria-label') || $e.find('img').attr('alt') || null, href: $e.attr('href') });
    else if (el.tagName === 'p') { const t = norm($e.text()); if (t) cur.text.push(t); }
  });
  groups.push(cur);
  return { groups, text: norm($f.text()), html: $.html($f) };
}

export function extractLogo($) {
  const $img = $('#masthead .site-logo-img img, #masthead .custom-logo, #masthead .elementor-widget-site-logo img, #masthead .elementor-widget-image img, #masthead img').first();
  const $fimg = $('#colophon img').first();
  const info = ($i) => $i.length ? {
    src: imgSrc($i), srcset: $i.attr('srcset') || null, alt: $i.attr('alt') ?? null,
    width: $i.attr('width') || null, height: $i.attr('height') || null, link: $i.closest('a').attr('href') || null,
  } : null;
  return { header: info($img), footer: info($fimg) };
}
