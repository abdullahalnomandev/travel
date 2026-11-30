/** Serialize tour booking date for `pickup` / `date` query params. */
export function bookingDateIsoForUrl(date: Date): string {
  return date.toISOString();
}

export function stripBookingDateQueryParams(
  params: URLSearchParams,
): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  next.delete("pickup");
  next.delete("date");
  return next;
}

export function applyBookingDateQueryParams(
  params: URLSearchParams,
  date: Date,
): URLSearchParams {
  const next = new URLSearchParams(params.toString());
  const iso = bookingDateIsoForUrl(date);
  next.set("pickup", iso);
  next.set("date", iso);
  return next;
}
