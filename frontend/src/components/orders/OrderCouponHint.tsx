import { IconTag } from '@tabler/icons-react';

function formatCurrency(value, currency = 'USD') {
  if (value == null || Number.isNaN(Number(value))) {
    return '—';
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value));
}

export default function OrderCouponHint({ order, spread = false }) {
  if (order.coupon_discount == null) {
    return null;
  }

  const amount = `-${formatCurrency(order.coupon_discount, order.currency)}`;

  if (spread) {
    return (
      <div className="flex items-center justify-between gap-3 text-xs text-emerald-600">
        <span className="inline-flex items-center gap-1">
          <IconTag className="h-3 w-3 shrink-0" />
          Coupon
        </span>
        <span className="font-medium tabular-nums">{amount}</span>
      </div>
    );
  }

  return (
    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-emerald-600">
      <IconTag className="h-3 w-3 shrink-0" />
      <span>Coupon</span>
      <span className="font-medium">{amount}</span>
    </p>
  );
}
