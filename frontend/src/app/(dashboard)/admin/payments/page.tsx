'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';

import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  IconSearch,
  IconChevronDown,
  IconEye,
  IconX,
  IconFilter,
  IconDots,
  IconReceiptRefund,
  IconAlertTriangle,
  IconCreditCard,
  IconTrendingUp,
  IconClock,
  IconRotate,
  IconArrowDownRight,
  IconLoader2,
  IconExternalLink,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import {
  useGetAdminPaymentStatsQuery,
  useGetAdminPaymentsQuery,
  useRefundAdminPaymentMutation,
} from '@/redux/fetures/admin/paymentsApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useDebouncedValue } from '@/hooks/useTourSearch';

const STATUS_STYLES = {
  Paid: 'bg-emerald-50 text-emerald-600',
  Pending: 'bg-amber-50 text-amber-600',
  Failed: 'bg-red-50 text-red-500',
  Refunded: 'bg-gray-100 text-gray-500',
};

const STATUS_OPTIONS = ['All Statuses', 'Paid', 'Pending', 'Failed', 'Refunded'];


function formatCurrency(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
  }).format(Number(value || 0));
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/* ---------------- Modal shell ---------------- */

function ModalShell({ open, onClose, children, maxWidth = 'max-w-md' }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} rounded-2xl bg-white p-6 shadow-2xl`}>
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Stat card ---------------- */

function StatCard({ icon: Icon, label, value, tint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)]">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${tint}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

/* ---------------- Row actions dropdown ---------------- */

function RowActionsMenu({ payment, onView, onRefund }) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);

  const items = [
    { label: 'View details', icon: IconEye, onClick: () => onView(payment) },
    ...(payment.status === 'Paid'
      ? [{ label: 'Refund payment', icon: IconReceiptRefund, onClick: () => onRefund(payment) }]
      : []),
  ];

  useEffect(() => {
    if (!open || !buttonRef.current) return;

    const updatePosition = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const menuHeight = items.length * 44 + 12;
      const padding = 8;

      let top = rect.bottom + padding;
      let left = rect.right - menuWidth;

      if (left < padding) left = padding;
      if (left + menuWidth > window.innerWidth - padding) {
        left = window.innerWidth - menuWidth - padding;
      }

      if (top + menuHeight > window.innerHeight - padding) {
        top = Math.max(padding, rect.top - menuHeight - padding);
      }

      setMenuPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, items.length]);

  return (
    <>
      <AdminActionTooltip label="More actions">
        <button
          ref={buttonRef}
          type="button"
          aria-label="More actions"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconDots className="h-4 w-4" />
        </button>
      </AdminActionTooltip>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[70] w-48 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl"
            style={{ top: menuPosition.top, left: menuPosition.left }}
          >
            {items.map(({ label, icon: Icon, onClick, danger }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onClick();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${danger
                  ? 'text-red-500 hover:bg-red-50'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  );
}

/* ---------------- View details modal ---------------- */

function ViewPaymentModal({ payment, onClose }) {
  if (!payment) return null;

  const rows = [
    { label: 'Transaction ID', value: payment.id },
    { label: 'Order', value: payment.order },
    { label: 'Customer', value: payment.customer },
    { label: 'Email', value: payment.email },
    { label: 'Date', value: formatDate(payment.date) },
    { label: 'Amount', value: formatCurrency(payment.amount, payment.currency) },
    { label: 'Method', value: payment.method },
  ];

  return (
    <ModalShell open={!!payment} onClose={onClose}>
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <IconCreditCard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Payment details</h2>
            <p className="text-sm text-gray-500">{payment.method}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-5 divide-y divide-gray-100 rounded-xl border border-gray-100">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-gray-500">{r.label}</span>
            <span className="font-medium text-gray-900">{r.value}</span>
          </div>
        ))}
        <div className="flex items-center justify-between px-4 py-2.5 text-sm">
          <span className="text-gray-500">Status</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[payment.status]}`}>
            {payment.status}
          </span>
        </div>
      </div>

      {payment.receipt_url && (
        <a
          href={payment.receipt_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80"
        >
          View Stripe receipt
          <IconExternalLink className="h-4 w-4" />
        </a>
      )}

      {payment.order && (
        <Link
          href={`/admin/orders/${payment.order}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:opacity-80"
        >
          View related order
          <IconExternalLink className="h-4 w-4" />
        </Link>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
      >
        Close
      </button>
    </ModalShell>
  );
}

/* ---------------- Refund confirm modal ---------------- */

function RefundConfirmModal({ payment, onClose, onConfirm, isRefunding }) {
  if (!payment) return null;

  return (
    <ModalShell open={!!payment} onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50">
        <IconRotate className="h-6 w-6 text-amber-500" />
      </div>

      <h2 className="mb-1.5 text-lg font-bold text-gray-900">Refund this payment?</h2>
      <p className="mb-5 text-sm text-gray-500">
        <span className="font-semibold text-gray-700">{formatCurrency(payment.amount, payment.currency)}</span> will be
        refunded to <span className="font-semibold text-gray-700">{payment.customer}</span> for order{' '}
        <span className="font-semibold text-gray-700">{payment.order}</span>. The related order will be marked as cancelled.
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={isRefunding}
          className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(payment)}
          disabled={isRefunding}
          className="flex-1 rounded-full bg-amber-500 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
        >
          {isRefunding ? 'Processing...' : 'Confirm refund'}
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Filter dropdown (reusable) ---------------- */

function FilterDropdown({ value, options, onChange, icon: Icon = IconFilter }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <Icon className="h-4 w-4 text-gray-400" />
        {value}
        <IconChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 w-44 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => { onChange(opt); setOpen(false); }}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${value === opt ? 'bg-primary/5 font-semibold text-primary' : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Toolbar ---------------- */

function PaymentsToolbar({ search, onSearchChange, status, onStatusChange, dateFrom, onDateFromChange, dateTo, onDateToChange, onReset }) {
  const hasActiveFilters = search || status !== 'All Statuses' || dateFrom || dateTo;

  return (
    <div className="mb-5 flex flex-wrap justify-between gap-3">
      <div className="relative flex-1">
        <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by transaction ID, customer, or order..."
          className="w-full min-w-[260px] rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDropdown value={status} options={STATUS_OPTIONS} onChange={onStatusChange} />

        <div className="flex flex-1 items-center flex-wrap gap-2">
          <div className='gap-2 flex items-center'>
            <label className="text-xs font-medium text-gray-500">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
              className="rounded-full border border-gray-200 px-3.5 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div className='gap-2 flex items-center'>
            <label className="text-xs font-medium text-gray-500">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => onDateToChange(e.target.value)}
              className="rounded-full border border-gray-200 px-3.5 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <IconX className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Table ---------------- */

function PaymentsTable({ payments, onView, onRefund }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            <th className="pb-3 font-medium">Transaction</th>
            <th className="pb-3 font-medium">Customer</th>
            <th className="pb-3 font-medium">Order</th>
            <th className="pb-3 font-medium">Method</th>
            <th className="pb-3 font-medium">Date</th>
            <th className="pb-3 font-medium">Amount</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {payments.map((p) => (
              <tr key={p.id} className="text-gray-700 hover:bg-gray-50">
                <td className="whitespace-nowrap py-3.5 font-medium text-gray-900">{p.id}</td>
                <td className="whitespace-nowrap py-3.5">
                  <p className="font-medium text-gray-900">{p.customer}</p>
                  <p className="text-xs text-gray-400">{p.email}</p>
                </td>
                <td className="whitespace-nowrap py-3.5">
                  {p.order ? (
                    <Link href={`/admin/orders/${p.order}`} className="font-medium text-primary hover:opacity-80">
                      {p.order}
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="whitespace-nowrap py-3.5 text-gray-600">{p.method}</td>
                <td className="whitespace-nowrap py-3.5 text-gray-500">{formatDate(p.date)}</td>
                <td className="whitespace-nowrap py-3.5 font-semibold text-gray-900">
                  {formatCurrency(p.amount, p.currency)}
                </td>
                <td className="whitespace-nowrap py-3.5">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[p.status] || 'bg-gray-100 text-gray-600'}`}>
                    {p.status}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <RowActionsMenu payment={p} onView={onView} onRefund={onRefund} />
                  </div>
                </td>
              </tr>
            ))}

          {payments.length === 0 && (
            <tr>
              <td colSpan={8} className="py-14 text-center text-sm text-gray-400">
                No payments match your search or filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Pagination ---------------- */


/* ---------------- Page ---------------- */

export default function Page() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [status, setStatus] = useState('All Statuses');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [viewingPayment, setViewingPayment] = useState(null);
  const [refundingPayment, setRefundingPayment] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, status, dateFrom, dateTo]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: debouncedSearch.trim() || undefined,
    status: status !== 'All Statuses' ? status : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  }), [currentPage, debouncedSearch, status, dateFrom, dateTo, pageSize]);

  const { data: statsData } = useGetAdminPaymentStatsQuery();
  const { data, isLoading, isFetching, isError } = useGetAdminPaymentsQuery(queryParams);
  const [refundPayment, { isLoading: isRefunding }] = useRefundAdminPaymentMutation();

  const payments = data?.data ?? [];
  const meta = data?.meta ?? {};
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? payments.length;

  const stats = {
    totalRevenue: statsData?.total_revenue ?? 0,
    pendingAmount: statsData?.pending_amount ?? 0,
    refundedAmount: statsData?.refunded_amount ?? 0,
    failedCount: statsData?.failed_count ?? 0,
  };

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setStatus('All Statuses');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const handleConfirmRefund = async (payment) => {
    try {
      await refundPayment(payment.id).unwrap();
      toast.success('Payment refunded and order updated.');
      setRefundingPayment(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to refund payment.'));
    }
  };

  return (
    <div className="">
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={IconTrendingUp}
          label="Total revenue"
          value={formatCurrency(stats.totalRevenue)}
          tint="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={IconClock}
          label="Pending"
          value={formatCurrency(stats.pendingAmount)}
          tint="bg-amber-50 text-amber-600"
        />
        <StatCard
          icon={IconArrowDownRight}
          label="Refunded"
          value={formatCurrency(stats.refundedAmount)}
          tint="bg-gray-100 text-gray-500"
        />
        <StatCard
          icon={IconAlertTriangle}
          label="Failed transactions"
          value={stats.failedCount}
          tint="bg-red-50 text-red-500"
        />
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <PaymentsToolbar
          search={searchInput}
          onSearchChange={updateFilter(setSearchInput)}
          status={status}
          onStatusChange={updateFilter(setStatus)}
          dateFrom={dateFrom}
          onDateFromChange={updateFilter(setDateFrom)}
          dateTo={dateTo}
          onDateToChange={updateFilter(setDateTo)}
          onReset={handleReset}
        />

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading payments...
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-500">
            Failed to load payments. Please try again.
          </div>
        ) : (
          <PaymentsTable
            payments={payments}
            onView={setViewingPayment}
            onRefund={setRefundingPayment}
          />
        )}

        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />

        {isFetching && !isLoading && (
          <p className="mt-3 text-center text-xs text-gray-400">Refreshing...</p>
        )}
      </div>

      <ViewPaymentModal payment={viewingPayment} onClose={() => setViewingPayment(null)} />
      <RefundConfirmModal
        payment={refundingPayment}
        onClose={() => setRefundingPayment(null)}
        onConfirm={handleConfirmRefund}
        isRefunding={isRefunding}
      />
    </div>
  );
}