import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/config';

/**
 * robots.txt. Owner decision 2026-12-09 (docs/requirements.md §3): allow AI search and
 * user-triggered fetchers, block AI training crawlers.
 * Until launch, a non-production deployment must disallow everything (handled in Phase 6 via env).
 */
const AI_TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Meta-ExternalAgent',
  'Bytespider',
  'Amazonbot',
  'cohere-training-data-crawler',
  'Diffbot',
];

const AI_SEARCH_BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'];

const PRIVATE = ['/swbadmin', '/api/', '/design-system/', '/preview/', '/revalidate'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_TRAINING_BOTS, disallow: '/' },
      { userAgent: AI_SEARCH_BOTS, allow: '/', disallow: PRIVATE },
      { userAgent: '*', allow: '/', disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
