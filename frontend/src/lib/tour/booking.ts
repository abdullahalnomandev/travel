import type { Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { tourPathSegment, type TourPathKey } from "@/lib/tours/tour-public-path";
import { encodePassengersParam } from "@/utils/pricingCategories";

export type TourGuestCounts = {
  adult: number;
  youth: number;
  child: number;
  infant: number;
};

export function tourGuestTotal(guests: TourGuestCounts): number {
  return guests.adult + guests.youth + guests.child + guests.infant;
}

/** Billable guests (infants often free — demo: all except infants) */
export function tourBillableGuests(guests: TourGuestCounts): number {
  return guests.adult + guests.youth + guests.child;
}

export function computeTourBookingTotal(pricePerPerson: number, guests: TourGuestCounts): number {
  return pricePerPerson * Math.max(1, tourBillableGuests(guests));
}

export function buildTourCheckoutQuery(date: Date, guests: TourGuestCounts): string {
  const q = new URLSearchParams();
  q.set("date", date.toISOString());
  q.set("adult", String(guests.adult));
  q.set("youth", String(guests.youth));
  q.set("child", String(guests.child));
  q.set("infant", String(guests.infant));
  return q.toString();
}

export function buildTourCheckoutHref(
  lang: Locale,
  tourKey: string | TourPathKey,
  date: Date,
  guests: TourGuestCounts,
  extras?: {
    passengers?: Array<{ id: string | number; quantity: number }>;
    couponCode?: string;
    optionId?: string | number;
    time?: string;
    startTimeId?: string | number;
    pickupPlaceId?: string | number;
    dropoffPlaceId?: string | number;
    subtotalCents?: number;
  }
): string {
  const params = new URLSearchParams(buildTourCheckoutQuery(date, guests));
  if (extras?.passengers?.length) {
    params.set("passengers", encodePassengersParam(extras.passengers));
  }
  if (extras?.couponCode) {
    params.set("coupon_code", extras.couponCode);
  }
  if (extras?.optionId != null && extras.optionId !== "") {
    params.set("option_id", String(extras.optionId));
  }
  if (extras?.time) {
    params.set("time", extras.time);
  }
  if (extras?.startTimeId != null && extras.startTimeId !== "") {
    params.set("start_time_id", String(extras.startTimeId));
  }
  if (extras?.pickupPlaceId != null && extras.pickupPlaceId !== "") {
    params.set("pickup_place_id", String(extras.pickupPlaceId));
  }
  if (extras?.dropoffPlaceId != null && extras.dropoffPlaceId !== "") {
    params.set("dropoff_place_id", String(extras.dropoffPlaceId));
  } else if (extras?.pickupPlaceId != null && extras.pickupPlaceId !== "") {
    params.set("dropoff_place_id", String(extras.pickupPlaceId));
  }
  if (extras?.subtotalCents != null && extras.subtotalCents > 0) {
    params.set("subtotal_cents", String(Math.round(extras.subtotalCents)));
  }
  const segment =
    typeof tourKey === "string" ? tourKey : tourPathSegment(tourKey);
  return `${localeHref(lang, `/tour/${segment}/checkout`)}?${params.toString()}`;
}

/** Parse `YYYY-MM-DD` (or ISO) from availability/booking state into a checkout `Date`. */
export function tourBookingDateToCheckoutDate(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T12:00:00`);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function parseTourCheckoutSearchParams(sp: Record<string, string | string[] | undefined>): {
  date: Date | null;
  guests: TourGuestCounts;
} {
  const raw = sp.date;
  const dateStr = Array.isArray(raw) ? raw[0] : raw;
  let date: Date | null = null;
  if (dateStr) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }

  function num(key: keyof TourGuestCounts, fallback: number): number {
    const v = sp[key];
    const s = Array.isArray(v) ? v[0] : v;
    const n = s != null ? Number.parseInt(s, 10) : fallback;
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  }

  const guests: TourGuestCounts = {
    adult: Math.max(1, num("adult", 1)),
    youth: num("youth", 0),
    child: num("child", 0),
    infant: num("infant", 0),
  };

  return { date, guests };
}

export function demoBookingReference(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `BT-${n}`;
}
