import { parseISO } from "date-fns";
import { resolveStorageUrl } from "@/utils/storageUrl";
import type { BookingItem, BookingKind, BookingStatus } from "./types";

const FALLBACK_TOUR_IMAGE =
  "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?q=80&w=800&auto=format&fit=crop";

function normalizeStatus(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .trim();
}

export function bookingStatusFromOrder(order: Record<string, unknown>): BookingStatus {
  const status = normalizeStatus(order.status);
  const label = normalizeStatus(order.status_label);
  const paymentStatus = normalizeStatus(order.payment_status);

  if (order.cancelled_by) {
    return "cancelled";
  }

  if (status === "canceled" || status === "cancelled" || label.includes("cancel")) {
    return "cancelled";
  }

  if (status === "failed" || paymentStatus === "failed") {
    return "failed";
  }

  if (
    status === "draft" ||
    status === "pending" ||
    paymentStatus === "pending" ||
    label === "draft" ||
    label === "pending"
  ) {
    return "pending";
  }

  const orderIsClosed =
    status === "canceled" || status === "cancelled" || label.includes("cancel");

  if (
    !orderIsClosed &&
    (status === "active" ||
      status === "complete" ||
      status === "completed" ||
      status === "paid" ||
      paymentStatus === "paid" ||
      label === "active" ||
      label === "confirmed")
  ) {
    return "confirmed";
  }

  return "pending";
}

function bookingKindFromOrder(order: Record<string, unknown>): BookingKind {
  const productKind = String(order.product_kind ?? "").toLowerCase();
  if (productKind === "travel") {
    return "travel";
  }
  if (productKind === "tour") {
    return "tour";
  }

  if (order.bokun_pickup_place_id || order.bokun_dropoff_place_id) {
    return "travel";
  }

  const category = String(order.tour_category ?? "").toLowerCase();
  if (category.includes("transfer") || category.includes("transport")) {
    return "travel";
  }

  return "tour";
}

function transferRouteFromOrder(order: Record<string, unknown>): {
  pickup: string;
  destination: string;
} {
  const pickupLabel = order.pickup_label ? String(order.pickup_label) : "";
  const dropoffLabel = order.dropoff_label ? String(order.dropoff_label) : "";
  const location = order.tour_location ? String(order.tour_location) : "";
  const title = order.tour_title ? String(order.tour_title) : "";
  const option = order.tour_option_name ? String(order.tour_option_name) : "";

  if (pickupLabel || dropoffLabel) {
    return {
      pickup: pickupLabel || location || "Pickup",
      destination: dropoffLabel || option || title || "Destination",
    };
  }

  if (location && option && option !== title) {
    return { pickup: location, destination: option };
  }

  if (title) {
    return {
      pickup: location || "Transfer",
      destination: title,
    };
  }

  return {
    pickup: location || "—",
    destination: option || "—",
  };
}

function withPaymentStatus(order: Record<string, unknown>): Record<string, unknown> {
  if (order.payment_status) {
    return order;
  }
  const payment = order.payment;
  if (payment && typeof payment === "object" && "status" in payment) {
    return { ...order, payment_status: (payment as { status: unknown }).status };
  }
  return order;
}

export function mapUserOrderToBooking(order: Record<string, unknown>): BookingItem {
  const normalized = withPaymentStatus(order);
  const tourDate = normalized.tour_date as string | undefined;
  const createdAt = normalized.created_at as string | undefined;
  const bookedAt = tourDate ? parseISO(tourDate) : createdAt ? new Date(createdAt) : new Date();

  const dateParts = [normalized.tour_date_label, normalized.tour_time].filter(Boolean);
  const dateLabel = dateParts.length > 0 ? dateParts.join(" · ") : "—";

  const guests = Number(normalized.guest_count ?? 0);
  const passengers = guests > 0 ? guests : Number(normalized.adults ?? 0) + Number(normalized.children ?? 0);

  const imageRaw = normalized.tour_image as string | undefined;
  const imageUrl = resolveStorageUrl(imageRaw) || FALLBACK_TOUR_IMAGE;
  const price = Number(normalized.price ?? 0);
  const currency = normalized.currency ? String(normalized.currency) : "USD";
  const kind = bookingKindFromOrder(normalized);
  const route = kind === "travel" ? transferRouteFromOrder(normalized) : { pickup: "", destination: "" };

  return {
    id: String(normalized.order_number ?? normalized.id),
    status: bookingStatusFromOrder(normalized),
    kind,
    reference: String(normalized.order_number ?? normalized.id),
    pickup: route.pickup,
    destination: route.destination,
    tourTitle: normalized.tour_title ? String(normalized.tour_title) : undefined,
    tourLocation: normalized.tour_location ? String(normalized.tour_location) : undefined,
    dateLabel,
    bookedAt,
    passengers: passengers > 0 ? passengers : 1,
    vehicle: String(normalized.tour_option_name ?? "Tour"),
    imageUrl,
    price: Number.isFinite(price) && price > 0 ? price : undefined,
    currency,
  };
}
