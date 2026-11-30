"use client";

import { Search } from "lucide-react";
import type { DateRange } from "react-day-picker";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import BookingsDateRangeField from "./BookingsDateRangeField";
import BookingsSearchField from "./BookingsSearchField";

export default function BookingsSearchRow({
  dict,
  lang,
  query,
  onQueryChange,
  dateRange,
  onDateRangeChange,
  onDateSearch,
}: {
  dict: Dictionary;
  lang: Locale;
  query: string;
  onQueryChange: (value: string) => void;
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
  onDateSearch: () => void;
}) {
  const t = dict.account.bookings;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_minmax(280px,440px)]">
      <BookingsSearchField
        icon={Search}
        value={query}
        onChange={onQueryChange}
        placeholder={t.searchPlaceholder}
        searchLabel={t.searchButton}
      />
      <BookingsDateRangeField
        dict={dict}
        lang={lang}
        range={dateRange}
        onRangeChange={onDateRangeChange}
        onSearch={onDateSearch}
      />
    </div>
  );
}
