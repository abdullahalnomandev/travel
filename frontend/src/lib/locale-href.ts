import type { Locale } from "@/lib/dictionaries";

/** Build a locale-aware href for Next.js `<Link>` (client navigation, no full reload). */
export function localeHref(lang: Locale, href: string): string {
  if (href === "/" || href === "") return `/${lang}`;
  if (href.startsWith("#")) return `/${lang}${href}`;
  if (href.startsWith("?")) return `/${lang}${href}`;
  if (href.startsWith("/?")) return `/${lang}${href.slice(1)}`;
  if (href.startsWith("/")) return href.includes(`/${lang}`) ? href : `/${lang}${href}`;
  return `/${lang}/${href}`;
}
