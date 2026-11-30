/** Default site identity (matches `en` dictionary hero). */
export const SITE_BRAND = {
  name: "Nordova Travels",
  tagline: "Hotels & Stays",
} as const;

export const SITE_LOGO = {
  src: "/nordova-travels.logo.svg",
  /** White wordmark + gold mark for dark backgrounds (transparent). */
  srcOnDark: "/nordova-travels.logo-on-dark.svg",
  alt: "Nordova Travels",
} as const;

/** Fits Header `py-0` row; light + dark SVGs share viewBox `0 27.5 50 42`. */
export const NAV_LOGO_CLASSNAME =
  "block h-[5.25rem] w-full max-w-none object-contain object-left sm:h-[5.75rem]";

export const NAV_LOGO_LINK_CLASSNAME =
  "inline-flex shrink-0 items-center overflow-visible leading-none";

/** Fixed slot (viewBox 50×42) — same layout box transparent + scrolled. */
export const NAV_LOGO_SLOT_CLASSNAME =
  "relative block h-[5.25rem] w-[6.25rem] shrink-0 sm:h-[5.75rem] sm:w-[6.85rem]";

export const NAV_LOGO_LAYER_CLASSNAME =
  "pointer-events-none absolute inset-y-0 left-0 w-full";

/** Minimal filters so light/dark marks don’t shift perceived size. */
export const NAV_LOGO_ON_LIGHT_CLASSNAME = "contrast-[1.1] saturate-[1.08]";

export const NAV_LOGO_ON_DARK_CLASSNAME =
  "contrast-[1.1] saturate-[1.08] drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]";

/** Admin sidebar brand strip — height matches `--admin-header-desktop`. */
export const ADMIN_SIDEBAR_LOGO_CLASSNAME =
  "block h-[4.5rem] w-auto max-w-[min(100%,268px)] object-contain object-center contrast-[1.38] saturate-[1.32] brightness-[0.95] lg:h-[5.25rem]";

export const ADMIN_SIDEBAR_LOGO_COLLAPSED_CLASSNAME =
  "block h-11 w-11 shrink-0 object-contain object-center contrast-[1.38] saturate-[1.32]";

/** Footer mark on dark backgrounds (transparent white + gold SVG). */
export const FOOTER_LOGO_CLASSNAME =
  "block h-[5.25rem] w-auto max-w-[min(100%,380px)] object-contain object-left sm:h-[6rem] sm:max-w-[440px] lg:h-[6.75rem] lg:max-w-[480px] contrast-[1.22] brightness-[1.12] saturate-[1.18]";

/** Short company line shown in the site footer (not full legal disclosure). */
export const FOOTER_COMPANY = {
  legalName: "Nordova Travel ehf.",
  kennitala: "6608251180",
} as const;

/** Icelandic Tourist Board day-tour authorization badge (footer). */
export const FOOTER_DAY_TOUR_LICENSE = {
  badgeSrc: "/fleet/nordova-sub-logo.png",
  badgeAlt: "Ferðamálastofa authorized day tour provider — license 2025-076",
} as const;
