import { cn } from "@/lib/utils";

export type ListedProductDiscount = {
  type?: string;
  value?: number;
  amount?: number;
};

function formatAmount(value: number) {
  return Number(value).toLocaleString(undefined, {
    maximumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
  });
}

export function hasListedDiscount(
  price: number | null | undefined,
  originalPrice?: number | null,
) {
  const sale = Number(price ?? 0);
  const original = Number(originalPrice ?? 0);
  return original > sale && sale > 0;
}

export function listedDiscountPercent(
  price: number | null | undefined,
  originalPrice?: number | null,
) {
  if (!hasListedDiscount(price, originalPrice)) return 0;
  return Math.max(
    1,
    Math.round((1 - Number(price) / Number(originalPrice)) * 100),
  );
}

/** Label shoppers see — matches admin discount type (%, flat $), not effective %. */
export function formatListedDiscountLabel(
  discount: ListedProductDiscount | null | undefined,
  currency = "$",
  fallbackPercent?: number,
): string | null {
  const type = String(discount?.type ?? "").toLowerCase();
  if (type === "percentage") {
    const v = Number(discount?.value ?? 0);
    if (v > 0) return `${Math.round(v)}% off`;
  }
  if (type === "flat") {
    const dollars = Number(discount?.value ?? discount?.amount ?? 0);
    if (dollars > 0) {
      return `${currency}${formatAmount(dollars)} off`;
    }
  }
  if (fallbackPercent != null && fallbackPercent > 0) {
    return `${fallbackPercent}% off`;
  }
  return null;
}

export function listedSaveAmount(
  price: number,
  originalPrice?: number | null,
): number {
  if (!hasListedDiscount(price, originalPrice)) return 0;
  return Math.max(0, Number(originalPrice) - Number(price));
}

/**
 * Image pill from admin discount only — percentage → "10% OFF", flat → "$100 OFF".
 * Never derives % from price for flat discounts.
 */
export function formatAdminDiscountImageBadge(
  discount: ListedProductDiscount | null | undefined,
  currency = "$",
): string | null {
  const type = String(discount?.type ?? "").toLowerCase();
  if (type === "percentage") {
    const v = Number(discount?.value ?? 0);
    if (v > 0) return `${Math.round(v)}% OFF`;
  }
  if (type === "flat") {
    const dollars = Number(discount?.value ?? discount?.amount ?? 0);
    if (dollars > 0) {
      return `${currency}${formatAmount(dollars)} OFF`;
    }
  }
  return null;
}

/** Listing card price block — with/without discount rows per design. */
export function ListedPriceCardRow({
  price,
  originalPrice,
  currency = "$",
  className,
  discount,
}: {
  price: number;
  originalPrice?: number | null;
  currency?: string;
  className?: string;
  /** Admin discount type — shows as a pill beside the price when on sale. */
  discount?: ListedProductDiscount | null;
}) {
  const onSale = hasListedDiscount(price, originalPrice);
  const save = listedSaveAmount(price, originalPrice);
  const discountPill =
    onSale && discount?.type
      ? formatListedDiscountLabel(discount, currency)
      : null;

  return (
    <div
      className={cn(
        "mt-3 flex min-h-[3.25rem] items-end justify-between gap-3 border-t border-zinc-100 pt-3",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col items-start gap-0.5">
        <span
          className={cn(
            "text-xs font-medium leading-none",
            onSale
              ? "text-zinc-400 line-through decoration-zinc-400/90"
              : "invisible select-none",
          )}
          aria-hidden={!onSale}
        >
          {onSale
            ? `${currency}${formatAmount(Number(originalPrice))}`
            : `${currency}0`}
        </span>
        <span className="text-xl font-bold leading-none tracking-tight text-zinc-900">
          {currency}
          {formatAmount(Number(price))}
        </span>
      </div>
      {discountPill ? (
        <span className="shrink-0 rounded-full bg-gold-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
          {discountPill}
        </span>
      ) : onSale && save > 0 ? (
        <span className="shrink-0 rounded-full border border-gold-600/30 bg-gold-100 px-2.5 py-1 text-[11px] font-semibold text-gold-700">
          Save {currency}
          {formatAmount(save)}
        </span>
      ) : null}
    </div>
  );
}

export default function ListedPrice({
  price,
  originalPrice,
  currency = "",
  className,
  originalClassName,
  badgeClassName,
  discount,
  stacked = false,
  showPercent = true,
}: {
  price: number;
  originalPrice?: number | null;
  currency?: string;
  className?: string;
  originalClassName?: string;
  badgeClassName?: string;
  discount?: ListedProductDiscount | null;
  /** Vertical stack — better on narrow listing cards (232px). */
  stacked?: boolean;
  showPercent?: boolean;
}) {
  const showOriginal = hasListedDiscount(price, originalPrice);
  const effectivePercent = listedDiscountPercent(price, originalPrice);
  const discountLabel =
    showOriginal && showPercent
      ? formatListedDiscountLabel(
        discount,
        currency,
        discount?.type ? undefined : effectivePercent,
      )
      : null;

  const originalEl = showOriginal ? (
    <span
      className={cn(
        "text-[11px] font-medium text-zinc-400 line-through decoration-zinc-400/90",
        originalClassName,
      )}
    >
      {currency}
      {formatAmount(Number(originalPrice))}
    </span>
  ) : null;

  const saleEl = (
    <span className={className}>
      {currency}
      {formatAmount(Number(price))}
    </span>
  );

  const badgeEl =
    discountLabel != null ? (
      <span
        className={cn(
          "inline-flex shrink-0 items-center rounded-md bg-green-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white",
          badgeClassName,
        )}
      >
        {discountLabel}
      </span>
    ) : null;

  if (stacked && showOriginal) {
    return (
      <span className="flex w-full min-w-0 flex-col items-start gap-1">
        {originalEl}
        <span className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {saleEl}
          {badgeEl}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
      {originalEl}
      {saleEl}
      {badgeEl}
    </span>
  );
}
