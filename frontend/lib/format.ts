/** "2026-12-09" -> "9 December 2026" (en-GB, stable on server and client). */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href) && !href.startsWith('https://www.silverwebbuzz.com');
}
