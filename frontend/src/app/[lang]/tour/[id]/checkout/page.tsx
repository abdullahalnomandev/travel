import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { localeHref } from "@/lib/locale-href";
import { parseTourCheckoutSearchParams } from "@/lib/tour/booking";
import { parseTourCheckoutUrlContext } from "@/lib/tour/parse-tour-checkout-context";
import { toTourDateValue, stripTourCalendarDay } from "@/lib/tours/tour-availability-dates";
import { fetchPublicTour } from "@/lib/tours/fetch-public-tour";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import { tourDetailPath, tourPathSegment } from "@/lib/tours/tour-public-path";
import TourCheckoutFlow from "@/components/tour/TourCheckoutFlow";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const dict = getDictionary(asLocale(rawLang));
  const apiTour = await fetchPublicTour(id);
  if (!apiTour) {
    return buildPageMetadata(dict, "tourCheckout");
  }
  const tour = mapApiTourToListing(apiTour);
  return buildPageMetadata(dict, "tourCheckout", {
    title: `Checkout — ${tour.title}`,
  });
}

export default async function TourCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const sp = await searchParams;
  const apiTour = await fetchPublicTour(id);
  if (!apiTour) {
    notFound();
  }
  const tour = mapApiTourToListing(apiTour);

  const canonicalSegment = tour.slug?.trim();
  if (canonicalSegment && /^\d+$/.test(id) && id !== canonicalSegment) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(sp)) {
      if (value === undefined) continue;
      const v = Array.isArray(value) ? value[0] : value;
      if (v != null && v !== "") qs.set(key, v);
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    permanentRedirect(
      `${localeHref(lang, `${tourDetailPath(tour)}/checkout`)}${suffix}`,
    );
  }

  const tourRouteKey = tourPathSegment(tour);

  const { date, guests } = parseTourCheckoutSearchParams(sp);
  if (!date || date < new Date(new Date().setHours(0, 0, 0, 0))) {
    redirect(localeHref(lang, tourDetailPath(tour)));
  }

  const checkoutContext = parseTourCheckoutUrlContext(sp);
  const tourDateStr = toTourDateValue(stripTourCalendarDay(date));
  const paymentCancelled = spValue(sp, "cancelled") === "1";

  return (
    <TourCheckoutFlow
      dict={dict}
      lang={lang}
      tour={tour}
      tourId={tourRouteKey}
      tourDate={date}
      tourDateStr={tourDateStr}
      guests={guests}
      checkoutContext={checkoutContext}
      paymentCancelled={paymentCancelled}
    />
  );
}

function spValue(
  sp: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = sp[key];
  return Array.isArray(raw) ? raw[0] : raw;
}
