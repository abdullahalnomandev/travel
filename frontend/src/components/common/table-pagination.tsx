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

function getVisiblePageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, 2, totalPages - 1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  if (currentPage <= 3) pages.add(3);
  if (currentPage >= totalPages - 2) pages.add(totalPages - 2);

  const sorted = [...pages].sort((a, b) => a - b);
  const items = [];

  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      items.push(`ellipsis-${sorted[index - 1]}`);
    }
    items.push(page);
  });

  return items;
}

/**
 * Table footer: item range, a rows-per-page control, and page navigation.
 *
 * The footer still renders when everything fits on one page — only the page
 * buttons are hidden — so the rows-per-page control stays reachable after a
 * vendor picks a size large enough to collapse the list to a single page.
 */
export default function TablePagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = PAGE_SIZE,
  onPageSizeChange,
  itemLabel = 'items',
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  className = 'flex flex-col items-center justify-between gap-4 border-t border-gray-100 px-4 py-4 sm:flex-row sm:px-6',
}) {
  const showPageButtons = totalPages > 1;

  if (!showPageButtons && !onPageSizeChange) return null;
  if (!totalItems) return null;

  const rowsPerPage = resolvePageSize(pageSize, totalItems);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(currentPage * rowsPerPage, totalItems);
  const pageItems = showPageButtons ? getVisiblePageItems(currentPage, totalPages) : [];

  const sizeOptions = pageSizeSelectOptions(pageSizeOptions);

  return (
    <div className={className}>
      <p className="text-xs text-gray-500">
        Showing <span className="font-semibold text-gray-900">{startItem}-{endItem}</span> of{' '}
        <span className="font-semibold text-gray-900">{totalItems}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {onPageSizeChange && (
          <FilterDropdown
            value={pageSize}
            options={sizeOptions}
            onChange={(size) => onPageSizeChange(size === ALL_PAGE_SIZE ? ALL_PAGE_SIZE : Number(size))}
            icon={null}
            menuWidth={96}
            align="right"
            ariaLabel="Rows per page"
            triggerClassName="flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-primary/40 hover:text-primary"
          />
        )}

        {showPageButtons && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconChevronLeft size={16} />
            </button>
            {pageItems.map((item) => (
              typeof item === 'number' ? (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={currentPage === item ? 'page' : undefined}
                  className={`flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-semibold transition ${
                    currentPage === item
                      ? 'bg-primary text-white'
                      : 'border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
                  }`}
                >
                  {item}
                </button>
              ) : (
                <span
                  key={item}
                  className="flex h-8 min-w-8 items-center justify-center px-1 text-sm font-semibold tracking-widest text-gray-400"
                >
                  …
                </span>
              )
            ))}
            <button
              type="button"
              onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
