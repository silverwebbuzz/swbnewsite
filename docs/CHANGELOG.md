# Changelog

## 2027-01-01: Ten old blog posts rewritten

- The ten old posts with the most Google impressions have new titles, search texts, body text and common questions: online shopping sites, AI integration, Shopify experts, ecommerce business ideas, automotive software, AI in digital marketing, SaaS ecommerce, Shopify cost, Shopify setup, ecommerce maintenance. Addresses, publish dates, categories and main pictures stay the same.
- The text is in `backend/database/seeders/data/blog/updates`. After deploying, run `php artisan cms:blog-updates` (`--dry-run` shows what would change). It skips any post edited in the admin, and the old version stays in the post's revisions.
- Shopify's prices in the cost and setup posts are dated 1 January 2027 and need a fresh check when the posts are updated.
- Tests no longer call the running site when they save content.

## 2027-01-01: UAE blog posts and "Blog" in the menus

- Five UAE posts added as drafts, each with a main photo, two photos in the text and common questions: free zone or mainland, company setup cost, business bank account, corporate tax for small companies, starting an ecommerce business. Two new blog categories: UAE Business Setup (`/uae-business-setup/`) and UAE Tax and Banking (`/uae-tax-and-banking/`).
- The text is in `backend/database/seeders/data/blog`. `php artisan cms:blog-posts` adds missing posts as drafts and never changes existing ones; `--publish` also publishes those still in draft. The posts link to each other, so publish them together.
- Fees and rules were checked on official pages. The free zone prices in the cost post are dated 1 January 2027 and need a fresh check when the post is updated.
- Header: "Blog" added under Company, and "Insights and articles" under Resources is now "Blog". Footer: "Insights" is now "Blog". A migration makes this change on the live site.

## 2027-01-01: Fixes from the first go-live attempt

- Unknown URLs answered 500 instead of 404 behind Apache with HTTPS. The site process now starts with the host name `localhost` (still only on 127.0.0.1).
- The every-minute scheduled publishing task failed from its second run on, because it kept a date object in the cache. It now keeps a timestamp, so posts with a future publish time appear on time.

## 2027-01-01: Server setup no longer reports installed PHP extensions as missing

- `server-setup.sh` and `apache-config.sh` piped a list into `grep -q` with `pipefail` on, which failed at random. They now read the list once and then search it.
- Image sizes are now made with GD instead of imagick. Webuzo's PHP 8.5 cannot load imagick: its own font library clashes with the system's. Images over 50 megapixels are kept but not resized.
- `server-setup.sh` installs PM2 next to the site's Node 24 and repairs a start-up service that pointed to root's private copy.
- The database creation migration makes the cache table first. It failed on an empty database with `CACHE_STORE=database`, the live server's setting.
- `server-setup.sh` creates the media folder before setting ownership. It was left owned by root, so photos could not be copied in.

## 2027-01-01: Only what the live site needs in git

- Removed from git, kept on the build machine: the old-site crawler, two sample-content scripts, two one-time server reports and eight planning files. `docs/content-plan.csv` stays, because the list of removed URLs is built from it.
- The launch guide no longer shows the server's address or its firewall state.

## 2027-01-01: Fuller pages and less empty space

- Layout: photos now sit beside the heading and text together and change sides down the page. Section gaps are smaller (96px at most, was 136px), and two sections of the same colour in a row no longer double the gap. Five-step processes fit one row on wide screens.
- Content: 50 UAE pages and 69 IT pages have fuller sections and new ones (checklists, comparison tables, interview questions, what to launch first). The team, life, about and applications pages each have a new section. All 18 blog and case study categories have an intro.
- The new text is practical guidance. It adds no new fees, tax rates or legal limits.
- The contact page no longer says "call us first".
- The team, life, about, applications and contact pages and the category intros are stored only in the database, so use a database file made after this change.

## 2027-01-01: One database file for the launch

- The 33 migration files are merged into one: `0001_01_01_000000_create_database.php`. The structure was compared with the previous database (columns, indexes, foreign keys) and is the same.
- The live database comes from one file made by `scripts/ops/backup.sh --docker` (structure and content). It holds admin accounts and any leads, so it stays out of this public repository.
- No `cms:uae-pages` or `cms:it-pages` command is needed after loading that file. The "after deploying" notes in the entries below no longer apply.
- Backups made before 1 January 2027 do not work with the merged migration. Use a newer one.
- After the launch, each database change gets its own new migration, so live data is kept.

## 2026-12-31: UAE ecommerce launch package

- New page /uae/ecommerce-launch-package/: licence, TDRA approval, .ae domain, bank account, store, payments and VAT as one project, with three starting points. No price is shown: visitors ask for a quote.
- Its form (`ecommerce-launch`, added by a migration) asks what they sell, where they are now, where customers are and which platform. The answers are saved on the lead.
- A migration adds the page to the header and footer menus and keeps other menu edits.
- The ecommerce licence page now says a website needs a .ae domain for TDRA approval, and the payment gateway page covers Shopify Payments in the UAE. The setup packages and e-commerce packages pages link to the new page.
- Sources read on 31 December 2026: u.ae (ecommerce), TDRA (certificate for e-activity) and Shopify (changelog and UAE requirements). The VAT thresholds come from search extracts of the Federal Tax Authority's pages, which did not open.
- After deploying without this database, run `cms:uae-pages`, then `cms:uae-pages --refresh` with `--only=` for /uae/ecommerce-licence/, /uae/packages/ and /uae/payment-gateway/, and `cms:it-pages --only=/e-commerce-packages/`.

## 2026-12-31: Email is the only contact

- Owner decision: no phone numbers or WhatsApp links on the site. info@silverwebbuzz.com is the only contact shown.
- Removed from the header menu, footer, contact sections, "WhatsApp us" buttons (now "Email us"), llms.txt, structured data and the portfolio PDF. The phone and WhatsApp fields are gone from Settings.
- The round button on every page now opens an email. "Request a call" stays: visitors leave their own number and the time is confirmed by email.
- The careers pages use info@ instead of hr@silverwebbuzz.com.
- A migration cleans stored settings, forms and pages, including pages edited in the admin. Forms still ask for the visitor's phone.

## 2026-12-31: Contact buttons, call requests and employee insurance

- Every page has a round WhatsApp button at the bottom right, and a "Request a call" button from tablet size up (on phones the link is in the menu). The WhatsApp link comes from Settings; clearing it hides the button.
- New page /uae/request-a-call/: visitors choose a day, a time of day in their own time zone, and a phone or WhatsApp call. Requests go to CRM → Leads and the team email (form `call-request`, added by a migration). No calendar is connected: the team confirms the exact time.
- New page /uae/employee-insurance/: health insurance, ILOE job-loss insurance, and the MOHRE bank guarantee or worker protection policy.
  - Read directly on 31 December 2026: u.ae (ILOE; bank guarantee and policy) and the Dubai Health Authority's ISAHD site.
  - The u.ae and MOHRE health insurance pages did not open, so the AED 320 package and the January 2025 rule come from search extracts of those official pages.
  - Left out because sources conflict or are old: the permit cutoff date, co-payments, hospital network size, Abu Dhabi family limits and health insurance fine amounts.
- A migration adds both pages to the header and footer menus and leaves other menu edits alone.
- Contact form sections have an optional "Message after sending".
- Corrected: the packages page no longer offers economic substance guidance (filings ended for financial years ending after 31 December 2022), and the IFZA and employment visa pages no longer suggest health insurance depends on the emirate.
- After deploying, run `cms:uae-pages`, then `cms:uae-pages --refresh` with `--only=` for /uae/payroll-wps/, /uae/packages/, /uae/free-zones/ifza/ and /uae/visas/employment/.

## 2026-12-31: Golden visa eligibility check

- /uae/visas/golden/ now has a three-step check: choose a route, answer two to four questions, see how the answers compare with the published rules, with the reasons and the documents for that route.
- The result is "You may qualify", "This needs a closer look" or "Probably not yet on this route". It never promises approval.
- The route, result and answers are saved on the lead and included in the team email (form `golden-visa-check`, added by a migration).
- New "Eligibility check" section in the page editor: routes, questions, reasons and documents are all editable.
- Sources read on 31 December 2026: u.ae and GDRFA Dubai. They do not say whether AED 30,000 is basic salary, and do not cover off-plan property, so those answers lead to "needs a closer look".
- The document list is now grouped by route, and three questions were added to the FAQ.
- After deploying, run `cms:uae-pages --only=/uae/visas/golden/ --refresh` once on the server.

## 2026-12-31: Step-by-step cost calculator

- /uae/cost-calculator/ now asks one thing at a time: activity, reason and owners, route and office, visas. The last step shows the cost items without asking for contact details, with a short form beside them.
- The answers are saved on the lead (CRM → Leads → Other answers) and included in the team email.
- A migration adds the "Setup calculator" form (`setup-estimate`). Activities, reasons, routes and cost items are edited on the calculator block.
- After deploying, run `cms:uae-pages --only=/uae/cost-calculator/ --refresh` once on the server to load the new questions.

## 2026-12-31: Responsive check of every page

- New `scripts/qa/responsive.mjs` loads every sitemap page at seven widths (320 to 1440px) and reports sideways scrolling, cut-off content, small text and tap targets, and form fields that make iOS zoom.
- Fixed: header overflow at 320px, wide tables, forms and long words stretching the page, the "Most chosen" badge covering plan names, and double spacing under section headings on phones and tablets.
- Form fields use 16px text. Long button labels wrap on phones. The mobile menu closes when a rotated tablet switches to the desktop menu.

## 2026-12-11: Content depth rollout

The approved pilot approach is now rolling out to all UAE pages, in batches. Every page is checked for: one h1, no accessibility (axe) violations, no broken links, and an unchanged save in the admin keeping the page identical.

- Batch 1, setup (10 pages):
  - Guides deepened: free zone, mainland, offshore, how to start, trade licence, ecommerce licence and business activities.
  - Packages and the cost calculator gained explanatory sections, and the FAQ page grew from 11 to 22 questions.
  - Sources checked on 11 December 2026: u.ae (mainland, free zone and e-commerce pages), the Dubai Media Office and DET on the Free Zone Mainland Operating Permit, and RAK ICC's and JAFZA's own rules.
  - Left as hedged wording, without unconfirmed figures: eTrader eligibility (it varies by nationality and over time) and instant licence details.
- Batch 2, free zones (9 pages):
  - The free zones hub gained sections on zone groups, a shortlist by business type and the tax point that every zone follows the same rules.
  - DMCC, Meydan, RAKEZ, SPC, Shams, Ajman, DAFZA/JAFZA and DIFC/ADGM became full guides: an at-a-glance table, a fit check, licences and activities, office and visas, cost items, tax, steps, documents and FAQs. The generic "what to consider" cards were removed.
  - Sources checked on 11 December 2026: each zone's own website, and official searches for DAFZA and ADGM.
  - Left out on purpose, because the sources conflict or are unconfirmed: third-party prices, DMCC timelines, Meydan's activity count, Shams' visa cap, and the DAFZA and ADGM minimum capital.
- Batch 3, structures (12 pages):
  - Six emirate mainland guides: Dubai, Abu Dhabi, Sharjah, Ajman, Ras Al Khaimah, and Fujairah with Umm Al Quwain. Each covers the licensing authority and its portal, licence types, ownership, fit, steps, documents, costs and tax.
  - The local service agent, holding company, SPV, foundation, branch office and freelance permit pages became full guides.
  - Sources checked on 11 December 2026: u.ae, Ministry of Economy, ADDED, SEDD, Ajman DED, RAK DED, the Fujairah and Umm Al Quwain government sites, DIFC, ADGM and RAK ICC, FTA guides (participation exemption, family foundations) and ICP (green visa).
  - Where official sources conflict, the pages hedge: whether a mainland branch needs an agent (the Ministry's pages disagree) and which structures still need a local service agent. Economic substance status was not confirmed, so it is not mentioned.
- Batch 4, tax (10 pages):
  - The tax and accounting hub gained an obligations table, a bookkeeping section, a section on working with tax agents and auditors, common mistakes and FAQs.
  - Full guides: corporate tax registration, return filing, free zone tax status, tax residency certificate, transfer pricing, VAT returns, VAT refunds, VAT deregistration and e-invoicing.
  - New verified points:
    - corporate tax registration deadlines (FTA Decision 3 of 2024) and the AED 10,000 late penalty;
    - the audit rule (Ministerial Decision 84 of 2025);
    - the free zone de minimis test (Ministerial Decision 229 of 2025);
    - the transfer pricing file thresholds;
    - the 2026 VAT changes (VATP046: reverse charge, five-year refund limit, supply chain checks);
    - the e-invoicing dates as amended by Ministerial Decision 66 of 2026.
  - Penalty amounts revised on 14 April 2026 are not stated. Only the fixed AED 10,000 late corporate tax registration penalty is shown.
- Batch 5, visas (8 pages):
  - The visas hub gained a route comparison table, who issues what, and grace periods and overstays.
  - Full guides: investor, employment, family, golden, freelance and remote work, renewal and cancellation, and Emirates ID with the medical test.
  - Sources checked on 11 December 2026: u.ae, ICP, GDRFA Dubai, MOHRE, MOHAP and DHA.
  - Verified points:
    - family sponsorship at AED 4,000, or AED 3,000 plus housing;
    - golden visa thresholds;
    - the green visa for freelancers and skilled workers;
    - the remote work visa at USD 3,500 a month;
    - ICP grace periods of 30 to 180 days;
    - the AED 50 daily overstay fine;
    - Emiratisation targets.
  - Hedged where official sources conflict: golden visa terms (five or ten years by category and authority), the green visa investor term, and the income needed to sponsor parents.
- Batch 6, PRO services (10 pages):
  - Full guides: the PRO hub, document attestation, legal translation, MoA amendment, share transfer, trademark registration, licence renewal, licence amendment, licence cancellation and liquidation.
  - Sources checked on 11 December 2026: MOFA attestation, Ministry of Justice legal translators, the Commercial Companies Law (notarised Arabic MoA and Commercial Register entry), Dubai Courts smart notary, Ministry of Economy trademarks (30-day opposition, ten-year term) and u.ae closure guides (Dubai 45-day creditor notice).
  - Not stated, because unconfirmed: apostille acceptance and standard late-renewal fine amounts.
- Batch 7, banking, accounting and compliance (12 pages):
  - Full guides: bank account, payment gateway, free zone software, bookkeeping, payroll and WPS, CFO services, audit support, accounting software, UBO register, AML compliance, customs registration and the compliance calendar (now with a sample year).
  - Sources checked on 11 December 2026: Central Bank due diligence rules, MOHRE (WPS due date and 85% compliance under Resolution 340 of 2026; gratuity), FTA record-keeping (seven years corporate tax, five years VAT), Cabinet Resolution 109 of 2023 (25% beneficial owner test), Ministry of Economy goAML guidance, the FIU AED 55,000 dealer cash report, and Dubai Customs.
  - The UBO change deadline was previously stated as 15 days. It could not be confirmed against the current resolution, so pages now say to update promptly within the registrar's deadline.
- All 74 UAE pages are now full guides. The 71 IT service pages are next.

## 2026-12-12: Privacy policy and data retention

- New /privacy-policy/ page (draft for the owner's review), written to match what the site actually does:
  - enquiry data is stored with a hashed IP;
  - there are no analytics or tracking cookies, fonts are self-hosted and the 404 log stores no IPs;
  - data is shared with licensed partners only when the client asks to proceed;
  - it covers India's DPDP Act 2023, the UAE PDPL (Federal Decree-Law 45 of 2021) and the EU and UK GDPR, with a grievance contact.
- The form consent line now reads "See our privacy policy". The words become a link automatically, so the CMS text stays plain. The placeholder is gone from the home page and all 74 UAE pages, which were rebuilt.
- The footer legal menu links to the privacy policy.
- Retention, enforced as the policy promises:
  - a daily `model:prune` deletes spam enquiries after 30 days and enquiries that did not become clients 24 months after their last update; clients are kept;
  - a daily `activitylog:clean` removes activity log entries older than 365 days.
  - Tested.

## 2026-12-13: Repository clean-up and one-command deploy

- Untracked from git, still on the build machine and in git history:
  - `scripts/output/`, the old-site crawl (106 MB), read once by the finished import and not needed to run or deploy;
  - AI and editor tooling: `backend/.claude/`, `CLAUDE.md`, `AGENTS.md` and `boost.json`.
- `.gitignore` now covers `scripts/output/`, `.vscode/`, `.idea/`, `.claude/`, `.ai/`, `CLAUDE.md`, `AGENTS.md`, `boost.json` and `.mcp.json`.
- `scripts/ops/deploy.sh` now pulls first:
  - it runs `git pull --ff-only` and stops if the server has local edits, then runs the freshly pulled copy of itself, builds and switches releases;
  - `--no-pull` deploys the checkout as it is, for rollbacks and rehearsals.
- The runbook is updated, including how the server clones the public repository.
- The code is pushed to github.com/silverwebbuzz/swbnewsite.

## 2026-12-14: Fast local preview mode

- Local dev was slow (10–86 s a page) because `next dev` compiles each page and renders every request without the cache. A dev server that had run for 17 hours had slowed down further.
- A production rehearsal on the same Mac served all 356 sitemap pages in 18 ms median and 130 ms at most, every one a cache hit. The deploy took 138 s.
- New `scripts/dev/frontend-mode.sh preview|dev` switches the local frontend between the production build (cached, 20–50 ms a page, admin edits still show at once) and the dev server (hot reload for code work). See docs/cms.md.

## 2026-12-14: Live server without Docker (Webuzo)

The owner chose to run the live site directly on the existing Webuzo server (AlmaLinux 9.9, Apache 2.4, MariaDB 10.9), with no Docker. Two read-only reports of the server (`scripts/ops/server-check.sh`, `server-check-2.sh`) found:
- the current WordPress site and the client folders in the domain's document root;
- PHP 8.5 and Node 24 already installed;
- ports 3000 and 3001 in use by other apps.

The setup was designed around these:
- **Routing:** Apache rules in Webuzo's custom file for the domain (`deploy/apache/site.conf.tpl`, installed by `scripts/ops/apache-config.sh`).
  - Laravel paths go to an internal listener on 127.0.0.1:8081 running PHP 8.5; everything else goes to Next.js on 127.0.0.1:3100.
  - The client folders and the domain's PHP 8.3 stay as they are.
  - Go-live and rollback are each one command.
  - A test subdomain can be routed first.
- **Processes:** the site user's own PM2 runs the site, queue worker and scheduler (`deploy/pm2.config.cjs`).
- **Cache, sessions and queue:** the database (the server's Redis is not running).
- **Scripts:** new `scripts/ops/server-setup.sh` (one-time), `pm2.sh` and `artisan.sh`. `deploy.sh`, `backup.sh` and `restore.sh` were rewritten for the server; the last two keep a `--docker` mode for the build machine. A deploy checks that the new release answers, and puts the previous one back if not.
- **Visitor IP:** Laravel gets exactly one address, taken from CF-Connecting-IP only for requests from Cloudflare's ranges. Forged forwarding headers are dropped.
- **Tested on the build machine:**
  - Apache 2.4 in front of the real Laravel and Next.js: routing, client folders, 410s, the apex redirect, security headers, media and the IP handling.
  - The latest content backup imported into MariaDB 10.9, with the same API output as on MySQL.
- **Fix:** the `not_found_hits` migration failed on a fresh MariaDB 10.9 (two required timestamps without a default). Both columns now default to the current time. All 64 tests pass on MariaDB and SQLite.
- **Git:**
  - Production Docker files removed.
  - The local Docker setup (`docker-compose.yml`, `docker/`, `scripts/dev/`) is no longer tracked; it stays on the build machine.
  - The 410 list is now also generated for Apache (`deploy/apache/gone.txt`).
- **CI:** the nginx check is replaced by an Apache config check, plus a test run on MariaDB 10.9.
- **docs/launch.md** rewritten for the Webuzo server.

## 2026-12-12: Launch preparation

- Production rehearsal repeated after the content rollout:
  - restored from the latest development backup and deployed with `scripts/ops/deploy.sh` (374 pages prerendered in 47 seconds);
  - crawled over HTTPS: 356 pages, 349 link targets and 1,815 media files, no problems;
  - headers, robots, sitemaps, 410s, the admin login, the privacy page, the PDF and the form (no console errors) checked.
- The development site check also passed.
- New `cms:create-admin {email} --role=` command creates admin accounts on the live server, with a one-time password and two-factor at first sign-in. The old seeder route read `env()`, which returns nothing once production config is cached, so it would silently do nothing. Tested.
- `docs/launch.md` gains a launch status and owner checklist (server, Cloudflare, SMTP, backup storage, admin emails, search engine access, privacy review), steps to create real admin accounts and remove the development login, and a note that the scheduler must run the retention tasks.

## 2026-12-12: Portfolio PDF

- `frontend/public/portfolio/Silver-Webbuzz-Portfolio.pdf` added: the owner's 12-page company portfolio from the old site. It was read before adding and has no scripts. The /portfolio/ page link now works.
- The PDF confirms platforms, so the portfolio labels are corrected: Leel, Zest & Bark, Monarch Studios and Ventive Hospitality are WordPress, and Peteora is Shopify. The nine IT pages showing them were rebuilt.
- For the owner: the PDF still lists fake-id.de ("Novelty ID cards"), which was dropped from the case studies.

## 2026-12-12: Duplicate Q&A removed

- Two "-2" Q&A pages are archived and answer 410:
  - `/qanda/error-invalid-literal-for-int-with-base-10-2/` was an exact copy of the original.
  - `/qanda/unindent-does-not-match-any-outer-indentation-level-2/` had an R-language error article under a Python title.
- The originals stay. No links pointed to the copies.
- Recorded in `docs/content-plan.csv` as remove-410, and `gone.map` regenerated (110 URLs).
- This overrides the "keep all Q&A" rule for these two pages only. To restore them, change the decision back and republish.

## 2026-12-12: IT pages rollout

- New `cms:it-pages` command rebuilds the imported IT pages from specs (`data/it/*.json`) in the structured Shopify layout:
  - hero, overview, services, guide sections, process, technology, portfolio, hiring models, testimonials, FAQ, related services and call to action;
  - it skips any page a person has edited, and keeps the previous content as a revision.
- Shared owner facts are stated once in `_defaults.json`: $20/h, $2,800 a month dedicated, $11,000 a month team, 7-day risk-free trial, 500+ projects, 4.8★ rating, client quotes and portfolio items. Portfolio items whose platform is not confirmed are described by sector only.
- Technology tiles can now set their count label ("6 technologies" rather than "6 services"). The field is in the admin form too.
- Batch 1, hire pages (10):
  - Laravel, PHP, Symfony, Vue.js, Angular, Shopify, WooCommerce, WordPress, Magento and dedicated developers, rewritten in plain English with new SEO descriptions.
  - The old PHP page offered a 15-day trial while every other page said 7 days, so 7 days is used throughout.
- Batch 2, app pages (15):
  - Booking, cab, car marketplace, dating, ecommerce, education, event, fitness, home services, job portal, news, doctor and pharmacy, real estate and restaurant apps, plus enterprise applications.
  - Slogan headings ("Best way to Find cab") replaced with descriptive H1s, and the old user-facing FAQs replaced with buyer FAQs.
  - Each page keeps its own starting price and week-by-week timeline from the old site, and the monthly support tiers (40 h $800, 80 h $1,500, 160 h $2,500). The crossed-out "before" prices are not shown.
  - The package lists only what the old pages stated: Figma designs and Android and iOS apps.
- Batch 3, package pages (6):
  - Website, e-commerce, mobile app, custom development, SEO, and website + SEO packages, with every plan's features taken from the old pages and shown in USD and INR, plus GST.
  - Old-site conflicts resolved by using the headline prices:
    - Website Startup: $449, not the detail card's $600.
    - Mobile mid-size: $6,000, not the detail card's $1,999.
    - Custom development: the 40, 80 and 160-hour table ($800, $1,500, $2,500), not the separate $499, $779 and $999 cards.
  - SEO package prices show no billing period, because the old pages did not say whether they are monthly.
- Hero links to "#hire" and "#pricing" now reach their sections. The hire and app pages were rebuilt for this.
- Batch 4, web, CMS and ecommerce services (12):
  - Website development, web design, WordPress, ecommerce, Magento, BigCommerce, PrestaShop, Sitecore, PHP, Laravel, CodeIgniter and UI/UX.
  - Each page now covers services, use cases, platform and technology choices, cost or timeline factors, process, guarantees and FAQs.
  - Cost ranges are only those the old pages stated, for example WordPress $500 to $5,000 basic and Magento freelancers $20 to $150 an hour.
  - Strong existing SEO titles and descriptions are kept, for example BigCommerce with 5,118 impressions in three months.
- Batch 5, JavaScript and mobile services (12):
  - React, Angular, JavaScript, Node.js, Express.js, full stack, mobile apps, Android, iOS, Flutter, React Native and Ionic.
  - New sections include native versus cross-platform, framework and stack tables, AngularJS end-of-support migration, App Store and Google Play release, and honest "when this is not the best fit" advice.
- Batch 6, AI and emerging tech (8):
  - Generative AI, AI development, AI chatbots, machine learning, blockchain, metaverse, fintech and sports apps.
  - Sections cover accuracy and privacy, readiness, keeping models accurate after launch, smart contract security and fintech compliance (technical controls only, not legal advice).
  - Cost ranges are only those the old pages stated: chatbots $2,000 to $5,000 basic and $10,000 to $50,000+ advanced, AI apps $10,000 to $500,000+, machine learning $10,000 to $150,000+.
  - The old "100% refund policy*" is not repeated, because its conditions were never stated.
- Batch 7, marketing services and the services hub (7):
  - SEO, digital marketing, PPC, social media, app store optimisation and answer engine optimisation.
  - The /services/ hub now has category cards, a full list of every service, hire and package page, the three ways to work with us, and FAQs.
- All 70 imported IT pages are now rebuilt in the structured layout. 61 tests pass.
- Owner confirmed (12 December 2026):
  - a 7-day trial on every hire page;
  - Website Startup $449;
  - Mobile mid-size $6,000;
  - custom development uses the 40, 80 and 160-hour table;
  - SEO packages are monthly. The SEO page now shows "/ month" and a billing FAQ.
  - Shopify page: no starting price. The placeholder on the fixed-scope card is replaced with "quoted after a short discovery call", in the seed file and the live page.
  - /design-system/ (an internal sample page) is unpublished and out of the sitemaps. `pages.json` can now set a page's `status`, and the seeder respects it.

## 2026-12-11: Content depth pilot (3 UAE pages)

- Company setup hub, VAT registration and IFZA were rewritten as full guides of roughly 1,600 to 2,000 words each, up from 250 to 1,000. They now cover ownership rules, licence types, the official steps, cost items, compliance after setup, common mistakes, special cases, worked examples, documents and fuller FAQs.
- Topic coverage was benchmarked against Virtuzone and Avyanco; all wording is original. Facts were checked on 11 December 2026 against the FTA website and EmaraTax manual, u.ae and IFZA's own site.
  - The VAT late-registration penalty is not stated as a number: penalties were revised from 14 April 2026 and the new amount could not be confirmed from an official page.
  - No prices are given.
- The UAE page builder supports `sections` (see docs/uae-pages.md).
- Fixed: form headings lowercased acronyms ("Talk to us about vAT registration", "iFZA"). 21 pages were refreshed.
- Checks: axe found 0 violations on the three pages, desktop and mobile layouts were checked, and 57 tests pass. Comparison tables on the two new pages had a misaligned header column; fixed.

## 2026-12-10: Phase 6 (launch readiness)

- Production setup (docs/launch.md): Docker images for the CMS, nginx and the site; `docker-compose.prod.yml`; templates `.env.production.example` and `backend/.env.production.example`.
  - nginx sits behind Cloudflare: origin certificate, real visitor IPs, apex → www and http → https redirects, a branded 503 page, and login and form rate limits.
  - Security headers on every response: a Content-Security-Policy, HSTS and others. The admin gets its own policy.
- Deploys (`scripts/ops/deploy.sh`): images, then migrations, then the backend, then the site is built into a new release folder while the old one keeps serving. The switch takes a second or two. The last 3 releases are kept for rollback. Build workers are capped (`NEXT_BUILD_CPUS`, default 2) so prerendering never overloads the CMS.
- Backups (`scripts/ops/backup.sh`, `restore.sh`): daily database dump plus media, kept 14 days, with an optional off-server copy (rclone). A restore was rehearsed from the dev data.
- Sitemaps: `/sitemap.xml` is now an index of seven sitemaps (pages, UAE, services, blog, case studies, Q&A, categories) with image entries. Cached and cleared on publish.
- Search engines:
  - IndexNow tells Bing, Yandex and others about each published or changed URL a minute after saving (set `INDEXNOW_KEY`).
  - Scheduled posts now refresh the site when their time comes.
- robots.txt: closed (`Disallow: /`) until `ROBOTS_ALLOW_INDEXING=true` at launch. AI training and AI search bot lists and extra disallowed paths are editable in Settings.
- Share previews: a default 1200×630 share image, Open Graph site name and type, and Twitter cards. Structured data adds WebSite and Service.
- Wrong-case or messy URLs (for example `/UAE/Company-Setup/`) redirect (301) to the real page. Other unknown URLs answer 404 and are recorded in the new **Site → 404 log** screen (hits, last referrer; trimmed after 90 days) so editors can add redirects.
- Site search at `/search/` (not indexed); the 404 page now offers search and a link to UAE business setup.
- Quality tooling: `scripts/qa/site-check.mjs` crawls the sitemap. It checks status codes, one h1, unique titles and descriptions, canonical tags, share images, structured data, internal links and images.
- GitHub: CI workflow (code style, tests, type check, lint, dependency audits, nginx config test) and Dependabot.
- Fixes found by the launch crawl:
  - The header and footer "Insights and articles" links pointed to `/blog/` (410); they now go to `/blogs/`.
  - Page 2 of three kept archives (Shopify, WordPress, fashion case studies) answered 410 because the old-site removal list held their old URLs. The 410 generator now spares pagination of any kept archive.
  - A missing file (`/anything.pdf`, `/favicon.ico`) answered "200 + error page". It now gets a real 404 and appears in the 404 log.
  - The portfolio PDF link had been lowercased with a slash added on import. The importer now keeps file links as they are, and the link now points to the old URL `/portfolio/Silver-Webbuzz-Portfolio.pdf`. The PDF itself still needs adding at `frontend/public/portfolio/` (the old server kept dropping the download).
  - Meta descriptions added to the Q&A and case-study archives.
  - Admin avatars are drawn locally. Filament's default sent admin names to ui-avatars.com, and the admin CSP blocked it.
- Production rehearsal on this machine: built, migrated, restored from a dev backup and deployed over HTTPS. All 357 sitemap pages and 2,702 media files return 200. Headers, CSP (no console errors on the site), robots, sitemaps, redirects, 404 log, search, the enquiry form and the admin login with 2FA all work. The site prerenders 376 pages in about a minute.
- Checks: 56 tests pass; composer and npm audits report no known vulnerabilities.

## 2026-12-10: Phase 5 (UAE services)

- 74 original UAE pages are published:
  - company setup hub, free zone, mainland and offshore;
  - nine free zone guides and a comparison;
  - six mainland emirates;
  - holding company, SPV, foundation, branch and freelance permit;
  - seven visa pages;
  - PRO, attestation, translation, MoA, share transfer, trademarks, and licence renewal, amendment and cancellation, plus liquidation;
  - bank account and payment gateways;
  - corporate tax, VAT and e-invoicing;
  - bookkeeping, payroll and WPS, CFO, audit support, accounting software, UBO, AML and customs;
  - compliance calendar, FAQ, a how-to guide, packages, the cost calculator and free zone software.

  Every menu link under /uae/ now works.
- Wording: each hero carries the advisory and referral note. Each page ends with the enquiry form. Free zone names are listed for information only. Tax, VAT, e-invoicing and visa figures were checked on 10 December 2026 and show that date.
- Pages are generated by `php artisan cms:uae-pages` from `backend/database/seeders/data/uae/*.json` (docs/uae-pages.md). Like the importer, it never overwrites edits.
- Cost calculator: a working tool replaces the placeholder. Visitors choose the route, office and number of visas and see the cost items that apply. Amounts appear only where an editor enters a fee, always with its "as published on" date; every other item reads "In your quote". The admin can edit routes, offices and cost items.
- Price dates: price cards and the calculator show the "as published on" date only when they show a price.
- Wording on four migrated service pages: "… agency/company in UAE" became "… for businesses in UAE" (Android, iOS, full stack and ecommerce development).
- Checks:
  - 50 tests pass.
  - axe: 0 violations on 9 representative UAE pages (desktop and mobile).
  - Lighthouse (mobile, production build): company setup, VAT registration and the /blogs/ baseline each 95/100/100/100; cost calculator 91/100/100/100.
  - The production build prerenders 368 pages.

## 2026-12-10: Phase 4 follow-up (owner answers)

- All 80 migrated pages (services, packages, hire, company and legal pages) are published.
- Migrated page bodies now read as one centred column. Decorative icons are removed, client logos sit in one row, images have a height cap, and heading levels are sequential (axe: 0 violations).
- Author profiles: new Content → Authors screen. Posts and Q&A show "By Bhavik Koradiya" with a photo, an "About the author" box (role, short bio, LinkedIn) and Person structured data.
- Footer: social media icon buttons (LinkedIn, Facebook, Instagram, X; YouTube and GitHub supported), picked from the links in Settings.
- 410 list: 14 empty archives added. Fixed two generator bugs that wrongly answered 410 for kept pages: `/contact-us/` and `/blog/ai-in-ecommerce/` (a removed variant of the same URL without the slash), and `/restaurant-management-applications/` (nginx matched a removed upper-case variant case-insensitively).
- `--refresh` now ignores JSON key order and publishing, and it keeps each record's status.
- Email: production SMTP settings documented in `backend/.env.example`; `php artisan cms:mail-test` sends a test email.
- `docs/media-alt-review.csv`: images whose alt text came from a file name. The 52 featured images and the author photo are fixed; 408 are listed for review.

## 2026-12-10: Phase 4 (content import)

- `php artisan cms:import-legacy` imports the kept content from the old-site crawl (docs/content-import.md). It never overwrites, `--refresh` skips anything edited in the admin, `--dry-run` writes nothing, and every record keeps its origin in `legacy`.
- Imported and published: 100 blog posts, 32 Q&A and 48 case studies. Case studies are now indexable and carry facts (industry, team, duration, country …), technologies, categories and tags. Blog and Q&A FAQ sections became FAQ blocks with FAQPage data.
- Imported as drafts, as the starting point for the planned rewrite: 80 pages (60 services and packages, 10 hire pages, 8 pages, 2 legal). They stay offline until published in /swbadmin.
- Taxonomies: 9 blog categories, 5 case-study categories and 4 case-study tags, each with a generated archive page. Categories and tags now have a scope (blog or case studies).
- Media: 1,095 files imported under `/media/yyyy/mm/` (459 MB). Every raster image has resized WebP copies (480, 768, 1200 and 1600 px), and admin uploads get them too. The front end builds `srcset` from them with no image server at runtime.
- New front end: article template (blog and Q&A) with author, dates, reading time, related items and BlogPosting/TechArticle data; case-study template with facts and technologies; listing pages `/blogs/`, `/case-study/` and `/qanda/` with pagination at `/page/2/`; category and tag archives. New admin block "Automatic list".
- Links to the old domain are now relative. Links to removed (410) pages are unwrapped.
- Performance: PHP-FPM runs a fixed pool of 16 workers, and opcache can hold all 15,000 PHP files. `llms.txt` uses one API call. The production build prerenders 214 pages in about 25 seconds.
- Checks: 45 tests; axe shows 0 violations on the new templates; Lighthouse (mobile): blog post 99/100/96/100, case study 99/100/96/100, blog listing 99/100/96/100, Q&A 97/100/96/100.

## 2026-12-10: Phase 3 (Laravel CMS, Filament admin, built-in CRM)

- Content models: pages (with kind), blog posts, categories, tags, case studies, Q&A, testimonials, media, menus, settings, forms, leads, lead notes, revisions. One shared URL namespace (no two records can use the same path).
- Admin at /swbadmin: page builder with all 18 blocks, preview links, history with restore, scheduling, SEO fields with length counters, media library with alt-text file names, menus, settings (incl. "Prices as published on" date), users and roles (Super admin, Editor, Author).
- CRM: leads from every site form, pipeline status, owner, notes, email/WhatsApp reply, CSV export, dashboard stats, new-lead badge and email alerts.
- API v1 for the Next.js server; per-page cache tags; Laravel refreshes changed pages within seconds through a queued call.
- Next.js now reads content, settings and menus from the CMS (lib/sample removed; Phase 2 content moved to backend/database/seeders/data). Added sitemap.xml, llms.txt and /preview.
- Forms: server validation per form, self-hosted proof-of-work spam check, honeypot, rate limits, hashed IPs.
- nginx: 410 Gone for 99 removed URLs and /wp-* paths, /media served with 1-year caching, revalidation hook blocked publicly, Livewire 4 asset path fixed.
- Queue worker and scheduler now start with the stack.
- 35 automated tests (API, forms, spam check, admin screens, roles, save round-trip, revisions, uploads).

## 2026-12-10: Phase 2 revision 4 (A to Z home, full header and footer)

- Header: six mega menus (Company setup, Visas & PRO, Tax & accounting, IT services, Resources, Company) with up to 5 columns, link descriptions and a bottom prompt strip with a call to action. The desktop menu shows from 1280px; the hamburger menu is used below that.
- Footer: five link columns (Company setup; Visas, PRO and banking; Tax and accounting; IT services; Company), contacts row, disclaimer unchanged.
- Home: 8 practice-area cards, "45+ free zones" directory by emirate (new `directory` block), six-step process, A to Z grid (38 services in 4 groups), 12 sectors, 10 FAQs.
- Free zone directory carries a note that we are not an authorised partner of any free zone.
- Planned Phase 5 URLs listed in docs/uae-sitemap.md.

## Phase 1: Crawl and audit (2026-12-09)
- Monorepo skeleton: `/frontend`, `/backend`, `/scripts`, `/docs`.
- `scripts/crawler`: WordPress REST dump, Playwright crawler (cheerio fallback), media downloader, audit generator.
- Crawled the live site; output in `scripts/output/`.
- `docs/seo-audit.md`, `docs/page-inventory.csv`, `docs/url-map.csv`, `docs/content-model.md`.

### Notes for later phases (from owner, 2026-12-09)
- Laravel + Filament: latest stable versions, pinned at the start of Phase 3.
- Database: MySQL 8.4 LTS (confirmed).
- Local dev: Docker only, local domain `silverwebbuzz.test` (confirmed).
- Admin panel at `/swbadmin` on the same domain as the site.
- Keep the current logo unchanged.

## Phase 2: Design system (2026-12-09)
- Reference crawl finished: avyanco.com and virtuzone.com (structure only), notes in `docs/reference-sites.md`. Topic gap for UAE setup content: `docs/reference-topic-gap.md`.
- Design tokens extracted from /portfolio/ (`scripts/crawler/design-tokens.mjs`) into Tailwind 4 theme tokens (`frontend/app/globals.css`).
- Next.js 16.5 front end: UI primitives, 17 blocks plus `BlockRenderer`, sticky header with accessible mega menus and mobile drawer, footer with the UAE referral disclaimer, breadcrumbs, Organization, BreadcrumbList and FAQPage JSON-LD.
- Sample pages: home, `/services/shopify-development-company/` (live-site text) and a noindex `/design-system/` block gallery.
- Real 404 status for unknown URLs via `proxy.ts`; trailing-slash URLs as on the old site; `robots.txt` with the agreed AI-bot policy.
- Docker: `frontend` service (Node 24, Next dev server) behind nginx at silverwebbuzz.test:8090.
- QA: axe-core shows 0 WCAG 2.1 AA violations. Lighthouse home 93/100/96/100 (mobile), Shopify page 99/100/96/100. `scripts/qa/axe.mjs`; `docs/design-system.md`.

### Phase 2 revision (2026-12-10, owner feedback)
- Home page reworked as a mix of all services, with **UAE business setup as the lead offer** and IT services alongside: "What do you need help with?" path card in the hero, combined UAE + IT services grid, 4-step "how UAE setup works", "on your own vs with us" comparison, "setup plus IT" panels (launch online after setup; free zone software), IT services, work, testimonials, mixed FAQ, contact.
- Menu reordered: UAE business setup first, then IT services; header button "Free consultation"; footer leads with UAE business setup.
- Legal wording kept throughout: advisory and referral service; registration by licensed partners and the relevant free zone authority.
- Checks: axe 0 violations; Lighthouse home mobile 96–97 / desktop 94+, accessibility 100, SEO 100.
 (started early at owner's request, 2026-12-09)
- Docker stack: PHP 8.5-FPM (gd with WebP/AVIF, imagick, redis), nginx 1.29, MySQL 8.4, Redis 7, Mailpit; queue + scheduler under the `workers` profile. Site on http://silverwebbuzz.test:8090.
- Laravel 13.46 + Filament 5.12 admin at `/swbadmin`, using the current SVG logo (unchanged) and favicon.
- Security: Filament app-based 2FA with recovery codes (required, `ADMIN_REQUIRE_MFA`), password reset, profile page, strong-password policy (12+ chars, mixed case, numbers, symbols; breached-password check in production), built-in login throttling, login and failed-login audit via spatie/laravel-activitylog.
- Roles via spatie/laravel-permission: Super admin, Editor, Author (`RolesAndAdminSeeder`, idempotent). Super admin bypasses permission checks.
- Sanctum API scaffolding; API guests get JSON 401.
- Laravel Boost (dev) guidelines + skills installed; its MCP server is skipped because PHP runs only in Docker.
- Feature tests: `AdminAccessTest` (10 passing).
- Content models (pages, blocks, blog, SEO, redirects, leads) are deliberately not built yet; they wait for approval of `docs/content-model.md`.

- Owner requirements recorded in `docs/requirements.md`: responsive/fast, secure (including email/form abuse), SEO + AI search + sitemaps.

### Owner decisions after Phase 1 (2026-12-09)
- Build the complete new site first, then swap it in for the live site.
- Fresh, clean site: remove pages that aren't needed or have issues; owner prefers no redirects (see open recommendation on 410/minimal 301s).
- Case studies: index them in the new site if the content supports it.
- Web stories: keep if useful, otherwise drop.
- Leads: built-in CRM in Laravel; minimise third-party data handling.
- Contact email: info@silverwebbuzz.com, managed in admin settings.
- `/case-study/fake-id-de/`: skipped (not migrated).
- Reference research: structural crawl of avyanco.com and virtuzone.com (layout/IA only, no text or images reused).

### Content and media scope (owner, 2026-12-09)
- Keep all 100 blog posts and 32 Q&A; remove all 14 landing pages (410). Final plan: 300 kept URLs, 86 removed (`docs/content-plan.csv`).
- Media pruned to the 1,706 files used by kept content (489 MB). 1,728 unused files and the 2.4 GB uploads backup deleted on owner request. Search Console export kept in `scripts/input/gsc/`.
- New media URL scheme `/media/{yyyy}/{mm}/{slug}-{hash}.{ext}` with AVIF/WebP variants; the old `/wp-content/*` and other WP paths return 410 after launch (old server wiped).
