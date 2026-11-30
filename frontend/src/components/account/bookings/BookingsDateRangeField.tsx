"use client";

import { format } from "date-fns";
import { Calendar, X } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { dateFnsLocale } from "@/lib/date-fns-locale";
import { cn } from "@/lib/utils";
import { Calendar as CalendarPanel } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const rangeDayClassNames = {
  months: "flex flex-col gap-6 sm:flex-row sm:gap-8",
  month: "space-y-3",
  month_caption: "relative flex items-center justify-center pb-1",
  caption_label: "text-sm font-semibold capitalize text-zinc-900",
  nav: "flex w-full items-center",
  button_previous:
    "absolute left-0 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50",
  button_next:
    "absolute right-0 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50",
  weekday: "w-9 text-[11px] font-semibold uppercase tracking-wide text-zinc-400",
  day: "p-0 text-center",
  day_button: "size-9 text-sm font-medium text-zinc-800",
  selected:
    "[&>button]:bg-transparent [&>button]:text-zinc-800 [&>button]:hover:bg-zinc-100/80",
  outside: "[&>button]:text-zinc-300 [&>button]:opacity-100",
  range_start: "rdp-day_range_start",
  range_middle: "rdp-day_range_middle",
  range_end: "rdp-day_range_end",
} as const;

function formatRangeLabel(range: DateRange | undefined, locale: Locale): string {
  if (!range?.from) return "";
  const loc = dateFnsLocale(locale);
  const fromStr = format(range.from, "d MMMM yyyy", { locale: loc });
  if (!range.to) return fromStr;
  const toStr = format(range.to, "d MMMM yyyy", { locale: loc });
  return `${fromStr} – ${toStr}`;
}

export default function BookingsDateRangeField({
  dict,
  lang,
  range,
  onRangeChange,
  onSearch,
}: {
  dict: Dictionary;
  lang: Locale;
  range: DateRange | undefined;
  onRangeChange: (range: DateRange | undefined) => void;
  onSearch: () => void;
}) {
  const t = dict.account.bookings;
  const [open, setOpen] = useState(false);
  const label = formatRangeLabel(range, lang);
  const locale = dateFnsLocale(lang);
  const defaultMonth = range?.from ?? new Date();

  function clearRange(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onRangeChange(undefined);
  }

  return (
    <div className="flex overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm transition-shadow focus-within:border-zinc-300 focus-within:shadow-md">
      <Popover open={open} onOpenChange={setOpen} modal={false}>
        <div className="flex min-w-0 flex-1 items-center">
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-3 py-3 text-left outline-none sm:px-4"
            >
              <Calendar className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  label ? "font-medium text-slate-800" : "font-normal text-slate-400",
                )}
              >
                {label || t.datePlaceholder}
              </span>
            </button>
          </PopoverTrigger>
          {range?.from ? (
            <button
              type="button"
              onClick={clearRange}
              className="mr-1 shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-zinc-100 hover:text-slate-600"
              aria-label={t.clearDateRange ?? "Clear dates"}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="bookings-date-range w-auto max-w-[calc(100vw-1.25rem)] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-0 shadow-2xl shadow-zinc-900/10"
        >
          <div className="border-b border-zinc-100 px-4 py-3 sm:px-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {t.datePlaceholder}
            </p>
            {label ? (
              <p className="mt-1 text-sm font-semibold text-zinc-900">{label}</p>
            ) : (
              <p className="mt-1 text-sm text-zinc-400">{t.dateRangeHint ?? "Select start and end dates"}</p>
            )}
          </div>
          <CalendarPanel
            mode="range"
            numberOfMonths={2}
            defaultMonth={defaultMonth}
            selected={range}
            onSelect={onRangeChange}
            locale={locale}
            showOutsideDays
            className="bookings-date-range-calendar px-3 pb-4 pt-2 sm:px-4"
            classNames={rangeDayClassNames}
          />
        </PopoverContent>
      </Popover>
      <button
        type="button"
        onClick={onSearch}
        disabled={!range?.from}
        className="shrink-0 cursor-pointer border-l border-zinc-200 px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-white"
      >
        {t.searchButton}
      </button>
    </div>
  );
}

export { formatRangeLabel };
