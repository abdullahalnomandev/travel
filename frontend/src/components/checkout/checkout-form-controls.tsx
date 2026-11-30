"use client";

import { format } from "date-fns";
import { CalendarIcon, Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { parseDateOnly } from "@/lib/tour/guest-travel-validation";
import { cn } from "@/lib/utils";

export const checkoutFieldBase =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:ring-2";
export const checkoutFieldOk =
  "border-zinc-200 focus:border-[var(--accent)] focus:ring-[var(--accent)]/20";
export const checkoutFieldBad =
  "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200";

export type CheckoutSelectOption = { label: string; value: string };

function dateValueFromDate(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function CheckoutSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  invalid = false,
  className,
  searchable,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: CheckoutSelectOption[];
  placeholder?: string;
  invalid?: boolean;
  className?: string;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const isSearchable = searchable ?? options.length > 24;

  const selected = options.find((opt) => opt.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q),
    );
  }, [options, query]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className={cn(
            checkoutFieldBase,
            invalid ? checkoutFieldBad : checkoutFieldOk,
            "flex h-10 items-center justify-between gap-2 text-left font-normal",
            !selected && "text-zinc-500",
            className,
          )}
        >
          <span className="min-w-0 truncate font-medium text-zinc-900">
            {selected?.label ?? (
              <span className="font-normal text-zinc-400">{placeholder}</span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-zinc-500 transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="z-[90] w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
        align="start"
        sideOffset={6}
      >
        {isSearchable ? (
          <div className="border-b border-zinc-100 p-2">
            <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50/80 px-2.5 py-1.5">
              <Search className="size-4 shrink-0 text-zinc-400" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                className="min-w-0 flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
                autoFocus
              />
            </div>
          </div>
        ) : null}
        <ul className="max-h-60 overflow-y-auto p-1" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-zinc-400">
              No results
            </li>
          ) : (
            filtered.map((opt) => {
              const active = opt.value === value;
              return (
                <li key={opt.value} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors",
                      active
                        ? "bg-zinc-100 font-semibold text-zinc-900"
                        : "text-zinc-800 hover:bg-zinc-50",
                    )}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <Check
                      className={cn(
                        "size-4 shrink-0 text-zinc-700",
                        active ? "opacity-100" : "opacity-0",
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 truncate">{opt.label}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function CheckoutDatePicker({
  id,
  value,
  onChange,
  placeholder = "MM/DD/YYYY",
  invalid = false,
  className,
  disabled,
  defaultMonth,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  className?: string;
  disabled?: (date: Date) => boolean;
  defaultMonth?: Date;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseDateOnly(value) : undefined;
  const display = selected ? format(selected, "MM/dd/yyyy") : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalid}
          className={cn(
            checkoutFieldBase,
            invalid ? checkoutFieldBad : checkoutFieldOk,
            "flex h-10 items-center justify-between gap-2 text-left",
            !selected && "text-zinc-400",
            className,
          )}
        >
          <span className={cn("font-medium", selected ? "text-zinc-900" : "font-normal")}>
            {display}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-zinc-500" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent className="z-[90] w-auto p-0" align="start" sideOffset={6}>
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(day) => {
            if (!day) return;
            onChange(dateValueFromDate(day));
            setOpen(false);
          }}
          disabled={disabled}
          defaultMonth={selected ?? defaultMonth ?? new Date()}
        />
      </PopoverContent>
    </Popover>
  );
}