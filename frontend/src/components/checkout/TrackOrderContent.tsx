"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Compass, Search } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { useLazyGetOrderQuery } from "@/redux/fetures/orders/orderApi";
import { cn } from "@/lib/utils";

const INK = "text-[#111a3a]";
const GOLD_GRADIENT =
  "bg-gradient-to-r from-[color-mix(in_srgb,var(--accent),#000_30%)] to-[var(--accent)]";

function formatMoney(cents: number, currency = "USD") {
  const symbol = currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  return `${symbol}${(cents / 100).toFixed(2)}`;
}

function statusLabel(status: string) {
  const s = status?.toLowerCase();
  if (s === "active" || s === "paid") return "Confirmed";
  if (s === "complete" || s === "completed") return "Completed";
  if (s === "canceled" || s === "cancelled") return "Cancelled";
  if (s === "draft" || s === "pending") return "Awaiting payment";
  return status;
}

export default function TrackOrderContent({
  lang,
  initialOrderId = "",
}: {
  lang: Locale;
  initialOrderId?: string;
}) {
  const [query, setQuery] = useState(initialOrderId);
  const [searchedId, setSearchedId] = useState<string | null>(
    initialOrderId ? initialOrderId : null,
  );
  const [fetchOrder, { data: order, isFetching, isError }] = useLazyGetOrderQuery();

  const runSearch = useCallback(
    async (raw: string) => {
      const id = raw.trim();
      if (!id) return;
      setSearchedId(id);
      await fetchOrder(id);
    },
    [fetchOrder],
  );

  useEffect(() => {
    if (initialOrderId.trim()) {
      runSearch(initialOrderId);
    }
  }, [initialOrderId, runSearch]);

  return (
    <div className="bg-white px-5 py-12 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-xl text-center">
        <h1 className={cn("text-3xl font-bold sm:text-4xl", INK)}>Track Your Order</h1>
        <p className="mt-3 text-sm text-zinc-600 sm:text-base">
          Enter your order ID to check the current status of your booking.
        </p>

        <form
          className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-stretch"
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-zinc-400"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. ORD-5U51TJJK"
              className="w-full rounded-lg border border-zinc-200 py-3 pl-10 pr-4 text-sm text-zinc-900 outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            disabled={isFetching || !query.trim()}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-bold text-white disabled:opacity-50",
              GOLD_GRADIENT,
            )}
          >
            <Compass className="size-4" aria-hidden />
            Track
          </button>
        </form>

        <p className="mt-2 text-xs text-zinc-500">
          Your order ID is in your confirmation email after checkout.
        </p>

        <div className="mt-10 min-h-[200px] rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          {isFetching ? (
            <p className="text-sm text-zinc-500">Looking up your order…</p>
          ) : order && searchedId ? (
            <div className="text-left">
              <p className="font-mono text-lg font-bold text-zinc-900">{order.order_number}</p>
              <p className="mt-1 text-sm font-semibold text-emerald-700">
                {statusLabel(order.status)}
              </p>
              <p className="mt-4 text-sm font-semibold text-zinc-900">{order.tour_title}</p>
              <p className="mt-1 text-sm text-zinc-600">
                {order.tour_date_label ?? order.tour_date}
                {order.tour_time ? ` · ${order.tour_time}` : ""}
              </p>
              <p className="mt-4 text-sm text-zinc-600">
                Total:{" "}
                <span className="font-bold text-zinc-900">
                  {formatMoney(order.total_amount, order.currency)}
                </span>
              </p>
            </div>
          ) : isError && searchedId ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <span className="flex size-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                <AlertCircle className="size-6" aria-hidden />
              </span>
              <p className={cn("text-lg font-bold", INK)}>No order found</p>
              <p className="max-w-sm text-sm text-zinc-600">
                We couldn&apos;t find an order matching &quot;{searchedId}&quot;. Please check the
                ID and try again.
              </p>
            </div>
          ) : (
            <p className="text-sm text-zinc-400">Enter an order ID above to see details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
