export type PromotionalTag = {
  text: string;
  color: string;
};

const DEFAULT_COLOR = "#E11D48";

export function parsePromotionalTag(
  tour: Record<string, unknown>,
): PromotionalTag | undefined {
  const raw = tour.promotional_tag;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    const text = String(tour.promo_ribbon_text ?? "").trim();
    const color = String(tour.promo_ribbon_color ?? "").trim();
    if (text) {
      return { text, color: color || DEFAULT_COLOR };
    }
    return undefined;
  }

  const row = raw as Record<string, unknown>;
  const text = String(row.text ?? "").trim();
  if (!text) return undefined;

  const color = String(row.color ?? "").trim();

  return { text, color: color || DEFAULT_COLOR };
}
