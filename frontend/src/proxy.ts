import { NextRequest, NextResponse } from "next/server";
import { locales, defaultLocale } from "@/lib/dictionaries";
import { hasAuthPresenceCookie } from "@/lib/auth/auth-cookie";
import { isAccountPath, localeFromPathname } from "@/lib/auth/account-route";

const ADMIN_PREFIXES = ["/admin", "/login", "/signup", "/forgot-password", "/reset-password"];

function isAdminOrAuthPath(pathname: string) {
  return ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    const locale = localeFromPathname(pathname) ?? defaultLocale;
    const url = request.nextUrl.clone();
    const suffix = pathname === "/login" ? "" : pathname.slice("/login".length);
    url.pathname = `/${locale}/login${suffix}`;
    return NextResponse.redirect(url);
  }

  if (isAccountPath(pathname) && !hasAuthPresenceCookie(request.headers.get("cookie"))) {
    const locale = localeFromPathname(pathname) ?? "en";
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/login`;
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  if (
    isAdminOrAuthPath(pathname) ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout/") ||
    pathname === "/order-track" ||
    pathname.startsWith("/order-track/")
  ) {
    return NextResponse.next();
  }

  const pathnameHasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (pathnameHasLocale) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico|.*\\..*).*)"],
};
