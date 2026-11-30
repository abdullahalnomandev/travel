'use client';

import { useState } from 'react';
import { IconGift, IconChevronRight, IconLoader2, IconTag } from '@tabler/icons-react';
import { useValidateCouponMutation } from '@/redux/fetures/orders/orderApi';
import { getCouponApplyErrorMessage } from '@/utils/apiError';

export default function TourCouponApply({
  tourId,
  tourOptionId,
  tourDate = '',
  startTimeId = null,
  adults = 1,
  children = 0,
  passengers = null,
  appliedCoupon,
  onApplied,
  onRemoved,
  disabled = false,
  compact = false,
}) {
  const [showInput, setShowInput] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');
  const [validateCoupon, { isLoading }] = useValidateCouponMutation();

  const handleApply = async () => {
    const code = promoCode.trim();

    if (!code) {
      setPromoError('Enter a coupon code.');
      return;
    }

    if (!tourOptionId) {
      setPromoError('Select a tour option first.');
      return;
    }

    setPromoError('');

    try {
      const result = await validateCoupon({
        code,
        tour_id: tourId,
        tour_option_id: tourOptionId,
        ...(tourDate ? { tour_date: tourDate } : {}),
        ...(startTimeId ? { bokun_start_time_id: Number(startTimeId) } : {}),
        ...(Array.isArray(passengers) && passengers.length
          ? { passengers }
          : { adults, children }),
      }).unwrap();

      onApplied?.(result);
      setShowInput(false);
      setPromoCode('');
    } catch (error) {
      setPromoError(getCouponApplyErrorMessage(error, 'Invalid coupon code.'));
    }
  };

  if (disabled) {
    return null;
  }

  if (appliedCoupon) {
    return (
      <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 ${compact ? 'p-3' : 'p-4'}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <IconTag size={16} stroke={2} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Coupon applied</p>
              <p className="truncate font-mono text-sm font-bold text-emerald-900">{appliedCoupon.code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onRemoved?.();
              setPromoError('');
              setPromoCode('');
            }}
            className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Remove
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? '' : 'mt-1'}>
      {!showInput ? (
        <button
          type="button"
          onClick={() => setShowInput(true)}
          className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary/5 px-4 py-3 text-left text-[13px] font-semibold text-primary transition hover:border-primary/50 hover:bg-primary/10"
        >
          <IconGift size={17} stroke={2} className="shrink-0" />
          <span className="flex-1">Have a promo code?</span>
          <IconChevronRight size={15} stroke={2} className="shrink-0 opacity-70" />
        </button>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-[13px] font-bold text-zinc-900">Apply coupon</p>
          <input
            type="text"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            placeholder="Enter promo code"
            className="w-full rounded-full border border-[var(--accent)] px-4 py-2.5 text-sm font-medium text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
          />
          {promoError && (
            <p className="mt-2 text-xs font-medium text-red-600">{promoError}</p>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setShowInput(false);
                setPromoError('');
                setPromoCode('');
              }}
              className="flex-1 cursor-pointer rounded-full border border-zinc-200 bg-white py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={isLoading}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-2.5 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <IconLoader2 size={15} className="animate-spin" />}
              {isLoading ? 'Applying...' : 'Apply'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function formatCouponMoney(cents, currency = 'USD') {
  const code = 'USD';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
  }).format(Number(cents || 0) / 100);
}
