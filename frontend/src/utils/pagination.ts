export const PAGE_SIZE = 20;

/** Rows-per-page choices offered by the table pagination control. */
export const PAGE_SIZE_OPTIONS = [20, 30, 50, 100];

/** Sentinel page size meaning "show every row". */
export const ALL_PAGE_SIZE = 'all';

/**
 * The numeric size to use for display maths. "All" means the whole result set,
 * so every row sits on page one.
 */
export function resolvePageSize(pageSize, totalItems = 0) {
  if (pageSize === ALL_PAGE_SIZE) {
    return Math.max(totalItems, 1);
  }

  return Number(pageSize) || PAGE_SIZE;
}

/**
 * Options for the rows-per-page control, with "All" last.
 */
export function pageSizeSelectOptions(options = PAGE_SIZE_OPTIONS) {
  return [
    ...options.map((size) => ({ value: size, label: String(size) })),
    { value: ALL_PAGE_SIZE, label: 'All' },
  ];
}
