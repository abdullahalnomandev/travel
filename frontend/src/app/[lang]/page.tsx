import type { Metadata } from "next";
import { getDictionary, locales, asLocale } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { fetchPublicSettings } from "@/lib/settings/public-settings";
import HeroBanner from "@/components/HeroBanner";
import ServiceFeaturesSection from "@/components/ServiceFeaturesSection";
import GlobalCoverageSection from "@/components/GlobalCoverageSection";
import DestinationsSection from "@/components/DestinationsSection";
import HomeTourDealsSection from "@/components/HomeTourDealsSection";
import HomeTransferDealsSection from "@/components/HomeTransferDealsSection";
import { fetchHomePageReviews } from "@/lib/reviews/public-home-reviews";
import {
  fetchHomeTourDeals,
  fetchHomeTransferDeals,
  fetchTourFacets,
} from "@/lib/tours/public-tours";
import HowItWorksSection from "@/components/HowItWorksSection";
// import VehicleFleetSection from "@/components/VehicleFleetSection";
import CustomerReviewsSection from "@/components/CustomerReviewsSection";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const dict = getDictionary(asLocale(rawLang));
  const publicSettings = await fetchPublicSettings();
  return buildPageMetadata(dict, "home", undefined, publicSettings?.seo);
}

export default async function Home({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const [homeTourDeals, homeTransferDeals, tourFacets, homeReviews] = await Promise.all([
    fetchHomeTourDeals(10),
    fetchHomeTransferDeals(10),
    fetchTourFacets(),
    fetchHomePageReviews(),
  ]);

  return (
    <>
      <HeroBanner
        dict={dict}
        lang={lang}
        initialTourLocations={tourFacets.locations ?? []}
        initialTransferLocations={tourFacets.transfer_locations ?? []}
      />
      <HomeTransferDealsSection dict={dict} lang={lang} tours={homeTransferDeals} />
      <HowItWorksSection dict={dict} lang={lang} />
      <HomeTourDealsSection dict={dict} lang={lang} tours={homeTourDeals} />
      {/* Vehicle fleet carousel — hidden for now; restore import + component below when needed */}
      {/* <VehicleFleetSection dict={dict} lang={lang} /> */}
      <DestinationsSection dict={dict} lang={lang} />
      <ServiceFeaturesSection dict={dict} lang={lang} />
      <CustomerReviewsSection dict={dict} lang={lang} homeReviews={homeReviews} />
    </>
  );
}


