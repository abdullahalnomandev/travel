"use client";

import Link from "next/link";
import { useMemo } from "react";
import { IconLoader2 } from "@tabler/icons-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { authPaths } from "@/lib/auth/paths";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useGetFavoriteToursQuery } from "@/redux/fetures/tours/publicToursApi";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import TourListingCard from "@/components/tour/TourListingCard";

export default function SavedToursPage({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.account.savedTours;
  const { token, isReady } = useAuthToken();
  const {
    data: favoriteRows,
    isLoading,
    isError,
    refetch,
  } = useGetFavoriteToursQuery(undefined, { skip: !token });

  const tours = useMemo(() => {
    const rows = Array.isArray(favoriteRows) ? favoriteRows : [];
    return rows
      .map((row) => mapApiTourToListing(row as Record<string, unknown>))
      .filter((tour) => tour.id && tour.title);
  }, [favoriteRows]);

  const browseHref = localeHref(lang, "/tour");
  const loginHref = localeHref(lang, authPaths.login);
  const showLoading = !isReady || (Boolean(token) && isLoading);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            {t.title}
          </h1>
          <p className="mt-2 text-sm text-zinc-500 sm:text-base">{t.subtitle}</p>
          {!showLoading && token && tours.length > 0 ? (
            <p className="mt-1 text-xs font-medium text-zinc-400">
              {tours.length} {tours.length === 1 ? t.countOne : t.countMany}
            </p>
          ) : null}
        </div>
        {tours.length > 0 ? (
          <Link
            href={browseHref}
            className="text-sm font-semibold text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
          >
            {t.browseTours}
          </Link>
        ) : null}
      </header>

      {!token && isReady ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-12 text-center">
          <p className="text-sm text-zinc-600 sm:text-base">{t.signInRequired}</p>
          <Link
            href={loginHref}
            className="mt-5 inline-flex rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
          >
            {t.signIn}
          </Link>
        </div>
      ) : showLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
          <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
          <span className="text-sm">{t.loading}</span>
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-12 text-center">
          <p className="text-sm text-red-800">{t.loadError}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 cursor-pointer text-sm font-semibold text-red-900 underline underline-offset-2"
          >
            {t.retry}
          </button>
        </div>
      ) : tours.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-12 text-center">
          <p className="text-sm text-zinc-600 sm:text-base">{t.empty}</p>
          <Link
            href={browseHref}
            className="mt-5 inline-flex rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
          >
            {t.browseTours}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {tours.map((tour) => (
            <li key={tour.id} className="min-h-0">
              <TourListingCard
                tour={tour}
                dict={dict}
                lang={lang}
                alwaysShowFavorite
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
