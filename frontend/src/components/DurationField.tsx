"use client";

import { ChevronDown, Timer } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function DurationField({
  dict,
  value,
  onChange,
  options,
  className = "",
  menuClassName,
}: {
  dict: Dictionary;
  value: string;
  onChange: (value: string) => void;
  /** When set (e.g. hourly transfers from API facets), overrides hero duration list. */
  options?: { value: string; label: string }[];
  className?: string;
  menuClassName?: string;
}) {
  const b = dict.hero.booking;
  const list = options?.length ? options : b.durationOptions;
  const selected =
    list.find((o) => o.value === value)
    ?? list.find((o) => o.label === value)
    ?? list[0]!;

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5 px-2 py-2.5 lg:flex-1 lg:px-3 lg:py-3",
        className,
      )}
    >
      <Timer className="h-5 w-5 shrink-0 text-[var(--gold-600)]" strokeWidth={1.75} />
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className="min-w-0 flex-1 text-left outline-none"
          aria-label={b.duration}
        >
          <span className="block text-[11px] font-medium leading-none text-zinc-400">
            {b.duration}
          </span>
          <span className="mt-1.5 flex w-full items-center gap-1">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-900">
              {selected.label}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          variant="light"
          className={cn(
            "min-w-[var(--radix-dropdown-menu-trigger-width)]",
            menuClassName,
          )}
        >
          {list.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <DropdownMenuItem
                key={opt.value}
                variant="light"
                className={cn(
                  isSelected && "bg-zinc-100 font-semibold text-zinc-900",
                )}
                onSelect={() => onChange(opt.value)}
              >
                {opt.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
