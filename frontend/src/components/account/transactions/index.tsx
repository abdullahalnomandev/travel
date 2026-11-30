"use client";

import { useState } from "react";
import { IconLoader2 } from "@tabler/icons-react";
import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useGetUserTransactionsQuery } from "@/redux/fetures/orders/orderApi";
import TransactionsTabs from "./TransactionsTabs";
import TransactionsTable from "./TransactionsTable";
import type { TransactionTab, UserTransactionRow } from "./types";

export default function TransactionsPage({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.account.transactions;
  const { token, isReady } = useAuthToken();
  const [tab, setTab] = useState<TransactionTab>("all");

  const { data, isLoading, isError, isFetching, refetch } = useGetUserTransactionsQuery(
    { status: tab === "all" ? undefined : tab, per_page: 50 },
    { skip: !token },
  );

  const rows = (data?.data ?? []) as UserTransactionRow[];
  const meta = data?.meta;

  if (!isReady) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
        <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-12 text-center">
        <p className="text-sm text-zinc-600">{t.signInRequired}</p>
        <Link
          href={localeHref(lang, authPaths.login)}
          className="cursor-pointer text-sm font-semibold text-zinc-900 underline underline-offset-2"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
      </div>

      <TransactionsTabs dict={dict} active={tab} onChange={setTab} />

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
          <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
          <span className="text-sm">{t.loading}</span>
        </div>
      ) : isError ? (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-10 text-center">
          <p className="text-sm text-red-800">{t.loadError}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer text-sm font-semibold text-red-900 underline underline-offset-2"
          >
            {t.retry}
          </button>
        </div>
      ) : (
        <>
          <TransactionsTable rows={rows} dict={dict} lang={lang} />
          {meta && meta.total > 0 ? (
            <p className="text-sm text-zinc-500">
              {t.showing
                .replace("{from}", String(meta.from ?? 1))
                .replace("{to}", String(meta.to ?? rows.length))
                .replace("{total}", String(meta.total))}
              {isFetching ? (
                <IconLoader2 className="ml-2 inline h-4 w-4 animate-spin text-zinc-400" aria-hidden />
              ) : null}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
