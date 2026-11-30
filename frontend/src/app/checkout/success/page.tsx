import CheckoutSuccessPageClient from "./CheckoutSuccessPageClient";

/** Stripe success_url hits `/checkout/success` (no locale prefix). */
export default function CheckoutSuccessRootPage() {
  return <CheckoutSuccessPageClient />;
}
