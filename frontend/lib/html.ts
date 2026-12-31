/**
 * Prepares the tables of CMS HTML for display:
 * - each table gets a box that scrolls sideways, so wide tables never stretch the page;
 * - an empty header cell (the blank top-left corner) becomes a plain cell, because screen readers
 *   announce an empty header as if it named the column.
 */
export function scrollableTables(html: string): string {
  return html.replace(/<table[\s>][\s\S]*?<\/table>/gi, (table) => {
    const cells = table.replace(/<th(?:\s[^>]*)?>(?:\s|&nbsp;|<br\s*\/?>)*<\/th>/gi, '<td></td>');
    return `<div class="table-scroll" role="group" aria-label="Table" tabindex="0">${cells}</div>`;
  });
}
