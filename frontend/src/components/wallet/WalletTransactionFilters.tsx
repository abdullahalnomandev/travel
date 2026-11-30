'use client';

import { IconSearch, IconX } from '@tabler/icons-react';
import FilterDropdown from '@/components/common/filter-dropdown';
import WalletDateRangeField from '@/components/wallet/WalletDateRangeField';

export const TX_TYPE_FILTER_OPTIONS = ['All types', 'Credit', 'Debit'];

export const TX_CATEGORY_FILTER_OPTIONS_ADMIN = [
  { value: 'all', label: 'All categories' },
  { value: 'payment_received', label: 'Order received' },
  { value: 'coupon_discount', label: 'Discount / coupon' },
  { value: 'refund_payout', label: 'Customer refund issued' },
  { value: 'withdrawal', label: 'Withdrawal' },
  { value: 'cancellation_penalty_credit', label: 'Cancellation penalty received' },
  { value: 'adjustment', label: 'Adjustment' },
];

/** @deprecated use TX_CATEGORY_FILTER_OPTIONS_ADMIN */
export const TX_CATEGORY_FILTER_OPTIONS = TX_CATEGORY_FILTER_OPTIONS_ADMIN;

export function txTypeFilterToParam(label) {
  if (label === 'Credit') return 'credit';
  if (label === 'Debit') return 'debit';
  return undefined;
}

export function txCategoryFilterToParam(value) {
  return value && value !== 'all' ? value : undefined;
}

const controlClass =
  'rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

const triggerClass =
  'flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40';

export default function WalletTransactionFilters({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
}) {
  const hasActiveFilters = Boolean(
    search.trim()
    || typeFilter !== 'All types'
    || categoryFilter !== 'all'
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
          placeholder="Search…"
          className={`${controlClass} w-full py-2.5 pl-9 pr-3 text-gray-900`}
        />
      </div>

      <FilterDropdown
        value={typeFilter}
        options={TX_TYPE_FILTER_OPTIONS}
        onChange={onTypeFilterChange}
        triggerClassName={triggerClass}
      />

      <FilterDropdown
        value={categoryFilter}
        options={TX_CATEGORY_FILTER_OPTIONS_ADMIN}
        onChange={onCategoryFilterChange}
        menuWidth={260}
        triggerClassName={`${triggerClass} max-w-[11rem]`}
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
