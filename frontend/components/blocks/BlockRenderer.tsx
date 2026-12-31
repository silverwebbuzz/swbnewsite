import type { PageBlock } from '@/lib/types';
import { BlogList } from './BlogList';
import { Calculator } from './Calculator';
import { ContentList } from './ContentList';
import { ComparisonTable } from './ComparisonTable';
import { ContactForm } from './ContactForm';
import { CtaBanner } from './CtaBanner';
import { Directory } from './Directory';
import { Eligibility } from './Eligibility';
import { Faq } from './Faq';
import { Gallery } from './Gallery';
import { Hero } from './Hero';
import { ImageText } from './ImageText';
import { LogoStrip } from './LogoStrip';
import { PortfolioGrid } from './PortfolioGrid';
import { PricingCards } from './PricingCards';
import { RichText } from './RichText';
import { ServiceGrid } from './ServiceGrid';
import { Stats } from './Stats';
import { Steps } from './Steps';
import { Testimonials } from './Testimonials';

/**
 * Renders a page's ordered blocks. Sections with `settings.numbered` get a running number
 * ("01 | About", "02 | Services" …) in page order, like the portfolio page.
 */
export function BlockRenderer({ blocks, path = '/' }: { blocks: PageBlock[]; /** Page path, for list pagination links. */ path?: string }) {
  let n = 0;
  return blocks.map((block) => {
    const number = block.settings?.numbered ? ++n : undefined;
    switch (block.type) {
      case 'hero':
        return <Hero key={block.id} {...block} />;
      case 'logoStrip':
        return <LogoStrip key={block.id} {...block} />;
      case 'serviceGrid':
        return <ServiceGrid key={block.id} {...block} number={number} />;
      case 'steps':
        return <Steps key={block.id} {...block} number={number} />;
      case 'directory':
        return <Directory key={block.id} {...block} number={number} />;
      case 'stats':
        return <Stats key={block.id} {...block} number={number} />;
      case 'comparisonTable':
        return <ComparisonTable key={block.id} {...block} number={number} />;
      case 'pricingCards':
        return <PricingCards key={block.id} {...block} number={number} />;
      case 'testimonials':
        return <Testimonials key={block.id} {...block} number={number} />;
      case 'faq':
        return <Faq key={block.id} {...block} number={number} />;
      case 'ctaBanner':
        return <CtaBanner key={block.id} {...block} />;
      case 'richText':
        return <RichText key={block.id} {...block} number={number} />;
      case 'imageText':
        return <ImageText key={block.id} {...block} number={number} />;
      case 'gallery':
        return <Gallery key={block.id} {...block} number={number} />;
      case 'portfolioGrid':
        return <PortfolioGrid key={block.id} {...block} number={number} />;
      case 'blogList':
        return <BlogList key={block.id} {...block} number={number} />;
      case 'contentList':
        return <ContentList key={block.id} {...block} number={number} basePath={path} />;
      case 'contactForm':
        return <ContactForm key={block.id} {...block} number={number} />;
      case 'calculator':
        return <Calculator key={block.id} {...block} number={number} />;
      case 'eligibility':
        return <Eligibility key={block.id} {...block} number={number} />;
      default: {
        // Unknown block types from a newer CMS are skipped rather than breaking the page.
        const unknown: never = block;
        void unknown;
        return null;
      }
    }
  });
}
