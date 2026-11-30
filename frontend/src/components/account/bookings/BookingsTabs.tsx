"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { BadgeCheck, Clock, CircleX, CircleAlert, LayoutList } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { BOOKING_TABS, type BookingTab } from "./types";

const TAB_MOTION = "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

const tabIcons = {
  all: LayoutList,
  confirmed: BadgeCheck,
  pending: Clock,
  cancelled: CircleX,
  failed: CircleAlert,
} as const;

export default function BookingsTabs({
  dict,
  active,
  onChange,
}: {
  dict: Dictionary;
  active: BookingTab;
  onChange: (tab: BookingTab) => void;
}) {
  const t = dict.account.bookings.tabs;
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<BookingTab, HTMLButtonElement>>>({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  const syncIndicator = useCallback(() => {
    const list = listRef.current;
    const tabEl = tabRefs.current[active];
    if (!list || !tabEl) return;
    const listRect = list.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    setIndicator({
      left: tabRect.left - listRect.left,
      width: tabRect.width,
      ready: true,
    });
  }, [active]);

  useLayoutEffect(() => {
    syncIndicator();
    const list = listRef.current;
    if (!list) return;

    const ro = new ResizeObserver(() => syncIndicator());
    ro.observe(list);
    BOOKING_TABS.forEach((key) => {
      const el = tabRefs.current[key];
      if (el) ro.observe(el);
    });

    window.addEventListener("resize", syncIndicator);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncIndicator);
    };
  }, [syncIndicator]);

  return (
    <div
      className="border-b border-zinc-200/90"
      role="tablist"
      aria-label={dict.account.bookings.title}
    >
      <div ref={listRef} className="relative flex flex-wrap gap-1 sm:gap-2">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-0 h-[3px] rounded-full bg-zinc-900 transition-[transform,width,opacity]",
            TAB_MOTION,
            indicator.ready ? "opacity-100" : "opacity-0",
          )}
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
        {BOOKING_TABS.map((key) => {
          const Icon = tabIcons[key];
          const isActive = active === key;
          return (
            <button
              key={key}
              ref={(el) => {
                if (el) tabRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(key)}
              className={cn(
                "relative z-[1] inline-flex cursor-pointer items-center gap-2 px-4 pb-3.5 pt-2.5 text-sm sm:px-6 sm:text-base",
                TAB_MOTION,
                "transition-[color,font-weight] outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/15 focus-visible:ring-offset-2",
                isActive ? "font-semibold text-zinc-900" : "font-medium text-slate-400 hover:text-slate-500",
              )}
            >
              <Icon
                className={cn("h-[18px] w-[18px] shrink-0 sm:h-5 sm:w-5", TAB_MOTION, "transition-colors")}
                strokeWidth={2}
                aria-hidden
              />
              {t[key]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
