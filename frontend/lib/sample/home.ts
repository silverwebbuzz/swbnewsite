import type { Page } from '@/lib/types';
import { contactAside, testimonials, work } from './work';

/**
 * Sample home page (revision 3, 2026-12-10): UAE business setup is the lead offer for a worldwide
 * audience, presented as a one-stop solution with visas, software and IT services. Wording follows the Phase 5 legal rules: we are an India-based advisory and
 * referral service; registration is carried out by licensed partners and the relevant authorities.
 * Copy for the IT side comes from the live site; [PLACEHOLDER] marks facts the owner must supply.
 */
const UAE_SETUP = '/uae/company-setup/';
const UAE_VISAS = '/uae/visas/';
const UAE_SOFTWARE = '/uae/free-zone-software/';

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
      settings: { tone: 'dark', eyebrow: 'UAE business setup · Visas · Software · IT' },
      data: {
        title: 'Launch and grow your UAE business, from anywhere in the world.',
        lead: 'Company setup, visas, banking and the technology to run it, all through one partner. We guide you at every step, and licensed UAE partners carry out the registrations.',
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
            { label: 'Software for free zones', text: 'Automate formation, visas and renewals', href: UAE_SOFTWARE, icon: 'workflow' },
            { label: 'Websites, apps and IT', text: 'Shopify, WordPress, mobile apps and AI', href: '#technology', icon: 'code' },
          ],
        },
        stats: [
          { value: '15', label: 'Years of web & IT industry experience' },
          { value: '28', label: 'Services for starting, running and growing a business' },
          { value: '100+', label: 'WordPress websites delivered' },
          { value: '8+', label: 'Years of Shopify & Shopify Plus development' },
        ],
      },
    },
    {
      id: 'all-services',
      type: 'serviceGrid',
      settings: { eyebrow: 'What we do', numbered: true, anchor: 'services' },
      data: {
        title: 'Everything you need to start, run and grow in the UAE.',
        intro: 'One partner from company setup and visas to websites, apps and marketing. Choose what you need today and add more as you grow.',
        variant: 'tiles',
        items: [],
        groups: [
          {
            title: 'Business setup in the UAE',
            tone: 'brand',
            items: [
              { title: 'Free zone company setup', icon: 'building', href: `${UAE_SETUP}#free-zone`, text: 'The right free zone for your activity and budget' },
              { title: 'Mainland company setup', icon: 'office', href: `${UAE_SETUP}#mainland`, text: 'For businesses trading across the UAE market' },
              { title: 'Offshore company setup', icon: 'globe', href: `${UAE_SETUP}#offshore`, text: 'Holding and international structures' },
              { title: 'Licence and activity selection', icon: 'document', href: `${UAE_SETUP}#licences`, text: 'Pick the activities your licence must cover' },
              { title: 'Setup cost planning', icon: 'wallet', href: `${UAE_SETUP}#costs`, text: 'A clear first-year budget, prices as published' },
              { title: 'Investor and partner visas', icon: 'id-card', href: `${UAE_VISAS}#investor`, text: 'Residence visas for owners and partners' },
              { title: 'Employment visas', icon: 'briefcase', href: `${UAE_VISAS}#employment`, text: 'Visas and work permits for your team' },
              { title: 'Family visas', icon: 'users', href: `${UAE_VISAS}#family`, text: 'Sponsor your spouse, children and parents' },
              { title: 'Golden visa guidance', icon: 'star', href: `${UAE_VISAS}#golden`, text: 'Long-term residence options and eligibility' },
              { title: 'Corporate bank account', icon: 'bank', href: `${UAE_SETUP}#banking`, text: 'Guidance and introductions for business banking' },
              { title: 'VAT and corporate tax', icon: 'receipt', href: `${UAE_SETUP}#tax`, text: 'Registration support through tax partners' },
              { title: 'Accounting and bookkeeping', icon: 'chart', href: `${UAE_SETUP}#accounting`, text: 'Monthly books and reports through partner firms' },
              { title: 'Office space and flexi-desks', icon: 'office', href: `${UAE_SETUP}#office`, text: 'Workspace options that meet licence rules' },
              { title: 'Documents and PRO support', icon: 'document', href: `${UAE_SETUP}#documents`, text: 'Preparation, attestation and translation help' },
              { title: 'Licence and visa renewals', icon: 'refresh', href: `${UAE_SETUP}#renewals`, text: 'Reminders and support so nothing lapses' },
              { title: 'Free zone and setup software', icon: 'workflow', href: UAE_SOFTWARE, text: 'For free zones and setup consultancies' },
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
              { title: 'UI/UX and website design', icon: 'palette', href: '/services/ui-ux-development/', text: 'Clear, modern design that converts' },
              { title: 'SEO and answer engines', icon: 'chart', href: '/services/seo-company-in-india/', text: 'Be found on Google and AI assistants' },
              { title: 'PPC and social media', icon: 'globe', href: '/services/ppc-management-service/', text: 'Paid campaigns and social growth' },
              { title: 'Business email and domains', icon: 'mail', text: 'Professional email set up on your domain' },
              { title: 'Hire dedicated developers', icon: 'users', href: '/hire-dedicated-developers/', text: 'Full-time or part-time developers for your team' },
              { title: 'Maintenance and support', icon: 'headset', text: 'Updates, security and fixes after launch' },
            ],
          },
        ],
        note: 'Silver WebBuzz is an advisory and referral service for UAE setup. Company registrations, licences and visas are processed by licensed partners and the relevant authorities.',
      },
    },
    {
      id: 'how-it-works',
      type: 'steps',
      settings: { tone: 'dark', eyebrow: 'UAE setup: how it works', numbered: true, anchor: 'how-it-works' },
      data: {
        title: 'Four steps from idea to UAE licence.',
        intro: 'We guide and prepare; licensed UAE partners and the relevant authorities carry out the registration.',
        steps: [
          { title: 'Tell us about your business', text: 'Your business activity, number of visas, budget and timeline. A short call or WhatsApp chat is enough.' },
          { title: 'Get your free zone recommendation', text: 'We compare suitable free zones and give you a cost plan, with prices as published on the date we check them.' },
          { title: 'Prepare your documents', text: 'You get a checklist and our help preparing everything the licensed partner will ask for.' },
          { title: 'Registration by a licensed partner', text: 'We introduce you to a licensed UAE partner, who files with the relevant authority. We stay with you for what comes next.' },
        ],
      },
    },
    {
      id: 'compare',
      type: 'comparisonTable',
      settings: { eyebrow: 'Why founders use us', numbered: true },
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
      settings: { tone: 'muted', eyebrow: 'Setup plus IT', numbered: true, anchor: 'uae' },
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
      settings: { eyebrow: 'IT services', numbered: true, anchor: 'technology' },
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
      settings: { tone: 'muted', eyebrow: 'Selected work', numbered: true, anchor: 'work' },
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
      settings: { tone: 'light', eyebrow: 'Client feedback', numbered: true },
      data: { title: 'What clients say about our development team.', items: testimonials.slice(0, 3) },
    },
    {
      id: 'faq',
      type: 'faq',
      settings: { tone: 'muted', eyebrow: 'FAQ', numbered: true },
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
