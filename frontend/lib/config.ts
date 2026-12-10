/** Canonical public origin (no trailing slash). Deployment config, not CMS content. */
export const SITE_URL = (process.env.SITE_URL ?? 'https://www.silverwebbuzz.com').replace(/\/$/, '');
