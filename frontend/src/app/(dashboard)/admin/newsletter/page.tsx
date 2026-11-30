'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import { AdminTableActionButton } from '@/components/admin-dashboard/admin-table-action-button';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  IconSearch,
  IconX,
  IconTrash,
  IconMail,
  IconLoader2,
  IconAlertTriangle,
  IconUsers,
  IconCalendarEvent,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import {
  useGetAdminNewsletterStatsQuery,
  useGetAdminNewsletterSubscribersQuery,
  useDeleteAdminNewsletterSubscriberMutation,
} from '@/redux/fetures/admin/newsletterApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useDebouncedValue } from '@/hooks/useTourSearch';

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function ModalShell({ open, onClose, children }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        {children}
      </div>
    </div>,
    document.body
  );
}

function DeleteConfirmModal({ subscriber, onClose, onConfirm, isDeleting }) {
  if (!subscriber) return null;

  return (
    <ModalShell open={!!subscriber} onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
        <IconAlertTriangle className="h-6 w-6 text-red-500" />
      </div>
      <h2 className="mb-1.5 text-lg font-bold text-gray-900">Remove subscriber?</h2>
      <p className="mb-5 text-sm text-gray-500">
        This will remove <span className="font-semibold text-gray-700">{subscriber.email}</span> from the newsletter list.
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
          onClick={() => onConfirm(subscriber)}
          disabled={isDeleting}
          className="flex-1 rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-60"
        >
          {isDeleting ? 'Removing...' : 'Remove'}
        </button>
      </div>
    </ModalShell>
  );
}

function StatCard({ icon: Icon, label, value, loading }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)]">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
          <p className="text-2xl font-bold text-gray-900">
            {loading ? '—' : value}
          </p>
        </div>
      </div>
    </div>
  );
}

function SubscribersTable({ subscribers, isLoading, onDelete }) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-14 text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            <th className="pb-3 font-medium">Email</th>
            <th className="pb-3 font-medium">Source</th>
            <th className="pb-3 font-medium">Account</th>
            <th className="pb-3 font-medium">Subscribed</th>
            <th className="pb-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {subscribers.map((subscriber) => (
            <tr key={subscriber.id} className="text-gray-700 hover:bg-gray-50">
              <td className="whitespace-nowrap py-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <IconMail className="h-4 w-4" />
                  </div>
                  <span className="font-medium text-gray-900">{subscriber.email}</span>
                </div>
              </td>
              <td className="whitespace-nowrap py-3.5 capitalize text-gray-500">{subscriber.source || 'website'}</td>
              <td className="whitespace-nowrap py-3.5 text-gray-500">
                {subscriber.user?.name || '—'}
              </td>
              <td className="whitespace-nowrap py-3.5 text-gray-500">
                {formatDateTime(subscriber.subscribedAt)}
              </td>
              <td className="whitespace-nowrap py-3.5 text-right">
                <AdminTableActionButton
                  tooltip="Remove subscriber"
                  variant="danger"
                  onClick={() => onDelete(subscriber)}
                >
                  <IconTrash className="h-4 w-4" />
                </AdminTableActionButton>
              </td>
            </tr>
          ))}

          {subscribers.length === 0 && (
            <tr>
              <td colSpan={5} className="py-14 text-center text-sm text-gray-400">
                No newsletter subscribers found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}


export default function Page() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [deletingSubscriber, setDeletingSubscriber] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: debouncedSearch.trim() || undefined,
  }), [currentPage, debouncedSearch, pageSize]);

  const { data: stats, isLoading: statsLoading } = useGetAdminNewsletterStatsQuery();
  const { data, isLoading, isFetching, isError } = useGetAdminNewsletterSubscribersQuery(queryParams);
  const [deleteSubscriber, { isLoading: isDeleting }] = useDeleteAdminNewsletterSubscriberMutation();

  const subscribers = data?.data ?? [];
  const totalItems = data?.meta?.total ?? subscribers.length;
  const totalPages = Math.max(1, data?.meta?.last_page ?? 1);

  const handleConfirmDelete = async (subscriber) => {
    try {
      await deleteSubscriber(subscriber.id).unwrap();
      toast.success('Subscriber removed successfully.');
      setDeletingSubscriber(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to remove subscriber.'));
    }
  };

  return (
    <div>
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          icon={IconUsers}
          label="Total subscribers"
          value={stats?.total ?? 0}
          loading={statsLoading}
        />
        <StatCard
          icon={IconCalendarEvent}
          label="This month"
          value={stats?.this_month ?? 0}
          loading={statsLoading}
        />
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[280px] flex-1 sm:max-w-md">
            <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by email..."
              className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
            >
              <IconX className="h-3.5 w-3.5" />
              Clear search
            </button>
          )}
        </div>

        {isError ? (
          <div className="py-14 text-center text-sm text-red-500">
            Unable to load subscribers. Please try again.
          </div>
        ) : (
          <SubscribersTable
            subscribers={subscribers}
            isLoading={isLoading || isFetching}
            onDelete={setDeletingSubscriber}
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
      </div>

      <DeleteConfirmModal
        subscriber={deletingSubscriber}
        onClose={() => setDeletingSubscriber(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
