import { parsePassengersParam } from "@/utils/pricingCategories";

export type TourCheckoutUrlContext = {
  optionId: string | null;
  time: string | null;
  startTimeId: string | null;
  pickupPlaceId: string | null;
  dropoffPlaceId: string | null;
  couponCode: string | null;
  /** Pre-checkout subtotal from tour page (cents), when live pricing was shown. */
  subtotalCents: number | null;
  passengers: Array<{ id: string | number; quantity: number }>;
};

function spValue(
  sp: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const raw = sp[key];
  return Array.isArray(raw) ? raw[0] : raw;
}

export function parseTourCheckoutUrlContext(
  sp: Record<string, string | string[] | undefined>,
): TourCheckoutUrlContext {
  return {
    optionId: spValue(sp, "option_id") ?? null,
    time: spValue(sp, "time") ?? null,
    startTimeId: spValue(sp, "start_time_id") ?? null,
    pickupPlaceId: spValue(sp, "pickup_place_id") ?? null,
    dropoffPlaceId: spValue(sp, "dropoff_place_id") ?? null,
    couponCode: spValue(sp, "coupon_code") ?? null,
    subtotalCents: parsePositiveInt(spValue(sp, "subtotal_cents")),
    passengers: parsePassengersParam(spValue(sp, "passengers") ?? ""),
  };
}

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}
