import { getApiBaseUrl } from "@/lib/api/base-url";

export const PUBLIC_SETTINGS_CACHE_TAG = "public-settings";

export type PublicSeoSettings = {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
};

export type PublicSettingsPayload = {
  dummyPayment?: boolean;
  siteName?: string;
  seo?: PublicSeoSettings;
  contact?: Record<string, unknown>;
  social?: Record<string, string>;
  apps?: Record<string, string>;
};

function normalizeSeo(raw: unknown): PublicSeoSettings {
  const seo = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const keywords = Array.isArray(seo.keywords)
    ? seo.keywords.map((k) => String(k).trim()).filter(Boolean)
    : [];
  return {
    metaTitle: String(seo.metaTitle ?? "").trim(),
    metaDescription: String(seo.metaDescription ?? "").trim(),
    keywords,
  };
}

export function parsePublicSettingsPayload(raw: unknown): PublicSettingsPayload {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    ...data,
    siteName: data.siteName != null ? String(data.siteName) : undefined,
    seo: normalizeSeo(data.seo),
  } as PublicSettingsPayload;
}

/** Server-safe fetch for contact, SEO defaults, analytics ID, etc. */
export async function fetchPublicSettings(): Promise<PublicSettingsPayload | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/public/settings`, {
      next: { revalidate: 60, tags: [PUBLIC_SETTINGS_CACHE_TAG] },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: unknown };
    return parsePublicSettingsPayload(json.data ?? json);
  } catch {
    return null;
  }
}
