"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { siteHeaderOffset } from "@/lib/site-header-offset";

export const HEADER_OFFSET_CLASS = siteHeaderOffset.main;

export default function MainWithHeaderOffset({
  lang,
  children,
  className,
}: {
  lang: Locale;
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const isHome =
    pathname === `/${lang}` || pathname === `/${lang}/` || pathname === "/";

  return (
    <main
      className={cn(
        "min-w-0 flex-1 overflow-x-clip",
        !isHome && HEADER_OFFSET_CLASS,
        className,
      )}
    >
      {children}
    </main>
  );
}
