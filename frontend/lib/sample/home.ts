import type { Page } from '@/lib/types';
import { contactAside, testimonials, work } from './work';

/**
 * Sample home page (revision 4, 2026-12-10: full A to Z: practice areas, 45+ free zones, six-step process,
 * sectors, full service index). Earlier: revision 3: UAE business setup is the lead offer for a worldwide
 * audience, presented as a one-stop solution with visas, software and IT services. Wording follows the Phase 5 legal rules: we are an India-based advisory and
 * referral service; registration is carried out by licensed partners and the relevant authorities.
 * Copy for the IT side comes from the live site; [PLACEHOLDER] marks facts the owner must supply.
 */
const UAE_SETUP = '/uae/company-setup/';
const UAE_VISAS = '/uae/visas/';
const UAE_SOFTWARE = '/uae/free-zone-software/';
const UAE_TAX = '/uae/tax-accounting/';

export const homePage: Page = {
  path: '/',
  title: 'Home',
  seo: {
    title: 'UAE Business Setup, Visas and IT Services | Silver WebBuzz',
    description:
      'Start your UAE business from anywhere in the world: company setup guidance, visas, banking, setup software, websites and apps from one partner. Registrations by licensed UAE partners.',
  },
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      settings: { tone: 'dark', eyebrow: 'Company setup · Visas · PRO · Tax · IT' },
      data: {
        title: 'Launch and grow your UAE business, from anywhere in the world.',
        lead: 'Company setup, visas, PRO, banking, tax and accounting, and the technology to run it, all through one partner. We guide you at every step, and licensed UAE partners carry out the registrations.',
        ctas: [
          { label: 'Start your UAE business', href: `${UAE_SETUP}#recommendation`, variant: 'light' },
          { label: 'Explore all services', href: '#services', variant: 'outline-light' },
        ],
        note: 'Free first consultation. 100% confidential.',
        media: {
          kind: 'paths',
          title: 'What do you need help with?',
          items: [
            { label: 'Set up a UAE company', text: 'Free zone, mainland or offshore', href: UAE_SETUP, icon: 'building', badge: 'Popular' },
            { label: 'UAE visas', text: 'Investor, employment, family and golden visas', href: UAE_VISAS, icon: 'id-card' },
            { label: 'Tax, VAT and accounting', text: 'Registrations, filing and monthly books', href: UAE_TAX, icon: 'receipt' },
            { label: 'Software for free zones', text: 'Automate formation, visas and renewals', href: UAE_SOFTWARE, icon: 'workflow' },
            { label: 'Websites, apps and IT', text: 'Shopify, WordPress, mobile apps and AI', href: '#technology', icon: 'code' },
          ],
        },
        stats: [
          { value: '45+', label: 'UAE free zones compared for you' },
          { value: '7', label: 'Emirates covered for mainland setup' },
          { value: '38+', label: 'Services to start, run and grow a business' },
          { value: '15', label: 'Years of web & IT industry experience' },
        ],
      },
    },
    {
      id: 'areas',
      type: 'serviceGrid',
      settings: { eyebrow: 'What we do', numbered: true, anchor: 'services' },
      data: {
        title: 'One partner for every stage of your UAE business.',
        intro: 'From choosing a free zone to filing your first tax return and selling online. Pick one service or let us handle the whole journey.',
        variant: 'cards',
        columns: 4,
        items: [
          {
            title: 'Company formation',
            icon: 'building',
            href: UAE_SETUP,
            text: 'Free zone, mainland and offshore companies, matched to your activity, visas and budget.',
            links: [
              { label: 'Free zone company', href: '/uae/free-zone/' },
              { label: 'Mainland company', href: '/uae/mainland/' },
              { label: 'Offshore and holding', href: '/uae/offshore/' },
              { label: 'Compare free zones', href: '/uae/free-zones/' },
            ],
          },
          {
            title: 'Visas and residency',
            icon: 'id-card',
            href: UAE_VISAS,
            text: 'Residence visas for you, your partners, your team and your family.',
            links: [
              { label: 'Investor and partner visa', href: '/uae/visas/investor/' },
              { label: 'Employment visa', href: '/uae/visas/employment/' },
              { label: 'Family visa', href: '/uae/visas/family/' },
              { label: 'Golden visa', href: '/uae/visas/golden/' },
            ],
          },
          {
            title: 'PRO and corporate services',
            icon: 'document',
            href: '/uae/pro-services/',
            text: 'The paperwork that keeps a company in good standing, year after year.',
            links: [
              { label: 'PRO services', href: '/uae/pro-services/' },
              { label: 'Document attestation', href: '/uae/document-attestation/' },
              { label: 'MoA amendments', href: '/uae/moa-amendment/' },
              { label: 'Licence renewal', href: '/uae/licence-renewal/' },
            ],
          },
          {
            title: 'Banking and payments',
            icon: 'bank',
            href: '/uae/bank-account/',
            text: 'Guidance and introductions so your company can bank and take payments.',
            links: [
              { label: 'Business bank account', href: '/uae/bank-account/' },
              { label: 'Digital business banking', href: '/uae/bank-account/#digital' },
              { label: 'Personal bank account', href: '/uae/bank-account/#personal' },
              { label: 'Payment gateways', href: '/uae/payment-gateway/' },
            ],
          },
          {
            title: 'Corporate tax and VAT',
            icon: 'receipt',
            href: UAE_TAX,
            text: 'Registrations and returns on time, with licensed UAE tax agents.',
            links: [
              { label: 'Corporate tax registration', href: '/uae/corporate-tax/registration/' },
              { label: 'Corporate tax filing', href: '/uae/corporate-tax/return-filing/' },
              { label: 'VAT registration', href: '/uae/vat/registration/' },
              { label: 'VAT return filing', href: '/uae/vat/return-filing/' },
            ],
          },
          {
            title: 'Accounting and compliance',
            icon: 'chart',
            href: '/uae/accounting/',
            text: 'Clean books, compliant payroll and every filing deadline in one calendar.',
            links: [
              { label: 'Bookkeeping', href: '/uae/accounting/' },
              { label: 'Payroll and WPS', href: '/uae/payroll-wps/' },
              { label: 'Audit support', href: '/uae/audit-support/' },
              { label: 'UBO and AML compliance', href: '/uae/ubo-filing/' },
            ],
          },
          {
            title: 'Websites and ecommerce',
            icon: 'cart',
            href: '/services/website-development/',
            text: 'Company websites and online stores that load fast and sell worldwide.',
            links: [
              { label: 'Website development', href: '/services/website-development/' },
              { label: 'Shopify development', href: '/services/shopify-development-company/' },
              { label: 'WordPress development', href: '/services/wordpress-development-company/' },
              { label: 'SEO and answer engines', href: '/services/seo-company-in-india/' },
            ],
          },
          {
            title: 'Apps, AI and software',
            icon: 'spark',
            href: '/services/',
            text: 'Mobile apps, AI assistants and custom software built around how you work.',
            links: [
              { label: 'Mobile app development', href: '/services/mobile-app-development/' },
              { label: 'AI chatbots', href: '/services/ai-chatbot-development-services/' },
              { label: 'Free zone software', href: UAE_SOFTWARE },
              { label: 'Hire developers', href: '/hire-dedicated-developers/' },
            ],
          },
        ],
        note: 'Silver WebBuzz is an advisory and referral service for UAE setup. Company registrations, licences, visas and tax filings are processed by licensed partners and the relevant authorities.',
      },
    },
    {
      id: 'free-zones',
      type: 'directory',
      settings: { tone: 'dark', eyebrow: 'Free zones and emirates', numbered: true, anchor: 'free-zones' },
      data: {
        title: '45+ free zones. One shortlist made for you.',
        intro: 'Each free zone has its own costs, permitted activities, visa allowance and office rules. We compare them for your business and explain the trade-offs in plain language.',
        stats: [
          { value: '45+', label: 'UAE free zones compared' },
          { value: '7', label: 'Emirates covered for mainland companies' },
          { value: '3', label: 'Routes: free zone, mainland and offshore' },
        ],
        groups: [
          {
            title: 'Dubai',
            items: [
              { label: 'DMCC', href: '/uae/free-zones/dmcc/' },
              { label: 'IFZA', href: '/uae/free-zones/ifza/' },
              { label: 'Meydan Free Zone', href: '/uae/free-zones/meydan/' },
              { label: 'DAFZA' },
              { label: 'JAFZA' },
              { label: 'Dubai South' },
              { label: 'Dubai Silicon Oasis' },
              { label: 'DIFC' },
              { label: 'Dubai Internet City' },
              { label: 'Dubai Media City' },
              { label: 'Dubai Healthcare City' },
              { label: 'Dubai Design District' },
              { label: 'Dubai CommerCity' },
              { label: 'DWTC Free Zone' },
            ],
          },
          {
            title: 'Abu Dhabi',
            items: [{ label: 'ADGM' }, { label: 'KEZAD' }, { label: 'Masdar City Free Zone' }, { label: 'twofour54' }, { label: 'Abu Dhabi Airports Free Zone' }],
          },
          {
            title: 'Sharjah',
            items: [
              { label: 'SPC Free Zone', href: '/uae/free-zones/spc/' },
              { label: 'Shams', href: '/uae/free-zones/shams/' },
              { label: 'SAIF Zone' },
              { label: 'Hamriyah Free Zone' },
              { label: 'SRTIP' },
            ],
          },
          {
            title: 'Ras Al Khaimah',
            items: [{ label: 'RAKEZ', href: '/uae/free-zones/rakez/' }, { label: 'RAK DAO' }, { label: 'RAK Maritime City' }],
          },
          {
            title: 'Ajman',
            items: [{ label: 'Ajman Free Zone', href: '/uae/free-zones/ajman/' }, { label: 'Ajman NuVentures Centre' }, { label: 'Ajman Media City' }],
          },
          {
            title: 'Fujairah and Umm Al Quwain',
            items: [{ label: 'Fujairah Free Zone' }, { label: 'Creative City Fujairah' }, { label: 'UAQ Free Trade Zone' }],
          },
        ],
        note: 'Free zone names are listed for information. Silver WebBuzz is not an authorised partner of any free zone or government entity; registrations are carried out by licensed partners and the relevant authority.',
        ctas: [
          { label: 'Get my free zone shortlist', href: `${UAE_SETUP}#recommendation`, variant: 'light' },
          { label: 'Compare free zones', href: '/uae/free-zones/', variant: 'outline-light' },
        ],
      },
    },
    {
      id: 'how-it-works',
      type: 'steps',
      settings: { tone: 'light', eyebrow: 'Our process', numbered: true, anchor: 'how-it-works' },
      data: {
        title: 'Six steps from first conversation to open for business.',
        intro: 'Clear at every stage. We guide and prepare; licensed UAE partners and the relevant authorities carry out the registration.',
        steps: [
          { title: 'Free consultation', text: 'Tell us about your business, the visas you need, your budget and your timeline. Call, video or WhatsApp, from anywhere in the world.' },
          { title: 'Structure and jurisdiction', text: 'We compare free zone, mainland and offshore routes and shortlist the options that fit your activity, ownership and growth plans.' },
          { title: 'Cost plan and documents', text: 'A written first-year budget, with prices as published on the date we check them, plus a document checklist and help with attestation and translation.' },
          { title: 'Submission by a licensed partner', text: 'A licensed UAE partner files your application with the relevant authority. We track each step and keep you updated.' },
          { title: 'Licence and visas', text: 'Once your licence is issued, we coordinate investor and employee visas, the medical test and Emirates ID.' },
          { title: 'Bank, tax and launch', text: 'Bank account introductions and tax registrations, then your website, business email and online store from our own team.' },
        ],
      },
    },
    {
      id: 'all-services',
      type: 'serviceGrid',
      settings: { tone: 'muted', eyebrow: 'A to Z services', numbered: true, anchor: 'all-services' },
      data: {
        title: 'Every service you need, in one place.',
        intro: 'Choose what you need today and add more as you grow. Each service links to a full guide.',
        variant: 'tiles',
        items: [],
        groups: [
          {
            title: 'Company setup',
            tone: 'brand',
            items: [
              { title: 'Free zone company setup', icon: 'building', href: '/uae/free-zone/', text: 'The right free zone for your activity and budget' },
              { title: 'Mainland company setup', icon: 'office', href: '/uae/mainland/', text: 'Trade directly across the UAE market' },
              { title: 'Offshore company setup', icon: 'globe', href: '/uae/offshore/', text: 'Holding and international structures' },
              { title: 'Holding company and SPV', icon: 'layers', href: '/uae/holding-company/', text: 'Hold assets, shares and IP' },
              { title: 'Licence and activity selection', icon: 'document', href: '/uae/business-activities/', text: 'Pick the activities your licence must cover' },
              { title: 'Ecommerce licence', icon: 'cart', href: '/uae/ecommerce-licence/', text: 'Sell online legally from the UAE' },
              { title: 'Freelance permit', icon: 'briefcase', href: '/uae/freelance-permit/', text: 'Work for yourself under your own licence' },
              { title: 'Setup cost planning', icon: 'calculator', href: '/uae/cost-calculator/', text: 'A clear first-year budget, prices as published' },
            ],
          },
          {
            title: 'Visas, PRO and banking',
            tone: 'brand',
            items: [
              { title: 'Investor and partner visas', icon: 'id-card', href: '/uae/visas/investor/', text: 'Residence visas for owners and partners' },
              { title: 'Employment visas', icon: 'briefcase', href: '/uae/visas/employment/', text: 'Visas and work permits for your team' },
              { title: 'Family visas', icon: 'users', href: '/uae/visas/family/', text: 'Sponsor your spouse, children and parents' },
              { title: 'Golden visa guidance', icon: 'star', href: '/uae/visas/golden/', text: 'Long-term residence options and eligibility' },
              { title: 'PRO services', icon: 'document', href: '/uae/pro-services/', text: 'Government paperwork handled for you' },
              { title: 'Attestation and translation', icon: 'document', href: '/uae/document-attestation/', text: 'Documents ready for UAE authorities' },
              { title: 'Trademark registration', icon: 'shield', href: '/uae/trademark-registration/', text: 'Protect your brand name and logo' },
              { title: 'Licence and visa renewals', icon: 'refresh', href: '/uae/licence-renewal/', text: 'Reminders and support so nothing lapses' },
              { title: 'Corporate bank account', icon: 'bank', href: '/uae/bank-account/', text: 'Guidance and introductions for business banking' },
              { title: 'Office space and flexi-desks', icon: 'office', href: `${UAE_SETUP}#office`, text: 'Workspace options that meet licence rules' },
            ],
          },
          {
            title: 'Tax, accounting and compliance',
            tone: 'brand',
            items: [
              { title: 'Corporate tax registration', icon: 'receipt', href: '/uae/corporate-tax/registration/', text: 'Your tax number, on time' },
              { title: 'Corporate tax filing', icon: 'receipt', href: '/uae/corporate-tax/return-filing/', text: 'Annual return prepared and filed' },
              { title: 'VAT registration and filing', icon: 'receipt', href: '/uae/vat/registration/', text: 'Registration, returns and refunds' },
              { title: 'Bookkeeping', icon: 'chart', href: '/uae/accounting/', text: 'Monthly books and management reports' },
              { title: 'Payroll and WPS', icon: 'wallet', href: '/uae/payroll-wps/', text: 'Salaries paid the compliant way' },
              { title: 'Audit support', icon: 'document', href: '/uae/audit-support/', text: 'Ready for your licensed auditor' },
              { title: 'UBO and AML compliance', icon: 'shield', href: '/uae/ubo-filing/', text: 'Owner registers, policies and screening' },
              { title: 'Compliance calendar', icon: 'refresh', href: '/uae/compliance-calendar/', text: 'Every deadline in one place' },
            ],
          },
          {
            title: 'Technology for your business',
            tone: 'neutral',
            items: [
              { title: 'Website development', icon: 'code', href: '/services/website-development/', text: 'Fast, secure company websites' },
              { title: 'Shopify and ecommerce', icon: 'cart', href: '/services/shopify-development-company/', text: 'Online stores that sell worldwide' },
              { title: 'WordPress development', icon: 'layers', href: '/services/wordpress-development-company/', text: 'Custom themes, plugins and WooCommerce' },
              { title: 'Mobile app development', icon: 'mobile', href: '/services/mobile-app-development/', text: 'iOS, Android and Flutter apps' },
              { title: 'AI chatbots and automation', icon: 'spark', href: '/services/ai-chatbot-development-services/', text: 'Answer customers and automate busywork' },
              { title: 'CRM and business software', icon: 'database', href: '/services/full-stack-development/', text: 'Custom tools built around your process' },
              { title: 'Free zone and setup software', icon: 'workflow', href: UAE_SOFTWARE, text: 'For free zones and setup consultancies' },
              { title: 'UI/UX and website design', icon: 'palette', href: '/services/ui-ux-development/', text: 'Clear, modern design that converts' },
              { title: 'SEO and answer engines', icon: 'chart', href: '/services/seo-company-in-india/', text: 'Be found on Google and AI assistants' },
              { title: 'PPC and social media', icon: 'megaphone', href: '/services/ppc-management-service/', text: 'Paid campaigns and social growth' },
              { title: 'Hire dedicated developers', icon: 'users', href: '/hire-dedicated-developers/', text: 'Full-time or part-time developers for your team' },
              { title: 'Maintenance and support', icon: 'headset', text: 'Updates, security and fixes after launch' },
            ],
          },
        ],
      },
    },
    {
      id: 'sectors',
      type: 'serviceGrid',
      settings: { tone: 'light', eyebrow: 'Sectors', numbered: true, anchor: 'sectors' },
      data: {
        title: 'Setup and technology for the business you run.',
        intro: 'Every industry has its own licence, approvals and online needs. Here are the sectors founders most often ask us about.',
        variant: 'cards',
        columns: 4,
        items: [
          { title: 'Trading and import/export', icon: 'truck', text: 'General trading licences, customs codes and a B2B website that wins buyers.' },
          { title: 'Ecommerce and D2C brands', icon: 'cart', text: 'Ecommerce licence, payment gateways and a Shopify or WooCommerce store ready to ship.' },
          { title: 'IT, software and SaaS', icon: 'code', text: 'Free zone setup for tech companies, plus product development and dedicated developers.' },
          { title: 'Consultancy and agencies', icon: 'briefcase', text: 'Professional licences for consultants and agencies, and a site that brings in leads.' },
          { title: 'Real estate', icon: 'home', text: 'Property company setup guidance, listing websites and CRM tools for brokers.' },
          { title: 'Restaurants and food', icon: 'utensils', text: 'Food business licensing guidance, ordering websites and delivery integrations.' },
          { title: 'Healthcare and wellness', icon: 'heart', text: 'Clinic and wellness setup guidance, plus appointment booking systems.' },
          { title: 'Logistics and shipping', icon: 'plane', text: 'Free zones near ports and airports, plus tracking portals and dashboards.' },
          { title: 'Media and marketing', icon: 'megaphone', text: 'Creative and media licences, and the digital presence to match.' },
          { title: 'Education and training', icon: 'graduation', text: 'Training centre and edtech setup guidance, booking and learning platforms.' },
          { title: 'Fashion, beauty and retail', icon: 'gem', text: 'Retail licences, branded online stores and loyalty apps.' },
          { title: 'Manufacturing and industrial', icon: 'factory', text: 'Industrial licences in suitable zones, with inventory and B2B ordering systems.' },
        ],
        note: 'Don’t see your sector? Ask us: we check the licence and approvals your exact activity needs.',
      },
    },
    {
      id: 'compare',
      type: 'comparisonTable',
      settings: { tone: 'muted', eyebrow: 'Why founders use us', numbered: true },
      data: {
        title: 'Setting up alone, or with Silver WebBuzz.',
        intro: 'You can research and set up a UAE company yourself. Here is what our guidance adds.',
        columns: ['On your own', 'With Silver WebBuzz'],
        highlightColumn: 1,
        rows: [
          { label: 'Free zone shortlist for your activity', values: ['Research yourself', 'Prepared for you'] },
          { label: 'First-year cost plan', values: [false, true] },
          { label: 'Document checklist and preparation help', values: [false, true] },
          { label: 'Introduction to a licensed UAE partner', values: ['Find one yourself', true] },
          { label: 'Website, email and online store after setup', values: ['Separate supplier', 'Same team'] },
        ],
        note: 'Silver WebBuzz is an advisory and referral service. Registration is carried out by licensed partners and the relevant authorities.',
      },
    },
    {
      id: 'launch',
      type: 'serviceGrid',
      settings: { tone: 'light', eyebrow: 'Setup plus IT', numbered: true, anchor: 'uae' },
      data: {
        title: 'One partner for your setup and your technology.',
        intro: 'After your licence is issued, your business needs to be found and to sell online. And if you run a free zone or a setup consultancy, we build the software behind it.',
        variant: 'feature',
        items: [
          {
            title: 'Launch online after your UAE setup',
            icon: 'globe',
            badge: 'For new UAE companies',
            text: 'Our development team gets your new company online quickly, built properly from day one.',
            links: [
              { label: 'Company website', href: '#' },
              { label: 'Shopify or WooCommerce store', href: '#' },
              { label: 'Business email and domain setup', href: '#' },
              { label: 'Payment gateway integration', href: '#' },
              { label: 'Google Business Profile and SEO', href: '#' },
              { label: 'WhatsApp and CRM integration', href: '#' },
            ],
            ctas: [{ label: 'Plan my launch', href: '/contact-us/', variant: 'primary' }],
          },
          {
            title: 'Free zone and business-setup software',
            icon: 'workflow',
            badge: 'For free zones and consultancies',
            text: 'One platform to run company formation from enquiry to renewal, so your team spends less time chasing documents.',
            links: [
              { label: 'Company formation workflows', href: '#' },
              { label: 'Licences, visas and renewals', href: '#' },
              { label: 'Partner portal', href: '#' },
              { label: 'Compliance screening', href: '#' },
              { label: 'WhatsApp notifications', href: '#' },
              { label: 'Live dashboards', href: '#' },
            ],
            ctas: [{ label: 'Book a demo', href: `${UAE_SOFTWARE}#demo`, variant: 'primary' }],
          },
        ],
      },
    },
    {
      id: 'it-services',
      type: 'serviceGrid',
      settings: { tone: 'muted', eyebrow: 'IT services', numbered: true, anchor: 'technology' },
      data: {
        title: 'Web, ecommerce and IT services.',
        intro: '15 years of web and IT experience. Every service is delivered by developers who specialise in the platform.',
        variant: 'lists',
        columns: 4,
        items: [
          {
            title: 'Shopify & Shopify Plus',
            icon: 'cart',
            href: '/services/shopify-development-company/',
            links: [
              { label: 'Shopify store development', href: '/services/shopify-development-company/' },
              { label: 'Hire Shopify developers', href: '/hire-shopify-developers/' },
              { label: 'Ecommerce development', href: '/services/ecommerce-development-services/' },
              { label: 'Magento development', href: '/services/magento-development/' },
            ],
          },
          {
            title: 'WordPress',
            icon: 'layers',
            href: '/services/wordpress-development-company/',
            links: [
              { label: 'WordPress development', href: '/services/wordpress-development-company/' },
              { label: 'WooCommerce developers', href: '/hire-woocommerce-developers/' },
              { label: 'Website design', href: '/services/website-designing/' },
              { label: 'UI/UX design', href: '/services/ui-ux-development/' },
            ],
          },
          {
            title: 'Custom web, mobile and AI',
            icon: 'code',
            href: '/services/website-development/',
            links: [
              { label: 'Laravel development', href: '/services/laravel-development/' },
              { label: 'Mobile app development', href: '/services/mobile-app-development/' },
              { label: 'AI development', href: '/services/artificial-intelligence-development-company/' },
              { label: 'AI chatbot development', href: '/services/ai-chatbot-development-services/' },
            ],
          },
          {
            title: 'Search and marketing',
            icon: 'chart',
            href: '/services/digital-marketing-services/',
            links: [
              { label: 'SEO services', href: '/services/seo-company-in-india/' },
              { label: 'Answer engine optimisation', href: '/services/answer-engine-optimization-service/' },
              { label: 'PPC management', href: '/services/ppc-management-service/' },
              { label: 'Social media optimisation', href: '/services/social-media-optimization-service/' },
            ],
          },
        ],
      },
    },
    {
      id: 'work',
      type: 'portfolioGrid',
      settings: { tone: 'light', eyebrow: 'Selected work', numbered: true, anchor: 'work' },
      data: {
        title: 'Websites and stores we have built.',
        intro: 'Ecommerce stores and corporate websites for customers in the USA, the UK, India and international markets.',
        items: [work.faoschwarz, work.samhi],
        cta: { label: 'View full portfolio', href: '/portfolio/' },
      },
    },
    {
      id: 'testimonials',
      type: 'testimonials',
      settings: { tone: 'muted', eyebrow: 'Client feedback', numbered: true },
      data: { title: 'What clients say about our development team.', items: testimonials.slice(0, 3) },
    },
    {
      id: 'faq',
      type: 'faq',
      settings: { tone: 'light', eyebrow: 'FAQ', numbered: true },
      data: {
        title: 'Questions founders ask us.',
        intro: 'Can’t find your answer? Email info@silverwebbuzz.com or message us on WhatsApp.',
        items: [
          {
            question: 'Do you register UAE companies yourselves?',
            answer:
              'No. Silver WebBuzz is an advisory and referral service based in India. We help you compare free zones, plan costs and prepare documents; registration is carried out by licensed partners and the relevant authorities.',
          },
          {
            question: 'Which free zone is right for my business?',
            answer:
              'It depends on your business activity, how many visas you need, your budget and whether you need office space. Tell us these four things and we will send you a free zone recommendation with a cost plan.',
          },
          {
            question: 'Can a foreign national own 100% of a UAE company?',
            answer:
              'In free zones, yes. On the mainland, many activities now allow full foreign ownership, while some still need a local partner or service agent. We check the rules for your exact activity before you decide.',
          },
          {
            question: 'Do I need to be in the UAE to set up my company?',
            answer:
              'Not for most of the process: documents can usually be signed and submitted remotely. You will normally need to visit for your visa medical test and Emirates ID biometrics.',
          },
          {
            question: 'How much does a UAE company cost, and how long does it take?',
            answer:
              'It depends on the free zone or emirate, your activities, the number of visas and your office choice. Your recommendation includes a written cost plan, with prices as published on the date we check them, and an expected timeline for each option.',
          },
          {
            question: 'Do you help with corporate tax, VAT and accounting after setup?',
            answer:
              'Yes. We arrange registrations, returns, bookkeeping and payroll through licensed UAE tax agents and accounting partners, and keep your deadlines in one compliance calendar.',
          },
          {
            question: 'Do you help with UAE visas?',
            answer:
              'Yes. We guide you on investor, employment, family and golden visa options and help you prepare the documents. Visa applications are processed by licensed partners and the relevant authorities.',
          },
          {
            question: 'Do you work with clients outside India?',
            answer: 'Yes. We work with founders and companies worldwide, and every service, from the first consultation to your website launch, can be handled online.',
          },
          {
            question: 'Can you build my website and online store after setup?',
            answer: 'Yes. Our development team builds company websites, Shopify and WooCommerce stores, mobile apps and integrations, and supports them after launch.',
          },
          {
            question: 'Will you sign an NDA?',
            answer: 'Yes. Every conversation is confidential, and we sign an NDA before you share project details.',
          },
        ],
      },
    },
    {
      id: 'contact',
      type: 'contactForm',
      settings: { tone: 'dark', eyebrow: 'Contact', numbered: true, anchor: 'contact' },
      data: {
        title: 'Tell us what you are planning.',
        intro: 'UAE setup or a new website, start with a free, no-obligation conversation. 100% confidential.',
        formKey: 'contact',
        submitLabel: 'Send message',
        consent: 'We use your details only to reply to this enquiry. See our privacy policy [PLACEHOLDER: privacy policy page needed].',
        fields: [
          { name: 'name', label: 'Your name', type: 'text', required: true, autoComplete: 'name', half: true },
          { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email', half: true },
          { name: 'phone', label: 'Phone or WhatsApp', type: 'tel', autoComplete: 'tel', half: true },
          {
            name: 'service',
            label: 'What do you need?',
            type: 'select',
            required: true,
            half: true,
            options: [
              'UAE company setup',
              'UAE visas',
              'PRO and documents',
              'Bank account',
              'Corporate tax, VAT or accounting',
              'Free zone / setup software',
              'Website development',
              'Shopify / ecommerce store',
              'Mobile app or AI',
              'SEO and marketing',
              'Hire dedicated developers',
              'Something else',
            ],
          },
          { name: 'message', label: 'Tell us a little more', type: 'textarea', required: true },
        ],
        aside: contactAside,
      },
    },
  ],
};
