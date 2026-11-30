import { siteHeaderOffset } from "@/lib/site-header-offset";

/** Shared tour routes: sit flush under fixed site header */
export function tourPageShell(bgClass: string) {
  return `${siteHeaderOffset.tourShell} w-full min-w-0 overflow-x-clip ${bgClass}`;
}

export const TOUR_BG_LISTING = "bg-zinc-100/80";
export const TOUR_BG_DETAIL = "bg-stone-50";

export const TOUR_PANEL = "rounded-2xl border border-zinc-200/90 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)]";

/** Single filter block in tour listing sidebar (stacked on page gray bg). */
export const TOUR_FILTER_CARD =
  "rounded-2xl border border-zinc-100 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:p-6";

export const TOUR_SIDEBAR_STICKY = "lg:sticky lg:top-[calc(var(--site-header-offset)+1rem)]";
