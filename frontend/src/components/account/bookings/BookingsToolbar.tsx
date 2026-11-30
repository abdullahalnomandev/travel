"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  List,
  SlidersHorizontal,
} from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BOOKING_PAGE_SIZES,
  type BookingPageSize,
  type BookingSort,
} from "./types";

const triggerClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-800 shadow-sm hover:bg-zinc-50/80 sm:px-4";

function MenuCheck({ visible }: { visible: boolean }) {
  return (
    <Check
      className={cn("ml-auto h-4 w-4 shrink-0 text-zinc-700", !visible && "opacity-0")}
      strokeWidth={2.5}
      aria-hidden
    />
  );
}

export default function BookingsToolbar({
  dict,
  count,
  pageSize,
  onPageSizeChange,
  sortBy,
  onSortByChange,
}: {
  dict: Dictionary;
  count: number;
  pageSize: BookingPageSize;
  onPageSizeChange: (size: BookingPageSize) => void;
  sortBy: BookingSort;
  onSortByChange: (sort: BookingSort) => void;
}) {
  const t = dict.account.bookings;
  const pageSizeLabels = t.pageSizes;
  const sortLabels = t.sortOptions;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">{t.title}</h1>
        <span
          key={count}
          className="inline-flex min-w-[1.75rem] animate-bookings-tab-panel items-center justify-center rounded-md bg-zinc-900 px-2 py-0.5 text-sm font-bold text-white"
        >
          {count}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(triggerClass, "group min-w-[10.5rem] justify-between")}>
            <span className="flex min-w-0 items-center gap-2">
              <List className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2} />
              <span className="truncate">
                <span className="font-normal text-zinc-600">{t.showLabel}</span>{" "}
                <span className="font-semibold text-zinc-900">
                  {pageSizeLabels[String(pageSize) as keyof typeof pageSizeLabels]}
                </span>
              </span>
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" variant="light" className="min-w-[11.5rem] p-1.5">
            {BOOKING_PAGE_SIZES.map((size) => {
              const selected = pageSize === size;
              const sizeKey = String(size) as keyof typeof pageSizeLabels;
              const label = pageSizeLabels[sizeKey];
              return (
                <DropdownMenuItem
                  key={size}
                  variant="light"
                  onSelect={() => onPageSizeChange(size)}
                  className={cn(
                    "justify-between gap-3 font-medium",
                    selected && "bg-sky-50/90 text-zinc-900 data-[highlighted]:bg-sky-50/90",
                  )}
                >
                  <span>{label}</span>
                  <MenuCheck visible={selected} />
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger className={cn(triggerClass, "group min-w-[11rem] justify-between sm:min-w-[12rem]")}>
            <span className="flex min-w-0 items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2} />
              <span className="truncate">
                <span className="font-normal text-zinc-600">{t.sortLabel}</span>{" "}
                <span className="font-semibold text-zinc-900">{sortLabels[sortBy]}</span>
              </span>
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" variant="light" className="min-w-[13rem] p-1.5">
            {(
              [
                { key: "upcomingFirst" as const, icon: ChevronDown },
                { key: "oldestFirst" as const, icon: ChevronUp },
              ] as const
            ).map(({ key, icon: Icon }) => {
              const selected = sortBy === key;
              return (
                <DropdownMenuItem
                  key={key}
                  variant="light"
                  onSelect={() => onSortByChange(key)}
                  className={cn(
                    "gap-2.5 font-medium",
                    selected && "bg-sky-50/90 text-zinc-900 data-[highlighted]:bg-sky-50/90",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2} />
                  <span className="flex-1">{sortLabels[key]}</span>
                  <MenuCheck visible={selected} />
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
