/** Google Analytics measurement ID (e.g. G-XXXXXXXX). Set via env, not admin SEO. */
export function getGoogleAnalyticsMeasurementId(): string {
  const raw =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID ||
    "";
  return raw.trim();
}
