import type { TransferSearchParams } from "@/components/transfer/transfer-search";
import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";
import { parseTransferDurationBucket } from "@/lib/transfers/transfer-duration-buckets";

export const TRANSFER_LISTING_PAGE_SIZE = 10;

/** Query for GET /tours — only products in the Transfers category (Bókun TRANSFERS_AND_GROUND_TRANSPORT). */
export function buildTransferListingApiParams(params: TransferSearchParams, page = 1): Record<string, string | number> {
  const api: Record<string, string | number> = {
    kind: "transport",
    page: Math.max(1, page),
    per_page: TRANSFER_LISTING_PAGE_SIZE,
    sort: "title",
    dir: "asc",
  };

  const guests = params.passengers ? Number.parseInt(params.passengers, 10) : NaN;
  if (Number.isFinite(guests) && guests > 0) {
    api.guests = guests;
  }

  if (params.mode === "hourly" && params.duration?.trim()) {
    const bucket = parseTransferDurationBucket(params.duration);
    if (bucket) api.durations = bucket === "multi" ? "multiday" : bucket;
  }

  const from = params.from?.trim();
  if (from) {
    api.location = from;
  }

  const to = params.to?.trim();
  if (to) {
    api.to = to;
  }

  if (params.pickup?.trim()) {
    const parsed = new Date(params.pickup);
    if (!Number.isNaN(parsed.getTime())) {
      api.available_date = transferApiDateFromDate(parsed);
    }
  }

  return api;
}
