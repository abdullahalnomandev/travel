import { endOfDay, isWithinInterval, startOfDay } from "date-fns";
import type { BookingKind, BookingKindFilter, BookingSort, BookingTab } from "./types";

export type DemoBooking = {
  id: string;
  tab: BookingTab;
  kind: BookingKind;
  reference: string;
  pickup: string;
  destination: string;
  /** Tour-only display title */
  tourTitle?: string;
  /** Tour city / region label */
  tourLocation?: string;
  dateLabel: string;
  bookedAt: Date;
  passengers: number;
  vehicle: string;
};

/** Static demo: one travel + one tour booking per status tab */
export const DEMO_BOOKINGS: DemoBooking[] = [
  {
    id: "upcoming-travel",
    tab: "upcoming",
    kind: "travel",
    reference: "BT-2026-1042",
    pickup: "Heathrow Airport (LHR)",
    destination: "London Paddington Station",
    dateLabel: "24 Sep 2026 · 14:30",
    bookedAt: new Date(2026, 8, 24),
    passengers: 2,
    vehicle: "Standard Class",
  },
  {
    id: "upcoming-tour",
    tab: "upcoming",
    kind: "tour",
    reference: "BT-2026-1108",
    pickup: "",
    destination: "",
    tourTitle: "Skip-the-Line Colosseum & Roman Forum",
    tourLocation: "Rome, Italy",
    dateLabel: "28 Sep 2026 · 09:00",
    bookedAt: new Date(2026, 8, 28),
    passengers: 2,
    vehicle: "Day Tour",
  },
  {
    id: "completed-travel",
    tab: "completed",
    kind: "travel",
    reference: "BT-2026-0891",
    pickup: "Charles de Gaulle (CDG)",
    destination: "Paris city centre",
    dateLabel: "12 Aug 2026 · 09:15",
    bookedAt: new Date(2026, 7, 12),
    passengers: 3,
    vehicle: "First Class",
  },
  {
    id: "completed-tour",
    tab: "completed",
    kind: "tour",
    reference: "BT-2026-0902",
    pickup: "",
    destination: "",
    tourTitle: "Gaudí Sagrada Família Guided Visit",
    tourLocation: "Barcelona, Spain",
    dateLabel: "18 Aug 2026 · 11:00",
    bookedAt: new Date(2026, 7, 18),
    passengers: 4,
    vehicle: "Cultural Tour",
  },
  {
    id: "canceled-travel",
    tab: "canceled",
    kind: "travel",
    reference: "BT-2026-0710",
    pickup: "Barcelona El Prat (BCN)",
    destination: "Port of Barcelona",
    dateLabel: "3 Jul 2026 · 18:00",
    bookedAt: new Date(2026, 6, 3),
    passengers: 1,
    vehicle: "SUV",
  },
  {
    id: "canceled-tour",
    tab: "canceled",
    kind: "tour",
    reference: "BT-2026-0722",
    pickup: "",
    destination: "",
    tourTitle: "Louvre Museum Highlights",
    tourLocation: "Paris, France",
    dateLabel: "8 Jul 2026 · 14:00",
    bookedAt: new Date(2026, 6, 8),
    passengers: 2,
    vehicle: "Sightseeing",
  },
];

export function bookingsForTab(tab: BookingTab): DemoBooking[] {
  return DEMO_BOOKINGS.filter((b) => b.tab === tab);
}

export function getDemoBookingById(id: string): DemoBooking | undefined {
  return DEMO_BOOKINGS.find((b) => b.id === id);
}

export function filterBookingsByKind(items: DemoBooking[], kind: BookingKindFilter): DemoBooking[] {
  if (kind === "all") return items;
  return items.filter((b) => b.kind === kind);
}

export function sortDemoBookings<T extends { reference: string }>(items: T[], sortBy: BookingSort): T[] {
  const copy = [...items];
  if (sortBy === "oldestFirst") {
    copy.reverse();
  }
  return copy;
}

export function paginateBookings<T>(items: T[], pageSize: number): T[] {
  return items.slice(0, pageSize);
}

export function filterBookingsByDateRange(
  items: DemoBooking[],
  range: { from?: Date; to?: Date } | undefined
): DemoBooking[] {
  if (!range?.from) return items;
  const from = startOfDay(range.from);
  const to = startOfDay(range.to ?? range.from);
  const start = from <= to ? from : to;
  const end = from <= to ? endOfDay(to) : endOfDay(from);
  return items.filter((b) => isWithinInterval(startOfDay(b.bookedAt), { start, end }));
}

export function filterBookings(items: DemoBooking[], query: string): DemoBooking[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((b) => {
    const tourText = `${b.tourTitle ?? ""} ${b.tourLocation ?? ""}`.toLowerCase();
    return (
      b.reference.toLowerCase().includes(q) ||
      b.pickup.toLowerCase().includes(q) ||
      b.destination.toLowerCase().includes(q) ||
      tourText.includes(q) ||
      String(b.passengers).includes(q)
    );
  });
}
