'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import { AdminTableActionButton } from '@/components/admin-dashboard/admin-table-action-button';

import { useState, useMemo, useEffect } from 'react';
import {
  IconSearch,
  IconChevronDown,
  IconX,
  IconFilter,
  IconEye,
  IconBan,
  IconCircleCheck,
  IconUsers,
  IconUserPlus,
  IconTicket,
  IconMail,
  IconPhone,
  IconCalendar,
  IconMapPin,
  IconLoader2,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import {
  useGetAdminCustomerStatsQuery,
  useGetAdminCustomersQuery,
  useUpdateAdminCustomerStatusMutation,
} from '@/redux/fetures/admin/customersApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useDebouncedValue } from '@/hooks/useTourSearch';

const STATUS_FILTER_OPTIONS = ['All Status', 'Active', 'Blocked'];

const BOOKING_STATUS_STYLES = {
  Confirmed: 'bg-emerald-50 text-emerald-600',
  Pending: 'bg-amber-50 text-amber-600',
  Completed: 'bg-blue-50 text-blue-600',
  Cancelled: 'bg-red-50 text-red-500',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function initials(name) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('');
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

function Dropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <IconFilter className="h-4 w-4 text-gray-400" />
        {value}
        <IconChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 w-40 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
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

function CustomersTable({ customers, onView, onToggleStatus, isUpdatingId }) {
  if (customers.length === 0) {
    return (
      <div className="py-14 text-center text-sm text-gray-400">
        No customers match your search or filters.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 lg:hidden">
        {customers.map((c) => (
          <article key={c.id} className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {initials(c.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{c.name}</p>
                    <p className="truncate text-xs text-gray-400">{c.email}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      c.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
                  <div>
                    <span className="block text-gray-400">Location</span>
                    <span className="font-medium text-gray-700">{c.location || '—'}</span>
                  </div>
                  <div>
                    <span className="block text-gray-400">Joined</span>
                    <span className="font-medium text-gray-700">{formatDate(c.joined)}</span>
                  </div>
                  <div>
                    <span className="block text-gray-400">Bookings</span>
                    <span className="inline-flex items-center gap-1 font-medium text-gray-700">
                      <IconTicket className="h-3.5 w-3.5 text-gray-400" />
                      {c.totalBookings}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-1 border-t border-gray-100 pt-3">
                  <AdminTableActionButton tooltip="View details" variant="primary" onClick={() => onView(c)}>
                    <IconEye className="h-4 w-4" />
                  </AdminTableActionButton>
                  {!c.is_guest && (
                    <AdminTableActionButton
                      tooltip={c.status === 'Active' ? 'Block customer' : 'Unblock customer'}
                      variant={c.status === 'Active' ? 'danger' : 'success'}
                      disabled={isUpdatingId === c.user_id}
                      onClick={() => onToggleStatus(c)}
                    >
                      {c.status === 'Active' ? (
                        <IconBan className="h-4 w-4" />
                      ) : (
                        <IconCircleCheck className="h-4 w-4" />
                      )}
                    </AdminTableActionButton>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
              <th className="pb-3 font-medium">Customer</th>
              <th className="pb-3 font-medium">Location</th>
              <th className="pb-3 font-medium">Joined</th>
              <th className="pb-3 font-medium">Bookings</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c) => (
              <tr key={c.id} className="text-gray-700 hover:bg-gray-50">
                <td className="py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {initials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900">{c.name}</p>
                      <p className="truncate text-xs text-gray-400">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap py-3.5 text-gray-500">{c.location}</td>
                <td className="whitespace-nowrap py-3.5 text-gray-500">{formatDate(c.joined)}</td>
                <td className="whitespace-nowrap py-3.5">
                  <span className="flex items-center gap-1.5">
                    <IconTicket className="h-3.5 w-3.5 text-gray-400" />
                    {c.totalBookings}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5">
                  <span
                    className={`flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      c.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${c.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    {c.status}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <AdminTableActionButton tooltip="View details" variant="primary" onClick={() => onView(c)}>
                      <IconEye className="h-4 w-4" />
                    </AdminTableActionButton>
                    {!c.is_guest && (
                      <AdminTableActionButton
                        tooltip={c.status === 'Active' ? 'Block customer' : 'Unblock customer'}
                        variant={c.status === 'Active' ? 'danger' : 'success'}
                        disabled={isUpdatingId === c.user_id}
                        onClick={() => onToggleStatus(c)}
                      >
                        {c.status === 'Active' ? (
                          <IconBan className="h-4 w-4" />
                        ) : (
                          <IconCircleCheck className="h-4 w-4" />
                        )}
                      </AdminTableActionButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}


function CustomerDetailDrawer({ customer, onClose, onToggleStatus, isUpdating }) {
  const isOpen = Boolean(customer);

  return (
    <div
      className={`fixed inset-0 z-[70] ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'
          }`}
      />

      <div
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
      >
        {customer && (
          <>
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <h2 className="text-base font-bold text-gray-900">Customer Details</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Profile */}
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                  {initials(customer.name)}
                </div>
                <div>
                  <p className="text-lg font-bold text-gray-900">{customer.name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${customer.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                        }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${customer.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      {customer.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact info */}
              <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
                <span className="flex items-center gap-2.5">
                  <IconMail className="h-4 w-4 text-gray-400" />
                  {customer.email}
                </span>
                <span className="flex items-center gap-2.5">
                  <IconPhone className="h-4 w-4 text-gray-400" />
                  {customer.phone || '—'}
                </span>
                <span className="flex items-center gap-2.5">
                  <IconMapPin className="h-4 w-4 text-gray-400" />
                  {customer.location}
                </span>
                <span className="flex items-center gap-2.5">
                  <IconCalendar className="h-4 w-4 text-gray-400" />
                  Joined {formatDate(customer.joined)}
                </span>
              </div>

              {/* Stats */}
              <div className="mt-4 rounded-2xl border border-gray-100 p-4">
                <p className="text-xs text-gray-400">Total Bookings</p>
                <p className="mt-1 text-xl font-bold text-gray-900">{customer.totalBookings}</p>
              </div>

              {/* Last booking */}
              {customer.lastBooking && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Last Booking
                </p>
                <div className="rounded-2xl border border-gray-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-gray-900">
                      {customer.lastBooking.tour}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${BOOKING_STATUS_STYLES[customer.lastBooking.status] || 'bg-gray-100 text-gray-600'
                        }`}
                    >
                      {customer.lastBooking.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-gray-400">
                    {formatDate(customer.lastBooking.date)}
                  </p>
                </div>
              </div>
              )}
            </div>

            {!customer.is_guest && (
            <div className="border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => onToggleStatus(customer)}
                disabled={isUpdating}
                className={`w-full rounded-full px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${customer.status === 'Active'
                  ? 'bg-red-50 text-red-500 hover:bg-red-100'
                  : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                  }`}
              >
                {isUpdating
                  ? 'Updating...'
                  : customer.status === 'Active'
                    ? 'Block Customer'
                    : 'Unblock Customer'}
              </button>
            </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [status, setStatus] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, status]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: debouncedSearch.trim() || undefined,
    status: status !== 'All Status' ? status : undefined,
  }), [currentPage, debouncedSearch, status, pageSize]);

  const { data: statsData } = useGetAdminCustomerStatsQuery();
  const { data, isLoading, isFetching, isError } = useGetAdminCustomersQuery(queryParams);
  const [updateCustomerStatus] = useUpdateAdminCustomerStatusMutation();

  const customers = data?.data ?? [];
  const meta = data?.meta ?? {};
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? customers.length;

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const toggleStatus = async (customer) => {
    if (!customer.user_id) {
      return;
    }

    setUpdatingUserId(customer.user_id);

    try {
      const result = await updateCustomerStatus({ userId: customer.user_id }).unwrap();
      toast.success(result.message || 'Customer status updated.');
      setViewingCustomer((prev) =>
        prev && prev.user_id === customer.user_id ? result.data : prev
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update customer status.'));
    } finally {
      setUpdatingUserId(null);
    }
  };

  const stats = {
    totalUsers: statsData?.total_users ?? 0,
    activeCustomers: statsData?.active_customers ?? 0,
    newThisMonth: statsData?.new_this_month ?? 0,
  };

  return (
    <div>
      {/* Stats */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:mb-6 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        <StatCard label="Total Users" value={stats.totalUsers} icon={IconUsers} tint="bg-primary/10 text-primary" />
        <StatCard label="Active Accounts" value={stats.activeCustomers} icon={IconCircleCheck} tint="bg-emerald-50 text-emerald-600" />
        <StatCard label="New This Month" value={stats.newThisMonth} icon={IconUserPlus} tint="bg-blue-50 text-blue-600" />
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => updateFilter(setSearchInput)(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <Dropdown value={status} options={STATUS_FILTER_OPTIONS} onChange={updateFilter(setStatus)} />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading customers...
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-500">
            Failed to load customers. Please try again.
          </div>
        ) : (
          <CustomersTable
            customers={customers}
            onView={setViewingCustomer}
            onToggleStatus={toggleStatus}
            isUpdatingId={updatingUserId}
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

      <CustomerDetailDrawer
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onToggleStatus={toggleStatus}
        isUpdating={Boolean(updatingUserId && viewingCustomer?.user_id === updatingUserId)}
      />
    </div>
  );
}