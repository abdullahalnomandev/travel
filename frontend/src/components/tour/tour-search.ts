import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import type { Dictionary } from "@/lib/dictionaries";

export type TourSearchParams = {
  /** Free-text tour name / keyword search (URL: `q` or `search`). */
  q?: string;
  location?: string;
  category?: string;
  date?: string;
  guests?: string;
};

export type TourSearchRow = {
  label: string;
  value: string;
};

function queryParam(sp: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const v = sp[key];
  return typeof v === "string" ? v : undefined;
}

export function parseTourSearchParams(sp: Record<string, string | string[] | undefined>): TourSearchParams {
  const q = queryParam(sp, "q") ?? queryParam(sp, "search");
  return {
    q: q?.trim() || undefined,
    location: queryParam(sp, "location"),
    category: queryParam(sp, "category"),
    date: queryParam(sp, "date"),
    guests: queryParam(sp, "guests"),
  };
}

export function parseTourSearchDate(iso?: string): Date | undefined {
  if (!iso?.trim()) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function defaultTourListingDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(13, 45, 0, 0);
  return d;
}

export type TourListingCriteria = {
  location?: string;
  category?: string;
  date?: Date;
  guests?: number;
};

export function buildTourListingSearchQuery(
  criteria: TourListingCriteria,
  options?: { textSearch?: string },
): string {
  const q = new URLSearchParams();
  const text = options?.textSearch?.trim();
  if (text) q.set("q", text);
  const loc = criteria.location?.trim();
  if (loc) q.set("location", loc);
  const cat = criteria.category?.trim();
  if (cat) q.set("category", cat);
  if (criteria.date) q.set("date", criteria.date.toISOString());
  const guests = criteria.guests;
  if (guests != null && guests > 0) q.set("guests", String(guests));
  return q.toString();
}

/** Parsed `guests` query for GET /tours (`max_guests` filter). */
export function parseTourGuestCount(guests?: string): number | undefined {
  if (!guests?.trim()) return undefined;
  const n = Number.parseInt(guests.trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function formatTourSearchDate(iso: string | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return format(d, "EEE, MMM d, yyyy · HH:mm", { locale: enUS });
}

export function tourCategoryLabel(dict: Dictionary, value: string | undefined) {
  if (!value) return "—";
  return dict.hero.booking.tourCategories.find((c) => c.value === value)?.label ?? value;
}

export function buildTourSearchRows(dict: Dictionary, params: TourSearchParams): TourSearchRow[] {
  const f = dict.tourPage.fields;
  return [
    { label: f.location, value: params.location?.trim() || "—" },
    {
      label: f.category,
      value: tourCategoryLabel(dict, params.category),
    },
    { label: f.date, value: formatTourSearchDate(params.date) },
    { label: f.guests, value: params.guests || "—" },
  ];
}
