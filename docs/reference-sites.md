# Reference sites: layout and structure research

Sources: avyanco.com (348 URLs) and virtuzone.com (~1,200 URLs), crawled 2026-12-09 with `scripts/crawler/reference.mjs` (robots.txt respected, 1 request/second).

**Use rule:** these sites are references for **layout patterns, information architecture and conversion flow only**. Their text, images, icons, logos and code are not stored and must not be reused. We store section structure, heading outlines, CTA labels, form-field sets and schema types. Free-zone facts must come from the **official free-zone authority websites**, written in our own words.

Raw data: `scripts/output/reference/<site>/pages/*.json` (per-page structure), `posts-inventory.json` (blog titles/headings), `shots/` (screenshots, local only, git-ignored).

## 1. Information architecture

| | Avyanco | Virtuzone |
|---|---|---|
| Positioning | Corporate advisory firm (setup + tax + audit + compliance + PRO + wealth) | Business-setup company + corporate services |
| Free-zone URLs | Deep hierarchy: `/business-setup/uae/{emirate}/free-zone/{zone}/` + a `/cost/` child page per zone | Flat: `/free-zone-locations/{zone}/` |
| Hubs | Business setup, Tax & compliance, Accounting & audit, PRO & banking, Visa & residency, Corporate structuring | Business setup (free zone / mainland / offshore), Corporate services |
| Tools | Cost calculator page; per-zone cost pages; "fact sheet" downloads | Cost calculator; free zones & pricing list (22 zones) |
| Content | Glossary-style explainers ("What is an FZE?"), comparisons ("IFZA vs DMCC vs Meydan"), deadlines (CT registration) | Large blog (973 posts), press releases, partner pages |
| Navigation | Mega menu grouped by country → emirate → free zone; ~60 links | Mega menu: Business setup / Corporate services / About; "Talk to an expert" in menu |
| Footer | Very large SEO footer (~70 links grouped by topic) + licence number "Verify" link | Grouped links + legal + social |

**Takeaway for us:** a hub-and-spoke structure works. One hub page links to a page per free zone, per-zone pages link to cost information, and comparison and explainer articles link back to the hub. A flat per-zone URL (Virtuzone style) is simpler to maintain; the cost content can be a section on the zone page instead of a separate URL.

## 2. Page templates and section flow

### Home (consultancy pattern)
Hero (H1 + 2 CTAs: "start" + "talk to an expert") → positioning statement → trust (testimonials / press logos) → practice/service cards (6) → "how it works" steps (6) → markets/coverage grid with filter tabs → sector experience → leadership team → why us (6 points) → video → insights (blog cards) → testimonials → FAQ (5) → enquiry form.

### Free-zone detail page
Hero (zone name + "calculate cost" + "book consultation") → "Why this zone" + inline lead form → "Who it is best for" (4 cards) → licence & structure options → what's included in the setup package (6 items) → **comparison table vs other zones** (~13 rows) → 3-step launch plan → FAQ → help/contact strip.

### Cost page (per zone)
Hero ("{Zone} cost" + "written quote" + "fact sheet") → trust strip → **itemised cost table** (≈11 line items) with lead form → "government fees vs our fee shown separately" + form.

### Free zones & pricing list
Hero → list of ~22 zones as cards (starting price + "view details") with form → "what changes the price" (5 factors) → FAQ → contact.

### Cost calculator
Hero → step 1 "what type of business?" (≈11 activity tiles) → trust → "transparent, itemised cost" explanation → why us → team → testimonials → FAQ → enquiry form.

## 3. Lead capture patterns
- Forms appear on almost every page (Avyanco: 235 form sections across 198 pages).
- Common field sets:
  - Short: name, email, phone (country code picker, UAE +971 default).
  - Full: name, company, email, phone, service select, free-text requirement.
  - Virtuzone adds first/last name, nationality and reCAPTCHA.
- CTA wording that recurs: "Book a (free) consultation", "Talk to an expert", "Request a callback", "Get a written quote", "Calculate cost", "Send enquiry", "Download the fact sheet".
- Floating WhatsApp / call buttons on every page.
- Lead magnets: downloadable fact sheets, cost calculator result ("Send me my quote").

**For us** (per the brief): "Get a free zone recommendation" form with activity, number of visas, budget, timeline and WhatsApp number, plus name/email. Phone field with an India (+91) default and a country picker. A WhatsApp button that opens a chat only (no third-party widget script). All leads go to the built-in CRM.

## 4. SEO patterns observed
| | Avyanco | Virtuzone |
|---|---|---|
| Schema | Organization, WebSite, BreadcrumbList on all; **FAQPage on 89%**; Service on 71%; VideoObject, HowTo, Person (authors) | Organization, ProfessionalService, BreadcrumbList on all; FAQPage on ~11% |
| Title length (median) | 72 chars, often with the year ("… Cost 2026") | 44 chars |
| Meta description | Present on all pages (median 191 chars) | Missing on 72 of 243 pages |
| Content depth (median words) | ~1,800 | ~440 |
| AI crawlers | robots.txt explicitly allows GPTBot, ClaudeBot, PerplexityBot and others | Default |

**For us:** FAQPage + Service + BreadcrumbList on every service and zone page, author bylines with Person schema (E-E-A-T), year-stamped titles on cost pages, and "as published on {date}" on every price. Titles stay ≤ 60 characters (our audit rule) to avoid truncation.

## 5. Free zones covered (names only; facts to come from official sources)
| Emirate | Free zones |
|---|---|
| Dubai | IFZA, Meydan, DMCC, DAFZA, JAFZA, DIFC, Dubai South, Dubai Silicon Oasis (DSO), DUQE, DWTC, Dubai CommerCity, Dubai Design District (d3), Dubai Media City, Dubai Internet City, Dubai Knowledge Park, Dubai Studio City, Dubai Outsource City, Dubai Science Park, Dubai Healthcare City, Dubai International Academic City, DUCAMZ, Expo City Dubai |
| Abu Dhabi | ADGM, KEZAD, Masdar City, twofour54, ICAD, ADAFZ |
| Sharjah | SPC, Shams, SAIF Zone, Hamriyah, SRTIP, Sharjah Healthcare City |
| Ajman | Ajman Free Zone (AFZ), Ajman NuVentures |
| Ras Al Khaimah | RAKEZ, RAK DAO, RAK Maritime City |
| Fujairah | Fujairah Free Zone, Fujairah Creative City |
| Umm Al Quwain | UAQ Free Trade Zone |

**Answer to "are zone facts the same everywhere?":** names, authorities, licence types, activities, visa rules and office options are public facts and identical across consultancies. Prices, packages, offers and timelines differ per consultancy and change often. We publish our own wording, sourced from each authority's site, with a source link and an "as published on {date}" stamp, and never claim partner or licensed status (see the legal wording rules in the brief).

Suggested launch scope: the 10–12 zones Indian founders ask about most (IFZA, Meydan, DMCC, SPC, Shams, RAKEZ, AFZ, DSO, Dubai South, DAFZA, JAFZA, ADGM). Final list in Phase 5.

## 6. What we take into our block library
| Pattern | Our block |
|---|---|
| Hero with 2 CTAs + trust line | `Hero` |
| Press/partner logos | `LogoStrip` |
| Practice/zone cards | `ServiceGrid` |
| Numbered launch plan | `Steps` |
| Coverage/years/projects numbers | `Stats` |
| Zone vs zone table | `ComparisonTable` |
| Itemised cost / package cards | `PricingCards` (+ "as published on" date) |
| Testimonials | `Testimonials` |
| FAQ + FAQPage schema | `FAQ` |
| Enquiry / recommendation form | `ContactForm` (built-in CRM) |
| Cost estimator | `Calculator` (placeholder in Phase 2, real in Phase 5) |
| Inline form inside a content section | `ImageText` / `RichText` with a form slot |

## 7. Blog topic gap
See `docs/reference-topic-gap.md` (generated once the Virtuzone post inventory finishes).
