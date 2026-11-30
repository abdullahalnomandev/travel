/** Public tour URLs prefer DB slug; fall back to numeric id. */
export type TourPathKey = {
  id: string;
  slug?: string | null;
};

export function tourPathSegment(tour: TourPathKey): string {
  const slug = typeof tour.slug === "string" ? tour.slug.trim() : "";
  if (slug) return slug;
  return String(tour.id);
}

export function tourDetailPath(tour: TourPathKey): string {
  return `/tour/${tourPathSegment(tour)}`;
}

export function tourCheckoutPath(tour: TourPathKey): string {
  return `/tour/${tourPathSegment(tour)}/checkout`;
}