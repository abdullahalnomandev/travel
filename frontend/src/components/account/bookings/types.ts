/** Customer-facing booking status (tabs + badges). */
export type BookingStatus = "confirmed" | "pending" | "cancelled" | "failed";

/** Status filter tabs on the bookings page (includes “show everything”). */
export type BookingTab = "all" | BookingStatus;

export const BOOKING_TABS: BookingTab[] = ["all", "confirmed", "pending", "cancelled", "failed"];

export const BOOKING_PAGE_SIZES = [10, 20, 30, 50] as const;
export type BookingPageSize = (typeof BOOKING_PAGE_SIZES)[number];

export type BookingSort = "upcomingFirst" | "oldestFirst";

export type BookingKind = "travel" | "tour";

export type BookingKindFilter = "all" | BookingKind;

export const BOOKING_KIND_FILTERS: BookingKindFilter[] = ["all", "travel", "tour"];

/** Account bookings list + detail (from API or demo). */
export type BookingItem = {
  id: string;
  status: BookingStatus;
  kind: BookingKind;
  reference: string;
  pickup: string;
  destination: string;
  tourTitle?: string;
  tourLocation?: string;
  dateLabel: string;
  bookedAt: Date;
  passengers: number;
  vehicle: string;
  imageUrl?: string;
  price?: number;
  currency?: string;
};
