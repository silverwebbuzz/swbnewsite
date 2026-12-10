import type { Page } from '@/lib/types';
import { contactAside, testimonials, work } from './work';

/**
 * Sample home page (revision 2, 2026-12-10): UAE business setup is the lead offer, with web and IT
 * services alongside it. Wording follows the Phase 5 legal rules: we are an India-based advisory and
 * referral service; registration is carried out by licensed partners and the free zone authority.
 * Copy for the IT side comes from the live site; [PLACEHOLDER] marks facts the owner must supply.
 */
const UAE_SETUP = '/uae/company-setup-for-indian-founders/';
const UAE_SOFTWARE = '/uae/free-zone-software/';

export const homePage: Page = {
  path: '/',
  title: 'Home',
  seo: {
    title: 'UAE Business Setup Guidance and Web Development | Silver WebBuzz',
    description:
      'Plan your UAE company with free zone comparison, cost planning and documentation support, with registration by licensed partners. Then launch online with our web, ecommerce and IT team.',
  },
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      settings: { tone: 'dark', eyebrow: 'UAE business setup · Web and IT services' },
      data: {
        title: 'Start your UAE business with the right guidance. Grow it with one team.',
        lead: 'We help you choose a free zone, plan your costs and prepare your documents, with registration carried out by licensed UAE partners. Then our development team builds your website, online store and software.',
        ctas: [
          { label: 'Get a free zone recommendation', href: `${UAE_SETUP}#recommendation`, variant: 'light' },
          { label: 'Explore IT services', href: '#it-services', variant: 'outline-light' },
        ],
        note: 'Free first consultation. 100% confidential.',
        media: {
          kind: 'paths',
          title: 'What do you need help with?',
          items: [
            { label: 'Set up a UAE company', text: 'Free zone choice, costs and documents', href: UAE_SETUP, icon: 'building', badge: 'Popular' },
            { label: 'Software for free zones', text: 'Automate formation, visas and renewals', href: UAE_SOFTWARE, icon: 'workflow' },
            { label: 'Website or online store', text: 'Shopify, WordPress and custom builds', href: '/services/website-development/', icon: 'cart' },
            { label: 'Apps, AI and automation', text: 'Mobile apps, AI chatbots and integrations', href: '/services/mobile-app-development/', icon: 'spark' },
          ],
        },
        stats: [
          { value: '15', label: 'Years of web & IT industry experience' },
          { value: '100+', label: 'WordPress websites delivered' },
          { value: '8+', label: 'Years of Shopify & Shopify Plus development' },
          { value: '8+', label: 'Years of WordPress development' },
        ],
      },
    },
    {
      id: 'all-services',
      type: 'serviceGrid',
      settings: { eyebrow: 'What we do', numbered: true, anchor: 'services' },
      data: {
        title: 'From your UAE licence to your first online sale.',
        intro: 'Most founders need the same things in the same order: the right company setup, then a website, a store and the tools to run the business. We bring both together.',
        variant: 'cards',
        columns: 4,
        items: [
          { title: 'UAE company setup guidance', badge: 'UAE setup', icon: 'building', href: UAE_SETUP, text: 'Free zone comparison, cost planning and documentation support for founders, including from India.' },
          { title: 'Free zone and setup software', badge: 'UAE setup', icon: 'workflow', href: UAE_SOFTWARE, text: 'A platform for free zones and consultancies: formation, licences, visas, renewals and a partner portal.' },
          { title: 'Cost planning', badge: 'UAE setup', icon: 'wallet', href: `${UAE_SETUP}#calculator`, text: 'A clear first-year budget for licence, visas and setup, with prices as published by each free zone.' },
          { title: 'Documentation support', badge: 'UAE setup', icon: 'document', href: `${UAE_SETUP}#how-it-works`, text: 'Checklists and help preparing your documents before they go to the licensed partner.' },
          { title: 'Website development', badge: 'IT services', icon: 'code', href: '/services/website-development/', text: 'Fast, secure company websites on WordPress, Laravel or custom code.' },
          { title: 'Shopify and ecommerce', badge: 'IT services', icon: 'cart', href: '/services/shopify-development-company/', text: 'Shopify, Shopify Plus and WooCommerce stores, built and continuously improved.' },
          { title: 'Mobile apps and AI', badge: 'IT services', icon: 'mobile', href: '/services/mobile-app-development/', text: 'iOS, Android and Flutter apps, AI chatbots and business process automation.' },
          { title: 'SEO and digital marketing', badge: 'IT services', icon: 'chart', href: '/services/seo-company-in-india/', text: 'Search, answer engine optimisation, PPC and social media to bring in customers.' },
        ],
      },
    },
    {
      id: 'how-it-works',
      type: 'steps',
      settings: { tone: 'dark', eyebrow: 'UAE setup: how it works', numbered: true, anchor: 'how-it-works' },
      data: {
        title: 'Four steps from idea to UAE licence.',
        intro: 'We guide and prepare; licensed UAE partners and the relevant free zone authority carry out the registration.',
        steps: [
          { title: 'Tell us about your business', text: 'Your business activity, number of visas, budget and timeline. A short call or WhatsApp chat is enough.' },
          { title: 'Get your free zone recommendation', text: 'We compare suitable free zones and give you a cost plan, with prices as published on the date we check them.' },
          { title: 'Prepare your documents', text: 'You get a checklist and our help preparing everything the licensed partner will ask for.' },
          { title: 'Registration by a licensed partner', text: 'We introduce you to a licensed UAE partner, who files with the free zone authority. We stay with you for what comes next.' },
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
        note: 'Silver WebBuzz is an advisory and referral service. Registration is carried out by licensed partners and the relevant free zone authority.',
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
      settings: { eyebrow: 'IT services', numbered: true, anchor: 'it-services' },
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
              'No. Silver WebBuzz is an advisory and referral service based in India. We help you compare free zones, plan costs and prepare documents; registration is carried out by licensed partners and the relevant free zone authority.',
          },
          {
            question: 'Which free zone is right for my business?',
            answer:
              'It depends on your business activity, how many visas you need, your budget and whether you need office space. Tell us these four things and we will send you a free zone recommendation with a cost plan.',
          },
          {
            question: 'Can I set up a UAE company from India?',
            answer:
              'Many free zones allow the setup process to start remotely. We help you prepare the documents first, and the licensed partner confirms what has to be done in person, if anything. [PLACEHOLDER: confirm wording with your licensed partners.]',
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
              'UAE company setup guidance',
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
