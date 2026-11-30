'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  buildTourSearchParams,
  DEFAULT_TOUR_SEARCH,
  filtersToApiParams,
  parseDurations,
  parseRatings,
  parseTourSearchParams,
} from '@/utils/tourSearch';

export function useTourSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => parseTourSearchParams(searchParams), [searchParams]);

  const apiParams = useMemo(() => filtersToApiParams(filters), [filters]);

  const sidebarFilters = useMemo(() => ({
    price: [
      filters.min_price ? Number(filters.min_price) : null,
      filters.max_price ? Number(filters.max_price) : null,
    ],
    reviews: parseRatings(filters.ratings),
    durations: parseDurations(filters.durations),
  }), [filters]);

  const updateFilters = useCallback((patch, options = {}) => {
    const next = {
      ...filters,
      ...patch,
    };

    if (!options.keepPage) {
      next.page = '1';
    }

    const params = buildTourSearchParams(next);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [filters, pathname, router]);

  const resetFilters = useCallback(() => {
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  return {
    filters,
    apiParams,
    sidebarFilters,
    updateFilters,
    resetFilters,
  };
}

export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export { DEFAULT_TOUR_SEARCH };
