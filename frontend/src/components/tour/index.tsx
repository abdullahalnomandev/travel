import { Suspense } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import type { PublicToursPageResult } from "@/lib/tours/public-tours";
import TourSearchListing from "./TourSearchListing";
import { parseTourSearchParams } from "./tour-search";
import { TOUR_BG_LISTING, tourPageShell } from "./tour-layout";

export default function TourSearchPageContent({
  dict,
  lang,
  searchParams,
  initialCatalog,
  initialCatalogParamsKey,
  initialTourLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  searchParams: Record<string, string | string[] | undefined>;
  initialCatalog?: PublicToursPageResult;
  initialCatalogParamsKey?: string;
  initialTourLocations?: string[];
}) {
  const params = parseTourSearchParams(searchParams);
  const rawPage = searchParams.page;
  const pageParam =
    typeof rawPage === "string" ? Number.parseInt(rawPage, 10) : 1;
  const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  return (
    <div className={tourPageShell(TOUR_BG_LISTING)}>
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8">
        <Suspense fallback={null}>
          <TourSearchListing
            dict={dict}
            lang={lang}
            urlSearchParams={params}
            initialPage={initialPage}
            initialCatalog={initialCatalog}
            initialCatalogParamsKey={initialCatalogParamsKey}
            initialTourLocations={initialTourLocations}
          />
        </Suspense>
      </div>
    </div>
  );
}
