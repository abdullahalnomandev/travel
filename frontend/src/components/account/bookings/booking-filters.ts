import { endOfDay, isWithinInterval, startOfDay } from "date-fns";
import type { BookingItem, BookingKindFilter, BookingSort, BookingTab } from "./types";

export function bookingsForStatus(items: BookingItem[], tab: BookingTab): BookingItem[] {
  if (tab === "all") return items;
  return items.filter((b) => b.status === tab);
}

/** @deprecated Use bookingsForStatus */
export const bookingsForTab = bookingsForStatus;

export function filterBookingsByKind(items: BookingItem[], kind: BookingKindFilter): BookingItem[] {
  if (kind === "all") return items;
  return items.filter((b) => b.kind === kind);
}

export function sortBookings(items: BookingItem[], sortBy: BookingSort): BookingItem[] {
  const copy = [...items].sort(
    (a, b) => b.bookedAt.getTime() - a.bookedAt.getTime(),
  );
  if (sortBy === "oldestFirst") {
    copy.reverse();
  }
  return copy;
}

export function paginateBookings<T>(items: T[], pageSize: number): T[] {
  return items.slice(0, pageSize);
}

export function filterBookingsByDateRange(
  items: BookingItem[],
  range: { from?: Date; to?: Date } | undefined,
): BookingItem[] {
  if (!range?.from) return items;
  const from = startOfDay(range.from);
  const to = startOfDay(range.to ?? range.from);
  const start = from <= to ? from : to;
  const end = from <= to ? endOfDay(to) : endOfDay(from);
  return items.filter((b) => isWithinInterval(startOfDay(b.bookedAt), { start, end }));
}

export function filterBookings(items: BookingItem[], query: string): BookingItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((b) => {
    const tourText = `${b.tourTitle ?? ""} ${b.tourLocation ?? ""}`.toLowerCase();
    return (
      b.reference.toLowerCase().includes(q)
      || b.pickup.toLowerCase().includes(q)
      || b.destination.toLowerCase().includes(q)
      || tourText.includes(q)
      || String(b.passengers).includes(q)
    );
  });
}
