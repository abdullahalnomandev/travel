import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";

/** Stable Y-m-d from URL `pickup` (avoids timezone shifting the calendar day). */
export function pickupParamToApiDate(pickup?: string): string | undefined {
  if (!pickup?.trim()) return undefined;
  const trimmed = pickup.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return transferApiDateFromDate(parsed);
}
