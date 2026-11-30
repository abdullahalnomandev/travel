/** Keep list order from `base`; when `allowed` is set, only labels present in both. */
export function intersectLocationLists(
  base: string[],
  allowed: string[] | undefined,
  /** When true, an empty `allowed` list yields [] (date-filtered facets). */
  strict = false,
): string[] {
  if (!allowed?.length) return strict ? [] : base;
  const allowedSet = new Set(allowed);
  const filtered = base.filter((label) => allowedSet.has(label));
  return filtered.length > 0 ? filtered : allowed;
}
