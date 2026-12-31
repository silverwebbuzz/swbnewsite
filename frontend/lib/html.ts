/** Wraps each table of CMS HTML in a box that scrolls sideways, so wide tables never stretch the page. */
export function scrollableTables(html: string): string {
  return html.replace(/<table[\s>][\s\S]*?<\/table>/gi, (table) => `<div class="table-scroll" role="group" aria-label="Table" tabindex="0">${table}</div>`);
}
