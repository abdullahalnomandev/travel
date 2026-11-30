import Image from "next/image";
import { Info, Luggage, Users } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { formatTransferEur } from "./transfer-trip";

type TransferVehicle = Dictionary["transferPage"]["vehicles"][number];

export default function TransferVehicleList({
  dict,
  selectedId,
  onSelect,
}: {
  dict: Dictionary;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const tp = dict.transferPage;

  return (
    <ul className="space-y-3">
      {tp.vehicles.map((vehicle) => (
        <li key={vehicle.id}>
          <TransferVehicleCard
            vehicle={vehicle}
            isSelected={vehicle.id === selectedId}
            currency={tp.currency}
            upToLabel={tp.upTo}
            totalPriceLabel={tp.totalPriceRoundTrip}
            onSelect={() => onSelect(vehicle.id)}
          />
        </li>
      ))}
    </ul>
  );
}

function TransferVehicleCard({
  vehicle,
  isSelected,
  currency,
  upToLabel,
  totalPriceLabel,
  onSelect,
}: {
  vehicle: TransferVehicle;
  isSelected: boolean;
  currency: string;
  upToLabel: string;
  totalPriceLabel: string;
  onSelect: () => void;
}) {
  const compareAt =
    "compareAt" in vehicle && vehicle.compareAt != null
      ? vehicle.compareAt
      : undefined;
  const discountPercent =
    "discountPercent" in vehicle ? vehicle.discountPercent : undefined;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left transition sm:gap-5 sm:px-5 sm:py-5",
        isSelected
          ? "border-2 border-[#9ec5e8] bg-[#fffbf2] shadow-[0_0_0_1px_rgba(158,197,232,0.35)]"
          : "border border-transparent bg-white hover:border-zinc-200 hover:shadow-sm",
      )}
    >
      <div className="flex h-[72px] w-[120px] shrink-0 items-center justify-center sm:h-[76px] sm:w-[140px]">
        <Image
          src={vehicle.image}
          alt={vehicle.name}
          width={280}
          height={140}
          className="max-h-[68px] w-full object-contain object-center sm:max-h-[72px]"
          sizes="140px"
          unoptimized
        />
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold leading-snug text-zinc-900 sm:text-lg">
          {vehicle.name}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-600">
          <span>
            {upToLabel} {vehicle.passengers}
          </span>
          <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
          <span>{vehicle.luggage}</span>
          <Luggage className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
          <Info
            className="h-4 w-4 shrink-0 text-zinc-400"
            strokeWidth={1.75}
            aria-hidden
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500 sm:text-[0.8125rem]">
          {vehicle.models}
        </p>
      </div>

      <div className="w-[7.5rem] shrink-0 text-right sm:w-[9.5rem]">
        {compareAt != null ? (
          <div className="mb-1 flex flex-col items-end gap-0.5 sm:flex-row sm:flex-wrap sm:justify-end sm:gap-1.5">
            <span className="text-xs text-zinc-400 line-through sm:text-sm">
              {formatTransferEur(currency, compareAt)}
            </span>
            {discountPercent != null ? (
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[0.6875rem] font-bold text-emerald-700">
                -{discountPercent}%
              </span>
            ) : null}
          </div>
        ) : null}
        <p className="text-lg font-bold tabular-nums leading-tight text-zinc-900 sm:text-xl">
          {formatTransferEur(currency, vehicle.price)}
        </p>
        <p className="mt-1 text-[0.6875rem] leading-snug text-zinc-500 sm:text-xs">
          {totalPriceLabel}
        </p>
      </div>
    </button>
  );
}
