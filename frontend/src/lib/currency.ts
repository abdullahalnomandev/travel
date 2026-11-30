/** Checkout and display currency for the public site (USD only). */
export const CHECKOUT_CURRENCY = "USD";

export function checkoutCurrencyCode(_value?: string | null): typeof CHECKOUT_CURRENCY {
  return CHECKOUT_CURRENCY;
}

export function checkoutCurrencySymbol(): string {
  return "$";
}
