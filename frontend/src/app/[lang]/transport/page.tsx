import type { Metadata } from "next";
import { createDefaultTourFilters } from "@/components/tour/tour-listings";
import TransportSearchPageContent from "@/components/transport";
import { parseTransferSearchParams } from "@/components/transfer/transfer-search";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { fetchPublicToursPage, fetchTourFacets } from "@/lib/tours/public-tours";
import {
  buildTransferListingApiParams,
  transferListingParamsKey,
} from "@/lib/transfers/transfer-listing-api-params";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "transport");
}

export default async function TransportPage({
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
  const parsed = parseTransferSearchParams(sp);
  const rawPage = sp.page;
  const pageParam =
    typeof rawPage === "string" ? Number.parseInt(rawPage, 10) : 1;
  const initialPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const filters = createDefaultTourFilters(dict);
  const initialApiParams = buildTransferListingApiParams({
    page: initialPage,
    search: parsed.q ?? "",
    transfer: parsed,
    sort: "title",
    filters,
    dict,
  });
  const [initialCatalog, tourFacets] = await Promise.all([
    fetchPublicToursPage(initialApiParams),
    fetchTourFacets(),
  ]);

  return (
    <TransportSearchPageContent
      dict={dict}
      lang={lang}
      searchParams={sp}
      initialCatalog={initialCatalog}
      initialCatalogParamsKey={transferListingParamsKey(initialApiParams)}
      initialTransferLocations={tourFacets.transfer_locations ?? []}
    />
  );
}
