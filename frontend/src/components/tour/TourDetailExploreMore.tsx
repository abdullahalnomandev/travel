"use client";

import type { Dictionary, Locale } from "@/lib/dictionaries";
import { fadeUp } from "@/lib/aos";
import type { TourListing } from "./tour-listings";
import TourListingCard from "./TourListingCard";

type TourDetailExploreMoreProps = {
  dict: Dictionary;
  lang: Locale;
  tours: TourListing[];
  title: string;
};

export default function TourDetailExploreMore({
  dict,
  lang,
  tours,
  title,
}: TourDetailExploreMoreProps) {
  if (tours.length === 0) return null;

  return (
    <section
      {...fadeUp(320, 700)}
      className="mt-16 min-w-0 border-t border-zinc-200 pt-12"
    >
      <h2 className="font-heading text-xl font-bold text-zinc-900 sm:text-2xl">
        {title}
      </h2>

      <div className="relative mt-6 min-w-0 max-w-full">
        <ul
          className="flex max-w-full items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-2 [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
          aria-label={title}
        >
          {tours.map((tour, index) => (
            <li
              key={tour.id}
              {...fadeUp(380 + index * 80)}
              className="flex w-[min(85vw,300px)] shrink-0 snap-start sm:w-[300px]"
            >
              <TourListingCard
                tour={tour}
                dict={dict}
                lang={lang}
                hideOverlayActions
                className="h-full w-full"
                imageSizes="300px"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
