"use client";

import type { Dictionary, Locale } from "@/lib/dictionaries";
import type { TourListing } from "@/components/tour/tour-listings";
import HomeTourDealsSection from "@/components/HomeTourDealsSection";

export default function HomeTransferDealsSection({
  dict,
  lang,
  tours,
}: {
  dict: Dictionary;
  lang: Locale;
  tours: TourListing[];
}) {
  return (
    <HomeTourDealsSection
      dict={dict}
      lang={lang}
      tours={tours}
      copy={dict.homeTransferDeals}
      viewAllPath="/transport"
    />
  );
}
