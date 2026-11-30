"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import AccountAuthGuard from "./AccountAuthGuard";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";

const navItems = [
  { key: "bookings" as const, path: authPaths.bookings },
  { key: "transactions" as const, path: authPaths.transactions },
  { key: "reviews" as const, path: authPaths.reviews },
  { key: "savedTours" as const, path: authPaths.savedTours },
  { key: "profile" as const, path: authPaths.profile },
];

/** Account sub-nav below the main site header (Bookings / Profile). */
export default function AccountShell({
  dict,
  lang,
  children,
}: {
  dict: Dictionary;
  lang: Locale;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = dict.account.nav;

  const labels = {
    bookings: t.bookings,
    transactions: t.transactions,
    reviews: t.reviews,
    savedTours: t.savedTours,
    profile: t.profile,
  };
  const brand = dict.hero.name;
  const brandMain = brand.replace(/Tour$/i, "");
  const brandAccent = brand.match(/Tour$/i) ? "Tour" : "";

  return (
    <AccountAuthGuard lang={lang}>
      <div className="flex flex-1 flex-col">
        <div className=" bg-[#f6f6f6]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
            <nav className="flex flex-wrap items-center gap-6 sm:gap-10" aria-label="Account">
              {navItems.map(({ key, path }) => {
                const href = localeHref(lang, path);
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={key}
                    href={href}
                    className={cn(
                      "text-base font-bold tracking-tight transition-colors sm:text-lg",
                      active ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-800",
                    )}
                  >
                    {labels[key]}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
        <div className="flex-1 bg-white">
          <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">{children}</div>
        </div>
      </div>
    </AccountAuthGuard>
  );
}
