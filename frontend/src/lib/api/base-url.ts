/** Laravel API base (includes `/api`). Safe for server and client. */
export function getApiBaseUrl() {
  const raw =
    (typeof window === "undefined" ? process.env.API_URL : undefined) ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://127.0.0.1:8000/api";

  const normalized = raw.replace(/\/$/, "");
  return normalized.endsWith("/api") ? normalized : `${normalized}/api`;
}
