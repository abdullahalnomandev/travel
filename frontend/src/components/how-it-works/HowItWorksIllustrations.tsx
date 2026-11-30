"use client";

import type { ReactNode } from "react";
import { Car, Luggage, Users } from "lucide-react";
import { cn } from "@/lib/utils";

function IllustrationCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex min-h-[19.5rem] w-full flex-col overflow-hidden rounded-2xl bg-[#f0f0eb]",
        "p-3 shadow-[0_10px_36px_-16px_rgba(0,0,0,0.16)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function InnerCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col overflow-hidden rounded-xl bg-white",
        "shadow-[0_8px_28px_-14px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.04]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function HowItWorksBookIllustration() {
  return (
    <IllustrationCard>
      <InnerCard className="p-4 sm:p-5">
        <div className="flex gap-2.5 text-[11px] text-zinc-500">
          <div className="flex flex-col items-center pt-1.5">
            <span className="size-2.5 rounded-full border-2 border-zinc-300 bg-white" />
            <span className="my-0.5 h-6 w-px bg-zinc-200" />
            <span className="size-2.5 rounded-full bg-zinc-900" />
          </div>
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <p className="text-sm font-semibold text-zinc-900">Heathrow Terminal 5</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[10px] text-zinc-400">
                <span>Fri 13 Nov</span>
                <span>13:45</span>
                <span className="inline-flex items-center gap-0.5">
                  <Users className="size-3" aria-hidden />2
                </span>
              </p>
            </div>
            <p className="text-sm font-semibold text-zinc-900">Tower of London</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          <VehicleRow name="Economy" price="£56.62" selected pax={3} bags={2} />
          <VehicleRow name="Standard Sedan" price="£80.89" pax={3} bags={3} />
          <VehicleRow name="Standard Van" price="£93.08" pax={7} bags={7} faded />
        </ul>

        <p className="mt-auto pt-3 text-[9px] leading-relaxed text-zinc-400">
          Fixed price · Free cancellation up to 24h before pickup
        </p>
      </InnerCard>
    </IllustrationCard>
  );
}

function VehicleRow({
  name,
  price,
  selected,
  pax,
  bags,
  faded,
}: {
  name: string;
  price: string;
  selected?: boolean;
  pax: number;
  bags: number;
  faded?: boolean;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-xl border px-2 py-1.5",
        selected ? "border-zinc-900 bg-zinc-50/80" : "border-zinc-100",
        faded && "opacity-45",
      )}
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-zinc-100">
        <Car className="size-6 text-zinc-500" strokeWidth={1.5} aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-semibold text-zinc-900">{name}</p>
        <p className="mt-0.5 flex items-center gap-2 text-[9px] text-zinc-400">
          <span className="inline-flex items-center gap-0.5">
            <Users className="size-2.5" aria-hidden />
            {pax}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Luggage className="size-2.5" aria-hidden />
            {bags}
          </span>
        </p>
      </div>
      <span className="shrink-0 text-[11px] font-bold text-zinc-900">{price}</span>
    </li>
  );
}

export function HowItWorksDriverIllustration() {
  return (
    <IllustrationCard className="pb-4">
      <div className="relative flex-1 pt-2">
        <InnerCard className="mx-auto w-[92%] bg-zinc-950 px-3 py-3 font-mono text-[9px] text-zinc-500 sm:text-[10px]">
          <div className="mb-3 flex justify-end tabular-nums text-zinc-400">13:36</div>
          <SplitFlapRow code="BA176" city="NEW YORK" status="LANDED" active />
          <SplitFlapRow code="AZ202" city="ROME" status="13:50" />
          <SplitFlapRow code="LH916" city="MUNICH" status="14:05" />
        </InnerCard>

        <div className="absolute inset-x-0 bottom-0 flex justify-center">
          <div className="w-[min(100%,14.75rem)] rounded-xl border border-zinc-200 bg-white px-4 py-3.5 shadow-[0_16px_40px_-14px_rgba(0,0,0,0.22)]">
            <p className="flex items-center gap-1 text-[9px] font-bold text-gold-600">
              <span aria-hidden>▲</span> NORDOVA
            </p>
            <p className="mt-1.5 text-center text-xl font-bold text-zinc-900">M. Johnson</p>
            <p className="mt-0.5 text-center text-[9px] text-zinc-400">BA176 · Terminal 5</p>
          </div>
        </div>
      </div>
    </IllustrationCard>
  );
}

function SplitFlapRow({
  code,
  city,
  status,
  active,
}: {
  code: string;
  city: string;
  status: string;
  active?: boolean;
}) {
  const chars = (s: string) => s.split("").map((c, i) => (
    <span key={`${s}-${i}`} className="inline-block min-w-[0.55em] text-center">
      {c}
    </span>
  ));

  return (
    <div
      className={cn(
        "mb-2 grid grid-cols-[1fr_1.1fr_auto] items-center gap-2 border-b border-zinc-800 pb-2 last:mb-0 last:border-0 last:pb-0",
        active ? "text-emerald-400" : "text-zinc-500",
      )}
    >
      <span className="tracking-[0.2em]">{chars(code)}</span>
      <span className="truncate tracking-[0.12em]">{chars(city)}</span>
      <span className={cn("text-right tracking-wide", active && "font-semibold")}>
        {status.split("").map((c, i) => (
          <span key={i} className="inline-block min-w-[0.5em] text-center">
            {c}
          </span>
        ))}
      </span>
    </div>
  );
}

export function HowItWorksJourneyIllustration() {
  return (
    <IllustrationCard className="p-0">
      <InnerCard className="min-h-[19.5rem] bg-zinc-100 p-0">
        <div className="relative min-h-[13.5rem] flex-1 bg-[linear-gradient(rgba(0,0,0,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.04)_1px,transparent_1px)] bg-size-[24px_24px]">
          <svg
            className="absolute inset-0 size-full"
            viewBox="0 0 300 170"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              d="M 40 125 L 85 115 L 105 70 L 145 58 L 185 68 L 225 42 L 255 88"
              fill="none"
              stroke="var(--gold-600)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="absolute left-[11%] top-[64%] flex size-9 items-center justify-center rounded-full bg-zinc-900 text-xs text-white shadow-md">
            ✈
          </span>
          <span className="absolute right-[15%] top-[46%] size-3.5 rounded-full bg-gold-600 shadow-[0_0_0_8px_rgba(196,160,70,0.3)]" />
        </div>
        <div className="border-t border-zinc-200/90 bg-white px-4 py-3.5">
          <p className="text-base font-bold text-zinc-900">Tower of London</p>
          <p className="mt-0.5 text-[11px] font-medium text-zinc-500">1 h 20 min · 30 km</p>
        </div>
      </InnerCard>
    </IllustrationCard>
  );
}
