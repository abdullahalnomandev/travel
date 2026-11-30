import { Car } from "lucide-react";

export default function TransferRouteMapSection({
  mapSrc,
  pickupPrefix,
  pickupLabel,
}: {
  mapSrc: string;
  pickupPrefix: string;
  pickupLabel: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
      <div className="relative aspect-[16/9] w-full min-h-[220px] sm:min-h-[280px] lg:aspect-[2/1]">
        <iframe
          title="Route map"
          src={mapSrc}
          className="absolute inset-0 h-full w-full border-0 grayscale-[0.15]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="pointer-events-none absolute left-4 top-4 max-w-[min(100%,280px)] rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white shadow-lg">
          <span className="flex items-center gap-2">
            <Car className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {pickupPrefix} {pickupLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
