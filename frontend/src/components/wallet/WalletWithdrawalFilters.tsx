'use client';

import { IconSearch, IconX } from '@tabler/icons-react';
import FilterDropdown from '@/components/common/filter-dropdown';
import WalletDateRangeField from '@/components/wallet/WalletDateRangeField';

export const WD_STATUS_FILTER_OPTIONS = ['All Status', 'Pending', 'Processing', 'Completed', 'Rejected'];

export function wdStatusFilterToParam(label) {
  if (!label || label === 'All Status') return undefined;
  return label.toLowerCase();
}

const controlClass =
  'rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

const triggerClass =
  'flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40';

export default function WalletWithdrawalFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
  searchPlaceholder = 'Search withdrawal ID…',
}) {
  const hasActiveFilters = Boolean(
    search.trim()
    || (statusFilter && statusFilter !== 'All Status')
    || dateFrom
    || dateTo,
  );

  return (
    <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="relative min-w-[11rem] flex-1">
        <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className={`${controlClass} w-full py-2.5 pl-9 pr-3 text-gray-900`}
        />
      </div>

      <FilterDropdown
        value={statusFilter}
        options={WD_STATUS_FILTER_OPTIONS}
        onChange={onStatusFilterChange}
        triggerClassName={triggerClass}
      />

      <WalletDateRangeField
        dateFrom={dateFrom}
        onDateFromChange={onDateFromChange}
        dateTo={dateTo}
        onDateToChange={onDateToChange}
      />

      {hasActiveFilters && onReset && (
        <button
          type="button"
          onClick={onReset}
          title="Clear filters"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-2.5 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
        >
          <IconX className="h-4 w-4" />
          <span className="hidden sm:inline">Clear</span>
        </button>
      )}
    </div>
  );
}
