/**
 * Content types shared by the block renderer and the CMS API (Phase 3).
 * The Laravel API returns pages as ordered `blocks`, each `{ id, type, data, settings }`.
 */

export type ImageRef = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Cta = {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'light' | 'outline-light';
  external?: boolean;
};

export type Tone = 'light' | 'muted' | 'dark';

export type BlockSettings = {
  tone?: Tone;
  /** Small label above the heading, e.g. "Our services". */
  eyebrow?: string;
  /** Show a running section number ("03") before the eyebrow. */
  numbered?: boolean;
  /** HTML id for in-page links. */
  anchor?: string;
};

type Block<T extends string, D> = { id: string; type: T; data: D; settings?: BlockSettings };

export type HeroBlock = Block<'hero', {
  title: string;
  lead?: string;
  ctas?: Cta[];
  stats?: { value: string; label: string }[];
  /** "showcase" = tilted project screenshots, "image" = single image, none = text only. */
  media?:
    | { kind: 'showcase'; images: ImageRef[] }
    | { kind: 'image'; image: ImageRef }
    /** "Choose your path" card: routes visitors to the right service from the first screen. */
    | { kind: 'paths'; title: string; items: { label: string; text: string; href: string; icon: IconName; badge?: string }[] };
  breadcrumbs?: { label: string; href?: string }[];
  note?: string;
  /** Full-bleed photo behind the hero, dimmed so the copy stays readable. */
  background?: ImageRef | null;
}>;

export type LogoStripBlock = Block<'logoStrip', {
  title?: string;
  items: { name: string; image?: ImageRef }[];
}>;

export type ServiceGridBlock = Block<'serviceGrid', {
  title: string;
  intro?: string;
  variant?: 'cards' | 'lists' | 'feature' | 'tiles';
  columns?: 2 | 3 | 4;
  /** Small print under the grid (e.g. the UAE referral wording). */
  note?: string;
  /** "tiles": optional headed groups; each group lists its items compactly. */
  groups?: { title: string; intro?: string; tone?: 'brand' | 'neutral'; /** Word after the item count; defaults to "services". */ unit?: string; items: ServiceGridItem[] }[];
  items: ServiceGridItem[];
}>;

export type ServiceGridItem = {
    title: string;
    text?: string;
    href?: string;
    icon?: IconName;
    links?: { label: string; href: string }[];
    badge?: string;
    ctas?: Cta[];
    /** Photo across the top of the card ("cards" variant only). */
    image?: ImageRef | null;
};

/** Directory of places (e.g. UAE free zones by emirate) with headline figures. */
export type DirectoryBlock = Block<'directory', {
  title: string;
  intro?: string;
  stats?: { value: string; label: string }[];
  groups: { title: string; items: { label: string; href?: string }[] }[];
  note?: string;
  ctas?: Cta[];
  /** Dimmed photo behind a dark section. */
  background?: ImageRef | null;
}>;

export type StepsBlock = Block<'steps', {
  title: string;
  intro?: string;
  steps: { title: string; text: string }[];
}>;

export type StatsBlock = Block<'stats', {
  title?: string;
  intro?: string;
  variant?: 'row' | 'table';
  items: { value: string; label: string }[];
}>;

export type ComparisonTableBlock = Block<'comparisonTable', {
  title: string;
  intro?: string;
  columns: string[];
  highlightColumn?: number;
  rows: { label: string; values: (string | boolean)[] }[];
  note?: string;
}>;

export type PricingCardsBlock = Block<'pricingCards', {
  title: string;
  intro?: string;
  currency?: string;
  plans: {
    name: string;
    price?: string;
    period?: string;
    description?: string;
    features: string[];
    cta: Cta;
    featured?: boolean;
  }[];
  /** ISO date the prices were published; rendered as "Prices as published on …". */
  publishedOn?: string;
  disclaimer?: string;
}>;

export type TestimonialsBlock = Block<'testimonials', {
  title: string;
  items: { quote: string; name: string; role?: string; company?: string; rating?: number }[];
}>;

export type FaqBlock = Block<'faq', {
  title: string;
  intro?: string;
  items: { question: string; answer: string }[];
}>;

export type CtaBannerBlock = Block<'ctaBanner', {
  title: string;
  text?: string;
  ctas: Cta[];
}>;

export type RichTextBlock = Block<'richText', {
  title?: string;
  /** Sanitised HTML from the CMS. */
  html: string;
  /** Photo under the heading in the left column (only when there is a title). */
  image?: ImageRef | null;
}>;

export type ImageTextBlock = Block<'imageText', {
  title: string;
  body: string[];
  bullets?: string[];
  image: ImageRef;
  imageSide?: 'left' | 'right';
  ctas?: Cta[];
}>;

export type GalleryBlock = Block<'gallery', {
  title?: string;
  images: (ImageRef & { caption?: string })[];
}>;

export type PortfolioGridBlock = Block<'portfolioGrid', {
  title: string;
  intro?: string;
  items: {
    name: string;
    category: string;
    domain?: string;
    href?: string;
    desktop: ImageRef;
    mobile?: ImageRef;
  }[];
  cta?: Cta;
}>;

export type BlogListBlock = Block<'blogList', {
  title: string;
  intro?: string;
  posts: { title: string; href: string; excerpt: string; date: string; category: string; readingMinutes?: number }[];
  cta?: Cta;
}>;

/** A post, case study or Q&A as a listing card (contentList block, related lists). */
export type ContentCard = {
  title: string;
  href: string;
  excerpt?: string;
  date?: string;
  image?: ImageRef;
  /** Category, industry or topic. */
  label?: string;
  readingMinutes?: number;
};

export type ContentSource = 'post' | 'caseStudy' | 'question';

/** Automatic, paginated list (listing pages and archives). Page N lives at <path>page/N/. */
export type ContentListBlock = Block<'contentList', {
  title?: string;
  intro?: string;
  source: ContentSource;
  perPage: number;
  items: ContentCard[];
  pagination: { page: number; lastPage: number; total: number };
}>;

export type FormField = {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'select' | 'textarea' | 'number';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  autoComplete?: string;
  half?: boolean;
};

export type ContactFormBlock = Block<'contactForm', {
  title: string;
  intro?: string;
  /** Which CMS form definition this posts to (Phase 3). */
  formKey: string;
  fields: FormField[];
  submitLabel: string;
  successMessage?: string;
  consent?: string;
  aside?: { label: string; value: string; href?: string }[];
  /** Dimmed photo behind a dark section. */
  background?: ImageRef | null;
}>;

export type CalculatorOption = { key: string; label: string };

/** One cost item. "amount" is set only when the admin holds a fee with its publication date. */
export type CalculatorLine = {
  label: string;
  routes?: string[];
  offices?: string[];
  per: 'company' | 'visa';
  amount?: number;
  /** Only when at least one visa is chosen (e.g. the establishment card). */
  visasOnly?: boolean;
};

export type CalculatorBlock = Block<'calculator', {
  title: string;
  intro?: string;
  note?: string;
  currency?: string;
  /** ISO date the amounts were published; set from Settings when any line has an amount. */
  publishedOn?: string;
  /** Anchor of the quote form on the same page. */
  formAnchor?: string;
  /** Step 1 choices; without them the step is skipped. */
  activities?: { label: string; text?: string }[];
  /** Step 2: why the visitor is setting up. */
  reasons?: string[];
  /** Form of the last step. "fields" is filled in by the CMS while the form accepts submissions. */
  formKey?: string;
  fields?: FormField[];
  submitLabel?: string;
  consent?: string;
  routes?: CalculatorOption[];
  offices?: CalculatorOption[];
  lines?: CalculatorLine[];
}>;

/** One answer of the eligibility check: how it affects the result, and the reason shown for it. */
export type EligibilityOption = { label: string; result: 'yes' | 'maybe' | 'no'; note?: string };

export type EligibilityRoute = {
  label: string;
  text?: string;
  /** How long the visa is issued for, as published. */
  term?: string;
  /** A route without questions ("Not sure") goes straight to the contact form. */
  questions?: { label: string; options: EligibilityOption[] }[];
  documents?: string[];
};

export type EligibilityBlock = Block<'eligibility', {
  title: string;
  intro?: string;
  note?: string;
  /** Lead "service" value and the first question. */
  service?: string;
  question?: string;
  routes: EligibilityRoute[];
  formKey?: string;
  fields?: FormField[];
  submitLabel?: string;
  consent?: string;
}>;

export type PageBlock =
  | HeroBlock
  | LogoStripBlock
  | ServiceGridBlock
  | StepsBlock
  | DirectoryBlock
  | StatsBlock
  | ComparisonTableBlock
  | PricingCardsBlock
  | TestimonialsBlock
  | FaqBlock
  | CtaBannerBlock
  | RichTextBlock
  | ImageTextBlock
  | GalleryBlock
  | PortfolioGridBlock
  | BlogListBlock
  | ContentListBlock
  | ContactFormBlock
  | CalculatorBlock
  | EligibilityBlock;

export type Seo = {
  title: string;
  description: string;
  canonical?: string;
  robots?: { index: boolean; follow: boolean };
  ogImage?: ImageRef;
};

export type ContentType = 'page' | 'post' | 'caseStudy' | 'question' | 'archive';

export type TermLink = { name: string; path: string };

export type AuthorProfile = {
  name: string;
  jobTitle?: string;
  bio?: string;
  photo?: ImageRef;
  links?: { label: string; url: string }[];
};

export type ContentMeta = {
  categories?: TermLink[];
  tags?: TermLink[];
  readingMinutes?: number;
  author?: AuthorProfile;
  topic?: string;
  client?: string;
  industry?: string;
  technologies?: string[];
  facts?: { label: string; value: string }[];
  websiteUrl?: string;
};

export type Page = {
  type: ContentType;
  /** Page kind from the CMS (page, service, hire, uae, legal); null for other types. */
  kind?: 'page' | 'service' | 'hire' | 'uae' | 'legal' | null;
  path: string;
  title: string;
  excerpt?: string | null;
  seo: Seo;
  blocks: PageBlock[];
  featuredImage?: ImageRef | null;
  meta?: ContentMeta | null;
  related?: ContentCard[];
  publishedAt?: string | null;
  updatedAt?: string | null;
};

export type MenuItem = {
  label: string;
  href: string;
  description?: string;
  groups?: { title: string; links: { label: string; href: string; description?: string }[] }[];
  featured?: { title: string; text: string; href: string; cta: string };
  /** Strip along the bottom of a mega panel: a short prompt and one call to action. */
  footer?: { text: string; cta: Cta };
};

export type SiteSettings = {
  /** robots.txt lists, edited in admin Settings. */
  robotsAiBlocked?: string[];
  robotsAiAllowed?: string[];
  robotsDisallow?: string[];
  name: string;
  legalName: string;
  url: string;
  logo: { src: string; width: number; height: number; alt: string };
  email: string;
  phones: { label: string; value: string; href: string }[];
  whatsapp?: string;
  address: string;
  social: { label: string; href: string }[];
  disclaimer: string;
  primaryCta: Cta;
};

export type IconName =
  | 'arrow-right'
  | 'arrow-up-right'
  | 'check'
  | 'plus'
  | 'menu'
  | 'close'
  | 'chevron-down'
  | 'phone'
  | 'mail'
  | 'whatsapp'
  | 'star'
  | 'calculator'
  | 'code'
  | 'cart'
  | 'mobile'
  | 'spark'
  | 'chart'
  | 'shield'
  | 'globe'
  | 'layers'
  | 'workflow'
  | 'building'
  | 'document'
  | 'wallet'
  | 'id-card'
  | 'bank'
  | 'users'
  | 'briefcase'
  | 'receipt'
  | 'refresh'
  | 'office'
  | 'headset'
  | 'palette'
  | 'database'
  | 'truck'
  | 'home'
  | 'heart'
  | 'utensils'
  | 'graduation'
  | 'factory'
  | 'megaphone'
  | 'gem'
  | 'plane'
  | 'map-pin'
  | 'search';
