import {
  locationOptionMatchesQuery,
  normalizeLocationLabelForSearch,
  splitSyncedLocationLabel,
} from "@/lib/location-search";

export type BokunPlaceOption = {
  id: number;
  title?: string;
  name?: string;
  label?: string;
  address?: string;
};

/** Same label shape as Bókun pickup-places API / synced `bokun_tour_locations`. */
export function bokunPlaceDisplayLabel(place: BokunPlaceOption): string {
  const title =
    place.title || place.name || place.label || `Place #${place.id}`;
  if (place.address?.trim()) {
    return `${title} — ${place.address.trim()}`;
  }
  return title;
}

/** Match transport search `from` / `to` text to a Bókun place id. */
export function findBokunPlaceIdByLabel(
  places: BokunPlaceOption[],
  query: string,
): number | null {
  const trimmed = query.trim();
  if (!trimmed || places.length === 0) return null;

  const normalizedQuery = normalizeLocationLabelForSearch(trimmed);

  for (const place of places) {
    const label = bokunPlaceDisplayLabel(place);
    if (locationOptionMatchesQuery(label, trimmed)) {
      return place.id;
    }
    const parts = splitSyncedLocationLabel(label);
    if (
      normalizeLocationLabelForSearch(parts.name) === normalizedQuery ||
      normalizeLocationLabelForSearch(parts.subtitle) === normalizedQuery
    ) {
      return place.id;
    }
  }

  return null;
}
