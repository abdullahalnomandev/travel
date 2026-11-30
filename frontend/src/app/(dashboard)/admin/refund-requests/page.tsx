'use client';

import { useState } from 'react';
import Link from 'next/link';
import { IconEye, IconFilter, IconLoader2, IconSearch } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import TablePagination from '@/components/common/table-pagination';
import { PAGE_SIZE } from '@/utils/pagination';
import { useDebouncedValue } from '@/hooks/useTourSearch';
import {
  useApproveAdminRefundRequestMutation,
  useGetAdminRefundRequestsQuery,
  useRejectAdminRefundRequestMutation,
} from '@/redux/fetures/admin/refundRequestsApi';
import { getCancelledByLabel } from '@/utils/bookingStatus';
import { getApiErrorMessage } from '@/utils/apiError';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';

const STATUS_FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

function formatMoney(amount: number | null | undefined, currency = 'USD') {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

function formatSubmitted(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function AdminRefundRequestsPage() {
  useAdminHeaderTitle('Refund Requests');

  const [status, setStatus] = useState('pending');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data, isLoading, isFetching } = useGetAdminRefundRequestsQuery({
    status,
    search: debouncedSearch || undefined,
    page: currentPage,
    per_page: pageSize,
  });

  const [approveRefund, { isLoading: isApproving }] = useApproveAdminRefundRequestMutation();
  const [rejectRefund, { isLoading: isRejecting }] = useRejectAdminRefundRequestMutation();
  const [rejectingOrder, setRejectingOrder] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  const handleApprove = async (orderNumber: string) => {
    try {
      await approveRefund(orderNumber).unwrap();
      toast.success('Refund approved and sent to the customer.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not approve this refund.'));
    }
  };

  const handleReject = async () => {
    if (!rejectingOrder) return;
    try {
      await rejectRefund({ orderNumber: rejectingOrder, admin_note: rejectNote.trim() || undefined }).unwrap();
      toast.success('Refund request rejected.');
      setRejectingOrder(null);
      setRejectNote('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not reject this refund.'));
    }
  };

  const rows = data?.data ?? [];
  const stats = data?.stats ?? { pending: 0, approved: 0, rejected: 0 };
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Refund Requests</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-500">
          When a customer cancels a paid booking, approve to issue the Stripe refund or reject if the
          booking is not eligible.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { key: 'pending', label: 'Pending', value: stats.pending, color: 'text-amber-600' },
          { key: 'approved', label: 'Approved', value: stats.approved, color: 'text-emerald-600' },
          { key: 'rejected', label: 'Rejected', value: stats.rejected, color: 'text-red-500' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setStatus(card.key);
              setCurrentPage(1);
            }}
            className="cursor-pointer rounded-xl border border-gray-100 bg-white px-5 py-4 text-left shadow-sm transition hover:border-gray-200"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{card.label}</p>
            <p className={`mt-1 text-3xl font-bold ${card.color}`}>{card.value}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by order or tour"
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary/40"
          />
        </div>
        <div className="relative">
          <IconFilter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="cursor-pointer appearance-none rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm font-medium text-gray-700 outline-none focus:border-primary/40"
          >
            {STATUS_FILTERS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex justify-center py-20 text-gray-400">
            <IconLoader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-500">No refund requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[1000px] w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Initiated by</th>
                  <th className="px-4 py-3">Tour date</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Refund amount</th>
                  <th className="px-4 py-3">Request status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row: Record<string, unknown>) => {
                  const orderNumber = String(row.order_number ?? '');
                  const isPending = row.status === 'pending';
                  const initiated = getCancelledByLabel(String(row.initiated_by ?? 'customer')) || 'Customer';

                  return (
                    <tr key={String(row.id)} className="hover:bg-gray-50/60">
                      <td className="max-w-[220px] px-4 py-4">
                        <p className="truncate font-semibold text-gray-900" title={String(row.tour_title ?? '')}>
                          {String(row.tour_title ?? '—')}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          <span className="font-mono font-medium text-gray-700">{orderNumber}</span>
                          {row.customer_name ? ` · ${String(row.customer_name)}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold uppercase text-sky-700">
                          {initiated}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-gray-700">
                        {row.tour_date ? `${row.tour_date}${row.tour_time ? ` ${row.tour_time}` : ''}` : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-gray-600">
                        {formatSubmitted(row.submitted_at as string)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-900">
                        {formatMoney(row.refund_amount as number, String(row.currency ?? 'USD'))}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={
                            row.status === 'pending'
                              ? 'text-xs font-semibold uppercase text-amber-600'
                              : row.status === 'approved'
                                ? 'text-xs font-semibold uppercase text-emerald-600'
                                : 'text-xs font-semibold uppercase text-red-500'
                          }
                        >
                          {String(row.status_label ?? row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/orders/${orderNumber}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            <IconEye className="h-4 w-4" />
                            View order
                          </Link>
                          {isPending ? (
                            <>
                              <button
                                type="button"
                                disabled={isApproving || isRejecting}
                                onClick={() => handleApprove(orderNumber)}
                                className="inline-flex cursor-pointer items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isApproving || isRejecting}
                                onClick={() => {
                                  setRejectingOrder(orderNumber);
                                  setRejectNote('');
                                }}
                                className="inline-flex cursor-pointer items-center rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && Number(meta.total) > 0 ? (
          <TablePagination
            currentPage={Number(meta.current_page) || currentPage}
            totalPages={Number(meta.last_page) || 1}
            onPageChange={setCurrentPage}
            totalItems={Number(meta.total)}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            itemLabel="requests"
          />
        ) : null}

        {isFetching && !isLoading ? (
          <div className="border-t border-gray-100 px-4 py-2 text-xs text-gray-400">Updating…</div>
        ) : null}
      </div>

      {rejectingOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !isRejecting && setRejectingOrder(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-gray-900">Reject refund?</h2>
            <p className="mt-2 text-sm text-gray-500">
              Order <span className="font-mono font-semibold text-gray-800">{rejectingOrder}</span> will stay
              canceled; the customer will be notified that the refund was not approved.
            </p>
            <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-gray-400">
              Note to customer (optional)
            </label>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={3}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary/40"
              placeholder="Reason for rejection…"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={isRejecting}
                onClick={() => setRejectingOrder(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRejecting}
                onClick={handleReject}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                {isRejecting ? 'Rejecting…' : 'Reject refund'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
