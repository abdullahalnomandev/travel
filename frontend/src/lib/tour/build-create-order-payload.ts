import type { TourGuestCounts } from "@/lib/tour/booking";

export type CreateOrderPassenger = { id: string | number; quantity: number };

export function buildCreateOrderPayload(input: {
  tourId: string | number;
  tourOptionId: string | number;
  tourDate: string;
  tourTime: string;
  guests: TourGuestCounts;
  passengers?: CreateOrderPassenger[];
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes?: string;
  couponCode?: string | null;
  startTimeId?: string | null;
  pickupPlaceId?: string | null;
  dropoffPlaceId?: string | null;
  bokunAnswers?: Record<string, string> | null;
  paymentMethod?: "stripe" | "dummy" | "rapyd";
  paymentCountry?: string;
  frontendLocale?: string;
  checkoutReturnQuery?: string;
}) {
  const name = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();

  const tourId = Number.parseInt(String(input.tourId), 10);

  return {
    tour_id: tourId,
    tour_option_id: Number(input.tourOptionId),
    tour_date: input.tourDate,
    tour_time: input.tourTime,
    customer_name: name,
    customer_email: input.email.trim(),
    customer_phone: input.phone.trim(),
    notes: input.notes?.trim() || undefined,
    coupon_code: input.couponCode?.trim() || undefined,
    passengers:
      input.passengers && input.passengers.length > 0 ? input.passengers : undefined,
    adults: input.guests.adult,
    children: input.guests.child + input.guests.youth + input.guests.infant,
    bokun_start_time_id: input.startTimeId
      ? Number.parseInt(String(input.startTimeId), 10)
      : undefined,
    bokun_pickup_place_id: input.pickupPlaceId
      ? Number.parseInt(String(input.pickupPlaceId), 10)
      : undefined,
    bokun_dropoff_place_id: input.dropoffPlaceId
      ? Number.parseInt(String(input.dropoffPlaceId), 10)
      : undefined,
    bokun_answers: input.bokunAnswers ?? undefined,
    payment_method: input.paymentMethod ?? "stripe",
    payment_country: input.paymentCountry?.toUpperCase(),
    frontend_locale: input.frontendLocale,
    checkout_return_query: input.checkoutReturnQuery,
  };
}
