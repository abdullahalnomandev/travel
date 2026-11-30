import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { buildPageMetadata, metaDescriptionFromHtml } from "@/lib/seo/metadata";
import TourDetailPageContent from "@/components/tour/TourDetailPageContent";
import TourDetailPageSkeleton from "@/components/tour/TourDetailPageSkeleton";
import { fetchPublicTour } from "@/lib/tours/fetch-public-tour";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import { tourDetailPath } from "@/lib/tours/tour-public-path";

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);

  const apiTour = await fetchPublicTour(id);
  if (!apiTour) {
    notFound();
  }

  const listing = mapApiTourToListing(apiTour);
  const canonicalSegment = listing.slug?.trim();
  if (canonicalSegment && /^\d+$/.test(id) && id !== canonicalSegment) {
    permanentRedirect(localeHref(lang, tourDetailPath(listing)));
  }

  const tourRouteKey = canonicalSegment || id;

  return (
    <Suspense fallback={<TourDetailPageSkeleton />}>
      <TourDetailPageContent dict={dict} lang={lang} tourId={tourRouteKey} />
    </Suspense>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const apiTour = await fetchPublicTour(id);

  if (!apiTour) {
    return buildPageMetadata(dict, "tourNotFound");
  }

  const tour = mapApiTourToListing(apiTour);
  const description =
    metaDescriptionFromHtml(String(apiTour.description ?? "")) ||
    `${tour.title} in ${tour.location}. Book with Nordova Travels.`;

  return buildPageMetadata(dict, "tours", {
    title: tour.title,
    description,
  });
}
