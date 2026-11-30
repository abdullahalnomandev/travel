"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { asLocale, defaultLocale, getDictionary } from "@/lib/dictionaries";
import TourDetailBackLink from "@/components/tour/TourDetailBackLink";
import { TOUR_BG_LISTING, tourPageShell } from "@/components/tour/tour-layout";
import { localeHref } from "@/lib/locale-href";

export default function TourNotFound() {
  const params = useParams<{ lang?: string }>();
  const lang = asLocale(typeof params?.lang === "string" ? params.lang : defaultLocale);
  const dict = getDictionary(lang);
  const d = dict.tourPage.detail;

  return (
    <div className={tourPageShell(TOUR_BG_LISTING)}>
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <TourDetailBackLink dict={dict} lang={lang} />
        <h1 className="mt-8 font-heading text-2xl font-semibold text-zinc-900">
          {d.notFoundTitle}
        </h1>
        <p className="mt-3 text-sm text-zinc-600">{d.notFoundBody}</p>
        <Link
          href={localeHref(lang, "/tour")}
          className="mt-8 inline-flex cursor-pointer rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white"
        >
          {d.backToTours}
        </Link>
      </div>
    </div>
  );
}
