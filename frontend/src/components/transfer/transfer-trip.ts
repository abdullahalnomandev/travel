import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import type { Dictionary } from "@/lib/dictionaries";
import type { TransferSearchParams } from "./transfer-search";
import { transferDurationLabel } from "./transfer-search";

export type ResolvedTransferTrip = {
  fromLabel: string;
  fromSub: string;
  toLabel: string;
  toSub: string;
  outwardDate: string;
  returnDate: string;
  passengers: number;
  mapFrom: string;
  mapTo: string;
  outwardPickupTime: string;
  outwardArrivalTime: string;
  returnPickupTime: string;
  returnArrivalTime: string;
  outwardDuration: string;
  outwardDistance: string;
  returnDuration: string;
  returnDistance: string;
  isHourly: boolean;
  hasReturn: boolean;
  durationLabel: string;
};

export function formatTransferEur(currency: string, amount: number) {
  return `${currency} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTransferTripDate(
  iso: string | undefined,
  fallback: string,
) {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return format(d, "d MMM yyyy", { locale: enUS });
}

export function resolveTransferTrip(
  params: TransferSearchParams,
  dict: Dictionary,
): ResolvedTransferTrip {
  const demo = dict.transferPage.demoTrip;
  const isHourly = params.mode === "hourly";
  const hasReturn = Boolean(params.return?.trim()) && !isHourly;

  const from =
    params.from?.trim() ||
    `${demo.fromLabel}, ${demo.fromSub.split(", ").slice(-1)[0] ?? demo.fromSub}`;

  const toRaw = params.to?.trim();
  const to =
    isHourly
      ? ""
      : toRaw ||
        `${demo.toLabel}, ${demo.toSub.split(", ").slice(-1)[0] ?? demo.toSub}`;

  const fromParts = from.split(",").map((s) => s.trim());

  const hourlyDest = dict.transferPage.hourlyDestination;
  const toParts = to ? to.split(",").map((s) => s.trim()) : [];

  const durationLabel = transferDurationLabel(dict, params.duration);
  const hourlyDuration =
    durationLabel !== "—" ? durationLabel.split("·")[0]?.trim() ?? durationLabel : "2 Hours";

  return {
    fromLabel: fromParts[0] ?? demo.fromLabel,
    fromSub: fromParts.slice(1).join(", ") || demo.fromSub,
    toLabel: isHourly
      ? hourlyDest
      : (toParts[0] ?? demo.toLabel),
    toSub: isHourly ? "" : (toParts.slice(1).join(", ") || demo.toSub),
    outwardDate: formatTransferTripDate(params.pickup, demo.outwardDate),
    returnDate: hasReturn
      ? formatTransferTripDate(params.return, demo.returnDate)
      : "",
    passengers: params.passengers
      ? Number.parseInt(params.passengers, 10) || demo.passengerCount
      : demo.passengerCount,
    mapFrom: params.from?.trim() || demo.fromLabel,
    mapTo: isHourly
      ? ""
      : (toRaw || demo.toLabel),
    outwardPickupTime: demo.outwardPickupTime,
    outwardArrivalTime: isHourly ? "" : demo.outwardArrivalTime,
    returnPickupTime: demo.returnPickupTime,
    returnArrivalTime: demo.returnArrivalTime,
    outwardDuration: isHourly ? hourlyDuration : demo.outwardDuration,
    outwardDistance: isHourly ? "~ 40 Km / 24 Mi" : demo.outwardDistance,
    returnDuration: demo.returnDuration,
    returnDistance: demo.returnDistance,
    isHourly,
    hasReturn,
    durationLabel,
  };
}

export function transferMapEmbedUrl(
  mapFrom: string,
  mapTo: string,
  isHourly?: boolean,
) {
  const origin = encodeURIComponent(mapFrom);
  if (isHourly || !mapTo.trim()) {
    return `https://maps.google.com/maps?q=${origin}&hl=en&z=11&output=embed`;
  }
  const dest = encodeURIComponent(mapTo);
  return `https://maps.google.com/maps?saddr=${origin}&daddr=${dest}&hl=en&z=5&output=embed`;
}
