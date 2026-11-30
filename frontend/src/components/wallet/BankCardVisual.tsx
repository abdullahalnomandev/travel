'use client';

import { useId } from 'react';

function ChipIcon({ className = '', gradientId }) {
  return (
    <svg viewBox="0 0 48 36" className={className} aria-hidden>
      <rect x="1" y="1" width="46" height="34" rx="5" fill={`url(#${gradientId})`} stroke="#b8860b" strokeWidth="0.5" />
      <path d="M1 12h46M1 24h46M16 1v34M32 1v34" stroke="#c9a227" strokeWidth="0.75" opacity="0.6" />
      <path d="M16 12h16v12H16z" fill="none" stroke="#a67c00" strokeWidth="0.5" opacity="0.5" />
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5e6a8" />
          <stop offset="45%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#b8860b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function BankCardVisual({ payout, empty = false, onAdd, className = '' }) {
  const gradientId = useId();

  if (empty) {
    return (
      <button
        type="button"
        onClick={onAdd}
        className={`group relative mx-auto flex aspect-[1.586/1] w-full max-w-[420px] flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 p-6 text-center transition hover:border-primary/40 hover:shadow-md ${className}`}
      >
        <div className="mb-3 flex h-10 w-14 items-center justify-center rounded-md bg-gray-200/80 opacity-40">
          <ChipIcon gradientId={gradientId} className="h-8 w-11" />
        </div>
        <p className="text-sm font-semibold text-gray-600 group-hover:text-primary">Add bank card</p>
        <p className="mt-1 text-xs text-gray-400">Tap to link your payout account</p>
      </button>
    );
  }

  const lastFour = (payout?.account_number_masked ?? '••••').slice(-4);
  const displayNumber = `•••• •••• •••• ${lastFour}`;

  return (
    <div className={`relative mx-auto aspect-[1.586/1] w-full max-w-[420px] overflow-hidden rounded-2xl shadow-lg ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 via-transparent to-violet-600/20" />
      <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
      <div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative flex h-full flex-col justify-between p-5 pb-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <ChipIcon gradientId={gradientId} className="h-9 w-12 shrink-0 drop-shadow-sm sm:h-10 sm:w-14" />
          <div className="flex flex-col items-end gap-2">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-white/55" fill="none" aria-hidden>
              <path stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" d="M5.5 11.5c3-3 10-3 13 0" />
              <path stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" d="M8 14.5c2-2 6-2 8 0" />
              <path stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" d="M10.5 17c1-1 2-1 3 0" />
            </svg>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/70">
              Debit · Payout
            </span>
          </div>
        </div>

        <div className="my-3 sm:my-4">
          <p className="font-mono text-lg tracking-[0.2em] text-white/95 sm:text-xl">
            {displayNumber}
          </p>
        </div>

        <div className="flex items-end justify-between gap-4 border-t border-white/10 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-white/45">Account holder</p>
            <p className="mt-0.5 truncate text-sm font-semibold uppercase tracking-wide text-white sm:text-base">
              {payout?.account_holder ?? '—'}
            </p>
          </div>
          <div className="min-w-0 flex-1 text-right">
            <p className="text-[10px] font-medium uppercase tracking-wider text-white/45">Bank</p>
            <p className="mt-0.5 truncate text-sm font-bold text-white sm:text-base">
              {payout?.bank_name ?? '—'}
            </p>
            {payout?.routing_number && (
              <p className="mt-1 font-mono text-[10px] text-white/45">RTN {payout.routing_number}</p>
            )}
            {payout?.swift_code && (
              <p className="mt-0.5 font-mono text-[10px] text-white/45">SWIFT {payout.swift_code}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
