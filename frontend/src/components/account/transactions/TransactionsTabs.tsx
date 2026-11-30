"use client";

import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { TRANSACTION_TABS, type TransactionTab } from "./types";

export default function TransactionsTabs({
  dict,
  active,
  onChange,
}: {
  dict: Dictionary;
  active: TransactionTab;
  onChange: (tab: TransactionTab) => void;
}) {
  const labels = dict.account.transactions.tabs;

  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={dict.account.transactions.title}>
      {TRANSACTION_TABS.map((key) => {
        const isActive = active === key;
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(key)}
            className={cn(
              "cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              isActive
                ? "bg-zinc-900 text-white shadow-sm"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900",
            )}
          >
            {labels[key]}
          </button>
        );
      })}
    </div>
  );
}
