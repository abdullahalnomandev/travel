import { createDefaultTourFilters } from "@/components/tour/tour-listings";
import {
  parseTourGuestCount,
  parseTourSearchParams,
} from "@/components/tour/tour-search";
import TourSearchPageContent from "@/components/tour";
import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildTourListingApiParams,
  tourListingParamsKey,
} from "@/lib/tours/tour-listing-api-params";
import { fetchPublicToursPage, fetchTourFacets } from "@/lib/tours/public-tours";

export default async function TourPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const sp = await searchParams;
  const parsed = parseTourSearchParams(sp);
  const rawPage = sp.page;
  const pageParam =
    typeof rawPage === "string" ? Number.parseInt(rawPage, 10) : 1;
  const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const filters = createDefaultTourFilters(dict);
  const initialApiParams = buildTourListingApiParams({
    page: initialPage,
    search: parsed.q ?? "",
    location: parsed.location?.trim() ?? "",
    category: parsed.category?.trim(),
    guests: parseTourGuestCount(parsed.guests),
    sort: "title",
    filters,
    dict,
  });
  const [initialCatalog, tourFacets] = await Promise.all([
    fetchPublicToursPage(initialApiParams),
    fetchTourFacets(),
  ]);

  return (
    <TourSearchPageContent
      dict={dict}
      lang={lang}
      searchParams={sp}
      initialCatalog={initialCatalog}
      initialCatalogParamsKey={tourListingParamsKey(initialApiParams)}
      initialTourLocations={tourFacets.locations ?? []}
    />
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const dict = getDictionary(asLocale(rawLang));
  return buildPageMetadata(dict, "tours");
}
