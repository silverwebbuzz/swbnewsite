# UAE pages (Phase 5)

77 original pages under `/uae/`: company setup, free zones, mainland emirates, structures, visas, PRO and corporate changes, banking, tax, accounting, compliance and the free zone software offer. All are published as kind "UAE service" and can be edited in /swbadmin like any page.

## How they are built

- Page text lives in `backend/database/seeders/data/uae/*.json`, one file per group (setup, free-zones, structures, visas, pro, banking, tax, compliance). Shared wording, such as the hero note, form consent and contact rows, is in `_defaults.json`.
- `App\Support\Uae\UaePageBuilder` turns each spec into blocks in a fixed order: hero, overview, what we cover, extra blocks, steps, document checklist, comparison table, FAQ, related services and the enquiry form. Sections a spec leaves out are skipped, and the light and muted backgrounds alternate automatically.
- Long guides add `sections`: titled text blocks made of paragraphs, bullet lists (a JSON array), and ready-made `<h3>`, `<ol>` or `<table>` HTML. Each section sits after the overview, unless it sets `"at": "middle"` (after the cards and extra blocks) or `"at": "end"` (after the comparison table).
- Write HTML the way the admin editor stores it, so an unchanged save in the admin keeps the page identical (and `--refresh` keeps working): a table's header row goes inside `<tbody>` as `<th>` cells (no `<thead>`), and apostrophes are encoded by the builder automatically. In comparison tables, use `true` / `false` for yes and no; they show as tick and cross icons.
- Writing rule for guide content: the reference sites show which topics a page should cover. The wording, order and examples are our own. Facts come from official sources (FTA, u.ae, the free zone's own site) and carry the date they were checked. Figures we could not confirm are left out or described without a number.
- Photos: specs name photos by key from `backend/database/seeders/data/photos.json`.
  - `"photos": {"hero": …, "form": …}` on the spec; `"photo"` on the intro, a section or the checklist; `"photos"` (one key per card, in order) on the points; `"photo:key"` strings inside an extra block's data.
  - `php artisan cms:photos` imports any listed photo that is not yet in the media library from Wikimedia Commons. It accepts only CC0 and public-domain files and keeps the licence and source link as the caption. Add `--only=key` to limit it.
  - Alt text describes what the photo shows. Where no photo of a place exists (for example Ajman), a general UAE scene is used and its alt text does not name the place.
  - A key whose photo is not imported yet is simply left out of the page.
- `php artisan cms:uae-pages` creates any missing page and never overwrites one:
  - `--refresh` rebuilds only pages nobody has edited since the command wrote them (checked by checksum).
  - `--only=/uae/vat/registration/` limits the run to the given paths.
  - `--dry-run` writes nothing.

## Legal and price rules

- Every hero carries this note: "Silver WebBuzz is an advisory and referral service. Registrations, licences and visas are processed by licensed UAE partners and the relevant authority." The site-wide footer disclaimer is unchanged.
- The pages make no claim to be a licensed consultant, authorised free zone partner or government body. Free zone names are listed for information.
- No prices are invented. The packages page describes what each package covers and quotes in writing.
- The cost calculator asks for the activity, reason, owners, route, office and visas step by step, then lists the cost items that apply. The answers are sent with its form (`setup-estimate`; keep the field keys, the steps fill them in):
  - An amount appears only when an editor enters one on the calculator block (Cost items → amount).
  - Any amount is shown with its "as published on" date. That date is the block's own date, or the site-wide date in Settings.
  - Price cards and the calculator show no date when they hold no prices.
- Tax and visa figures were checked on 10 December 2026 and are stated with that date where they appear:
  - VAT: 5%, registration mandatory from AED 375,000 and voluntary from AED 187,500, returns due 28 days after the period.
  - Corporate tax: 0% up to AED 375,000 and 9% above it; Small Business Relief (AED 3m) extended to periods ending by 31 December 2029.
  - E-invoicing phases: 1 January 2027, 1 July 2027 and 1 October 2027.
  - Golden visa (checked again on 31 December 2026): AED 2m property or investment, AED 30,000 monthly salary, student grades, and terms of five or ten years. These figures are also in the eligibility check on the page: update the questions there too.
  - UBO updates: due within 15 days.
  - Employee insurance (31 December 2026): MOHRE basic health package AED 320 a year, ILOE premiums AED 5 or 10 a month with an AED 400 fine, bank guarantee AED 3,000 per worker, or a 30-month policy at AED 137.50, 180 or 250.
  - Ecommerce launch (31 December 2026): TDRA certificate free, two working days, .ae domain needed for websites; Shopify Payments in the UAE on Advanced (August 2026) and before that Plus.

  Review these figures whenever the rules change.

## Anchors used by menus

- `/uae/company-setup/#recommendation`: the form.
- `#office`: office options.
- `/uae/bank-account/#digital` and `#personal`.
- `/uae/free-zone-software/#demo`: the demo form.
- `/uae/cost-calculator/#calculator`.
