import type { ImageRef } from '@/lib/types';

/** Project screenshots from the live /portfolio/ page (copied to /public/sample/work for Phase 2). */
const shot = (slug: string, name: string): { desktop: ImageRef; mobile: ImageRef } => ({
  desktop: { src: `/sample/work/${slug}-desktop.jpg`, alt: `${name} website, desktop view`, width: 1280, height: 800 },
  mobile: { src: `/sample/work/${slug}-mobile.jpg`, alt: `${name} website, mobile view`, width: 416, height: 900 },
});

export const work = {
  faoschwarz: { name: 'FAO Schwarz', category: 'Shopify · Toys and gifts', domain: 'faoschwarz.com', ...shot('faoschwarz', 'FAO Schwarz') },
  tracki: { name: 'Tracki', category: 'Shopify · GPS tracking devices', domain: 'tracki.com', ...shot('tracki', 'Tracki') },
  samhi: { name: 'SAMHI Hotels', category: 'WordPress · Hospitality', domain: 'samhi.co.in', ...shot('samhi', 'SAMHI Hotels') },
  zestandbark: { name: 'Zest & Bark', category: 'WordPress · Canine wellness', domain: 'zestandbark.co.uk', ...shot('zestandbark', 'Zest & Bark') },
  monarch: { name: 'Monarch Studios LA', category: 'WordPress · Production studios', domain: 'monarchstudiosla.com', ...shot('monarch', 'Monarch Studios LA') },
  ventive: { name: 'Ventive Hospitality', category: 'WordPress · Hospitality', domain: 'ventivehospitality.com', ...shot('ventive', 'Ventive Hospitality') },
  leelphone: { name: 'Leelphone', category: 'WordPress · Child-safe phones', domain: 'leelphone.com', ...shot('leelphone', 'Leelphone') },
  peteora: { name: 'Peteora', category: 'Ecommerce', ...shot('peteora', 'Peteora') },
};

/** Desktop shots for the hero collage. */
export const showcase: ImageRef[] = [work.samhi, work.monarch, work.zestandbark, work.peteora, work.ventive, work.tracki].map((w) => w.desktop);

/** Real client quotes from the live site (service pages, "What client says"). */
export const testimonials = [
  { quote: 'They have been very upfront in every situation and have done their best to solve urgent issues that arose.', name: 'Amber Blake', role: 'Manager', company: 'BOP Parts' },
  { quote: 'They’re genuine. Their team is small enough to be responsive, yet large enough to have expertise.', name: 'Saranjit Arora', role: 'Founder', company: 'Milan Digital' },
  { quote: 'They truly work with you through any hiccups that arise and do it with unbridled professionalism.', name: 'Brielle Benton', role: 'Founder', company: 'NYCWN' },
  { quote: 'I’m impressed with everything they’ve delivered, and they’re really good to work with.', name: 'Christer Grevæg', role: 'CEO', company: 'Ferd Media AS' },
  { quote: 'They demonstrated their prowess by delivering remarkable functionalities. The team delivered everything ahead of schedule and displayed a high level of technical expertise.', name: 'Anonymous', role: 'Healthcare', company: 'Eden Holisticpet' },
  { quote: 'Silver Webbuzz is the best in terms of technical knowledge, development experience, and programming.', name: 'Anonymous', role: 'Project Management', company: 'Nonprofit educational organisation' },
];

export const contactAside = [
  { label: 'India', value: '+91 82 0045 5497', href: 'tel:+918200455497' },
  { label: 'USA', value: '+1 415 792 1109', href: 'tel:+14157921109' },
  { label: 'Email', value: 'info@silverwebbuzz.com', href: 'mailto:info@silverwebbuzz.com' },
  { label: 'WhatsApp', value: '+91 82 0045 5497', href: 'https://wa.me/918200455497' },
  { label: 'Office', value: 'Ahmedabad, Gujarat, India' },
];
