import { format } from "date-fns";

/** Calendar day for transfer booking-facets API (local date). */
export function transferApiDateFromDate(value: Date): string {
  return format(value, "yyyy-MM-dd");
}
