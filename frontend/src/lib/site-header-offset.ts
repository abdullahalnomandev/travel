/** Fixed site header clearance — keep in sync with `--site-header-offset` in globals.css */
export const siteHeaderOffset = {
  main: "pt-[var(--site-header-offset)]",
  stickyTop: "top-[var(--site-header-offset)]",
  tourShell: "relative -mt-[var(--site-header-offset)] min-h-[100dvh] pt-[var(--site-header-offset)]",
} as const;
