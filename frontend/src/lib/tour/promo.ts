export type PromoResult = { ok: true; code: string; discount: number; label: string } | { ok: false; message: string };

/** Demo promo codes — replace with API validation later */
const PROMOS: Record<
  string,
  { type: "percent"; value: number; label: string } | { type: "fixed"; value: number; label: string }
> = {
  WELCOME10: { type: "percent", value: 10, label: "10% off" },
  ROME15: { type: "fixed", value: 15, label: "$15 off" },
  SUMMER5: { type: "fixed", value: 5, label: "$5 off" },
};

export function applyTourPromoCode(subtotal: number, rawCode: string, invalidMessage: string): PromoResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: invalidMessage };
  }
  const promo = PROMOS[code];
  if (!promo) {
    return { ok: false, message: invalidMessage };
  }
  let discount = promo.type === "percent" ? Math.round((subtotal * promo.value) / 100) : promo.value;
  discount = Math.min(discount, subtotal);
  if (discount <= 0) {
    return { ok: false, message: invalidMessage };
  }
  return { ok: true, code, discount, label: promo.label };
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function formatCardExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
