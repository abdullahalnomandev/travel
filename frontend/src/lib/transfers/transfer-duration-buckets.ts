import type { TourDurationBucket } from "@/components/tour/tour-listings";
import type { Dictionary } from "@/lib/dictionaries";

/** Transport / hourly search uses tour-style buckets (no multi-day). */
export const TRANSPORT_DURATION_BUCKET_KEYS: TourDurationBucket[] = [
  "0-2",
  "2-4",
  "4-8",
  "fullday",
];

export function transferDurationBucketOptions(dict: Dictionary) {
  const f = dict.tourPage.filters;
  return [
    { value: "0-2" as TourDurationBucket, label: f.duration0to2 },
    { value: "2-4" as TourDurationBucket, label: f.duration2to4 },
    { value: "4-8" as TourDurationBucket, label: f.duration4to8 },
    { value: "fullday" as TourDurationBucket, label: f.durationFullday },
  ];
}

export function defaultTransportDurationBucket(): TourDurationBucket {
  return "4-8";
}

/** URL `duration` → bucket key (supports legacy exact strings like `4 hours`). */
export function parseTransferDurationBucket(
  raw?: string,
): TourDurationBucket | null {
  if (!raw?.trim()) return null;
  const key = raw.trim().toLowerCase();
  if (TRANSPORT_DURATION_BUCKET_KEYS.includes(key as TourDurationBucket)) {
    return key as TourDurationBucket;
  }
  if (key === "multiday" || key === "multi") return null;

  const hours = Number.parseFloat(key.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(hours)) return null;
  if (hours <= 2) return "0-2";
  if (hours <= 4) return "2-4";
  if (hours <= 8) return "4-8";
  return "fullday";
}
