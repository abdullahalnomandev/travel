import type { ComponentProps } from "react";
import { Check, Pencil, Users } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import TransferTripTimeline from "./TransferTripTimeline";
import { formatTransferEur, type ResolvedTransferTrip } from "./transfer-trip";

export default function TransferBookingSidebar({
  dict,
  trip,
  totalPrice,
  legPrice,
  onEdit,
}: {
  dict: Dictionary;
  trip: ResolvedTransferTrip;
  totalPrice: number;
  legPrice: number;
  onEdit: () => void;
}) {
  const tp = dict.transferPage;

  const summaryTitle = trip.isHourly
    ? tp.hourlyService
    : trip.hasReturn
      ? tp.roundTrip
      : tp.oneWay;

  const outwardHeading = trip.isHourly
    ? `${tp.outward} · ${trip.outwardDate}`
    : tp.outward;

  return (
    <aside className="lg:sticky lg:top-[calc(4.25rem+1.5rem)]">
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h2 className="text-base font-bold text-zinc-900">
            {tp.bookingSummary}
          </h2>
          <span className="flex items-center gap-1.5 text-sm font-medium text-zinc-600">
            <Users className="h-4 w-4" aria-hidden />
            {trip.passengers} {tp.passengersShort}
          </span>
        </div>

        <div className="border-b border-zinc-100 px-5 py-3">
          <p className="text-sm font-semibold text-zinc-800">{summaryTitle}</p>
        </div>

        <div className="space-y-6 px-5 py-5">
          <TransferBookingLegSection
            title={outwardHeading}
            date={trip.isHourly ? undefined : trip.outwardDate}
            editLabel={tp.edit}
            onEdit={onEdit}
            timeline={{
              pickupLabel: trip.fromLabel,
              pickupSub: trip.fromSub,
              pickupTime: trip.outwardPickupTime,
              dropLabel: trip.toLabel,
              dropSub: trip.toSub,
              dropTime: trip.outwardArrivalTime,
              duration: trip.outwardDuration,
              distance: trip.outwardDistance,
            }}
          />

          {trip.hasReturn ? (
            <TransferBookingLegSection
              className="border-t border-zinc-100 pt-5"
              title={tp.returnLeg}
              date={trip.returnDate}
              editLabel={tp.edit}
              onEdit={onEdit}
              timeline={{
                pickupLabel: trip.toLabel,
                pickupSub: trip.toSub,
                pickupTime: trip.returnPickupTime,
                dropLabel: trip.fromLabel,
                dropSub: trip.fromSub,
                dropTime: trip.returnArrivalTime,
                duration: trip.returnDuration,
                distance: trip.returnDistance,
              }}
            />
          ) : null}

          <section className="border-t border-zinc-100 pt-5">
            <h3 className="text-sm font-bold text-zinc-900">{tp.priceDetails}</h3>
            <dl className="mt-3 space-y-2 text-sm">
              {trip.hasReturn ? (
                <>
                  <div className="flex justify-between text-zinc-600">
                    <dt>{tp.outward}</dt>
                    <dd className="tabular-nums">
                      {formatTransferEur(tp.currency, legPrice)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-zinc-600">
                    <dt>{tp.returnLeg}</dt>
                    <dd className="tabular-nums">
                      {formatTransferEur(tp.currency, legPrice)}
                    </dd>
                  </div>
                </>
              ) : null}
              <div
                className={cn(
                  "flex justify-between text-base font-bold text-zinc-900",
                  trip.hasReturn && "border-t border-zinc-100 pt-3",
                )}
              >
                <dt>{tp.total}</dt>
                <dd className="tabular-nums">
                  {formatTransferEur(tp.currency, totalPrice)}
                </dd>
              </div>
            </dl>
          </section>

          <ul className="flex flex-wrap gap-2 border-t border-zinc-100 pt-5">
            {tp.inclusions.map((label) => (
              <li
                key={label}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium",
                  label === tp.inclusions[0]
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700",
                )}
              >
                <span className="flex items-center gap-1">
                  <Check
                    className="h-3 w-3 shrink-0 text-emerald-600"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  {label}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4">
            {tp.paymentMethods.map((name) => (
              <span
                key={name}
                className="text-[0.625rem] font-bold uppercase tracking-wider text-zinc-400"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

function TransferBookingLegSection({
  title,
  date,
  editLabel,
  onEdit,
  timeline,
  className,
}: {
  title: string;
  date?: string;
  editLabel: string;
  onEdit: () => void;
  timeline: ComponentProps<typeof TransferTripTimeline>;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-zinc-900">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-zinc-500 transition hover:text-zinc-800"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          {editLabel}
        </button>
      </div>
      {date ? (
        <p className="mb-3 text-sm font-medium text-zinc-700">{date}</p>
      ) : null}
      <TransferTripTimeline {...timeline} />
    </section>
  );
}
