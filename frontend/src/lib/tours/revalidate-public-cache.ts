/**
 * Ask Next.js to drop cached public tour fetches (home page, etc.).
 * Call after admin create/update/delete/status changes.
 */
export function triggerPublicToursRevalidation() {
  if (typeof window === "undefined") return;

  const headers: HeadersInit = { "Content-Type": "application/json" };
  const secret = process.env.NEXT_PUBLIC_REVALIDATE_SECRET;
  if (secret) {
    headers["x-revalidate-secret"] = secret;
  }

  void fetch("/api/revalidate/tours", { method: "POST", headers }).catch(() => {
    /* best-effort */
  });
}
