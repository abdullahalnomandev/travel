import { Suspense } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import type { PublicToursPageResult } from "@/lib/tours/public-tours";
import { TOUR_BG_LISTING, tourPageShell } from "@/components/tour/tour-layout";
import { parseTransferSearchParams } from "@/components/transfer/transfer-search";
import TransportSearchListing from "./TransportSearchListing";

export default function TransportSearchPageContent({
  dict,
  lang,
  searchParams,
  initialCatalog,
  initialCatalogParamsKey,
  initialTransferLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  searchParams: Record<string, string | string[] | undefined>;
  initialCatalog?: PublicToursPageResult;
  initialCatalogParamsKey?: string;
  initialTransferLocations?: string[];
}) {
  const params = parseTransferSearchParams(searchParams);
  const rawPage = searchParams.page;
  const pageParam =
    typeof rawPage === "string" ? Number.parseInt(rawPage, 10) : 1;
  const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  return (
    <div className={tourPageShell(TOUR_BG_LISTING)}>
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-4 sm:px-6 sm:pb-16 sm:pt-8 lg:px-8">
        <Suspense fallback={null}>
          <TransportSearchListing
            dict={dict}
            lang={lang}
            urlSearchParams={params}
            initialPage={initialPage}
            initialCatalog={initialCatalog}
            initialCatalogParamsKey={initialCatalogParamsKey}
            initialTransferLocations={initialTransferLocations}
          />
        </Suspense>
      </div>
    </div>
  );
}
