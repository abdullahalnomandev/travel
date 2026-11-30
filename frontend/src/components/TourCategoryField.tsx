"use client";

import { ChevronDown, Tag } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type TourCategoryOption = { value: string; label: string };

export default function TourCategoryField({
  dict,
  options,
  value,
  onChange,
  className = "",
}: {
  dict: Dictionary;
  options: TourCategoryOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const b = dict.hero.booking;
  const selected =
    options.find((o) => o.value === value) ?? options[0] ?? { value: "", label: "—" };

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5 px-2 py-2.5 lg:flex-1 lg:px-3 lg:py-3",
        className,
      )}
    >
      <Tag className="h-5 w-5 shrink-0 text-[var(--gold-600)]" />
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          className="min-w-0 flex-1 text-left outline-none"
          aria-label={b.tourCategory}
        >
          <span className="block text-[11px] font-medium leading-none text-zinc-400">
            {b.tourCategory}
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
          className="min-w-[var(--radix-dropdown-menu-trigger-width)]"
        >
          {options.map((opt) => {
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
