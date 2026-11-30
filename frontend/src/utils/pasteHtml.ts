import { sanitizeTourHtml } from "@/utils/htmlContent";

/**
 * Strips Word/Docs chrome so TipTap can keep headings, lists, and links on paste.
 */
export function normalizePastedHtml(html: string): string {
  let out = sanitizeTourHtml(html);

  out = out
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<meta[^>]*>/gi, "")
    .replace(/<div[^>]*>/gi, "<p>")
    .replace(/<\/div>/gi, "</p>")
    .replace(/<span[^>]*>/gi, "")
    .replace(/<\/span>/gi, "")
    .replace(/<font[^>]*>/gi, "")
    .replace(/<\/font>/gi, "")
    .replace(/\s(style|class|id|data-[a-z-]+)="[^"]*"/gi, "")
    .replace(/\s(style|class|id|data-[a-z-]+)='[^']*'/gi, "")
    .replace(/<p>\s*<\/p>/gi, "")
    .replace(/&nbsp;/g, " ");

  return out.trim();
}
