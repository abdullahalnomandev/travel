import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";

export type TransferPickupCalendarOptions = {
  /** From/to (or hourly from) chosen from the location list. */
  routeReady: boolean;
  /** Route or legacy facet dates still loading. */
  loading: boolean;
  bookableDates: string[];
  /** Hero: keep future days clickable until bookable dates arrive. */
  allowFutureWhileLoading?: boolean;
};

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Disable days that are not in the backend bookable list (strict once route is ready). */
export function isTransferPickupDayDisabled(
  day: Date,
  {
    routeReady,
    loading,
    bookableDates,
    allowFutureWhileLoading = false,
  }: TransferPickupCalendarOptions,
): boolean {
  const dayStart = new Date(day);
  dayStart.setHours(0, 0, 0, 0);
  if (dayStart < startOfToday()) return true;

  if (!routeReady) return true;

  if (loading && bookableDates.length === 0) {
    return !allowFutureWhileLoading;
  }

  if (bookableDates.length === 0) return true;
  return !bookableDates.includes(transferApiDateFromDate(day));
}

export function sanitizeTransferPickupDate(
  pickup: Date | undefined,
  bookableDates: string[],
): Date | undefined {
  if (!pickup || bookableDates.length === 0) return undefined;
  const key = transferApiDateFromDate(pickup);
  return bookableDates.includes(key) ? pickup : undefined;
}
