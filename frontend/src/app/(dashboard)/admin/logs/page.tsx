'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';

import { useState, useMemo, useEffect } from 'react';
import {
  IconSearch,
  IconChevronDown,
  IconFilter,
  IconX,
  IconTicket,
  IconMap,
  IconArticle,
  IconStar,
  IconUsers,
  IconSettings,
  IconLogin,
  IconTrash,
  IconEdit,
  IconPlus,
  IconMessage2,
  IconShieldCheck,
  IconCreditCard,
  IconLoader2,
  IconCircleCheck,
  IconCircleX,
  IconSend,
  IconCash,
} from '@tabler/icons-react';
import { useGetActivityLogsQuery } from '@/redux/fetures/admin/activityLogsApi';
import { useDebouncedValue } from '@/hooks/useTourSearch';

const ACTION_FILTER_OPTIONS = [
  'All Actions',
  'Created',
  'Updated',
  'Deleted',
  'Login',
  'Status Change',
  'Submitted',
  'Approved',
  'Rejected',
  'Refunded',
  'Paid',
];

const ACTION_META = {
  Created: { icon: IconPlus, style: 'bg-emerald-50 text-emerald-600' },
  Updated: { icon: IconEdit, style: 'bg-blue-50 text-blue-600' },
  Deleted: { icon: IconTrash, style: 'bg-red-50 text-red-500' },
  Login: { icon: IconLogin, style: 'bg-gray-100 text-gray-600' },
  'Status Change': { icon: IconShieldCheck, style: 'bg-amber-50 text-amber-600' },
  Submitted: { icon: IconSend, style: 'bg-indigo-50 text-indigo-600' },
  Approved: { icon: IconCircleCheck, style: 'bg-emerald-50 text-emerald-600' },
  Rejected: { icon: IconCircleX, style: 'bg-red-50 text-red-500' },
  Refunded: { icon: IconCash, style: 'bg-orange-50 text-orange-600' },
  Paid: { icon: IconCreditCard, style: 'bg-teal-50 text-teal-600' },
};

const MODULE_ICONS = {
  Orders: IconTicket,
  Tours: IconMap,
  Blog: IconArticle,
  Reviews: IconStar,
  Customers: IconUsers,
  Settings: IconSettings,
  Messages: IconMessage2,
  Auth: IconLogin,
  Coupons: IconCreditCard,
  Payments: IconCreditCard,
};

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

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map((n) => n[0]).join('');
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
        <span className="max-w-[140px] truncate">{value}</span>
        <IconChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 max-h-64 w-52 overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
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

function LogsToolbar({
  search,
  onSearchChange,
  actor,
  onActorChange,
  actorOptions,
  action,
  onActionChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
}) {
  const hasActiveFilters =
    search || actor !== 'All Actors' || action !== 'All Actions' || dateFrom || dateTo;

  return (
    <div className="mb-5 flex flex-col gap-3">
      <div className="flex flex-col flex-wrap justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-[400px] flex-1">
          <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by description or module..."
            className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
        <div className="flex flex-wrap gap-3 sm:items-center">
          <Dropdown value={actor} options={actorOptions} onChange={onActorChange} />
          <Dropdown value={action} options={ACTION_FILTER_OPTIONS} onChange={onActionChange} />
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-gray-500">From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => onDateFromChange(e.target.value)}
                className="rounded-full border border-gray-200 px-3.5 py-2 text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div className="flex items-center gap-2">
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
              className="flex items-center gap-1.5 self-start rounded-full px-3.5 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 sm:self-auto"
            >
              <IconX className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function LogsTable({ logs, isLoading }) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            <th className="pb-3 font-medium">Actor</th>
            <th className="pb-3 font-medium">Module</th>
            <th className="pb-3 font-medium">Action</th>
            <th className="pb-3 font-medium">Description</th>
            <th className="pb-3 font-medium">IP Address</th>
            <th className="pb-3 font-medium">Timestamp</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {logs.map((log) => {
            const ActionIcon = ACTION_META[log.action]?.icon;
            const ModuleIcon = MODULE_ICONS[log.module];
            return (
              <tr key={log.id} className="text-gray-700 hover:bg-gray-50">
                <td className="whitespace-nowrap py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {initials(log.admin)}
                    </div>
                    <div>
                      <span className="font-medium text-gray-900">{log.admin}</span>
                      {log.actorRole && log.actorRole !== 'system' && (
                        <p className="text-xs capitalize text-gray-400">{log.actorRole}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap py-3.5">
                  <span className="flex items-center gap-1.5 text-gray-600">
                    {ModuleIcon && <ModuleIcon className="h-3.5 w-3.5 text-gray-400" />}
                    {log.module}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5">
                  <span
                    className={`flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${ACTION_META[log.action]?.style ?? 'bg-gray-100 text-gray-600'
                      }`}
                  >
                    {ActionIcon && <ActionIcon className="h-3 w-3" />}
                    {log.action}
                  </span>
                </td>
                <td className="max-w-[280px] truncate py-3.5 text-gray-600">{log.description}</td>
                <td className="whitespace-nowrap py-3.5 font-mono text-xs text-gray-400">{log.ip}</td>
                <td className="whitespace-nowrap py-3.5 text-gray-500">{formatDateTime(log.time)}</td>
              </tr>
            );
          })}

          {logs.length === 0 && (
            <tr>
              <td colSpan={6} className="py-14 text-center text-sm text-gray-400">
                No activity matches your search or filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}


export default function Page() {
  const [search, setSearch] = useState('');
  const [actor, setActor] = useState('All Actors');
  const [action, setAction] = useState('All Actions');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const debouncedSearch = useDebouncedValue(search, 300);

  const queryParams = useMemo(
    () => ({
      page: currentPage,
      per_page: pageSize,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(actor !== 'All Actors' ? { actor } : {}),
      ...(action !== 'All Actions' ? { action } : {}),
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
    }),
    [currentPage, debouncedSearch, actor, action, dateFrom, dateTo],
  );

  const { data, isLoading, isFetching, isError } = useGetActivityLogsQuery(queryParams);

  const logs = data?.data ?? [];
  const meta = data?.meta ?? {};
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? 0;

  const actorOptions = useMemo(() => {
    const actors = meta.actors ?? [];
    return ['All Actors', ...actors];
  }, [meta.actors]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, actor, action, dateFrom, dateTo]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearch('');
    setActor('All Actors');
    setAction('All Actions');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  return (
    <div>
      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <LogsToolbar
          search={search}
          onSearchChange={updateFilter(setSearch)}
          actor={actor}
          onActorChange={updateFilter(setActor)}
          actorOptions={actorOptions}
          action={action}
          onActionChange={updateFilter(setAction)}
          dateFrom={dateFrom}
          onDateFromChange={updateFilter(setDateFrom)}
          dateTo={dateTo}
          onDateToChange={updateFilter(setDateTo)}
          onReset={handleReset}
        />

        {isError ? (
          <div className="py-14 text-center text-sm text-red-500">
            Failed to load activity logs. Please try again.
          </div>
        ) : (
          <LogsTable logs={logs} isLoading={isLoading || isFetching} />
        )}

        <TablePagination
          currentPage={meta.current_page ?? currentPage}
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
    </div>
  );
}
