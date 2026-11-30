'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';

import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  IconSearch,
  IconChevronDown,
  IconEye,
  IconX,
  IconFilter,
  IconDots,
  IconTrash,
  IconAlertTriangle,
  IconLoader2,
  IconPrinter,
  IconDownload,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import {
  useGetAdminOrdersQuery,
  useDeleteAdminOrderMutation,
} from '@/redux/fetures/admin/ordersApi';
import OrderListAmountCell from '@/components/orders/OrderListAmountCell';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  printAdminOrderInvoice,
  downloadAdminOrderInvoice,
  downloadAdminOrderTicket,
} from '@/utils/adminOrderDocument';
import { useDebouncedValue } from '@/hooks/useTourSearch';
import {
  ADMIN_ORDER_STATUS_OPTIONS,
  ADMIN_PAYMENT_STATUS_OPTIONS,
  displayOrderStatusLabel,
  getBookingStatusStyle,
  getCancelledByLabel,
  getPaymentStatusStyle,
} from '@/utils/bookingStatus';
import {
  ADMIN_ORDER_PRODUCT_KIND_ALL,
  ADMIN_ORDER_PRODUCT_KIND_OPTIONS,
} from '@/utils/adminOrderProductKind';

const STATUS_OPTIONS = ADMIN_ORDER_STATUS_OPTIONS;
const PAYMENT_OPTIONS = ADMIN_PAYMENT_STATUS_OPTIONS;

function formatTourDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function customerInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function paymentDotClass(label) {
  const key = String(label || '').toLowerCase();
  if (key === 'paid') return 'bg-emerald-500';
  if (key === 'failed') return 'bg-red-500';
  if (key === 'refunded') return 'bg-slate-400';
  return 'bg-amber-400';
}

function OrderIdCell({ order }) {
  return (
    <Link
      href={`/admin/orders/${order.id}`}
      className="font-semibold text-[var(--accent)] hover:underline"
    >
      {order.id}
    </Link>
  );
}

function TourDateCell({ order }) {
  return (
    <div className="whitespace-nowrap">
      <p className="font-medium text-gray-900">{formatTourDate(order.date)}</p>
      <p className="text-xs text-gray-500">{order.time || '—'}</p>
    </div>
  );
}

function CustomerCell({ order }) {
  return (
    <div className="flex min-w-[10rem] max-w-[240px] items-center gap-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600"
        aria-hidden
      >
        {customerInitials(order.customer)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-gray-900" title={order.customer}>
          {order.customer || '—'}
        </p>
        {order.email ? (
          <a
            href={`mailto:${order.email}`}
            className="block truncate text-xs text-gray-500 hover:text-primary"
            title={order.email}
          >
            {order.email}
          </a>
        ) : (
          <p className="text-xs text-gray-400">—</p>
        )}
      </div>
    </div>
  );
}

function TourCell({ order }) {
  const productHref = order.tour_id ? `/admin/tours/${order.tour_id}` : null;
  const guests = order.guests ?? '—';
  const guestLabel = `${guests} ${Number(guests) === 1 ? 'guest' : 'guests'}`;

  return (
    <div className="min-w-[12rem] max-w-[280px]">
      {order.tour ? (
        productHref ? (
          <Link
            href={productHref}
            className="line-clamp-2 font-semibold text-gray-900 hover:text-primary hover:underline"
            title={order.tour}
          >
            {order.tour}
          </Link>
        ) : (
          <p className="line-clamp-2 font-semibold text-gray-900" title={order.tour}>
            {order.tour}
          </p>
        )
      ) : (
        <p className="text-sm text-gray-400">—</p>
      )}
      <p className="mt-0.5 text-xs text-gray-500">{guestLabel}</p>
    </div>
  );
}

function BokunAccountCell({ order }) {
  const name = order.bokun_account_name;

  if (!name) {
    return <span className="text-gray-400">—</span>;
  }

  return (
    <p className="max-w-[10rem] truncate text-sm font-medium text-gray-900" title={name}>
      {name}
    </p>
  );
}

function PaymentStatusCell({ order }) {
  const label = order.payment_status || 'Unpaid';
  const methodLabel = order.payment_method_label || order.payment_method;

  return (
    <div>
      <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-800">
        <span className={`size-2 rounded-full ${paymentDotClass(label)}`} aria-hidden />
        {label}
      </span>
      {methodLabel ? (
        <p className="mt-0.5 text-xs capitalize text-gray-500">{methodLabel}</p>
      ) : null}
    </div>
  );
}

function BookingStatusCell({ order }) {
  const label = displayOrderStatusLabel(order.status, order.payment_status);
  const badgeClass = getBookingStatusStyle(null, label);

  return (
    <div>
      <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
        {label}
      </span>
      {order.status === 'Canceled' && getCancelledByLabel(order.cancelled_by) ? (
        <p className="mt-1 text-[10px] text-gray-400">By {getCancelledByLabel(order.cancelled_by)}</p>
      ) : null}
    </div>
  );
}

/* ---------------- Modal shell ---------------- */

function ModalShell({ open, onClose, children, maxWidth = 'max-w-md' }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${maxWidth} rounded-2xl bg-white p-6 shadow-2xl`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Row actions dropdown ---------------- */

function RowActionsMenu({ order, onDelete, onPrint, onDownload }) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const router = useRouter();

  const items = [
    { label: 'View details', icon: IconEye, onClick: () => router.push(`/admin/orders/${order.id}`) },
    { label: 'Print invoice', icon: IconPrinter, onClick: () => onPrint(order) },
    { label: 'Download invoice', icon: IconDownload, onClick: () => onDownload(order) },
    { label: 'Delete order', icon: IconTrash, onClick: () => onDelete(order), danger: true },
  ];

  useEffect(() => {
    if (!open || !buttonRef.current) return;

    const updatePosition = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const menuHeight = Math.min(items.length * 44 + 12, 280);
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
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconDots className="h-4 w-4" />
        </button>
      </AdminActionTooltip>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[70] w-48 max-h-[280px] overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl"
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

/* ---------------- Delete confirm modal ---------------- */

function DeleteConfirmModal({ order, onClose, onConfirm, isDeleting }) {
  if (!order) return null;

  return (
    <ModalShell open={!!order} onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
        <IconAlertTriangle className="h-6 w-6 text-red-500" />
      </div>

      <h2 className="mb-1.5 text-lg font-bold text-gray-900">Delete this order?</h2>
      <p className="mb-5 text-sm text-gray-500">
        This will permanently remove order <span className="font-semibold text-gray-700">{order.id}</span> for{' '}
        <span className="font-semibold text-gray-700">{order.customer}</span>. This action cannot be undone.
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(order)}
          disabled={isDeleting}
          className="flex-1 rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-60"
        >
          {isDeleting ? 'Deleting...' : 'Delete order'}
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Toolbar ---------------- */

function FilterDropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const normalized = options.map((opt) => (
    typeof opt === 'object' ? opt : { value: opt, label: opt }
  ));
  const currentLabel = normalized.find((opt) => String(opt.value) === String(value))?.label ?? value;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex max-w-[220px] items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <IconFilter className="h-4 w-4 shrink-0 text-gray-400" />
        <span className="truncate">{currentLabel}</span>
        <IconChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 max-h-64 w-56 overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl">
            {normalized.map((opt) => (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${String(value) === String(opt.value)
                  ? 'bg-primary/5 font-semibold text-primary'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function OrdersToolbar({
  search,
  onSearchChange,
  onSearchSubmit,
  productKind,
  onProductKindChange,
  status,
  onStatusChange,
  paymentStatus,
  onPaymentStatusChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
}) {
  const hasActiveFilters =
    search
    || productKind !== ADMIN_ORDER_PRODUCT_KIND_ALL
    || status !== 'All orders'
    || paymentStatus !== 'All payments'
    || dateFrom
    || dateTo;

  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-6">
      <form
        className="w-full lg:max-w-xs"
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
      >
        <div className="relative w-full">
          <IconSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Order"
            className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
      </form>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <FilterDropdown
          value={productKind}
          options={ADMIN_ORDER_PRODUCT_KIND_OPTIONS}
          onChange={onProductKindChange}
        />
        <FilterDropdown value={status} options={STATUS_OPTIONS} onChange={onStatusChange} />
        <FilterDropdown value={paymentStatus} options={PAYMENT_OPTIONS} onChange={onPaymentStatusChange} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            aria-label="From date"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            aria-label="To date"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 self-start rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <IconX className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Table ---------------- */

function OrdersTable({
  orders,
  isLoading,
  onDelete,
  onPrint,
  onDownload,
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="px-4 py-16 text-center text-sm text-gray-400 sm:px-6">
        No orders match your search or filters.
      </div>
    );
  }

  return (
    <>
      {/* Mobile / tablet cards */}
      <div className="space-y-3 p-4 lg:hidden">
        {orders.map((o) => (
          <article
            key={o.id}
            className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <OrderIdCell order={o} />
                <p className="mt-1 text-xs text-gray-500">
                  {formatTourDate(o.date)} · {o.time || '—'}
                </p>
              </div>
              <RowActionsMenu
                order={o}
                onDelete={onDelete}
                onPrint={onPrint}
                onDownload={onDownload}
              />
            </div>
            <div className="mt-3 grid gap-3 border-t border-gray-100 pt-3 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Customer</p>
                <CustomerCell order={o} />
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Tour</p>
                <TourCell order={o} />
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Bókun</p>
                <BokunAccountCell order={o} />
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Amount</p>
                <OrderListAmountCell order={o} showGuests={false} />
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Payment</p>
                <PaymentStatusCell order={o} />
              </div>
            </div>
            <div className="mt-3 border-t border-gray-100 pt-3">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">Status</p>
              <BookingStatusCell order={o} />
            </div>
          </article>
        ))}
      </div>

      {/* Desktop table — Vuexy-style compact columns */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-gray-100 bg-gray-50/80 text-[0.8125rem] uppercase tracking-[0.2px] text-gray-500">
              <th className="px-6 py-3.5 font-medium">Order</th>
              <th className="px-4 py-3.5 font-medium">Date</th>
              <th className="px-4 py-3.5 font-medium">Customer</th>
              <th className="px-4 py-3.5 font-medium">Tour</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Bókun</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Amount</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Payment</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Status</th>
              <th className="whitespace-nowrap px-6 py-3.5 text-center font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                className="border-b border-gray-100 text-gray-700 transition-colors last:border-b-0 hover:bg-gray-50/70"
              >
                <td className="px-6 py-4 align-middle">
                  <OrderIdCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <TourDateCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <CustomerCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <TourCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <BokunAccountCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <OrderListAmountCell order={o} showGuests={false} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <PaymentStatusCell order={o} />
                </td>

                <td className="px-4 py-4 align-middle">
                  <BookingStatusCell order={o} />
                </td>

                <td className="whitespace-nowrap px-6 py-4 text-center align-middle">
                  <RowActionsMenu
                    order={o}
                    onDelete={onDelete}
                    onPrint={onPrint}
                    onDownload={onDownload}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------- Pagination ---------------- */


/* ---------------- Page ---------------- */

export default function Page() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [productKind, setProductKind] = useState(ADMIN_ORDER_PRODUCT_KIND_ALL);
  const [status, setStatus] = useState('All orders');
  const [paymentStatus, setPaymentStatus] = useState('All payments');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [deletingOrder, setDeletingOrder] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, productKind, status, paymentStatus, dateFrom, dateTo]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: debouncedSearch.trim() || undefined,
    status: status !== 'All orders' ? status : undefined,
    payment_status: paymentStatus !== 'All payments' ? paymentStatus : undefined,
    product_kind: productKind !== ADMIN_ORDER_PRODUCT_KIND_ALL ? productKind : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  }), [currentPage, debouncedSearch, productKind, status, paymentStatus, dateFrom, dateTo, pageSize]);

  const { data, isLoading, isFetching, isError } = useGetAdminOrdersQuery(queryParams);
  const [deleteOrder, { isLoading: isDeletingOrder }] = useDeleteAdminOrderMutation();

  const orders = data?.data ?? [];
  const totalItems = data?.meta?.total ?? orders.length;
  const totalPages = Math.max(1, data?.meta?.last_page ?? 1);
  const paginatedOrders = orders;

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setProductKind(ADMIN_ORDER_PRODUCT_KIND_ALL);
    setStatus('All orders');
    setPaymentStatus('All payments');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const handleSearchSubmit = () => {
    setCurrentPage(1);
  };

  const handleConfirmDelete = async (order) => {
    try {
      await deleteOrder(order.id).unwrap();
      toast.success('Order deleted successfully.');
      setDeletingOrder(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to delete order.'));
    }
  };

  const handlePrint = async (order) => {
    try {
      await printAdminOrderInvoice(order.id);
    } catch (error) {
      toast.error(error.message || 'Failed to print invoice.');
    }
  };

  const handleDownload = async (order) => {
    try {
      if (order.has_ticket && order.ticket_download_url) {
        downloadAdminOrderTicket(order.ticket_download_url);
        return;
      }
      await downloadAdminOrderInvoice(order.id);
    } catch (error) {
      toast.error(error.message || 'Failed to download document.');
    }
  };

  return (
    <div>
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="relative z-30">
        <OrdersToolbar
          search={searchInput}
          onSearchChange={setSearchInput}
          onSearchSubmit={handleSearchSubmit}
          productKind={productKind}
          onProductKindChange={updateFilter(setProductKind)}
          status={status}
          onStatusChange={updateFilter(setStatus)}
          paymentStatus={paymentStatus}
          onPaymentStatusChange={updateFilter(setPaymentStatus)}
          dateFrom={dateFrom}
          onDateFromChange={updateFilter(setDateFrom)}
          dateTo={dateTo}
          onDateToChange={updateFilter(setDateTo)}
          onReset={handleReset}
        />
        </div>

        <div className="relative z-0 border-t border-gray-100">
          {isError ? (
            <div className="px-4 py-14 text-center text-sm text-red-500 sm:px-6">
              Unable to load orders. Please try again.
            </div>
          ) : (
            <OrdersTable
              orders={paginatedOrders}
              isLoading={isLoading || isFetching}
              onDelete={setDeletingOrder}
              onPrint={handlePrint}
              onDownload={handleDownload}
            />
          )}
        </div>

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
      </div>

      <DeleteConfirmModal
        order={deletingOrder}
        onClose={() => setDeletingOrder(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeletingOrder}
      />
    </div>
  );
}