import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { tourDetailPath, tourPathSegment, type TourPathKey } from "@/lib/tours/tour-public-path";
import { defaultTransportDurationBucket, parseTransferDurationBucket } from "@/lib/transfers/transfer-duration-buckets";

export type TransferSearchParams = {
  q?: string;
  from?: string;
  to?: string;
  pickup?: string;
  return?: string;
  passengers?: string;
  mode?: string;
  duration?: string;
};

export type TransferSearchRow = {
  label: string;
  value: string;
};

function queryParam(sp: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const v = sp[key];
  return typeof v === "string" ? v : undefined;
}

export function parseTransferSearchParams(sp: Record<string, string | string[] | undefined>): TransferSearchParams {
  const q = queryParam(sp, "q") ?? queryParam(sp, "search");
  return {
    q: q?.trim() || undefined,
    from: queryParam(sp, "from"),
    to: queryParam(sp, "to"),
    pickup: queryParam(sp, "pickup"),
    return: queryParam(sp, "return"),
    passengers: queryParam(sp, "passengers"),
    mode: queryParam(sp, "mode"),
    duration: queryParam(sp, "duration"),
  };
}

export function formatTransferSearchDate(iso: string | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return format(d, "EEE, MMM d, yyyy · HH:mm", { locale: enUS });
}

export function transferDurationLabel(dict: Dictionary, value: string | undefined) {
  if (!value) return "—";
  const opt = dict.hero.booking.durationOptions.find((o) => o.value === value);
  return opt?.label ?? value;
}

export function buildTransferSearchRows(dict: Dictionary, params: TransferSearchParams): TransferSearchRow[] {
  const f = dict.transferPage.fields;
  const isHourly = params.mode === "hourly";

  if (isHourly) {
    return [
      { label: f.from, value: params.from?.trim() || "—" },
      {
        label: f.duration,
        value: transferDurationLabel(dict, params.duration),
      },
      { label: f.pickup, value: formatTransferSearchDate(params.pickup) },
      { label: f.passengers, value: params.passengers || "—" },
    ];
  }

  return [
    { label: f.from, value: params.from?.trim() || "—" },
    { label: f.to, value: params.to?.trim() || "—" },
    { label: f.pickup, value: formatTransferSearchDate(params.pickup) },
    { label: f.return, value: formatTransferSearchDate(params.return) },
    { label: f.passengers, value: params.passengers || "—" },
  ];
}

export type TransferEditFormValues = {
  from: string;
  to: string;
  pickup: Date | undefined;
  returnDate: Date | undefined;
  passengers: number;
  isHourly: boolean;
  duration: string;
  /** Return leg was in the URL when the page loaded */
  hasReturnInUrl: boolean;
};

function isoDateParam(d: Date | undefined) {
  return d ? d.toISOString() : "";
}

export function parseIsoToDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function demoTransferPickupDate() {
  return new Date(2026, 8, 25, 13, 50, 0);
}

function defaultDuration(params: TransferSearchParams) {
  return parseTransferDurationBucket(params.duration) ?? defaultTransportDurationBucket();
}

export function transferHasTripCriteria(params: TransferSearchParams): boolean {
  return Boolean(
    params.from?.trim() ||
    params.to?.trim() ||
    params.pickup?.trim() ||
    params.return?.trim() ||
    params.passengers?.trim() ||
    params.mode === "hourly" ||
    params.duration?.trim()
  );
}

/** Form state from URL only — no demo placeholders (use after Clear all on /transport). */
export function transferEditFormFromParams(params: TransferSearchParams, _dict: Dictionary): TransferEditFormValues {
  const isHourly = params.mode === "hourly";
  const passengers = params.passengers ? Math.max(1, Number.parseInt(params.passengers, 10) || 1) : 1;

  return {
    from: params.from?.trim() ?? "",
    to: isHourly ? (params.to?.trim() ?? "") : (params.to?.trim() ?? ""),
    pickup: parseIsoToDate(params.pickup),
    returnDate: parseIsoToDate(params.return),
    passengers,
    isHourly,
    duration: defaultDuration(params),
    hasReturnInUrl: Boolean(params.return?.trim()) && !isHourly,
  };
}

/** Copy transfer trip criteria onto a query string (e.g. tour detail deep link). */
export function appendTransferSearchParams(
  q: URLSearchParams,
  params: TransferSearchParams,
  options?: { includeTourDate?: boolean }
): void {
  if (params.from?.trim()) q.set("from", params.from.trim());
  if (params.mode === "hourly") {
    q.set("mode", "hourly");
    if (params.duration?.trim()) q.set("duration", params.duration.trim());
  } else if (params.to?.trim()) {
    q.set("to", params.to.trim());
  }
  if (params.pickup) {
    q.set("pickup", params.pickup);
    if (options?.includeTourDate) q.set("date", params.pickup);
  }
  if (params.return?.trim()) q.set("return", params.return.trim());
  if (params.passengers?.trim()) q.set("passengers", params.passengers.trim());
}

/** Transfer list → product detail (same `/tour/:id` page as tours), then book to checkout. */
export function buildTransferTourDetailHref(
  lang: Locale,
  tour: string | TourPathKey,
  params: TransferSearchParams,
): string {
  const q = new URLSearchParams();
  q.set("from_transfer", "1");
  appendTransferSearchParams(q, params, { includeTourDate: true });

  const passengers = Math.max(1, Number.parseInt(params.passengers ?? "1", 10) || 1);
  q.set("adult", String(passengers));
  q.set("youth", "0");
  q.set("child", "0");
  q.set("infant", "0");

  const segment = typeof tour === "string" ? tour : tourPathSegment(tour);
  const base = localeHref(
    lang,
    typeof tour === "string" ? `/tour/${segment}` : tourDetailPath(tour),
  );
  const query = q.toString();
  return query ? `${base}?${query}` : base;
}

export function buildTransferReturnHref(
  lang: Locale,
  sp: Record<string, string | string[] | undefined>,
  dict: Dictionary
): string {
  const params = parseTransferSearchParams(sp);
  return buildTransferSearchHref(lang, transferEditFormFromParams(params, dict));
}

function buildTripSearchQuery(values: TransferEditFormValues): URLSearchParams {
  const q = new URLSearchParams();
  if (values.from.trim()) q.set("from", values.from.trim());
  if (values.isHourly) {
    q.set("mode", "hourly");
    q.set("duration", values.duration);
  } else if (values.to.trim()) {
    q.set("to", values.to.trim());
  }
  if (values.pickup) q.set("pickup", isoDateParam(values.pickup));
  if (!values.isHourly && values.returnDate) {
    q.set("return", isoDateParam(values.returnDate));
  }
  q.set("passengers", String(values.passengers));
  return q;
}

/** Transfer catalog search (`/transport`; legacy `/transfer` redirects here). */
export function buildTransferSearchHref(lang: Locale, values: TransferEditFormValues): string {
  return buildTransportSearchHref(lang, values);
}

/** Catalog listing like `/tour` (`/transport`). */
export function buildTransportSearchHref(lang: Locale, values: TransferEditFormValues): string {
  const q = buildTripSearchQuery(values);
  const base = localeHref(lang, "/transport");
  const query = q.toString();
  return query ? `${base}?${query}` : base;
}

export function buildTransportReturnHref(
  lang: Locale,
  sp: Record<string, string | string[] | undefined>,
  dict: Dictionary
): string {
  const params = parseTransferSearchParams(sp);
  return buildTransportSearchHref(lang, transferEditFormFromParams(params, dict));
}

/** Transport catalog → tour detail (back link uses `from_transport`). */
export function buildTransportTourDetailHref(
  lang: Locale,
  tour: string | TourPathKey,
  params: TransferSearchParams,
): string {
  const q = new URLSearchParams();
  q.set("from_transport", "1");
  appendTransferSearchParams(q, params, { includeTourDate: true });

  const passengers = Math.max(1, Number.parseInt(params.passengers ?? "1", 10) || 1);
  q.set("adult", String(passengers));
  q.set("youth", "0");
  q.set("child", "0");
  q.set("infant", "0");

  const segment = typeof tour === "string" ? tour : tourPathSegment(tour);
  const base = localeHref(
    lang,
    typeof tour === "string" ? `/tour/${segment}` : tourDetailPath(tour),
  );
  const query = q.toString();
  return query ? `${base}?${query}` : base;
}
