"use client";

import { useMemo, useState } from "react";
import { IconLoader2 } from "@tabler/icons-react";
import type { DateRange } from "react-day-picker";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useGetUserOrdersQuery } from "@/redux/fetures/orders/orderApi";
import { mapUserOrderToBooking } from "./map-user-order";
import {
  bookingsForTab,
  filterBookings,
  filterBookingsByDateRange,
  filterBookingsByKind,
  paginateBookings,
  sortBookings,
} from "./booking-filters";
import BookingsEmptyState from "./BookingsEmptyState";
import BookingsList from "./BookingsList";
import BookingsProductFilter from "./BookingsProductFilter";
import BookingsPromoCta from "./BookingsPromoCta";
import BookingsSearchRow from "./BookingsSearchRow";
import BookingsTabs from "./BookingsTabs";
import BookingsToolbar from "./BookingsToolbar";
import type { BookingKindFilter, BookingPageSize, BookingSort, BookingTab } from "./types";

const ORDERS_PAGE_SIZE = 100;

export default function BookingsPage({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.account.bookings;
  const { token, isReady } = useAuthToken();
  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetUserOrdersQuery(
    { per_page: ORDERS_PAGE_SIZE },
    { skip: !token },
  );

  const [tab, setTab] = useState<BookingTab>("all");
  const [kindFilter, setKindFilter] = useState<BookingKindFilter>("all");
  const [query, setQuery] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [appliedDateRange, setAppliedDateRange] = useState<DateRange | undefined>(undefined);
  const [pageSize, setPageSize] = useState<BookingPageSize>(10);
  const [sortBy, setSortBy] = useState<BookingSort>("upcomingFirst");

  const allBookings = useMemo(() => {
    const rows = (data?.data ?? []) as Record<string, unknown>[];
    return rows.map(mapUserOrderToBooking);
  }, [data?.data]);

  const { visibleBookings, totalCount } = useMemo(() => {
    const forTab = bookingsForTab(allBookings, tab);
    const byKind = filterBookingsByKind(forTab, kindFilter);
    const byText = filterBookings(byKind, query);
    const byDate = filterBookingsByDateRange(byText, appliedDateRange);
    const sorted = sortBookings(byDate, sortBy);
    return {
      totalCount: sorted.length,
      visibleBookings: paginateBookings(sorted, pageSize),
    };
  }, [allBookings, tab, kindFilter, query, appliedDateRange, sortBy, pageSize]);

  const showLoading = !isReady || (Boolean(token) && (isLoading || isFetching));

  return (
    <div className="space-y-8">
      <BookingsTabs dict={dict} active={tab} onChange={setTab} />
      <BookingsProductFilter dict={dict} active={kindFilter} onChange={setKindFilter} />
      <BookingsSearchRow
        dict={dict}
        lang={lang}
        query={query}
        onQueryChange={setQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onDateSearch={() => setAppliedDateRange(dateRange)}
      />
      <BookingsToolbar
        dict={dict}
        count={totalCount}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        sortBy={sortBy}
        onSortByChange={setSortBy}
      />
      <div
        key={`${tab}-${kindFilter}-${sortBy}-${pageSize}`}
        className="animate-bookings-tab-panel"
      >
        {!token && isReady ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-12 text-center">
            <p className="text-sm text-zinc-600 sm:text-base">{t.signInRequired}</p>
          </div>
        ) : showLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
            <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
            <span className="text-sm">{t.loading}</span>
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50/80 px-4 py-12 text-center">
            <p className="text-sm text-red-800">{t.loadError}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 cursor-pointer text-sm font-semibold text-red-900 underline underline-offset-2"
            >
              {t.retry}
            </button>
          </div>
        ) : totalCount > 0 ? (
          <BookingsList dict={dict} lang={lang} items={visibleBookings} />
        ) : (
          <BookingsEmptyState dict={dict} />
        )}
      </div>
      <BookingsPromoCta dict={dict} lang={lang} />
    </div>
  );
}
