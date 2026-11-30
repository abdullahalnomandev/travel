"use client";

import Link from "next/link";
import { CreditCard, ExternalLink, Wallet } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { accountBookingDetailPath } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/utils/tourPublic";
import type { TransactionDisplayStatus, UserTransactionRow } from "./types";

const STATUS_STYLES: Record<TransactionDisplayStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700",
  refunded: "bg-sky-50 text-sky-700",
  refund_pending: "bg-amber-50 text-amber-800",
  refund_rejected: "bg-orange-50 text-orange-800",
  failed: "bg-red-50 text-red-600",
};

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function MethodCell({ row }: { row: UserTransactionRow }) {
  const label = row.method_label?.trim();
  const fallback = row.payment_method || "stripe";
  const text = label || fallback;
  const isCard = Boolean(row.card_brand || row.card_last4);

  return (
    <span className="inline-flex items-center gap-2 text-sm text-zinc-600">
      {isCard ? (
        <CreditCard className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
      ) : (
        <Wallet className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
      )}
      <span className="lowercase">{text}</span>
    </span>
  );
}

export default function TransactionsTable({
  rows,
  dict,
  lang,
}: {
  rows: UserTransactionRow[];
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.account.transactions;
  const col = t.columns;

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        {t.empty}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="overflow-x-auto">
        <table className="min-w-[880px] w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-100 bg-zinc-50/80">
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.tour}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.type}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.orderId}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.method}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.amount}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.status}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.date}
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {col.receipt}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.map((row) => {
              const statusKey = row.display_status as TransactionDisplayStatus;
              const orderHref = row.order_number
                ? localeHref(lang, accountBookingDetailPath(row.order_number))
                : null;

              return (
                <tr key={row.id} className="transition-colors hover:bg-zinc-50/80">
                  <td className="max-w-[200px] px-4 py-4 font-semibold text-zinc-900">
                    <span className="line-clamp-2">{row.tour_title || "—"}</span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold capitalize",
                        row.type === "payment"
                          ? "bg-violet-50 text-violet-700"
                          : "bg-sky-50 text-sky-700",
                      )}
                    >
                      {row.type === "payment" ? t.typePayment : t.typeRefund}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    {orderHref ? (
                      <Link
                        href={orderHref}
                        className="inline-flex cursor-pointer rounded-md bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        {row.order_number}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <MethodCell row={row} />
                  </td>
                  <td className="px-4 py-4 font-bold text-zinc-900">
                    {formatMoney(row.amount, row.currency ?? "USD")}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-md px-2.5 py-1 text-xs font-semibold",
                        STATUS_STYLES[statusKey] ?? "bg-zinc-100 text-zinc-600",
                      )}
                    >
                      {t.status[statusKey] ?? row.display_status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-zinc-600">{formatDate(row.date)}</td>
                  <td className="px-4 py-4">
                    {row.receipt_url ? (
                      <a
                        href={row.receipt_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-200 bg-amber-50/50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-50"
                      >
                        {t.viewReceipt}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    ) : (
                      <span className="text-zinc-300">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
