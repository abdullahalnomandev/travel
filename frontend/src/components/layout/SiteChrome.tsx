"use client";

import { Suspense } from "react";
import type { Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import Footer from "@/components/Footer";
import Header from "@/components/ui/Header";
import MainWithHeaderOffset from "@/components/ui/MainWithHeaderOffset";
import type { Dictionary } from "@/lib/dictionaries";
import { usePathname } from "next/navigation";
import { CookieConsentProvider, CookieConsentUI } from "@/components/common/cookie-consent";

const AUTH_ROUTE_KEYS = new Set(
  Object.values(authPaths)
    .map((p) => p.slice(1))
    .filter((segment) => !segment.includes("/")),
);

function isAuthPathname(pathname: string, lang: Locale): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== lang) return false;
  return AUTH_ROUTE_KEYS.has(parts[1] ?? "");
}

export default function SiteChrome({
  dict,
  lang,
  children,
}: {
  dict: Dictionary;
  lang: Locale;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const authPage = isAuthPathname(pathname, lang);

  if (authPage) {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-white">{children}</div>
    );
  }

  return (
    <CookieConsentProvider>
      <Suspense fallback={null}>
        <Header dict={dict} lang={lang} />
      </Suspense>
      <MainWithHeaderOffset lang={lang}>{children}</MainWithHeaderOffset>
      <Footer dict={dict} lang={lang} />
      <CookieConsentUI />
    </CookieConsentProvider>
  );
}
