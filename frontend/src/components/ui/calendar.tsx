"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

const dayButtonClass = cn(
  "inline-flex size-9 items-center justify-center rounded-md p-0 text-sm font-normal text-zinc-900",
  "transition-colors hover:bg-zinc-100 hover:text-zinc-900",
  "outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950/10 focus-visible:ring-offset-0",
);

function CalendarChevron({
  className,
  orientation,
  ...props
}: {
  className?: string;
  orientation?: "left" | "right" | "up" | "down";
  size?: number;
  style?: React.CSSProperties;
}) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return <Icon className={cn("size-4", className)} {...props} />;
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      navLayout="around"
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "relative flex w-full flex-col gap-4",
        month_caption:
          "flex h-9 w-full items-center justify-center px-9",
        caption_label: "text-sm font-medium text-zinc-900",
        nav: "flex items-center",
        button_previous: cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "absolute left-0 top-0 z-10 size-7 bg-transparent p-0 opacity-70 hover:bg-zinc-50 hover:opacity-100",
        ),
        button_next: cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "absolute right-0 top-0 z-10 size-7 bg-transparent p-0 opacity-70 hover:bg-zinc-50 hover:opacity-100",
        ),
        month_grid: "w-full border-collapse",
        weekdays: "grid grid-cols-7",
        weekday:
          "flex size-9 items-center justify-center text-[0.8rem] font-normal text-zinc-500",
        week: "mt-2 grid grid-cols-7",
        day: "flex items-center justify-center p-0 text-center",
        day_button: dayButtonClass,
        selected:
          "[&>button]:bg-zinc-900 [&>button]:font-medium [&>button]:text-white [&>button]:hover:bg-zinc-900 [&>button]:hover:text-white",
        focused:
          "[&:not([data-selected=true])>button]:bg-zinc-100 [&:not([data-selected=true])>button]:text-zinc-900",
        today: "[&>button]:font-semibold [&>button]:text-zinc-900",
        outside: "[&>button]:text-zinc-400 [&>button]:opacity-50",
        disabled: "[&>button]:text-zinc-400 [&>button]:opacity-40",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: CalendarChevron,
        ...components,
      }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };