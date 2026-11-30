const FAVORITES_KEY = "bookingtour_favorite_tours";

function readIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeIds(ids: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

export const FAVORITES_CHANGE_EVENT = "bookingtour-favorites";

export function getFavoriteTourIds(): string[] {
  return readIds();
}

export function isFavoriteTourId(tourId: string): boolean {
  return readIds().includes(tourId);
}

/** Returns true if tour is now favorited */
export function toggleFavoriteTourId(tourId: string): boolean {
  const ids = readIds();
  const has = ids.includes(tourId);
  const next = has ? ids.filter((id) => id !== tourId) : [...ids, tourId];
  writeIds(next);
  window.dispatchEvent(new Event(FAVORITES_CHANGE_EVENT));
  return !has;
}
