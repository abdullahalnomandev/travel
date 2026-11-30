import { normalizeLocationLabelForSearch } from "@/lib/location-search";

export type PickupPlaceSearchable = {
  id: number;
  title?: string;
  name?: string;
  label?: string;
  address?: string;
};

export function pickupPlaceTitle(place: PickupPlaceSearchable): string {
  return place.title || place.name || place.label || `Place #${place.id}`;
}

export function pickupPlaceHaystack(place: PickupPlaceSearchable): string {
  return normalizeLocationLabelForSearch(
    `${pickupPlaceTitle(place)} ${place.address ?? ""}`,
  );
}

function scorePickupPlaceQuery(
  place: PickupPlaceSearchable,
  query: string,
): number {
  const qNorm = normalizeLocationLabelForSearch(query);
  if (!qNorm) return 0;

  const hay = pickupPlaceHaystack(place);
  const titleHay = normalizeLocationLabelForSearch(pickupPlaceTitle(place));
  const tokens = qNorm.split(" ").filter(Boolean);

  if (titleHay.startsWith(qNorm) || hay.startsWith(qNorm)) return 100;
  if (titleHay.includes(qNorm)) return 92;
  if (hay.includes(qNorm)) return 85;

  if (tokens.length > 0 && tokens.every((token) => hay.includes(token))) {
    const titleHits = tokens.filter((token) => titleHay.includes(token)).length;
    return 70 + titleHits * 4 - tokens.length;
  }

  const partialHits = tokens.filter(
    (token) => token.length > 1 && hay.includes(token),
  ).length;
  if (partialHits > 0) return 35 + partialHits * 8;

  return -1;
}

export function filterPickupPlaces(
  places: PickupPlaceSearchable[],
  query: string,
  limit = 80,
): PickupPlaceSearchable[] {
  const trimmed = query.trim();
  if (!trimmed) return places.slice(0, limit);

  return places
    .map((place) => ({ place, score: scorePickupPlaceQuery(place, trimmed) }))
    .filter((row) => row.score >= 0)
    .sort((a, b) => b.score - a.score || a.place.id - b.place.id)
    .slice(0, limit)
    .map((row) => row.place);
}

export type PickupPlaceTextSegment = { value: string; highlight: boolean };

export function pickupPlaceHighlightSegments(
  text: string,
  query: string,
): PickupPlaceTextSegment[] {
  const trimmed = query.trim();
  if (!trimmed) return [{ value: text, highlight: false }];

  const tokens = [
    ...new Set(
      normalizeLocationLabelForSearch(trimmed)
        .split(" ")
        .filter((t) => t.length > 0),
    ),
  ];
  if (tokens.length === 0) return [{ value: text, highlight: false }];

  const pattern = new RegExp(
    `(${tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi",
  );
  const parts = text.split(pattern).filter((part) => part.length > 0);
  const lowerTokens = tokens.map((t) => t.toLowerCase());

  return parts.map((part) => ({
    value: part,
    highlight: lowerTokens.includes(part.toLowerCase()),
  }));
}