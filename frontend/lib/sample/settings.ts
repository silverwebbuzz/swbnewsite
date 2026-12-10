import type { MenuItem, SiteSettings } from '@/lib/types';

/**
 * Site settings and menus. Phase 3 moves these into the CMS (Settings and Menus in /swbadmin);
 * until then this file holds the real values taken from the live site.
 */
export const site: SiteSettings = {
  name: 'Silver WebBuzz',
  legalName: 'Silver Webbuzz Pvt Ltd',
  url: 'https://www.silverwebbuzz.com',
  logo: { src: '/brand/swb-logo.svg', width: 4891, height: 1441, alt: 'Silver WebBuzz' },
  email: 'info@silverwebbuzz.com',
  phones: [
    { label: 'India', value: '+91 82 0045 5497', href: 'tel:+918200455497' },
    { label: 'USA', value: '+1 415 792 1109', href: 'tel:+14157921109' },
  ],
  whatsapp: 'https://wa.me/918200455497',
  address: 'Ahmedabad, Gujarat, India',
  social: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/silverwebbuzz/' },
    { label: 'Facebook', href: 'https://www.facebook.com/silverwebbuzzpvtltd/' },
    { label: 'Instagram', href: 'https://www.instagram.com/silverwebbuzz/' },
    { label: 'X (Twitter)', href: 'https://twitter.com/silverwebbuzz' },
  ],
  // Wording fixed by the brief (Phase 5 legal rules). Editable in the admin from Phase 3.
  disclaimer:
    'Silver WebBuzz is an advisory and referral service based in India. UAE company registration is carried out by licensed partners and the relevant free zone authority. We are not a government entity.',
  primaryCta: { label: 'Free consultation', href: '/contact-us/' },
};

/**
 * Main menu. IT links point to URLs kept in docs/content-plan.csv; /uae/... links are the planned
 * Phase 5 pages (see docs/uae-sitemap.md). Every menu is editable in /swbadmin from Phase 3.
 */
export const mainMenu: MenuItem[] = [
  {
    label: 'Company setup',
    href: '/uae/company-setup/',
    groups: [
      {
        title: 'Start here',
        links: [
          { label: 'Business setup in the UAE', href: '/uae/company-setup/' },
          { label: 'Setup cost calculator', href: '/uae/cost-calculator/' },
          { label: 'Setup packages', href: '/uae/packages/' },
          { label: 'How to start a business in the UAE', href: '/uae/how-to-start-a-business/' },
          { label: 'Trade licence guide', href: '/uae/trade-licence/' },
          { label: 'Ecommerce licence', href: '/uae/ecommerce-licence/' },
          { label: 'Business activities', href: '/uae/business-activities/' },
          { label: 'Free zone recommendation', href: '/uae/company-setup/#recommendation' },
        ],
      },
      {
        title: 'Free zone',
        links: [
          { label: 'Free zone company setup', href: '/uae/free-zone/' },
          { label: 'Compare UAE free zones', href: '/uae/free-zones/' },
          { label: 'DMCC', href: '/uae/free-zones/dmcc/' },
          { label: 'IFZA', href: '/uae/free-zones/ifza/' },
          { label: 'Meydan Free Zone', href: '/uae/free-zones/meydan/' },
          { label: 'RAKEZ', href: '/uae/free-zones/rakez/' },
          { label: 'SPC Free Zone', href: '/uae/free-zones/spc/' },
          { label: 'Shams', href: '/uae/free-zones/shams/' },
          { label: 'Ajman Free Zone', href: '/uae/free-zones/ajman/' },
          { label: 'DAFZA and JAFZA', href: '/uae/free-zones/dafza-jafza/' },
          { label: 'DIFC and ADGM', href: '/uae/free-zones/difc-adgm/' },
        ],
      },
      {
        title: 'Mainland',
        links: [
          { label: 'Mainland company setup', href: '/uae/mainland/' },
          { label: 'Dubai mainland', href: '/uae/mainland/dubai/' },
          { label: 'Abu Dhabi mainland', href: '/uae/mainland/abu-dhabi/' },
          { label: 'Sharjah mainland', href: '/uae/mainland/sharjah/' },
          { label: 'Ajman mainland', href: '/uae/mainland/ajman/' },
          { label: 'Ras Al Khaimah mainland', href: '/uae/mainland/ras-al-khaimah/' },
          { label: 'Fujairah and Umm Al Quwain', href: '/uae/mainland/fujairah-umm-al-quwain/' },
          { label: 'Local service agent', href: '/uae/local-service-agent/' },
        ],
      },
      {
        title: 'Offshore and structures',
        links: [
          { label: 'UAE offshore company', href: '/uae/offshore/' },
          { label: 'Holding company', href: '/uae/holding-company/' },
          { label: 'SPV setup', href: '/uae/spv/' },
          { label: 'Foundation and family structures', href: '/uae/foundation/' },
          { label: 'Branch of a foreign company', href: '/uae/branch-office/' },
          { label: 'Freelance permit', href: '/uae/freelance-permit/' },
        ],
      },
    ],
    footer: { text: 'Not sure which route fits your business? Tell us your activity and we suggest a shortlist.', cta: { label: 'Get a recommendation', href: '/uae/company-setup/#recommendation' } },
  },
  {
    label: 'Visas & PRO',
    href: '/uae/visas/',
    groups: [
      {
        title: 'Visas and residency',
        links: [
          { label: 'Investor and partner visa', href: '/uae/visas/investor/', description: 'Residence for owners and partners' },
          { label: 'Employment visa', href: '/uae/visas/employment/', description: 'Visas and work permits for staff' },
          { label: 'Family visa', href: '/uae/visas/family/', description: 'Spouse, children and parents' },
          { label: 'Golden visa', href: '/uae/visas/golden/', description: 'Long-term residence options' },
          { label: 'Freelance and remote work visa', href: '/uae/visas/freelance/', description: 'Work for yourself from the UAE' },
          { label: 'Visa renewal and cancellation', href: '/uae/visas/renewal/', description: 'Renew on time, cancel correctly' },
          { label: 'Emirates ID and medical', href: '/uae/visas/emirates-id/', description: 'What to expect on arrival' },
        ],
      },
      {
        title: 'PRO and documents',
        links: [
          { label: 'PRO services', href: '/uae/pro-services/', description: 'Government paperwork handled' },
          { label: 'Document attestation', href: '/uae/document-attestation/', description: 'Degrees, certificates, POAs' },
          { label: 'Legal translation', href: '/uae/legal-translation/', description: 'Arabic translation for filings' },
          { label: 'MoA amendments', href: '/uae/moa-amendment/', description: 'Activity, capital, name changes' },
          { label: 'Share transfer', href: '/uae/share-transfer/', description: 'Ownership changes and buy-outs' },
          { label: 'Trademark registration', href: '/uae/trademark-registration/', description: 'Protect your brand in the UAE' },
        ],
      },
      {
        title: 'Licence lifecycle',
        links: [
          { label: 'Licence renewal', href: '/uae/licence-renewal/', description: 'Yearly renewal without lapses' },
          { label: 'Licence amendment', href: '/uae/licence-amendment/', description: 'Add or change activities' },
          { label: 'Licence cancellation', href: '/uae/licence-cancellation/', description: 'Close a licence properly' },
          { label: 'Company liquidation', href: '/uae/company-liquidation/', description: 'Wind up and deregister' },
        ],
      },
      {
        title: 'Banking',
        links: [
          { label: 'Business bank account', href: '/uae/bank-account/', description: 'Local and international banks' },
          { label: 'Digital business banking', href: '/uae/bank-account/#digital', description: 'App-first accounts for startups' },
          { label: 'Personal bank account', href: '/uae/bank-account/#personal', description: 'For new UAE residents' },
          { label: 'Payment gateways', href: '/uae/payment-gateway/', description: 'Take card payments online' },
        ],
      },
    ],
    footer: { text: 'Need help with a visa, a document or a bank account?', cta: { label: 'Talk to an advisor', href: '/contact-us/' } },
  },
  {
    label: 'Tax & accounting',
    href: '/uae/tax-accounting/',
    groups: [
      {
        title: 'Corporate tax',
        links: [
          { label: 'Corporate tax registration', href: '/uae/corporate-tax/registration/', description: 'Get your tax number on time' },
          { label: 'Corporate tax return filing', href: '/uae/corporate-tax/return-filing/', description: 'Annual return, prepared and filed' },
          { label: 'Free zone tax status', href: '/uae/corporate-tax/free-zone/', description: 'Qualifying free zone guidance' },
          { label: 'Tax residency certificate', href: '/uae/tax-residency-certificate/', description: 'Prove UAE residence abroad' },
          { label: 'Transfer pricing', href: '/uae/transfer-pricing/', description: 'Related-party documentation' },
        ],
      },
      {
        title: 'VAT',
        links: [
          { label: 'VAT registration', href: '/uae/vat/registration/', description: 'When and how to register' },
          { label: 'VAT return filing', href: '/uae/vat/return-filing/', description: 'Quarterly or monthly returns' },
          { label: 'VAT refunds', href: '/uae/vat/refunds/', description: 'Claim back what you are owed' },
          { label: 'VAT deregistration', href: '/uae/vat/deregistration/', description: 'Close your VAT number' },
          { label: 'E-invoicing readiness', href: '/uae/e-invoicing/', description: 'Prepare systems for e-invoicing' },
        ],
      },
      {
        title: 'Accounting',
        links: [
          { label: 'Bookkeeping', href: '/uae/accounting/', description: 'Monthly books and reports' },
          { label: 'Payroll and WPS', href: '/uae/payroll-wps/', description: 'Salaries paid the compliant way' },
          { label: 'CFO advisory', href: '/uae/cfo-services/', description: 'Budgets, cash flow, investors' },
          { label: 'Audit support', href: '/uae/audit-support/', description: 'Ready for your licensed auditor' },
          { label: 'Accounting software setup', href: '/uae/accounting-software/', description: 'Zoho, QuickBooks, Xero' },
        ],
      },
      {
        title: 'Compliance',
        links: [
          { label: 'UBO filing', href: '/uae/ubo-filing/', description: 'Beneficial owner register' },
          { label: 'AML compliance', href: '/uae/aml-compliance/', description: 'Policies, screening, goAML' },
          { label: 'Customs registration', href: '/uae/customs-registration/', description: 'Importer and exporter code' },
          { label: 'Compliance calendar', href: '/uae/compliance-calendar/', description: 'Every deadline in one place' },
        ],
      },
    ],
    footer: { text: 'Tax and accounting work is carried out with licensed UAE tax agents and auditors.', cta: { label: 'Ask about tax', href: '/contact-us/' } },
  },
  {
    label: 'IT services',
    href: '/services/',
    groups: [
      {
        title: 'Ecommerce',
        links: [
          { label: 'Shopify development', href: '/services/shopify-development-company/' },
          { label: 'Ecommerce development', href: '/services/ecommerce-development-services/' },
          { label: 'Magento development', href: '/services/magento-development/' },
          { label: 'BigCommerce development', href: '/services/big-commerce/' },
          { label: 'PrestaShop development', href: '/services/prestashop-development/' },
        ],
      },
      {
        title: 'Web development',
        links: [
          { label: 'Website development', href: '/services/website-development/' },
          { label: 'WordPress development', href: '/services/wordpress-development-company/' },
          { label: 'Laravel development', href: '/services/laravel-development/' },
          { label: 'PHP development', href: '/services/php-development/' },
          { label: 'React.js development', href: '/services/react-js-development/' },
          { label: 'UI/UX design', href: '/services/ui-ux-development/' },
        ],
      },
      {
        title: 'Mobile and AI',
        links: [
          { label: 'Mobile app development', href: '/services/mobile-app-development/' },
          { label: 'Flutter development', href: '/services/flutter-development/' },
          { label: 'React Native development', href: '/services/react-native-development/' },
          { label: 'AI development', href: '/services/artificial-intelligence-development-company/' },
          { label: 'AI chatbot development', href: '/services/ai-chatbot-development-services/' },
          { label: 'Fintech app development', href: '/services/fintech-app-development-company/' },
        ],
      },
      {
        title: 'Digital marketing',
        links: [
          { label: 'SEO services', href: '/services/seo-company-in-india/' },
          { label: 'Answer engine optimisation', href: '/services/answer-engine-optimization-service/' },
          { label: 'PPC management', href: '/services/ppc-management-service/' },
          { label: 'Social media optimisation', href: '/services/social-media-optimization-service/' },
          { label: 'App store optimisation', href: '/services/aso-service/' },
        ],
      },
      {
        title: 'Software and hiring',
        links: [
          { label: 'Free zone and setup software', href: '/uae/free-zone-software/' },
          { label: 'Custom business software', href: '/services/full-stack-development/' },
          { label: 'Hire dedicated developers', href: '/hire-dedicated-developers/' },
          { label: 'Hire Shopify developers', href: '/hire-shopify-developers/' },
          { label: 'Hire WordPress developers', href: '/hire-wordpress-developers/' },
          { label: 'Hire Laravel developers', href: '/hire-laravel-developers/' },
        ],
      },
    ],
    footer: { text: 'Websites, stores, apps and software, built by platform specialists.', cta: { label: 'View all services', href: '/services/' } },
  },
  {
    label: 'Resources',
    href: '/blog/',
    groups: [
      {
        title: 'Guides and tools',
        links: [
          { label: 'Insights and articles', href: '/blog/' },
          { label: 'UAE setup cost calculator', href: '/uae/cost-calculator/' },
          { label: 'Compare UAE free zones', href: '/uae/free-zones/' },
          { label: 'UAE compliance calendar', href: '/uae/compliance-calendar/' },
          { label: 'UAE setup FAQ', href: '/uae/faq/' },
        ],
      },
    ],
  },
  {
    label: 'Company',
    href: '/about-us/',
    groups: [
      {
        title: 'Company',
        links: [
          { label: 'About us', href: '/about-us/' },
          { label: 'Our process', href: '/process/' },
          { label: 'Portfolio', href: '/portfolio/' },
          { label: 'Case studies', href: '/case-study/' },
          { label: 'Team', href: '/team/' },
          { label: 'Careers', href: '/career/' },
          { label: 'Contact us', href: '/contact-us/' },
        ],
      },
    ],
  },
];

/** Footer: the full A to Z index, so visitors and crawlers can reach every service in one click. */
export const footerMenu: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Company setup',
    links: [
      { label: 'Business setup in the UAE', href: '/uae/company-setup/' },
      { label: 'Free zone company', href: '/uae/free-zone/' },
      { label: 'Mainland company', href: '/uae/mainland/' },
      { label: 'Offshore company', href: '/uae/offshore/' },
      { label: 'Dubai mainland', href: '/uae/mainland/dubai/' },
      { label: 'Abu Dhabi mainland', href: '/uae/mainland/abu-dhabi/' },
      { label: 'DMCC', href: '/uae/free-zones/dmcc/' },
      { label: 'IFZA', href: '/uae/free-zones/ifza/' },
      { label: 'Meydan Free Zone', href: '/uae/free-zones/meydan/' },
      { label: 'RAKEZ', href: '/uae/free-zones/rakez/' },
      { label: 'Compare free zones', href: '/uae/free-zones/' },
      { label: 'Holding company', href: '/uae/holding-company/' },
      { label: 'Setup cost calculator', href: '/uae/cost-calculator/' },
      { label: 'Setup packages', href: '/uae/packages/' },
    ],
  },
  {
    title: 'Visas, PRO and banking',
    links: [
      { label: 'Investor visa', href: '/uae/visas/investor/' },
      { label: 'Employment visa', href: '/uae/visas/employment/' },
      { label: 'Family visa', href: '/uae/visas/family/' },
      { label: 'Golden visa', href: '/uae/visas/golden/' },
      { label: 'Freelance visa', href: '/uae/visas/freelance/' },
      { label: 'PRO services', href: '/uae/pro-services/' },
      { label: 'Document attestation', href: '/uae/document-attestation/' },
      { label: 'Trademark registration', href: '/uae/trademark-registration/' },
      { label: 'Licence renewal', href: '/uae/licence-renewal/' },
      { label: 'Share transfer', href: '/uae/share-transfer/' },
      { label: 'Company liquidation', href: '/uae/company-liquidation/' },
      { label: 'Business bank account', href: '/uae/bank-account/' },
    ],
  },
  {
    title: 'Tax and accounting',
    links: [
      { label: 'Corporate tax registration', href: '/uae/corporate-tax/registration/' },
      { label: 'Corporate tax filing', href: '/uae/corporate-tax/return-filing/' },
      { label: 'Free zone tax status', href: '/uae/corporate-tax/free-zone/' },
      { label: 'VAT registration', href: '/uae/vat/registration/' },
      { label: 'VAT return filing', href: '/uae/vat/return-filing/' },
      { label: 'E-invoicing readiness', href: '/uae/e-invoicing/' },
      { label: 'Bookkeeping', href: '/uae/accounting/' },
      { label: 'Payroll and WPS', href: '/uae/payroll-wps/' },
      { label: 'CFO advisory', href: '/uae/cfo-services/' },
      { label: 'Audit support', href: '/uae/audit-support/' },
      { label: 'UBO filing', href: '/uae/ubo-filing/' },
      { label: 'AML compliance', href: '/uae/aml-compliance/' },
    ],
  },
  {
    title: 'IT services',
    links: [
      { label: 'Website development', href: '/services/website-development/' },
      { label: 'Shopify development', href: '/services/shopify-development-company/' },
      { label: 'WordPress development', href: '/services/wordpress-development-company/' },
      { label: 'Ecommerce development', href: '/services/ecommerce-development-services/' },
      { label: 'Mobile app development', href: '/services/mobile-app-development/' },
      { label: 'AI development', href: '/services/artificial-intelligence-development-company/' },
      { label: 'AI chatbots', href: '/services/ai-chatbot-development-services/' },
      { label: 'UI/UX design', href: '/services/ui-ux-development/' },
      { label: 'SEO services', href: '/services/seo-company-in-india/' },
      { label: 'PPC management', href: '/services/ppc-management-service/' },
      { label: 'Free zone software', href: '/uae/free-zone-software/' },
      { label: 'Hire developers', href: '/hire-dedicated-developers/' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about-us/' },
      { label: 'Our process', href: '/process/' },
      { label: 'Portfolio', href: '/portfolio/' },
      { label: 'Case studies', href: '/case-study/' },
      { label: 'Insights', href: '/blog/' },
      { label: 'UAE setup FAQ', href: '/uae/faq/' },
      { label: 'Careers', href: '/career/' },
      { label: 'Contact us', href: '/contact-us/' },
    ],
  },
];

export const legalLinks = [
  { label: 'Terms and conditions', href: '/termsandconditions/' },
  { label: 'Refund and cancellation', href: '/refundandcancellation/' },
];
