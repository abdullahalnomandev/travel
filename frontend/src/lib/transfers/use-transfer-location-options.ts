"use client";

import { useCallback, useMemo } from "react";
import { intersectLocationLists } from "@/lib/transfers/intersect-location-lists";
import { isTransferPickupDayDisabled as isBookableDayDisabled } from "@/lib/transfers/transfer-pickup-calendar";
import {
  useGetTransferBookingFacetsQuery,
  useGetTransferFromLocationsQuery,
  useGetTransferRouteDatesQuery,
  useGetTransferToLocationsQuery,
  useGetTourFacetsQuery,
} from "@/redux/fetures/tours/publicToursApi";

function normalizeLocationList(value: unknown, fallback: string[] = []): string[] {
  const primary = Array.isArray(value) ? value : fallback;
  return primary.filter((loc): loc is string => typeof loc === "string" && loc.trim() !== "");
}

export type TransferBookingFacetFilters = {
  /** Full pickup label — only after user picks from the list (not while typing). */
  committedFrom?: string;
  committedTo?: string;
  date?: string;
  direction?: "outbound" | "return";
  minDate?: string;
  /** One-way route: wait for from + to before enabling calendar days. Hourly: set false. */
  requireCompleteRoute?: boolean;
  /** Home hero: pick a date before from/to; days still limited to bookable dates. */
  allowDateBeforeRoute?: boolean;
};

/** Published transfer places (synced DB), with optional route/date cross-filter. */
export function useTransferLocationOptions(
  initialLocations: string[] = [],
  facetFilters?: TransferBookingFacetFilters
) {
  const { data: tourFacets, isLoading: tourFacetsLoading } = useGetTourFacetsQuery();

  const { data: fromApi, isLoading: fromLoading } = useGetTransferFromLocationsQuery();

  const committedFrom = facetFilters?.committedFrom?.trim() || undefined;
  const committedTo = facetFilters?.committedTo?.trim() || undefined;

  const date = facetFilters?.date?.trim() || undefined;

  const { data: toApi, isLoading: toLoading } = useGetTransferToLocationsQuery(
    { from: committedFrom ?? "", date },
    { skip: !committedFrom }
  );

  const routeFromEarly = (facetFilters?.direction ?? "outbound") === "return" ? committedTo : committedFrom;
  const routeToEarly = (facetFilters?.direction ?? "outbound") === "return" ? committedFrom : committedTo;
  const routeCompleteEarly = Boolean(routeFromEarly && routeToEarly);

  /** Bookable calendar days (no pickup-date filter — keeps full date list on hero). */
  const calendarFacetArgs = useMemo(() => {
    const args: { location?: string; date?: string } = {};
    if (committedFrom) args.location = committedFrom;
    return args;
  }, [committedFrom]);

  /** Locations available on the selected pickup day (cross-filter). */
  const dateLocationFacetArgs = useMemo(() => {
    if (!date) return undefined;
    const args: { location?: string; date: string } = { date };
    if (committedFrom) args.location = committedFrom;
    return args;
  }, [committedFrom, date]);

  const skipLegacyFacets = routeCompleteEarly && !date;

  const { data: legacyFacets, isLoading: legacyLoading } = useGetTransferBookingFacetsQuery(calendarFacetArgs, {
    skip: skipLegacyFacets,
  });

  const { data: dateLocationFacets, isLoading: dateLocationLoading } = useGetTransferBookingFacetsQuery(
    dateLocationFacetArgs ?? {},
    {
      skip: skipLegacyFacets || !dateLocationFacetArgs,
    }
  );

  /** Bókun pickup places (place_type=pickup) for published transfers only. */
  const fromLocations = useMemo(() => {
    const api = normalizeLocationList(fromApi?.locations);
    let base: string[];
    if (api.length > 0) base = api;
    else {
      const fromBooking = normalizeLocationList(undefined, initialLocations);
      if (fromBooking.length > 0) base = fromBooking;
      else base = normalizeLocationList(tourFacets?.transfer_locations);
    }
    if (date) {
      if (dateLocationLoading) return base;
      return intersectLocationLists(base, dateLocationFacets?.locations, true);
    }
    return base;
  }, [
    fromApi?.locations,
    initialLocations,
    tourFacets?.transfer_locations,
    date,
    dateLocationFacets?.locations,
    dateLocationLoading,
  ]);

  /** Bókun drop-off places for the selected pickup (place_type=dropoff). */
  const toLocations = useMemo(() => {
    if (!committedFrom) return [];
    return normalizeLocationList(toApi?.locations);
  }, [committedFrom, toApi?.locations]);

  const direction = facetFilters?.direction ?? "outbound";
  const routeFrom = direction === "return" ? committedTo : committedFrom;
  const routeTo = direction === "return" ? committedFrom : committedTo;

  const minDate = facetFilters?.minDate?.trim() || undefined;

  const { data: routeDates, isLoading: datesLoading } = useGetTransferRouteDatesQuery(
    {
      from: routeFrom ?? "",
      to: routeTo ?? "",
      direction,
      min_date: minDate,
    },
    { skip: !routeFrom || !routeTo }
  );

  const transferLocations = committedFrom ? toLocations : fromLocations;

  const transferLocationsLoading =
    ((fromLoading || tourFacetsLoading) && fromLocations.length === 0 && initialLocations.length === 0) ||
    (Boolean(date) && dateLocationLoading);

  const bookableDates = useMemo(() => {
    if (routeFrom && routeTo) {
      return Array.isArray(routeDates?.dates)
        ? routeDates.dates.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
        : [];
    }

    const raw = legacyFacets?.dates;
    return Array.isArray(raw)
      ? raw.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
  }, [routeFrom, routeTo, routeDates?.dates, legacyFacets?.dates]);

  const calendarFacetsLoading = datesLoading || legacyLoading || (committedFrom ? toLoading : false);

  const bookingFacetsLoading = calendarFacetsLoading;

  const requireCompleteRoute = facetFilters?.requireCompleteRoute ?? true;
  const allowDateBeforeRoute = facetFilters?.allowDateBeforeRoute ?? false;
  const routeReadyForDates = allowDateBeforeRoute
    ? true
    : requireCompleteRoute
      ? Boolean(routeFrom && routeTo)
      : Boolean(committedFrom);

  const isTransferPickupDayDisabled = useCallback(
    (day: Date) =>
      isBookableDayDisabled(day, {
        routeReady: routeReadyForDates,
        loading: bookingFacetsLoading,
        bookableDates,
        allowFutureWhileLoading: allowDateBeforeRoute,
      }),
    [routeReadyForDates, bookingFacetsLoading, bookableDates, allowDateBeforeRoute]
  );

  return {
    fromLocations,
    toLocations,
    transferLocations,
    transferLocationsLoading,
    bookableDates,
    bookingFacetsLoading,
    dateLocationFacetsLoading: dateLocationLoading,
    isTransferPickupDayDisabled,
    routeDatesMessage: routeDates?.message,
  };
}
