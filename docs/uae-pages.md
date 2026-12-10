# UAE pages (Phase 5)

74 original pages under `/uae/`: company setup, free zones, mainland emirates, structures, visas, PRO and corporate changes, banking, tax, accounting, compliance and the free zone software offer. All are published as kind "UAE service" and can be edited in /swbadmin like any page.

## How they are built

- Page text lives in `backend/database/seeders/data/uae/*.json`, one file per group (setup, free-zones, structures, visas, pro, banking, tax, compliance). Shared wording, such as the hero note, form consent and contact rows, is in `_defaults.json`.
- `App\Support\Uae\UaePageBuilder` turns each spec into blocks in a fixed order: hero, overview, what we cover, extra blocks, steps, document checklist, comparison table, FAQ, related services and the enquiry form. Sections a spec leaves out are skipped, and the light and muted backgrounds alternate automatically.
- `php artisan cms:uae-pages` creates any missing page and never overwrites one:
  - `--refresh` rebuilds only pages nobody has edited since the command wrote them (checked by checksum).
  - `--only=/uae/vat/registration/` limits the run to the given paths.
  - `--dry-run` writes nothing.

## Legal and price rules

- Every hero carries this note: "Silver WebBuzz is an advisory and referral service. Registrations, licences and visas are processed by licensed UAE partners and the relevant authority." The site-wide footer disclaimer is unchanged.
- The pages make no claim to be a licensed consultant, authorised free zone partner or government body. Free zone names are listed for information.
- No prices are invented. The packages page describes what each package covers and quotes in writing.
- The cost calculator lists the cost items for the chosen route, office and number of visas:
  - An amount appears only when an editor enters one on the calculator block (Cost items → amount).
  - Any amount is shown with its "as published on" date. That date is the block's own date, or the site-wide date in Settings.
  - Price cards and the calculator show no date when they hold no prices.
- Tax and visa figures were checked on 10 December 2026 and are stated with that date where they appear:
  - VAT: 5%, registration mandatory from AED 375,000 and voluntary from AED 187,500, returns due 28 days after the period.
  - Corporate tax: 0% up to AED 375,000 and 9% above it; Small Business Relief (AED 3m) extended to periods ending by 31 December 2029.
  - E-invoicing phases: 1 January 2027, 1 July 2027 and 1 October 2027.
  - Golden visa: AED 2m property route.
  - UBO updates: due within 15 days.

  Review these figures whenever the rules change.

## Anchors used by menus

- `/uae/company-setup/#recommendation`: the form.
- `#office`: office options.
- `/uae/bank-account/#digital` and `#personal`.
- `/uae/free-zone-software/#demo`: the demo form.
- `/uae/cost-calculator/#calculator`.
