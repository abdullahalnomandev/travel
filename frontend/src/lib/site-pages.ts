import { getApiBaseUrl } from "@/lib/api/base-url";

export const SITE_PAGE_SLUGS = [
  "about",
  "terms",
  "booking-cancellation",
  "privacy",
  "cookies",
  "cookie-preferences",
] as const;

export type SitePageSlug = (typeof SITE_PAGE_SLUGS)[number];

export type SitePage = {
  id: number;
  slug: SitePageSlug;
  title: string;
  body: string | null;
  meta_title: string | null;
  meta_description: string | null;
  is_published?: boolean;
  updated_at?: string;
};

export const SITE_PAGE_FOOTER_PATHS: Record<SitePageSlug, string> = {
  about: "/legal/about",
  terms: "/legal/terms",
  "booking-cancellation": "/legal/booking-cancellation",
  privacy: "/legal/privacy",
  cookies: "/legal/cookies",
  "cookie-preferences": "/legal/cookie-preferences",
};

export function isSitePageSlug(value: string): value is SitePageSlug {
  return (SITE_PAGE_SLUGS as readonly string[]).includes(value);
}

export function parseSitePagePayload(json: unknown): SitePage | null {
  if (!json || typeof json !== "object") return null;
  const record = json as Record<string, unknown>;
  const data = (record.data ?? json) as Record<string, unknown>;
  if (!data || typeof data !== "object" || typeof data.slug !== "string") return null;
  return data as SitePage;
}

/** Public legal pages are static in the frontend until admin Site pages is re-enabled. */
export const USE_STATIC_SITE_PAGES = true;

export async function fetchPublicSitePage(slug: SitePageSlug): Promise<SitePage | null> {
  if (USE_STATIC_SITE_PAGES) {
    const { getStaticSitePage } = await import("@/lib/site-pages-static");
    return getStaticSitePage(slug);
  }

  const url = `${getApiBaseUrl()}/site-pages/${encodeURIComponent(slug)}`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (res.status === 404) return null;
    if (!res.ok) return null;

    const json = await res.json();
    return parseSitePagePayload(json);
  } catch {
    return null;
  }
}
