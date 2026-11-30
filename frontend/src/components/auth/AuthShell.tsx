"use client";

import type { Dictionary, Locale } from "@/lib/dictionaries";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";
import GuestAuthGuard from "./GuestAuthGuard";

export default function AuthShell({
  lang,
  title,
  subtitle,
  children,
  footer,
}: {
  dict: Dictionary;
  lang: Locale;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <GuestAuthGuard lang={lang}>
      <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 sm:py-16">
        <div className="w-full max-w-[400px]">
          <header className="mb-8 text-center sm:mb-10">
            <h1 className={ty.sectionTitle}>{title}</h1>
            <p className={cn(ty.bodySm, "mt-2")}>{subtitle}</p>
          </header>

          {children}

          {footer ? (
            <div className="mt-8 text-center text-sm text-zinc-600">{footer}</div>
          ) : null}
        </div>
      </div>
    </GuestAuthGuard>
  );
}
