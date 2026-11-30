export type TransferTimelineLeg = {
  pickupLabel: string;
  pickupSub: string;
  pickupTime: string;
  dropLabel: string;
  dropSub: string;
  dropTime: string;
  duration: string;
  distance: string;
};

export default function TransferTripTimeline({
  pickupLabel,
  pickupSub,
  pickupTime,
  dropLabel,
  dropSub,
  dropTime,
  duration,
  distance,
}: TransferTimelineLeg) {
  return (
    <div className="relative pl-5">
      <div
        className="absolute bottom-2 left-[7px] top-2 w-px bg-zinc-200"
        aria-hidden
      />
      <div className="relative pb-5">
        <span
          className="absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-zinc-300 bg-white"
          aria-hidden
        />
        <p className="text-sm font-semibold text-zinc-900">{pickupLabel}</p>
        <p className="text-xs text-zinc-500">{pickupSub}</p>
        <p className="mt-1 text-xs font-medium text-zinc-700">{pickupTime}</p>
      </div>
      <div className="relative mb-5 ml-0.5 max-w-[220px] rounded-md bg-zinc-100 px-3 py-2 text-[0.6875rem] leading-snug text-zinc-600">
        <span className="font-medium text-zinc-700">{duration}</span>
        <span className="mx-1.5 text-zinc-300">|</span>
        <span>{distance}</span>
      </div>
      <div className="relative">
        <span
          className="absolute -left-5 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-amber-500 bg-white"
          aria-hidden
        />
        <p className="text-sm font-semibold text-zinc-900">{dropLabel}</p>
        {dropSub ? <p className="text-xs text-zinc-500">{dropSub}</p> : null}
        {dropTime ? (
          <p className="mt-1 text-xs font-medium text-zinc-700">{dropTime}</p>
        ) : null}
      </div>
    </div>
  );
}
