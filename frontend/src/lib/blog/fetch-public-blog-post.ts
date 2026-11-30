import { getApiBaseUrl } from "@/lib/api/base-url";

export async function fetchPublicBlogPostBySlug(
  slug: string,
): Promise<Record<string, unknown> | null> {
  const clean = slug.trim();
  if (!clean) return null;

  const url = `${getApiBaseUrl()}/blog/posts/${encodeURIComponent(clean)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
  });

  if (res.status === 404) return null;
  if (!res.ok) return null;

  const json = await res.json();
  const data = json?.data ?? json;
  if (!data || typeof data !== "object") return null;
  return data as Record<string, unknown>;
}
