"use client";

import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { BOOKING_KIND_FILTERS, type BookingKindFilter } from "./types";

export default function BookingsProductFilter({
  dict,
  active,
  onChange,
}: {
  dict: Dictionary;
  active: BookingKindFilter;
  onChange: (kind: BookingKindFilter) => void;
}) {
  const labels = dict.account.bookings.productFilter;

  return (
    <div
      className="flex flex-wrap gap-2"
      role="group"
      aria-label={labels.groupLabel}
    >
      {BOOKING_KIND_FILTERS.map((key) => {
        const isActive = active === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              isActive
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900",
            )}
          >
            {labels[key]}
          </button>
        );
      })}
    </div>
  );
}
