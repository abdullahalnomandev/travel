'use client';

import { useMemo, useState } from 'react';
import {
  IconWallet,
  IconCash,
  IconArrowDownRight,
  IconLoader2,
} from '@tabler/icons-react';
import { PAGE_SIZE } from '@/utils/pagination';
import AdminPagination from '@/components/admin-dashboard/admin-pagination';
import {
  useGetAdminWalletQuery,
  useGetAdminWalletTransactionsQuery,
} from '@/redux/fetures/admin/walletApi';
import WalletTransactionFilters, {
  txCategoryFilterToParam,
  txTypeFilterToParam,
} from '@/components/wallet/WalletTransactionFilters';

const TX_STATUS_STYLES = {
  credit: 'bg-emerald-50 text-emerald-600',
  debit: 'bg-red-50 text-red-500',
};

function formatCurrency(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(value || 0));
}

function txReference(tx) {
  const meta = tx.metadata || {};
  if (meta.order_number) return `Order #${meta.order_number}`;
  if (meta.withdrawal_number) return `Withdrawal #${meta.withdrawal_number}`;
  return null;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatCard({ label, value, icon: Icon, tint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)]">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tint}`}>
        <Icon size={22} stroke={2} />
      </div>
      <p className="mt-4 text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-sm text-gray-500">{label}</p>
    </div>
  );
}

export default function Page() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All types');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const txQueryParams = useMemo(() => ({
    page,
    per_page: pageSize,
    search: search.trim() || undefined,
    type: txTypeFilterToParam(typeFilter),
    category: txCategoryFilterToParam(categoryFilter),
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  }), [page, pageSize, search, typeFilter, categoryFilter, dateFrom, dateTo]);

  const walletQueryOptions = { pollingInterval: 20_000, refetchOnFocus: true, refetchOnReconnect: true };

  const { data: wallet, isLoading: walletLoading } = useGetAdminWalletQuery(undefined, walletQueryOptions);
  const { data: txData, isLoading: txLoading, isError } = useGetAdminWalletTransactionsQuery(
    txQueryParams,
    walletQueryOptions,
  );

  const resetTxPage = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearTxFilters = () => {
    setSearch('');
    setTypeFilter('All types');
    setCategoryFilter('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const transactions = txData?.data ?? [];
  const meta = txData?.meta ?? {};

  if (walletLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
        Loading wallet...
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Amount" value={formatCurrency(wallet?.total_amount)} icon={IconWallet} tint="bg-primary/10 text-primary" />
        <StatCard label="Withdrawable Amount" value={formatCurrency(wallet?.balance)} icon={IconCash} tint="bg-emerald-50 text-emerald-600" />
        <StatCard label="Withdraw Amount" value={formatCurrency(wallet?.total_withdraw)} icon={IconArrowDownRight} tint="bg-blue-50 text-blue-600" />
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <h2 className="mb-4 text-base font-bold text-gray-900">Transactions</h2>

        <WalletTransactionFilters
          search={search}
          onSearchChange={resetTxPage(setSearch)}
          typeFilter={typeFilter}
          onTypeFilterChange={resetTxPage(setTypeFilter)}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={resetTxPage(setCategoryFilter)}
          dateFrom={dateFrom}
          onDateFromChange={resetTxPage(setDateFrom)}
          dateTo={dateTo}
          onDateToChange={resetTxPage(setDateTo)}
          onReset={clearTxFilters}
        />

        {txLoading ? (
          <div className="flex justify-center py-16 text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : isError ? (
          <div className="py-14 text-center text-sm text-red-500">Failed to load wallet transactions.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                    <th className="px-4 pb-3 font-medium">Description</th>
                    <th className="px-4 pb-3 font-medium">Type</th>
                    <th className="px-4 pb-3 font-medium">Amount</th>
                    <th className="px-4 pb-3 font-medium">Total</th>
                    <th className="px-4 pb-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3.5" title={tx.description || ''}>
                        <p className="font-medium text-gray-900">{tx.category_label || tx.description}</p>
                        {txReference(tx) && (
                          <p className="mt-0.5 text-xs text-gray-400">{txReference(tx)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${TX_STATUS_STYLES[tx.type]}`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className={`px-4 py-3.5 font-semibold ${tx.type === 'credit' ? 'text-emerald-600' : 'text-red-500'}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-gray-600">{formatCurrency(tx.balance_after)}</td>
                      <td className="px-4 py-3.5 text-gray-500">{formatDate(tx.date)}</td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr><td colSpan={5} className="py-12 text-center text-gray-400">No transactions match your search or filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <AdminPagination
              currentPage={meta.current_page ?? page}
              totalPages={meta.last_page ?? 1}
              onPageChange={setPage}
              totalItems={meta.total ?? 0}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              itemLabel="transactions"
            />
          </>
        )}
      </div>
    </div>
  );
}
