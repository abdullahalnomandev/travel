'use client';

import { useRef } from 'react';
import { IconCalendar } from '@tabler/icons-react';

const controlClass =
  'rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

const dateInputClass =
  'w-[7.25rem] shrink-0 cursor-pointer border-0 bg-transparent py-2 text-sm text-gray-700 outline-none focus:ring-0 [appearance:textfield] [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-inner-spin-button]:hidden';

export function openNativeDatePicker(input) {
  if (!input) return;
  try {
    if (typeof input.showPicker === 'function') {
      input.showPicker();
      return;
    }
  } catch {
    // showPicker can throw if not allowed; fall through to focus.
  }
  input.focus();
}

export default function WalletDateRangeField({ dateFrom, onDateFromChange, dateTo, onDateToChange }) {
  const dateFromRef = useRef(null);
  const dateToRef = useRef(null);

  return (
    <div className={`${controlClass} flex shrink-0 items-center gap-1 px-1.5 py-0.5`}>
      <button
        type="button"
        onClick={() => openNativeDatePicker(dateFromRef.current)}
        className="ml-0.5 shrink-0 rounded p-0.5 text-gray-400 transition hover:text-gray-600"
        aria-label="Open start date picker"
      >
        <IconCalendar className="h-4 w-4" aria-hidden />
      </button>
      <input
        ref={dateFromRef}
        type="date"
        value={dateFrom}
        onChange={(e) => onDateFromChange(e.target.value)}
        onClick={(e) => openNativeDatePicker(e.currentTarget)}
        aria-label="From date"
        className={dateInputClass}
      />
      <span className="shrink-0 text-xs text-gray-300" aria-hidden>–</span>
      <input
        ref={dateToRef}
        type="date"
        value={dateTo}
        onChange={(e) => onDateToChange(e.target.value)}
        onClick={(e) => openNativeDatePicker(e.currentTarget)}
        aria-label="To date"
        className={dateInputClass}
      />
    </div>
  );
}
