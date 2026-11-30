"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StartingTimeChoice = {
  value: string;
  label: string;
  startTimeId?: string | number | null;
};

const HOURS = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
const QUARTER_MINUTES = ["00", "15", "30", "45"];
const ROW_HEIGHT = 40;
const WHEEL_VIEW_HEIGHT = 204;
const WHEEL_EDGE_PAD = (WHEEL_VIEW_HEIGHT - ROW_HEIGHT) / 2;
const WHEEL_SCROLL_MS = 420;
const WHEEL_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function wheelRowMotion(distance: number) {
  const d = Math.min(Math.abs(distance), 2.6);
  return {
    opacity: Math.max(0.18, 1 - d * 0.34),
    scale: 1 - Math.min(d, 1) * 0.055 - Math.max(0, d - 1) * 0.035,
    fontSize: 18.5 - Math.min(d, 1.65) * 3.1,
    fontWeight: d < 0.35 ? 700 : d < 0.85 ? 600 : 500,
  };
}

function normalizeClockValue(value: string) {
  const raw = String(value || "").trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})/);

  if (!match) return null;

  return `${match[1].padStart(2, "0")}:${match[2].padStart(2, "0")}`;
}

function clockFromChoice(choice: StartingTimeChoice) {
  return (
    normalizeClockValue(String(choice.label ?? "")) ??
    normalizeClockValue(String(choice.value ?? ""))
  );
}

function choiceForClock(choices: StartingTimeChoice[], clock: string) {
  return choices.find((choice) => clockFromChoice(choice) === clock) ?? null;
}

function clockFromStoredValue(choices: StartingTimeChoice[], stored: string) {
  const selected = choices.find((choice) => String(choice.value) === String(stored));

  if (selected) {
    const clock = clockFromChoice(selected);

    if (clock) return clock;
  }

  return normalizeClockValue(stored) ?? clockFromChoice(choices[0]!) ?? "10:00";
}

function storedValueForClock(
  choices: StartingTimeChoice[],
  clock: string,
  fullDayGrid: boolean,
) {
  const match = choiceForClock(choices, clock);

  if (match) return String(match.value);
  if (fullDayGrid) return clock;

  return String(choices[0]?.value ?? clock);
}

function splitClock(clock: string) {
  const normalized = normalizeClockValue(clock) ?? "10:00";
  const [hour, minute] = normalized.split(":");

  return { hour, minute };
}

/** Hour + minute wheels when labels are on a 15-minute clock grid (Bókun uses IDs in `value`). */
function shouldUseAlarmWheel(choices: StartingTimeChoice[]) {
  if (!choices?.length) return false;

  const clocks = choices.map(clockFromChoice);

  if (clocks.some((clock) => !clock)) return false;

  return clocks.every((clock) => QUARTER_MINUTES.includes(clock.split(":")[1]!));
}

function isAllowedClock(choices: StartingTimeChoice[], clock: string, fullDayGrid: boolean) {
  if (fullDayGrid) return true;

  return choiceForClock(choices, clock) !== null;
}

function minutesForHour(
  choices: StartingTimeChoice[],
  hour: string,
  fullDayGrid: boolean,
) {
  if (fullDayGrid) return QUARTER_MINUTES;

  const minutes = choices
    .map(clockFromChoice)
    .filter(Boolean)
    .filter((clock) => clock!.startsWith(`${hour}:`))
    .map((clock) => clock!.split(":")[1]!)
    .filter((minute) => QUARTER_MINUTES.includes(minute));

  const unique = [...new Set(minutes)];

  return unique.length > 0 ? unique.sort() : [];
}

function hoursForChoices(choices: StartingTimeChoice[], fullDayGrid: boolean) {
  if (fullDayGrid) return HOURS;

  const hours = choices
    .map(clockFromChoice)
    .filter((clock): clock is string => Boolean(clock))
    .map((clock) => clock.split(":")[0]!)
    .filter(Boolean);

  const unique = [...new Set(hours)].sort((a, b) => Number(a) - Number(b));

  return unique.length > 0 ? unique : HOURS;
}

function isFullDayQuarterGrid(choices: StartingTimeChoice[]) {
  if (choices.length < 90) return false;

  const clocks = new Set(
    choices.map(clockFromChoice).filter((clock): clock is string => Boolean(clock)),
  );

  return clocks.has("00:00") && clocks.has("23:45");
}

function snapColumn(scrollTop: number, maxIndex: number) {
  const index = Math.round(scrollTop / ROW_HEIGHT);

  return Math.max(0, Math.min(maxIndex, index));
}

function WheelNudgeButton({
  direction,
  disabled,
  label,
  onClick,
}: {
  direction: "up" | "down";
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  const Icon = direction === "up" ? ChevronUp : ChevronDown;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "absolute left-1/2 z-30 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-zinc-200/90 bg-white/95 text-zinc-700 shadow-sm backdrop-blur-sm transition",
        "duration-200 ease-out hover:border-zinc-300 hover:bg-white active:scale-95",
        "disabled:pointer-events-none disabled:opacity-30",
        direction === "up" ? "top-2" : "bottom-2",
      )}
    >
      <Icon className="size-4" strokeWidth={2.5} aria-hidden />
    </button>
  );
}

function WheelColumn({
  items,
  value,
  onChange,
  unitLabel,
}: {
  items: string[];
  value: string;
  onChange: (next: string) => void;
  unitLabel: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const syncingRef = useRef(false);
  const emitFromWheelRef = useRef(false);
  const finalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const centerIndexRef = useRef(0);
  const valueIndex = Math.max(0, items.indexOf(value));
  const [wheelCenter, setWheelCenter] = useState(valueIndex);
  const [isScrolling, setIsScrolling] = useState(false);

  const centerIndex = Math.round(wheelCenter);
  centerIndexRef.current = centerIndex;

  const scrollToIndex = useCallback((index: number, smooth = true) => {
    const list = listRef.current;
    if (!list) return;

    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const top = clamped * ROW_HEIGHT;

    syncingRef.current = true;
    setWheelCenter(clamped);
    centerIndexRef.current = clamped;

    if (smooth) setIsScrolling(true);
    list.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });

    window.setTimeout(() => {
      syncingRef.current = false;
      setWheelCenter(clamped);
      if (smooth) setIsScrolling(false);
    }, smooth ? WHEEL_SCROLL_MS : 48);
  }, [items.length]);

  useEffect(() => {
    if (emitFromWheelRef.current) {
      emitFromWheelRef.current = false;
      return;
    }

    const index = items.indexOf(value);

    if (index >= 0) {
      setWheelCenter(index);
      centerIndexRef.current = index;
      scrollToIndex(index, false);
    }
  }, [value, items, scrollToIndex]);

  const commitIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, index));
      const next = items[clamped];

      scrollToIndex(clamped);

      if (next && next !== value) {
        emitFromWheelRef.current = true;
        onChange(next);
      }
    },
    [items, value, onChange, scrollToIndex],
  );

  const scheduleFinalize = useCallback(() => {
    if (finalizeTimerRef.current) clearTimeout(finalizeTimerRef.current);

    finalizeTimerRef.current = setTimeout(() => {
      finalizeTimerRef.current = null;
      setIsScrolling(false);

      const list = listRef.current;
      if (!list || syncingRef.current) return;

      commitIndex(snapColumn(list.scrollTop, items.length - 1));
    }, 160);
  }, [commitIndex, items.length]);

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;

    const center = list.scrollTop / ROW_HEIGHT;
    setWheelCenter(center);
    centerIndexRef.current = Math.round(center);

    if (!syncingRef.current) {
      setIsScrolling(true);
      scheduleFinalize();
    }
  };

  useEffect(() => {
    const list = listRef.current;

    if (!list) return undefined;

    const onScrollEnd = () => {
      if (syncingRef.current) return;
      commitIndex(snapColumn(list.scrollTop, items.length - 1));
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (syncingRef.current) return;

      const step = event.deltaY > 0 ? 1 : event.deltaY < 0 ? -1 : 0;
      if (!step) return;

      commitIndex(centerIndexRef.current + step);
    };

    const onTouchEnd = () => scheduleFinalize();

    list.addEventListener("scrollend", onScrollEnd);
    list.addEventListener("wheel", onWheel, { passive: false });
    list.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      list.removeEventListener("scrollend", onScrollEnd);
      list.removeEventListener("wheel", onWheel);
      list.removeEventListener("touchend", onTouchEnd);

      if (finalizeTimerRef.current) clearTimeout(finalizeTimerRef.current);
    };
  }, [commitIndex, items.length, scheduleFinalize]);

  const atMin = centerIndex <= 0;
  const atMax = centerIndex >= items.length - 1;
  const step = (delta: number) => commitIndex(centerIndexRef.current + delta);

  return (
    <div className="min-w-0">
      <div
        className="relative w-full overflow-hidden rounded-xl bg-zinc-50/60 ring-1 ring-zinc-200/70"
        style={{ height: WHEEL_VIEW_HEIGHT }}
      >
        <WheelNudgeButton
          direction="up"
          disabled={atMin}
          label={`Earlier ${unitLabel}`}
          onClick={() => step(-1)}
        />
        <WheelNudgeButton
          direction="down"
          disabled={atMax}
          label={`Later ${unitLabel}`}
          onClick={() => step(1)}
        />

        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-zinc-50 via-zinc-50/90 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-zinc-50 via-zinc-50/90 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-1.5 top-1/2 z-0 h-11 -translate-y-1/2 rounded-lg bg-white shadow-sm ring-1 ring-zinc-200/90"
          aria-hidden
        />

        <ul
          ref={listRef}
          onScroll={handleScroll}
          className="relative z-10 h-full w-full touch-pan-y overflow-y-auto overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            paddingTop: WHEEL_EDGE_PAD,
            paddingBottom: WHEEL_EDGE_PAD,
            scrollSnapType: "y mandatory",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {items.map((item, index) => {
            const distance = index - wheelCenter;
            const motion = wheelRowMotion(distance);
            const active = Math.abs(distance) < 0.35;
            const transition = isScrolling
              ? "none"
              : `opacity ${WHEEL_SCROLL_MS}ms ${WHEEL_EASE}, transform ${WHEEL_SCROLL_MS}ms ${WHEEL_EASE}, color 260ms ease-out, font-size 260ms ease-out`;

            return (
              <li
                key={item}
                className="flex w-full scroll-snap-always items-center justify-center scroll-snap-center"
                style={{ height: ROW_HEIGHT }}
              >
                <button
                  type="button"
                  onClick={() => commitIndex(index)}
                  style={{
                    opacity: motion.opacity,
                    transform: `scale(${motion.scale})`,
                    fontSize: `${motion.fontSize}px`,
                    fontWeight: motion.fontWeight,
                    transition,
                  }}
                  className={cn(
                    "w-full origin-center rounded-md py-0.5 text-center tabular-nums tracking-tight will-change-[transform,opacity]",
                    active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-700",
                  )}
                >
                  {item}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function AlarmTimeWheel({
  storedValue,
  choices,
  onChange,
  onRegisterConfirm,
}: {
  storedValue: string;
  choices: StartingTimeChoice[];
  onChange: (next: string) => void;
  onRegisterConfirm: (confirm: () => void) => void;
}) {
  const fullDayGrid = isFullDayQuarterGrid(choices);
  const initialClock = clockFromStoredValue(choices, storedValue);
  const initial = splitClock(initialClock);
  const [draftHour, setDraftHour] = useState(initial.hour);
  const [draftMinute, setDraftMinute] = useState(initial.minute);

  useEffect(() => {
    const clock = clockFromStoredValue(choices, storedValue);
    const { hour, minute } = splitClock(clock);
    setDraftHour(hour);
    setDraftMinute(minute);
  }, [storedValue, choices]);

  const hourOptions = hoursForChoices(choices, fullDayGrid);
  const hourOnGrid = hourOptions.includes(draftHour)
    ? draftHour
    : hourOptions[0] ?? draftHour;
  const minuteOptions = minutesForHour(choices, hourOnGrid, fullDayGrid);
  const minuteOnGrid = minuteOptions.includes(draftMinute)
    ? draftMinute
    : minuteOptions[0] ?? draftMinute;

  const confirmSelection = useCallback(() => {
    const next = `${hourOnGrid}:${minuteOnGrid}`;

    if (isAllowedClock(choices, next, fullDayGrid)) {
      onChange(storedValueForClock(choices, next, fullDayGrid));
      return;
    }

    const sameHourClock = choices
      .map(clockFromChoice)
      .filter((clock): clock is string => Boolean(clock))
      .find((clock) => clock.startsWith(`${hourOnGrid}:`));

    if (sameHourClock) {
      onChange(storedValueForClock(choices, sameHourClock, fullDayGrid));
    }
  }, [choices, fullDayGrid, hourOnGrid, minuteOnGrid, onChange]);

  useEffect(() => {
    onRegisterConfirm(confirmSelection);
  }, [confirmSelection, onRegisterConfirm]);

  const setHour = (nextHour: string) => {
    setDraftHour(nextHour);
    const minutes = minutesForHour(choices, nextHour, fullDayGrid);
    setDraftMinute((current) =>
      minutes.includes(current) ? current : minutes[0] ?? current,
    );
  };

  const setMinute = (nextMinute: string) => {
    setDraftMinute(nextMinute);
  };

  return (
    <div className="p-3.5">
      <div className="relative overflow-hidden rounded-xl bg-zinc-50/90 ring-1 ring-zinc-200/80">
        <div className="grid grid-cols-[minmax(0,1fr)_1.25rem_minmax(0,1fr)] border-b border-zinc-200/80 bg-white/90 px-3 py-2">
          <p className="text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Hour
          </p>
          <span aria-hidden />
          <p className="text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Minute
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-3">
          <WheelColumn
            items={hourOptions}
            value={hourOnGrid}
            onChange={setHour}
            unitLabel="hour"
          />
          <div className="px-0.5 text-lg font-medium text-zinc-300" aria-hidden>
            :
          </div>
          {minuteOptions.length > 0 ? (
            <WheelColumn
              items={minuteOptions}
              value={minuteOnGrid}
              onChange={setMinute}
              unitLabel="minute"
            />
          ) : (
            <p className="px-1 text-center text-xs text-zinc-400">No times</p>
          )}
        </div>
      </div>
    </div>
  );
}

function TimeChoiceList({
  choices,
  value,
  onChange,
  onPick,
}: {
  choices: StartingTimeChoice[];
  value: string;
  onChange: (next: string) => void;
  onPick: () => void;
}) {
  return (
    <ul className="max-h-[min(280px,45vh)] divide-y divide-zinc-100 overflow-y-auto">
      {choices.map((choice) => {
        const isActive = String(choice.value) === String(value);

        return (
          <li key={String(choice.value)}>
            <button
              type="button"
              role="option"
              aria-selected={isActive}
              onClick={() => {
                onChange(String(choice.value));
                onPick();
              }}
              className={cn(
                "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-zinc-50",
                isActive && "bg-zinc-50",
              )}
            >
              <span
                className={cn(
                  "text-[15px] font-semibold tabular-nums",
                  isActive ? "text-zinc-900" : "text-zinc-700",
                )}
              >
                {choice.label}
              </span>
              {isActive ? (
                <span className="size-2 shrink-0 rounded-full bg-zinc-900" aria-hidden />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const fieldShell =
  "h-11 rounded-lg border border-zinc-200/90 bg-zinc-50/40 px-3 shadow-sm transition-[color,box-shadow,border-color,background-color] hover:border-zinc-300 hover:bg-white focus-visible:outline-none";

export default function TourStartingTimePicker({
  value,
  onChange,
  choices,
  ariaLabel,
  className = "",
  onOpenChange,
}: {
  value: string;
  onChange: (next: string) => void;
  choices: StartingTimeChoice[];
  ariaLabel: string;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const confirmAlarmRef = useRef<() => void>(() => {});
  const [open, setOpen] = useState(false);
  const alarmMode = shouldUseAlarmWheel(choices);
  const selected =
    choices.find((choice) => String(choice.value) === String(value)) ?? choices[0];
  const displayLabel = selected?.label ?? value;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return undefined;

    const close = () => {
      setOpen(false);
      onOpenChange?.(false);
    };

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          handleOpenChange(!open);
        }}
        className={cn(
          "flex w-full items-center gap-2.5 text-left",
          fieldShell,
          open && "border-zinc-300 bg-white ring-2 ring-zinc-950/10",
        )}
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-white text-zinc-600"
          aria-hidden
        >
          <Clock className="size-4" strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold tabular-nums text-zinc-900">
          {displayLabel}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-zinc-400 transition-transform duration-200 ease-out",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          id={panelId}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            "absolute left-0 top-[calc(100%+8px)] z-[90] w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-0 shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-950/5",
            "motion-safe:animate-dropdown-in",
            alarmMode && "max-w-[300px]",
          )}
          onClick={(event) => event.stopPropagation()}
        >
          {alarmMode ? (
            <AlarmTimeWheel
              storedValue={String(value || selected?.value || "10:00")}
              choices={choices}
              onChange={onChange}
              onRegisterConfirm={(confirm) => {
                confirmAlarmRef.current = confirm;
              }}
            />
          ) : (
            <TimeChoiceList
              choices={choices}
              value={String(value)}
              onChange={onChange}
              onPick={() => handleOpenChange(false)}
            />
          )}

          <div className="border-t border-zinc-100 bg-zinc-50/60 px-3 py-3">
            <Button
              type="button"
              size="sm"
              className="h-10 w-full rounded-lg text-sm font-semibold transition-transform duration-200 ease-out active:scale-[0.98]"
              onClick={() => {
                if (alarmMode) confirmAlarmRef.current();
                handleOpenChange(false);
              }}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
