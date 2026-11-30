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

function resolveSubtotal(order) {
  if (order.subtotal != null && !Number.isNaN(Number(order.subtotal))) {
    return Number(order.subtotal);
  }

  if (order.amount != null && (order.coupon_discount != null || order.product_discount != null)) {
    return Number(order.amount)
      + Number(order.coupon_discount ?? 0)
      + Number(order.product_discount ?? 0);
  }

  return order.amount != null ? Number(order.amount) : null;
}

function resolveNetAmount(order) {
  if (order.amount != null && !Number.isNaN(Number(order.amount))) {
    return Number(order.amount);
  }

  return null;
}

function summaryToneClass(summary) {
  if (summary.tone === 'payable') {
    return 'text-emerald-600';
  }

  if (summary.amount < 0) {
    return 'text-red-500';
  }

  return 'text-indigo-600';
}

function AmountSummaryRow({ summary, currency, showTopBorder }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 text-xs font-medium ${
        showTopBorder ? 'border-t border-dashed border-gray-200 pt-1.5' : ''
      } ${summaryToneClass(summary)}`}
    >
      <span>{summary.label}</span>
      <span className="tabular-nums">{formatCurrency(summary.amount, currency)}</span>
    </div>
  );
}

function CouponLine({ order }) {
  const hasCoupon = order.coupon_discount != null && Number(order.coupon_discount) > 0;
  const hasProduct = order.product_discount != null && Number(order.product_discount) > 0;
  const code = order.coupon?.code;

  return (
    <>
      {hasProduct ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-1 text-red-500">
            <IconTag className="h-3 w-3 shrink-0" />
            Discount
          </span>
          <span className="tabular-nums font-medium text-red-500">
            −{formatCurrency(order.product_discount, order.currency)}
          </span>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className={`inline-flex items-center gap-1 ${hasCoupon ? 'text-red-500' : 'text-gray-500'}`}>
          <IconTag className="h-3 w-3 shrink-0" />
          Coupon
          {hasCoupon && code ? (
            <span className="font-normal text-gray-400">({code})</span>
          ) : null}
        </span>
        <span className={`tabular-nums font-medium ${hasCoupon ? 'text-red-500' : 'text-gray-400'}`}>
          {hasCoupon ? `−${formatCurrency(order.coupon_discount, order.currency)}` : 'N/A'}
        </span>
      </div>
    </>
  );
}

/**
 * @param {{
 *   order: {
 *     amount?: number,
 *     subtotal?: number,
 *     currency?: string,
 *     guests?: number,
 *     coupon_discount?: number | null,
 *     coupon?: { code?: string } | null,
 *   },
 *   showGuests?: boolean,
 *   summaries?: Array<{ label: string, amount: number, tone?: 'net' | 'payable' }>,
 * }} props
 */
export default function OrderListAmountCell({
  order,
  showGuests = true,
  summaries = [],
}) {
  const subtotal = resolveSubtotal(order);
  const netAmount = resolveNetAmount(order);
  const summaryRows = summaries.filter((row) => row != null && row.amount != null);

  return (
    <div className="min-w-[9.5rem]">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3 text-xs text-gray-600">
          <span>Net amount</span>
          <span className="text-sm font-semibold tabular-nums text-gray-900">
            {formatCurrency(netAmount, order.currency)}
          </span>
        </div>

        <div className="space-y-1.5 border-t border-dashed border-gray-200 pt-1.5">
          <div className="flex items-center justify-between gap-3 text-xs text-gray-500">
            <span>List price</span>
            <span className="tabular-nums">{formatCurrency(subtotal, order.currency)}</span>
          </div>
          <CouponLine order={order} />
          {summaryRows.map((row, index) => (
            <AmountSummaryRow
              key={`summary-${row.label}-${index}`}
              summary={row}
              currency={order.currency}
              showTopBorder={index > 0}
            />
          ))}
        </div>
      </div>
      {showGuests ? <p className="mt-1 text-xs text-gray-400">{order.guests} guests</p> : null}
    </div>
  );
}
