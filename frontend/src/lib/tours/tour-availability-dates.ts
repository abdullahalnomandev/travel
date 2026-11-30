export function stripTourCalendarDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toTourDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function tourAvailabilityQueryRange(
  daysAhead = 90,
  /** Y-m-d from URL — extend the Bókun window so this day is included. */
  includeDate?: string
): {
  start: string;
  end: string;
} {
  const start = stripTourCalendarDay(new Date());
  const startStr = toTourDateValue(start);
  const end = new Date(start);
  end.setDate(end.getDate() + daysAhead);
  let endStr = toTourDateValue(end);

  if (includeDate && /^\d{4}-\d{2}-\d{2}$/.test(includeDate)) {
    if (includeDate > endStr) {
      endStr = includeDate;
    }
    if (includeDate < startStr) {
      return { start: includeDate, end: endStr };
    }
  }

  return { start: startStr, end: endStr };
}
