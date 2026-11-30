"use client";

import { format } from "date-fns";
import { CalendarIcon, ChevronDown, Clock3, X } from "lucide-react";
import { useEffect, useMemo, useSyncExternalStore, useState } from "react";
import type { Locale as AppLocale } from "@/lib/dictionaries";
import { dateFnsLocale } from "@/lib/date-fns-locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const TIME_OPTIONS = [
  "06:00",
  "08:00",
  "10:00",
  "12:00",
  "13:45",
  "15:00",
  "18:00",
  "21:00",
];

function parseTimeValue(time: string) {
  const [h, m] = time.split(":").map(Number);
  return { h: h ?? 0, m: m ?? 0 };
}

function subscribeMediaQuery(query: string, callback: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function useMediaQuery(query: string, serverFallback = false) {
  return useSyncExternalStore(
    (callback) => subscribeMediaQuery(query, callback),
    () => window.matchMedia(query).matches,
    () => serverFallback,
  );
}

export function SearchDatePicker({
  label,
  value,
  onChange,
  lang,
  className,
  timeLabel = "Pickup time",
  onClear,
  clearAriaLabel = "Clear date",
  valuePlaceholder = "—",
  layout = "stacked",
  open: openControlled,
  onOpenChange,
  /** Classes on the trigger wrapper when the popover is open (default: inset ring). */
  openActiveClassName,
  popoverLayerClassName,
  popoverModal = false,
  isDayDisabled,
  datesLoading = false,
  datesLoadingLabel = "Loading available dates…",
  numberOfMonths,
  variant = "default",
  confirmLabel,
  showTime = true,
}: {
  label: string;
  value: Date | undefined;
  onChange: (date: Date | undefined) => void;
  lang: AppLocale;
  className?: string;
  timeLabel?: string;
  onClear?: () => void;
  clearAriaLabel?: string;
  valuePlaceholder?: string;
  layout?: "stacked" | "compact";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  openActiveClassName?: string;
  /** Raise above dialogs (e.g. transfer edit modal at z-[100]) */
  popoverLayerClassName?: string;
  popoverModal?: boolean;
  /** Extra rules (e.g. only backend-available dates). Past days are always disabled. */
  isDayDisabled?: (day: Date) => boolean;
  datesLoading?: boolean;
  datesLoadingLabel?: string;
  /** Defaults to a single month. */
  numberOfMonths?: number;
  /** Refined popover + footer for tour booking sidebar. */
  variant?: "default" | "premium";
  /** Premium: primary action to close the popover after choosing date/time. */
  confirmLabel?: string;
  /** When false, the trigger and popover only deal with the calendar date. */
  showTime?: boolean;
}) {
  const [openInternal, setOpenInternal] = useState(false);
  const open = openControlled ?? openInternal;
  const setOpen = onOpenChange ?? setOpenInternal;
  const [time, setTime] = useState("13:45");
  const [displayMonth, setDisplayMonth] = useState<Date>(
    () => value ?? new Date(),
  );
  const locale = dateFnsLocale(lang);

  useEffect(() => {
    if (value != null) {
      setTime(format(value, "HH:mm"));
      setDisplayMonth(value);
    }
  }, [value]);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const monthCount = numberOfMonths ?? 1;
  const useModalPopover = popoverModal || isMobile;

  function applyDate(day: Date | undefined, timeStr = time) {
    if (!day) {
      onChange(undefined);
      return;
    }
    const next = new Date(day);
    if (showTime) {
      const { h, m } = parseTimeValue(timeStr);
      next.setHours(h, m, 0, 0);
    } else {
      next.setHours(0, 0, 0, 0);
    }
    onChange(next);
  }

  const display =
    value != null
      ? showTime
        ? `${format(value, "EEE, MMM d", { locale })} · ${format(value, "HH:mm")}`
        : format(value, "EEE, MMM d, yyyy", { locale })
      : null;

  const triggerText = display ?? valuePlaceholder;
  const triggerMuted = value == null;
  const isPremium = variant === "premium";

  const premiumDaySize = "size-10 sm:size-11";

  const timeSelectClass = cn(
    "w-full appearance-none font-medium text-zinc-900 outline-none transition-colors",
    isPremium
      ? "h-12 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-0 pr-10 text-base shadow-sm focus-visible:border-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-950/10"
      : "h-10 rounded-lg border border-zinc-200 bg-white px-3 pr-8 text-sm font-semibold shadow-sm focus-visible:border-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-950/10",
  );

  const compactCalendarClassNames = useMemo(
    () => ({
      caption_label: "text-[15px] font-semibold tracking-tight text-zinc-900",
      month_grid: "w-full border-collapse",
      weekdays: "grid w-full grid-cols-7",
      weekday:
        "flex size-9 items-center justify-center justify-self-center text-[11px] font-semibold uppercase tracking-wider text-zinc-400",
      week: "mt-0.5 grid w-full grid-cols-7",
      day: "flex items-center justify-center p-0 text-center",
      day_button: cn(
        "inline-flex size-9 items-center justify-center rounded-full p-0 text-sm font-medium text-zinc-800",
        "transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900",
        "outline-none focus-visible:ring-2 focus-visible:ring-zinc-950/10",
      ),
      selected:
        "[&>button]:bg-zinc-900 [&>button]:font-semibold [&>button]:text-white [&>button]:hover:bg-zinc-900 [&>button]:hover:text-white",
      today:
        "[&:not([data-selected=true])>button]:font-semibold [&:not([data-selected=true])>button]:text-zinc-900 [&:not([data-selected=true])>button]:ring-1 [&:not([data-selected=true])>button]:ring-zinc-300",
      outside: "[&>button]:text-zinc-300 [&>button]:opacity-70 [&>button]:hover:bg-transparent",
      disabled:
        "[&>button]:cursor-not-allowed [&>button]:text-zinc-300 [&>button]:opacity-40 [&>button]:hover:bg-transparent",
      focused:
        "[&:not([data-selected=true])>button]:bg-zinc-100 [&:not([data-selected=true])>button]:text-zinc-900",
    }),
    [],
  );

  const premiumCalendarClassNames = useMemo(
    () => ({
      month_caption: "flex h-10 w-full items-center justify-center px-9",
      caption_label: "text-base font-bold tracking-tight text-zinc-900",
      month_grid: "w-full border-collapse",
      weekdays: "grid w-full grid-cols-7",
      weekday: cn(
        "flex items-center justify-center justify-self-center text-xs font-semibold uppercase tracking-wide text-zinc-500",
        premiumDaySize,
      ),
      week: "mt-1 grid w-full grid-cols-7",
      day: "flex items-center justify-center p-0 text-center",
      day_button: cn(
        "inline-flex items-center justify-center rounded-full p-0 text-[0.95rem] font-medium text-zinc-800",
        premiumDaySize,
        "transition-all duration-150 hover:bg-zinc-100 hover:text-zinc-900",
        "outline-none focus-visible:ring-2 focus-visible:ring-zinc-950/10 focus-visible:ring-offset-2",
      ),
      selected:
        "[&>button]:scale-105 [&>button]:bg-[var(--accent)] [&>button]:font-semibold [&>button]:text-white [&>button]:shadow-md [&>button]:shadow-[var(--accent)]/25 [&>button]:hover:bg-[var(--accent)] [&>button]:hover:text-white",
      today:
        "[&>button]:font-semibold [&>button]:text-[var(--accent)] [&:not([data-selected=true])>button]:ring-2 [&:not([data-selected=true])>button]:ring-[var(--accent)]/25",
      outside:
        "[&>button]:pointer-events-none [&>button]:invisible [&>button]:hover:bg-transparent",
      disabled:
        "[&>button]:cursor-not-allowed [&>button]:text-zinc-300 [&>button]:opacity-35 [&>button]:hover:bg-transparent",
      focused:
        "[&:not([data-selected=true])>button]:bg-zinc-100 [&:not([data-selected=true])>button]:text-zinc-900",
    }),
    [premiumDaySize],
  );

  const premiumTriggerPrimary =
    value != null
      ? format(value, "EEE, MMM d, yyyy", { locale })
      : valuePlaceholder;
  const premiumTriggerSecondary =
    showTime && value != null
      ? `${format(value, "HH:mm", { locale })} · ${timeLabel}`
      : null;

  const premiumTriggerButton = (
    <>
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200/80 bg-gradient-to-b from-zinc-50 to-white text-zinc-600 shadow-sm"
        aria-hidden
      >
        <CalendarIcon className="size-5" />
      </span>
      {layout === "compact" ? (
        <span className="min-w-0 flex-1 py-0.5">
          <span
            className={cn(
              "block truncate text-[15px] leading-tight",
              triggerMuted ? "font-medium text-zinc-500" : "font-semibold text-zinc-900",
            )}
          >
            {premiumTriggerPrimary}
          </span>
          {premiumTriggerSecondary ? (
            <span className="mt-1 block truncate text-sm font-medium text-zinc-500">
              {premiumTriggerSecondary}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium leading-none text-zinc-400">
            {label}
          </span>
          <span
            className={cn(
              "mt-1.5 block truncate text-sm font-semibold",
              triggerMuted ? "text-zinc-500" : "text-zinc-900",
            )}
          >
            {premiumTriggerPrimary}
          </span>
        </span>
      )}
      {onClear && value != null ? (
        <span
          role="button"
          tabIndex={-1}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClear();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onClear();
            }
          }}
          className="shrink-0 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label={clearAriaLabel}
        >
          <X className="h-3.5 w-3.5" />
        </span>
      ) : null}
      <ChevronDown
        className={cn(
          "pointer-events-none size-5 shrink-0 text-zinc-400 transition-transform duration-200",
          open && "rotate-180",
        )}
        aria-hidden
      />
    </>
  );

  return (
    <Popover open={open} onOpenChange={setOpen} modal={useModalPopover}>
      {isPremium ? (
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex w-full min-w-0 items-center gap-2.5 text-left outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0",
              className,
              open && openActiveClassName,
            )}
            aria-expanded={open}
            aria-haspopup="dialog"
          >
            {premiumTriggerButton}
          </button>
        </PopoverTrigger>
      ) : (
        <div
          className={cn(
            "flex min-w-0 items-center gap-0.5 px-2 py-2.5 lg:px-3 lg:py-3",
            open &&
              (openActiveClassName ?? "rounded-xl ring-1 ring-zinc-900 ring-inset"),
            className,
          )}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
            >
              <CalendarIcon className="h-5 w-5 shrink-0 text-[var(--gold-600)]" />
              {layout === "compact" ? (
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm",
                    open
                      ? "font-semibold text-zinc-950"
                      : triggerMuted
                        ? "font-medium text-zinc-500"
                        : "font-semibold text-zinc-900",
                  )}
                >
                  {triggerText}
                </span>
              ) : (
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium leading-none text-zinc-400">
                    {label}
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 block truncate text-sm font-semibold",
                      triggerMuted ? "text-zinc-500" : "text-zinc-900",
                    )}
                  >
                    {triggerText}
                  </span>
                </span>
              )}
            </button>
          </PopoverTrigger>
          {onClear && value != null ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClear();
              }}
              className="shrink-0 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              aria-label={clearAriaLabel}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      )}
      <PopoverContent
        className={cn(
          "overflow-hidden p-0",
          isPremium
            ? "w-[min(calc(100vw-1.25rem),max(21.5rem,calc(var(--radix-popover-trigger-width)+2.75rem)))] rounded-xl border-zinc-200/90 bg-white shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-950/[0.05]"
            : "w-[min(calc(100vw-1.5rem),21rem)] rounded-2xl border-zinc-200/90 bg-white shadow-2xl shadow-zinc-900/12 ring-1 ring-zinc-950/[0.06]",
          popoverLayerClassName ?? "z-[80]",
        )}
        align={isPremium || isMobile ? "center" : "start"}
        side={isPremium || isMobile ? "bottom" : undefined}
        sideOffset={isPremium ? 8 : 8}
        collisionPadding={isPremium ? 8 : 12}
        avoidCollisions={!isPremium}
      >
        {isPremium ? (
          <div className="border-b border-zinc-100 bg-gradient-to-b from-zinc-50/90 to-white px-5 py-4">
            <p className="text-base font-bold tracking-tight text-zinc-900">{label}</p>
            <p className="mt-1.5 text-sm leading-snug text-zinc-600">
              {value != null
                ? format(value, "EEEE, MMMM d, yyyy", { locale })
                : "Choose an available date from the calendar"}
            </p>
          </div>
        ) : null}
        <div
          className={cn(
            "max-w-full overflow-x-auto overscroll-x-contain",
            isPremium && "px-4 pb-1 pt-3",
          )}
        >
          <div
            className={cn(
              isPremium &&
              "rounded-xl bg-zinc-50/60 p-3 ring-1 ring-zinc-100/80",
              datesLoading && "relative",
            )}
          >
            {datesLoading ? (
              <p
                className="mb-2 flex items-center justify-center gap-2 px-1 text-center text-xs font-medium text-zinc-500"
                role="status"
                aria-live="polite"
              >
                <span
                  className="inline-block size-3.5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600"
                  aria-hidden
                />
                {datesLoadingLabel}
              </p>
            ) : null}
            <Calendar
              mode="single"
              numberOfMonths={monthCount}
              month={displayMonth}
              onMonthChange={setDisplayMonth}
              showOutsideDays={isPremium}
              selected={value}
              onSelect={(d) => {
                applyDate(d);
                if (!showTime) setOpen(false);
                requestAnimationFrame(() => {
                  (document.activeElement as HTMLElement | null)?.blur?.();
                });
              }}
              disabled={(d) => {
                const startOfToday = new Date();
                startOfToday.setHours(0, 0, 0, 0);
                if (d < startOfToday) return true;
                return isDayDisabled?.(d) ?? false;
              }}
              locale={locale}
              className={cn(
                "mx-auto w-full max-w-full text-zinc-900",
                isPremium ? "!p-0" : "px-3 pb-2 pt-3",
              )}
              classNames={isPremium ? premiumCalendarClassNames : compactCalendarClassNames}
            />
          </div>
        </div>
        {isPremium ? (
          <div className="border-t border-zinc-100 bg-zinc-50/90 px-5 py-4">
            {value != null ? (
              <div
                className={cn(
                  "flex flex-col gap-3 sm:flex-row sm:items-stretch",
                  !showTime && "sm:justify-end",
                )}
              >
                {showTime ? (
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      {timeLabel}
                    </p>
                    <div className="relative flex items-center">
                      <Clock3
                        className="pointer-events-none absolute left-3.5 size-[1.125rem] text-zinc-400"
                        aria-hidden
                      />
                      <select
                        value={time}
                        onChange={(e) => {
                          setTime(e.target.value);
                          applyDate(new Date(value), e.target.value);
                        }}
                        className={cn(timeSelectClass, "pl-10")}
                        aria-label={timeLabel}
                      >
                        {TIME_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-zinc-500"
                        aria-hidden
                      />
                    </div>
                  </div>
                ) : null}
                <Button
                  type="button"
                  className={cn(
                    "h-12 rounded-lg px-6 text-base font-semibold",
                    showTime ? "shrink-0 sm:self-end" : "w-full sm:w-auto",
                  )}
                  onClick={() => setOpen(false)}
                >
                  {confirmLabel ?? "Done"}
                </Button>
              </div>
            ) : (
              <p className="text-center text-sm text-zinc-500">
                {showTime
                  ? `Select a date to set ${timeLabel.toLowerCase()}`
                  : "Select a date to continue"}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/80 px-4 py-3.5">
            <div className="flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {label}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-zinc-900">
                  {value != null
                    ? format(value, "EEE, MMM d, yyyy", { locale })
                    : valuePlaceholder}
                </p>
              </div>
              {showTime ? (
                <div className="w-[7.5rem] shrink-0">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    {timeLabel}
                  </p>
                  <div className="relative">
                    <select
                      value={time}
                      onChange={(e) => {
                        setTime(e.target.value);
                        if (value) applyDate(new Date(value), e.target.value);
                      }}
                      className={timeSelectClass}
                      aria-label={timeLabel}
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                  </div>
                </div>
              ) : null}
            </div>
            <Button
              type="button"
              className="h-10 w-full rounded-lg text-sm font-semibold"
              onClick={() => setOpen(false)}
              disabled={value == null}
            >
              {confirmLabel ?? "Done"}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
