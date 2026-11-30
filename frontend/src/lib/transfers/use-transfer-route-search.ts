"use client";

import { useMemo } from "react";
import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";
import {
  useGetTransferFromLocationsQuery,
  useGetTransferRouteDatesQuery,
  useGetTransferToLocationsQuery,
  useGetTransferQuoteQuery,
} from "@/redux/fetures/tours/publicToursApi";

export function useTransferFromLocations() {
  const { data, isLoading, isFetching } = useGetTransferFromLocationsQuery();
  const locations = useMemo(
    () => (Array.isArray(data?.locations) ? data.locations : []),
    [data?.locations],
  );

  return { locations, loading: isLoading || (isFetching && locations.length === 0) };
}

export function useTransferToLocations(from: string) {
  const trimmed = from.trim();
  const skip = trimmed === "";
  const { data, isLoading, isFetching } = useGetTransferToLocationsQuery(
    { from: trimmed },
    { skip },
  );
  const locations = useMemo(
    () => (skip ? [] : Array.isArray(data?.locations) ? data.locations : []),
    [data?.locations, skip],
  );

  return { locations, loading: !skip && (isLoading || (isFetching && locations.length === 0)) };
}

export function useTransferOutboundDates(from: string, to: string) {
  const f = from.trim();
  const t = to.trim();
  const skip = !f || !t;
  const { data, isLoading, isFetching } = useGetTransferRouteDatesQuery(
    { from: f, to: t, direction: "outbound" },
    { skip },
  );

  return {
    dates: skip ? [] : data?.dates ?? [],
    message: data?.message,
    loading: !skip && (isLoading || isFetching),
  };
}

export function useTransferReturnDates(
  from: string,
  to: string,
  departureDate: Date | undefined,
) {
  const f = from.trim();
  const t = to.trim();
  const minDate = departureDate ? transferApiDateFromDate(departureDate) : undefined;
  const skip = !f || !t || !minDate;
  const { data, isLoading, isFetching } = useGetTransferRouteDatesQuery(
    { from: f, to: t, direction: "return", min_date: minDate },
    { skip },
  );

  return {
    dates: skip ? [] : data?.dates ?? [],
    message: data?.message,
    loading: !skip && (isLoading || isFetching),
  };
}

export function useTransferQuote(input: {
  from: string;
  to: string;
  departureDate?: Date;
  returnDate?: Date;
  tripType: "one_way" | "return";
  passengers: number;
  enabled?: boolean;
}) {
  const from = input.from.trim();
  const to = input.to.trim();
  const departure = input.departureDate
    ? transferApiDateFromDate(input.departureDate)
    : "";
  const returnDate =
    input.tripType === "return" && input.returnDate
      ? transferApiDateFromDate(input.returnDate)
      : undefined;

  const skip =
    input.enabled === false
    || !from
    || !to
    || !departure
    || (input.tripType === "return" && !returnDate);

  const { data, isLoading, isFetching, isError, error } = useGetTransferQuoteQuery(
    {
      from,
      to,
      departure_date: departure,
      return_date: returnDate,
      trip_type: input.tripType,
      passengers: input.passengers,
    },
    { skip },
  );

  return {
    quote: skip ? null : data ?? null,
    loading: !skip && (isLoading || isFetching),
    isError: !skip && isError,
    error,
  };
}
