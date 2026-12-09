import type { Page } from '@/lib/types';
import { homePage } from './home';
import { testimonials, work } from './work';

/**
 * Inner page sample: /services/shopify-development-company/.
 * Copy is the live page's own text (crawled 2026-12-09), with spelling and grammar fixes only.
 */
const shopifyPage: Page = {
  path: '/services/shopify-development-company/',
  title: 'Shopify Development Company',
  seo: {
    title: 'Shopify Development Company | Shopify Store Development Service',
    description:
      'Top Shopify development company providing expert Shopify store development services, custom themes and seamless eCommerce solutions. Hire Silver WebBuzz now.',
  },
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      settings: { tone: 'dark', eyebrow: 'Shopify & Shopify Plus' },
      data: {
        breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Services', href: '/services/' }, { label: 'Shopify development' }],
        title: 'Shopify Development Company',
        lead: 'Looking to build a strong online presence or grow your online business? We build, optimise and scale high-performance Shopify stores tailored to your business. Schedule a free call now.',
        ctas: [
          { label: 'Get a free Shopify quote', href: '/contact-us/', variant: 'light' },
          { label: 'Hire Shopify experts', href: '/hire-shopify-developers/', variant: 'outline-light' },
        ],
        stats: [
          { value: '8+', label: 'Years of Shopify & Shopify Plus development' },
          { value: '15', label: 'Years of web & IT industry experience' },
          { value: '$20/h', label: 'Dedicated Shopify developer, 4–6 years’ experience' },
          { value: '7-day', label: 'Free trial when you hire a developer' },
        ],
        media: { kind: 'showcase', images: [work.tracki, work.faoschwarz, work.peteora, work.leelphone].map((w) => w.desktop) },
      },
    },
    {
      id: 'overview',
      type: 'richText',
      settings: { eyebrow: 'Overview', numbered: true },
      data: {
        title: 'End-to-end Shopify development services.',
        html: `<p>Silver WebBuzz is a leading Shopify development company, offering end-to-end solutions to build, optimise and scale your online store. As a trusted Shopify website development company, we specialise in crafting high-performance, visually stunning and fully customised eCommerce stores tailored to your business needs.</p>
<p>Our expert team handles store setup, custom theme design, app integrations and performance optimisation to improve user experience and boost conversions. Whether you are a startup or an enterprise, we deliver solutions that drive your online success.</p>
<p>From product catalogue management to secure payment gateway integration, we handle everything with precision. Partner with Silver WebBuzz to create a powerful Shopify store that stands out in a competitive eCommerce landscape.</p>`,
      },
    },
    {
      id: 'offer',
      type: 'serviceGrid',
      settings: { tone: 'muted', eyebrow: 'What we offer', numbered: true },
      data: {
        title: 'Shopify expertise across every stage of your store.',
        variant: 'cards',
        columns: 3,
        items: [
          { title: 'Custom Shopify app development', icon: 'code', text: 'Powerful, scalable and feature-rich Shopify apps that extend your store and meet your unique business requirements.' },
          { title: 'Responsive Shopify theme development', icon: 'layers', text: 'Responsive, SEO-friendly and high-converting themes tailored to your brand identity.' },
          { title: 'Store setup and product import', icon: 'workflow', text: 'Store configuration and product import with well-organised listings, categories and descriptions.' },
          { title: 'Shopify mobile app development', icon: 'mobile', text: 'Feature-rich, intuitive mobile apps that improve the shopping experience and boost conversions.' },
          { title: 'Shopify store development', icon: 'cart', text: 'Fully optimised, customised stores that are easy to manage, scalable and built to drive sales.' },
          { title: 'Shopify eCommerce integration', icon: 'globe', text: 'Payment gateways, CRM, ERP, inventory and marketing automation, connected to your store.' },
          { title: 'Shopify extension development', icon: 'spark', text: 'Robust extensions that add advanced features and customise how your store works.' },
          { title: 'Shopify store migration', icon: 'arrow-up-right', text: 'Secure, hassle-free migration that preserves your data, SEO rankings and store performance.' },
          { title: 'Support and maintenance', icon: 'shield', text: 'Ongoing support that keeps your store secure, protected from threats and running smoothly.' },
        ],
      },
    },
    {
      id: 'why',
      type: 'imageText',
      settings: { eyebrow: 'Why Silver WebBuzz', numbered: true },
      data: {
        title: 'Your Shopify development partner, from scratch to scale.',
        body: [
          'Want to take your offline business online? We are not just a Shopify development company; we are a dedicated partner for your online growth.',
          'One solution does not fit every industry, so we build your Shopify store around your business category: from popular payment methods and customised product categories to maintenance and support.',
        ],
        bullets: ['Store setup & theme customisation', 'Custom Shopify Liquid development', 'App integrations & performance', 'Subscriptions & recurring payments'],
        image: work.faoschwarz.desktop,
        ctas: [{ label: 'Hire a Shopify expert', href: '/hire-shopify-developers/', variant: 'primary' }],
      },
    },
    {
      id: 'process',
      type: 'steps',
      settings: { tone: 'muted', eyebrow: 'Our process', numbered: true },
      data: {
        title: 'Shopify app development process.',
        intro: 'A structured process that delivers reliable functionality, a strong user experience and smooth integration with your store.',
        steps: [
          { title: 'Requirement analysis & planning', text: 'We understand your business needs, define the app’s scope and outline the key features.' },
          { title: 'UI/UX design', text: 'Intuitive, visually appealing interfaces that improve engagement and simplify navigation.' },
          { title: 'Development & customisation', text: 'Robust, scalable Shopify apps built with current technologies and best coding practice.' },
          { title: 'API integration & testing', text: 'Third-party APIs integrated and tested so everything works across devices and platforms.' },
          { title: 'Deployment & launch', text: 'Published to the Shopify App Store or installed in your store, ready for immediate use.' },
          { title: 'Post-launch support', text: 'Ongoing support, updates and enhancements to keep your app running smoothly.' },
        ],
      },
    },
    {
      id: 'work',
      type: 'portfolioGrid',
      settings: { tone: 'light', eyebrow: 'Shopify portfolio', numbered: true },
      data: {
        title: 'Selected Shopify projects.',
        intro: 'Ecommerce stores serving customers in the USA, the UK and international markets.',
        items: [work.tracki, work.faoschwarz],
        cta: { label: 'View full portfolio', href: '/portfolio/' },
      },
    },
    {
      id: 'hire',
      type: 'pricingCards',
      settings: { eyebrow: 'Dedicated teams', numbered: true },
      data: {
        title: 'Build dedicated teams for your dedicated dreams.',
        intro: 'Hire Shopify developers from Silver WebBuzz and get a 7-day free trial. We are transparent from the first concept to final launch.',
        currency: '$',
        plans: [
          {
            name: 'Dedicated Shopify developer',
            price: '20',
            period: 'hour',
            description: '4 to 6 years of Shopify experience.',
            features: ['7-day free trial', 'Interview the developer first', 'Full time or part time', 'Direct communication with your developer'],
            cta: { label: 'Schedule a developer interview', href: '/contact-us/' },
            featured: true,
          },
          {
            name: 'Fixed-scope project',
            description: 'For a defined build, redesign or migration. [PLACEHOLDER: confirm whether to show a starting price.]',
            features: ['Written scope and milestones', 'Fixed cost agreed up front', 'Support after launch'],
            cta: { label: 'Get a free Shopify quote', href: '/contact-us/' },
          },
        ],
        publishedOn: '2026-12-09',
        disclaimer: 'Prices exclude taxes. The final cost depends on scope and is confirmed in writing before work starts.',
      },
    },
    {
      id: 'testimonials',
      type: 'testimonials',
      settings: { tone: 'light', eyebrow: 'Client feedback', numbered: true },
      data: { title: 'What clients say about Silver WebBuzz.', items: testimonials.slice(0, 3) },
    },
    {
      id: 'faq',
      type: 'faq',
      settings: { tone: 'muted', eyebrow: 'FAQ', numbered: true },
      data: {
        title: 'Shopify development FAQs.',
        items: [
          {
            question: 'How much does it cost to hire a Shopify developer?',
            answer: 'The cost depends on project complexity and requirements. Basic projects start from a few hundred dollars, while advanced customisation costs more.',
          },
          {
            question: 'Is it worth hiring a Shopify expert?',
            answer: 'Yes. A Shopify expert delivers a professional, optimised, high-performing store that improves user experience and boosts sales.',
          },
          {
            question: 'How can Shopify help me grow my online store?',
            answer: 'Shopify offers powerful tools such as SEO features, marketing integrations and scalable infrastructure to increase traffic and conversions.',
          },
          {
            question: 'Can I create a website in Shopify?',
            answer: 'Yes. Shopify lets you build a fully functional eCommerce website without coding knowledge, using its user-friendly tools.',
          },
          {
            question: 'Do you offer support after development?',
            answer: 'Yes. We provide ongoing support, maintenance and updates to keep your store running smoothly and efficiently.',
          },
        ],
      },
    },
    {
      id: 'cta',
      type: 'ctaBanner',
      settings: { eyebrow: 'Interested? Let’s talk' },
      data: {
        title: 'Let’s brew something together.',
        text: 'Tell us about your store and we will reply with ideas, a plan and a free quote.',
        ctas: [
          { label: 'Get in touch', href: '/contact-us/', variant: 'light' },
          { label: 'WhatsApp us', href: 'https://wa.me/918200455497', variant: 'outline-light', external: true },
        ],
      },
    },
  ],
};

/**
 * Block gallery for blocks the two sample pages don't use. Clearly sample data; noindex.
 */
const designSystemPage: Page = {
  path: '/design-system/',
  title: 'Design system',
  seo: { title: 'Design system (internal)', description: 'Block library preview.', robots: { index: false, follow: false } },
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      settings: { tone: 'light', eyebrow: 'Internal · Phase 2 review' },
      data: {
        title: 'Block library',
        lead: 'Blocks not shown on the home and Shopify sample pages. All figures on this page are sample data, not real prices or facts.',
        breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'Design system' }],
      },
    },
    {
      id: 'compare',
      type: 'comparisonTable',
      settings: { eyebrow: 'Comparison table', numbered: true },
      data: {
        title: 'Free zone comparison [SAMPLE DATA]',
        intro: 'Layout example for Phase 5. Free zone names and values are placeholders.',
        columns: ['Free zone A', 'Free zone B', 'Free zone C'],
        highlightColumn: 1,
        rows: [
          { label: 'Visa allocation', values: ['[PLACEHOLDER]', '[PLACEHOLDER]', '[PLACEHOLDER]'] },
          { label: 'Office space required', values: [false, true, false] },
          { label: 'Remote setup possible', values: [true, true, false] },
          { label: 'Typical timeline', values: ['[PLACEHOLDER]', '[PLACEHOLDER]', '[PLACEHOLDER]'] },
        ],
        note: 'Prices and terms as published on [date set in admin]. Registration is carried out by licensed partners and the relevant free zone authority.',
      },
    },
    {
      id: 'stats',
      type: 'stats',
      settings: { tone: 'muted', eyebrow: 'Stats (row)', numbered: true },
      data: {
        title: 'Figures in a band.',
        items: [
          { value: '15', label: 'Years of web & IT experience' },
          { value: '8+', label: 'Years of Shopify development' },
          { value: '8+', label: 'Years of WordPress development' },
          { value: '100+', label: 'WordPress websites delivered' },
        ],
      },
    },
    {
      id: 'stats-table',
      type: 'stats',
      settings: { eyebrow: 'Stats (table)', numbered: true },
      data: {
        title: 'Figures as label/value rows.',
        variant: 'table',
        items: [
          { value: '15 years', label: 'Web and IT industry experience' },
          { value: '8+ years', label: 'Shopify and Shopify Plus development' },
          { value: '100+', label: 'WordPress websites delivered' },
          { value: 'Ahmedabad', label: 'Headquarters in Gujarat, India' },
        ],
      },
    },
    {
      id: 'gallery',
      type: 'gallery',
      settings: { tone: 'muted', eyebrow: 'Gallery', numbered: true },
      data: {
        title: 'Image grid with captions.',
        images: [work.monarch, work.ventive, work.leelphone].map((w) => ({ ...w.desktop, caption: w.name })),
      },
    },
    {
      id: 'calculator',
      type: 'calculator',
      settings: { tone: 'light', eyebrow: 'Calculator', numbered: true },
      data: {
        title: 'UAE setup cost calculator',
        intro: 'Estimate licence, visa and setup costs by free zone. Coming in Phase 5.',
        note: 'Placeholder. Estimates will show prices as published on the date set in the admin.',
      },
    },
    {
      id: 'cta',
      type: 'ctaBanner',
      data: { title: 'CTA banner.', text: 'Closing call to action for any page.', ctas: [{ label: 'Primary action', href: '/contact-us/', variant: 'light' }] },
    },
  ],
};

export const samplePages: Record<string, Page> = Object.fromEntries(
  [homePage, shopifyPage, designSystemPage].map((p) => [p.path, p]),
);

