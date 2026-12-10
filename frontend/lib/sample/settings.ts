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

/** Main menu. Links only to URLs kept in docs/content-plan.csv, plus the new UAE pages (Phase 5). */
export const mainMenu: MenuItem[] = [
  {
    label: 'UAE business setup',
    href: '/uae/',
    groups: [
      {
        title: 'UAE business setup',
        links: [
          {
            label: 'UAE company setup for Indian founders',
            href: '/uae/company-setup-for-indian-founders/',
            description: 'Free zone comparison, cost planning and documentation support.',
          },
          {
            label: 'Free zone recommendation',
            href: '/uae/company-setup-for-indian-founders/#recommendation',
            description: 'Suitable free zones and a cost plan for your activity.',
          },
          {
            label: 'Free zone and business-setup software',
            href: '/uae/free-zone-software/',
            description: 'Automation for free zones and setup consultancies.',
          },
        ],
      },
    ],
    featured: {
      title: 'Free zone recommendation',
      text: 'Tell us your activity, visas, budget and timeline. We reply with suitable free zones and a cost plan.',
      href: '/uae/company-setup-for-indian-founders/#recommendation',
      cta: 'Get my recommendation',
    },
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
    ],
    featured: {
      title: 'All services',
      text: 'Web, ecommerce, mobile, AI and marketing, delivered by platform specialists.',
      href: '/services/',
      cta: 'View all services',
    },
  },
  {
    label: 'Hire developers',
    href: '/hire-dedicated-developers/',
    groups: [
      {
        title: 'Dedicated developers',
        links: [
          { label: 'Shopify developers', href: '/hire-shopify-developers/' },
          { label: 'WordPress developers', href: '/hire-wordpress-developers/' },
          { label: 'WooCommerce developers', href: '/hire-woocommerce-developers/' },
          { label: 'Magento developers', href: '/hire-magento-developers/' },
          { label: 'Laravel developers', href: '/hire-laravel-developers/' },
          { label: 'PHP developers', href: '/hire-php-developers/' },
          { label: 'Vue.js developers', href: '/hire-vuejs-developers/' },
          { label: 'Angular developers', href: '/hire-angular-developers/' },
        ],
      },
    ],
    featured: {
      title: 'Dedicated teams',
      text: 'Add experienced developers to your team, full time or part time.',
      href: '/hire-dedicated-developers/',
      cta: 'How hiring works',
    },
  },
  { label: 'Work', href: '/portfolio/' },
  { label: 'Insights', href: '/blog/' },
  {
    label: 'Company',
    href: '/about-us/',
    groups: [
      {
        title: 'Company',
        links: [
          { label: 'About us', href: '/about-us/' },
          { label: 'Our process', href: '/process/' },
          { label: 'Team', href: '/team/' },
          { label: 'Careers', href: '/career/' },
          { label: 'Case studies', href: '/case-study/' },
        ],
      },
    ],
  },
];

export const footerMenu: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'UAE business setup',
    links: [
      { label: 'Free zone software', href: '/uae/free-zone-software/' },
      { label: 'Company setup for Indian founders', href: '/uae/company-setup-for-indian-founders/' },
    ],
  },
  {
    title: 'IT services',
    links: [
      { label: 'Shopify development', href: '/services/shopify-development-company/' },
      { label: 'WordPress development', href: '/services/wordpress-development-company/' },
      { label: 'Website development', href: '/services/website-development/' },
      { label: 'Mobile app development', href: '/services/mobile-app-development/' },
      { label: 'AI development', href: '/services/artificial-intelligence-development-company/' },
      { label: 'SEO services', href: '/services/seo-company-in-india/' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about-us/' },
      { label: 'Portfolio', href: '/portfolio/' },
      { label: 'Case studies', href: '/case-study/' },
      { label: 'Insights', href: '/blog/' },
      { label: 'Careers', href: '/career/' },
      { label: 'Contact', href: '/contact-us/' },
    ],
  },
];

export const legalLinks = [
  { label: 'Terms and conditions', href: '/termsandconditions/' },
  { label: 'Refund and cancellation', href: '/refundandcancellation/' },
];
