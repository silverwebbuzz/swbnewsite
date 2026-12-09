import type { Page } from '@/lib/types';
import { contactAside, showcase, testimonials, work } from './work';

/**
 * Sample home page for the Phase 2 design review. Copy comes from the live site (portfolio, home and
 * service pages) except where marked [PLACEHOLDER], which needs facts from the owner.
 */
export const homePage: Page = {
  path: '/',
  title: 'Home',
  seo: {
    title: 'Web Development and Ecommerce Company | Silver WebBuzz',
    description:
      'Silver WebBuzz builds, extends and maintains WordPress, Shopify and custom web platforms for brands, enterprises and agencies, with 15 years of web and IT experience.',
  },
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      settings: { tone: 'dark', eyebrow: 'Silver Webbuzz Pvt Ltd · Ahmedabad, India' },
      data: {
        title: 'Web development and ecommerce partner for brands, enterprises and agencies.',
        lead: 'We build, extend and maintain WordPress, Shopify and custom web platforms, bringing 15 years of web and IT experience to every project.',
        ctas: [
          { label: 'Get a free quote', href: '/contact-us/', variant: 'light' },
          { label: 'View our work', href: '#work', variant: 'outline-light' },
        ],
        stats: [
          { value: '15', label: 'Years of web & IT industry experience' },
          { value: '8+', label: 'Years of Shopify & Shopify Plus development' },
          { value: '8+', label: 'Years of WordPress development' },
          { value: '100+', label: 'WordPress websites delivered' },
        ],
        media: { kind: 'showcase', images: showcase },
      },
    },
    {
      id: 'platforms',
      type: 'logoStrip',
      data: {
        title: 'Platforms we specialise in',
        items: ['Shopify', 'Shopify Plus', 'WordPress', 'WooCommerce', 'Laravel', 'Magento', 'React', 'Flutter'].map((name) => ({ name })),
      },
    },
    {
      id: 'services',
      type: 'serviceGrid',
      settings: { eyebrow: 'Our services', numbered: true, anchor: 'services' },
      data: {
        title: 'End-to-end development services.',
        intro: 'From a new build to a single integration, every service is delivered by developers who specialise in the platform.',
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
              { label: 'PHP development', href: '/services/php-development/' },
              { label: 'Mobile app development', href: '/services/mobile-app-development/' },
              { label: 'AI development', href: '/services/artificial-intelligence-development-company/' },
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
      id: 'uae',
      type: 'serviceGrid',
      settings: { tone: 'dark', eyebrow: 'New · For the UAE', numbered: true, anchor: 'uae' },
      data: {
        title: 'Software and setup guidance for UAE business.',
        intro:
          'Two new services for the UAE market: an automation platform for free zones and setup consultancies, and advisory support for Indian founders setting up a UAE company.',
        variant: 'feature',
        items: [
          {
            title: 'Free zone and business-setup software',
            icon: 'workflow',
            badge: 'For free zones and consultancies',
            text: 'One platform to run company formation from enquiry to renewal, so your team spends less time chasing documents and more time with clients.',
            links: [
              { label: 'Company formation workflows', href: '#' },
              { label: 'Licences, visas and renewals', href: '#' },
              { label: 'Partner portal', href: '#' },
              { label: 'Compliance screening', href: '#' },
              { label: 'WhatsApp notifications', href: '#' },
              { label: 'Live dashboards', href: '#' },
            ],
            ctas: [{ label: 'Book a demo', href: '/uae/free-zone-software/#demo', variant: 'light' }],
          },
          {
            title: 'UAE company setup for Indian founders',
            icon: 'building',
            badge: 'Advisory and referral',
            text: 'We help you compare free zones, plan your costs and prepare your documents. Registration itself is carried out by licensed UAE partners and the relevant free zone authority.',
            links: [
              { label: 'Free zone comparison', href: '#' },
              { label: 'Cost planning', href: '#' },
              { label: 'Documentation support', href: '#' },
              { label: 'Introductions to licensed partners', href: '#' },
            ],
            ctas: [{ label: 'Get a free zone recommendation', href: '/uae/company-setup-for-indian-founders/#recommendation', variant: 'light' }],
          },
        ],
      },
    },
    {
      id: 'process',
      type: 'steps',
      settings: { tone: 'muted', eyebrow: 'How we work', numbered: true, anchor: 'process' },
      data: {
        title: 'A clear process from first call to long-term support.',
        intro: 'Every project follows the same four stages, so you always know what happens next and who is responsible.',
        steps: [
          { title: 'Discovery call', text: 'A no-obligation 30-minute conversation about your goals, platform and timeline. We sign an NDA before you share anything confidential.' },
          { title: 'Scope and plan', text: 'We agree the scope, milestones and cost in writing, and confirm who on our team will work on your project.' },
          { title: 'Design and build', text: 'Our platform specialists design, develop and test in stages, with regular check-ins so there are no surprises at launch.' },
          { title: 'Launch and support', text: 'We launch, monitor and keep improving. Many clients stay with us for ongoing maintenance and new features.' },
        ],
      },
    },
    {
      id: 'work',
      type: 'portfolioGrid',
      settings: { tone: 'light', eyebrow: 'Selected work', numbered: true, anchor: 'work' },
      data: {
        title: 'Live websites from our portfolio.',
        intro: 'Ecommerce stores and corporate websites for customers in the USA, the UK, India and international markets.',
        items: [work.faoschwarz, work.samhi, work.tracki, work.zestandbark],
        cta: { label: 'View full portfolio', href: '/portfolio/' },
      },
    },
    {
      id: 'audiences',
      type: 'serviceGrid',
      settings: { tone: 'muted', eyebrow: 'Who we work with', numbered: true, anchor: 'clients' },
      data: {
        title: 'A development team you can rely on.',
        intro: 'We work with growing businesses, established brands and enterprise teams, and with agencies that need a dependable team behind them.',
        variant: 'cards',
        columns: 3,
        items: [
          { title: 'Corporate and enterprise', icon: 'building', text: 'Corporate websites and platforms that meet the standards of large organisations.' },
          { title: 'FMCG and consumer brands', icon: 'spark', text: 'Brand, product and direct-to-consumer websites built for high traffic.' },
          { title: 'Ecommerce businesses', icon: 'cart', text: 'Shopify, Shopify Plus and WooCommerce stores, built and continuously improved.' },
          { title: 'Digital marketing agencies', icon: 'chart', text: 'Reliable development capacity for campaigns, landing pages and client sites.' },
          { title: 'Web development agencies', icon: 'code', text: 'White-label builds and overflow support delivered under your brand.' },
          { title: 'International businesses', icon: 'globe', text: 'A long-term offshore development partner based in India.' },
        ],
      },
    },
    {
      id: 'testimonials',
      type: 'testimonials',
      settings: { tone: 'light', eyebrow: 'Client feedback', numbered: true },
      data: { title: 'What clients say about working with us.', items: testimonials },
    },
    {
      id: 'insights',
      type: 'blogList',
      settings: { tone: 'muted', eyebrow: 'Insights', numbered: true },
      data: {
        title: 'Guides from our team.',
        posts: [
          {
            title: 'Shopify stats & revenue trends 2025 guide',
            href: '/blog/shopify-statistics/',
            excerpt: 'Explore the latest Shopify stats and revenue insights for 2025. Uncover growth trends, top industries, and global usage to scale your eCommerce success.',
            date: '2025-08-11',
            category: 'Shopify',
            readingMinutes: 16,
          },
          {
            title: 'How to set up a Shopify store in 2025',
            href: '/blog/how-to-set-up-a-shopify-store/',
            excerpt: 'Discover how to set up a Shopify store step by step in 2025. From signup to launch, build your online store easily with expert guidance.',
            date: '2025-07-25',
            category: 'Shopify',
            readingMinutes: 14,
          },
          {
            title: 'What is AEO (answer engine optimization)?',
            href: '/blog/answer-engine-optimization/',
            excerpt: 'Learn how answer engine optimization improves visibility in answer engines like Google and boosts your SEO strategy.',
            date: '2024-12-03',
            category: 'Search',
            readingMinutes: 7,
          },
        ],
        cta: { label: 'All insights', href: '/blog/' },
      },
    },
    {
      id: 'faq',
      type: 'faq',
      settings: { eyebrow: 'FAQ', numbered: true },
      data: {
        title: 'Questions we are often asked.',
        intro: 'Can’t find your answer? Email info@silverwebbuzz.com and we will reply.',
        items: [
          {
            question: 'Which platforms do you specialise in?',
            answer:
              'We focus on WordPress (including WooCommerce and Elementor), Shopify and Shopify Plus, and custom development in PHP and Laravel. We also build mobile apps and AI-powered features for our clients.',
          },
          {
            question: 'Do you work with agencies on a white-label basis?',
            answer: 'Yes. We deliver white-label builds and overflow support for web and marketing agencies, under your brand.',
          },
          {
            question: 'Will you sign an NDA?',
            answer: 'Yes. Every conversation is confidential, and we sign an NDA before you share project details.',
          },
          {
            question: 'Do you support websites after launch?',
            answer: 'Yes. We offer ongoing support and maintenance so your website stays secure, fast and up to date, and we stay on as your technical partner.',
          },
          {
            question: 'Do you register UAE companies yourselves?',
            answer:
              'No. Silver WebBuzz is an advisory and referral service based in India. We help you compare free zones, plan costs and prepare documents; registration is carried out by licensed partners and the relevant free zone authority.',
          },
        ],
      },
    },
    {
      id: 'contact',
      type: 'contactForm',
      settings: { tone: 'dark', eyebrow: 'Contact', numbered: true, anchor: 'contact' },
      data: {
        title: 'Let’s talk about your project.',
        intro: 'Begin with a no-obligation 30-minute conversation about your goals. 100% confidential.',
        formKey: 'contact',
        submitLabel: 'Send message',
        consent: 'We use your details only to reply to this enquiry. See our privacy policy [PLACEHOLDER: privacy policy page needed].',
        fields: [
          { name: 'name', label: 'Your name', type: 'text', required: true, autoComplete: 'name', half: true },
          { name: 'email', label: 'Work email', type: 'email', required: true, autoComplete: 'email', half: true },
          { name: 'phone', label: 'Phone or WhatsApp', type: 'tel', autoComplete: 'tel', half: true },
          {
            name: 'service',
            label: 'What do you need?',
            type: 'select',
            required: true,
            half: true,
            options: ['Shopify / Shopify Plus', 'WordPress / WooCommerce', 'Custom web or mobile app', 'AI development', 'SEO and marketing', 'Hire dedicated developers', 'UAE setup or free zone software', 'Something else'],
          },
          { name: 'message', label: 'Tell us about your project', type: 'textarea', required: true },
        ],
        aside: contactAside,
      },
    },
  ],
};
