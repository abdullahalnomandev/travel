'use client';

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import FilterDropdown from '@/components/common/filter-dropdown';
import {
  ALL_PAGE_SIZE,
  PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  pageSizeSelectOptions,
  resolvePageSize,
} from '@/utils/pagination';

export default function AdminPagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = PAGE_SIZE,
  onPageSizeChange,
  itemLabel = 'entries',
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}) {
  const showPageButtons = totalPages > 1;

  // The footer stays when everything fits on one page so the rows-per-page
  // control remains reachable after picking a large size.
  if (!showPageButtons && !onPageSizeChange) return null;
  if (!totalItems) return null;

  const rowsPerPage = resolvePageSize(pageSize, totalItems);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);

  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  start = Math.max(1, end - maxVisible + 1);
  const pages = showPageButtons
    ? Array.from({ length: end - start + 1 }, (_, i) => start + i)
    : [];

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-5 sm:flex-row">
      <p className="text-xs text-gray-500">
        Showing <span className="font-semibold text-gray-900">{startItem}-{endItem}</span> of{' '}
        <span className="font-semibold text-gray-900">{totalItems}</span> {itemLabel}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {onPageSizeChange && (
          <FilterDropdown
            value={pageSize}
            options={pageSizeSelectOptions(pageSizeOptions)}
            onChange={(size) => onPageSizeChange(size === ALL_PAGE_SIZE ? ALL_PAGE_SIZE : Number(size))}
            icon={null}
            menuWidth={96}
            align="right"
            ariaLabel="Rows per page"
            triggerClassName="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-primary/40 hover:text-primary"
          />
        )}

        {showPageButtons && (
        <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage === 1}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconChevronLeft size={16} />
        </button>
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition ${
              currentPage === page
                ? 'bg-primary text-white'
                : 'border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
            }`}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconChevronRight size={16} />
        </button>
        </div>
        )}
      </div>
    </div>
  );
}
