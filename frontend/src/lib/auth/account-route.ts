import { locales, type Locale } from "@/lib/dictionaries";

export function localeFromPathname(pathname: string): Locale | null {
  const segment = pathname.split("/").filter(Boolean)[0];
  return (locales as readonly string[]).includes(segment ?? "")
    ? (segment as Locale)
    : null;
}

export function isAccountPath(pathname: string): boolean {
  const locale = localeFromPathname(pathname);
  if (!locale) return false;
  const rest = pathname.slice(`/${locale}`.length);
  return rest === "/account" || rest.startsWith("/account/");
}
