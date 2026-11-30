"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Luggage, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { aos } from "@/lib/aos";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";

const CARD_WIDTH = 280;
const CARD_GAP = 20;
const CARD_SCROLL = CARD_WIDTH + CARD_GAP;

const SCROLL_EDGE = 4;

export default function VehicleFleetSection({
  dict,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const fleet = dict.vehicleFleet;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [fadeEdges, setFadeEdges] = useState({ left: false, right: false });

  const updateFadeEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= SCROLL_EDGE) {
      setFadeEdges({ left: false, right: false });
      return;
    }
    setFadeEdges({
      left: el.scrollLeft > SCROLL_EDGE,
      right: el.scrollLeft < maxScroll - SCROLL_EDGE,
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateFadeEdges();
    el.addEventListener("scroll", updateFadeEdges, { passive: true });
    const ro = new ResizeObserver(updateFadeEdges);
    ro.observe(el);
    window.addEventListener("resize", updateFadeEdges);
    return () => {
      el.removeEventListener("scroll", updateFadeEdges);
      ro.disconnect();
      window.removeEventListener("resize", updateFadeEdges);
    };
  }, [updateFadeEdges, fleet.items.length]);

  const scrollBy = useCallback((direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * CARD_SCROLL, behavior: "smooth" });
  }, []);

  return (
    <section className="relative z-0 w-full overflow-hidden bg-white py-14 md:py-20">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <header className="text-center">
          <h2 className={ty.sectionTitle} {...aos(true, "fade-up", 0, { duration: 700 })}>
            {fleet.title}
          </h2>
          <p className={cn(ty.bodySm, "mt-3")} {...aos(true, "fade-up", 80, { duration: 650 })}>
            {fleet.subtitle}
          </p>
        </header>
      </div>

      <div className="relative mt-10 w-full md:mt-12">
        <div className="w-full">
          <div
            ref={scrollerRef}
            className="fleet-scroller flex gap-[20px] overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth pb-2 px-[20px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {fleet.items.map((item, index) => (
              <article
                key={index}
                className={cn(
                  "flex w-[280px] shrink-0 flex-col overflow-hidden rounded-2xl bg-[#ececec]",
                  "transition-shadow duration-300 hover:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.15)]",
                )}
              >
                <div className="relative flex h-[132px] items-center justify-center bg-[#ececec] px-2 pt-5 pb-1 sm:h-[140px]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={560}
                    height={280}
                    className="max-h-[88px] w-full object-contain object-center sm:max-h-[96px]"
                    sizes="280px"
                    unoptimized
                  />
                </div>
                <div className="flex flex-1 flex-col px-4 pb-5 pt-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold leading-tight text-zinc-900">
                      {item.name}
                    </h3>
                    <div className="flex shrink-0 items-center gap-3 text-zinc-600">
                      <span
                        className="flex items-center gap-1 text-sm font-semibold"
                        title={fleet.passengersLabel}
                      >
                        <Users className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                        {item.passengers}
                      </span>
                      <span
                        className="flex items-center gap-1 text-sm font-semibold"
                        title={fleet.luggageLabel}
                      >
                        <Luggage className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                        {item.luggage}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-500 sm:text-[0.8125rem]">
                    {item.models}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-white via-white/80 to-transparent transition-opacity duration-300 sm:w-20",
            fadeEdges.left ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-white via-white/80 to-transparent transition-opacity duration-300 sm:w-20",
            fadeEdges.right ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
      </div>

      <div
        className="mt-6 flex w-full justify-end gap-3 px-[20px]"
        {...aos(true, "fade-up", 200, { duration: 600 })}
      >
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label={fleet.prevAria}
          className="btn-interactive flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white shadow-md transition hover:bg-zinc-800"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label={fleet.nextAria}
          className="btn-interactive flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white shadow-md transition hover:bg-zinc-800"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>
    </section>
  );
}
