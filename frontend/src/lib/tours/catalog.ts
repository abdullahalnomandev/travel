import type { Dictionary, Locale } from "@/lib/dictionaries";
import type { TourListing } from "@/components/tour/tour-listings";
import { getDefaultTourListings } from "@/components/tour/tour-listings";

/**
 * Tour catalog for a locale. Today: `dict.tourPage.defaultTours`.
 * Later: fetch from dashboard/API and merge localized fields.
 */
export function getTourCatalog(dict: Dictionary, _lang: Locale) {
  return getDefaultTourListings(dict);
}

export function getTourById(
  dict: Dictionary,
  lang: Locale,
  id: string,
): ReturnType<typeof getTourCatalog>[number] | undefined {
  return getTourCatalog(dict, lang).find((t) => t.id === id);
}

export function getExploreMoreTours(
  dict: Dictionary,
  lang: Locale,
  excludeId: string,
  limit = 4,
) {
  return getTourCatalog(dict, lang)
    .filter((t) => t.id !== excludeId)
    .slice(0, limit);
}

/** Resolve catalog entries in the order of `ids` (unknown ids skipped). */
export function getToursByIds(
  dict: Dictionary,
  lang: Locale,
  ids: string[],
): TourListing[] {
  if (ids.length === 0) return [];
  const byId = new Map(getTourCatalog(dict, lang).map((t) => [t.id, t]));
  const out: TourListing[] = [];
  for (const id of ids) {
    const tour = byId.get(id);
    if (tour) out.push(tour);
  }
  return out;
}
