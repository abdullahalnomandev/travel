import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "./types";

const STATUS_STYLES: Record<BookingStatus, string> = {
  confirmed: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-800",
  cancelled: "bg-zinc-100 text-zinc-600",
  failed: "bg-red-50 text-red-600",
};

export function bookingStatusLabel(
  dict: Dictionary,
  status: BookingStatus,
): string {
  return dict.account.bookings.status[status];
}

export default function BookingStatusBadge({
  status,
  dict,
  className,
}: {
  status: BookingStatus;
  dict: Dictionary;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
        STATUS_STYLES[status],
        className,
      )}
    >
      {bookingStatusLabel(dict, status)}
    </span>
  );
}
