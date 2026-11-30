"use client";

import type { LucideIcon } from "lucide-react";

export default function BookingsSearchField({
  icon: Icon,
  value,
  onChange,
  placeholder,
  searchLabel,
  type = "search",
}: {
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  searchLabel: string;
  type?: "search" | "text";
}) {
  return (
    <div className="flex overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div className="flex min-w-0 flex-1 items-center gap-2 px-3 sm:px-4">
        <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 border-0 bg-transparent py-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
        />
      </div>
      <button
        type="button"
        className="shrink-0 border-l border-zinc-200 px-5 py-3 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50"
      >
        {searchLabel}
      </button>
    </div>
  );
}
