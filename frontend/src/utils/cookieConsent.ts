import { getGoogleAnalyticsMeasurementId } from "@/lib/analytics/google-analytics-id";

export const COOKIE_CONSENT_UPDATED_EVENT = "cookie-consent-updated";

export const STORAGE_KEY = "cookie_consent";

export const CONSENT_CATEGORIES = [
  {
    key: "necessary",
    label: "Strictly Necessary",
    description:
      "Required for the site to function — login sessions, security, booking steps, and remembering your cookie choice. Always on.",
    locked: true,
  },
  {
    key: "functional",
    label: "Functional",
    description: "Remembers preferences like language or other settings across visits.",
    locked: false,
  },
  {
    key: "analytics",
    label: "Analytics",
    description: "Helps us understand how visitors use the site so we can improve it.",
    locked: false,
  },
  {
    key: "marketing",
    label: "Marketing",
    description:
      "Used to measure and personalize ads (e.g. Google Ads, Meta, TikTok) where those tools are enabled.",
    locked: false,
  },
] as const;

export type ConsentCategoryKey = (typeof CONSENT_CATEGORIES)[number]["key"];

export const DEFAULT_CONSENT: Record<ConsentCategoryKey, boolean> = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
};

function isFunctionalConsentCategoryActive() {
  return Boolean(process.env.NEXT_PUBLIC_ENABLE_FUNCTIONAL_COOKIES === "true");
}

function isMarketingConsentCategoryActive() {
  const meta = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  const tiktok = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID?.trim();
  return Boolean(meta || tiktok);
}

function isAnalyticsConsentCategoryActive() {
  return Boolean(getGoogleAnalyticsMeasurementId());
}

/** All categories for the preference UI (policy lists four; choices are always recorded). */
export function getConsentCategoriesForUi() {
  return [...CONSENT_CATEGORIES];
}

/** Optional categories that have a live script/integration on this build. */
export function getActiveOptionalCategoryKeys(): ConsentCategoryKey[] {
  const active: ConsentCategoryKey[] = [];
  if (isFunctionalConsentCategoryActive()) active.push("functional");
  if (isAnalyticsConsentCategoryActive()) active.push("analytics");
  if (isMarketingConsentCategoryActive()) active.push("marketing");
  return active;
}

export function hasOptionalConsentCategories() {
  return CONSENT_CATEGORIES.some((c) => !c.locked);
}

function normalizeConsent(input: Partial<Record<ConsentCategoryKey, boolean>> | null) {
  return { ...DEFAULT_CONSENT, ...input, necessary: true };
}

export function loadConsent(): Record<ConsentCategoryKey, boolean> | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<ConsentCategoryKey, boolean>>;
    return normalizeConsent(parsed);
  } catch {
    return null;
  }
}

export function saveConsent(consent: Partial<Record<ConsentCategoryKey, boolean>>) {
  if (typeof window === "undefined") return normalizeConsent(consent);

  const payload = {
    ...normalizeConsent(consent),
    decidedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Private browsing — consent may not persist.
  }

  window.dispatchEvent(new Event(COOKIE_CONSENT_UPDATED_EVENT));

  return payload;
}

export function hasConsent(category: ConsentCategoryKey) {
  if (category === "necessary") return true;
  if (!getActiveOptionalCategoryKeys().includes(category)) return false;
  return Boolean(loadConsent()?.[category]);
}
