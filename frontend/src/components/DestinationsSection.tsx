import Image from "next/image";
import Link from "next/link";
import { Plane } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { aos } from "@/lib/aos";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";

function tourHref(lang: Locale, searchLocation: string) {
  const q = new URLSearchParams({ location: searchLocation });
  return localeHref(lang, `/tour?${q.toString()}`);
}

function destinationSearchLocation(
  place: Dictionary["homeDestinations"]["items"][number],
): string {
  const withSearch = place as { searchLocation?: string };
  return withSearch.searchLocation?.trim() || place.name;
}

export default function DestinationsSection({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const section = dict.homeDestinations;
  const items = section.items.filter((item) => item.category === "city");

  return (
    <section className="relative z-0 bg-white py-12 md:py-16 lg:py-[4.5rem]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <header
          className="max-w-xl"
          {...aos(true, "fade-up", 0, { duration: 750 })}
        >
          <h2 className={ty.sectionTitle}>{section.title}</h2>
          <p className={cn(ty.body, "mt-3 max-w-lg")}>{section.subtitle}</p>
        </header>

        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-10 lg:grid-cols-4 lg:gap-5">
          {items.map((place, index) => (
            <li
              key={`${place.name}-${place.code}`}
              {...aos(true, "fade-up", 50 + index * 45, {
                duration: 750,
                easing: "ease-out-cubic",
              })}
            >
              <Link
                href={tourHref(lang, destinationSearchLocation(place))}
                className="destination-card group block overflow-hidden rounded-2xl bg-zinc-200 ring-1 ring-zinc-900/[0.06]"
              >
                <div className="relative aspect-[5/4] overflow-hidden sm:aspect-[4/3]">
                  <Image
                    src={place.image}
                    alt={`${place.name}, ${place.airport}`}
                    fill
                    className="destination-card-image object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/5"
                    aria-hidden
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <p className="text-xl font-bold leading-tight text-white sm:text-2xl">
                      {place.name}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-white/90 sm:text-[0.8125rem]">
                      <Plane className="h-3.5 w-3.5 shrink-0 text-[var(--gold-300)]" strokeWidth={2} />
                      <span>{place.airport}</span>
                      <span className="text-white/50" aria-hidden>
                        ·
                      </span>
                      <span className="font-bold text-[var(--gold-300)]">{place.code}</span>
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
