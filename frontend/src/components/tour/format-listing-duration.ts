/** Compact duration for listing card image badge (e.g. "50 min", "1h"). */
export function formatListingDuration(durationLabel: string): string {
  const label = durationLabel || "";
  const normalized = label
    .replace(/\bhours?\b/gi, "hour")
    .replace(/\bhrs?\b/gi, "hour")
    .replace(/\bminutes?\b/gi, "minute")
    .replace(/\bmins?\b/gi, "minute")
    .replace(/\s+and\s+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const hourMatch = normalized.match(/(\d+)\s*hour/i);
  const minMatch = normalized.match(/(\d+)\s*minute/i);
  const hours = hourMatch ? Number.parseInt(hourMatch[1], 10) : 0;
  const minutes = minMatch ? Number.parseInt(minMatch[1], 10) : 0;

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  if (minutes) return `${minutes} min`;
  return normalized || "—";
}
