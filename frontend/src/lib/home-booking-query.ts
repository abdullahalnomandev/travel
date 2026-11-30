import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export type HomeBookingTab = "transfer" | "tour";
export type HomeTransferMode = "route" | "hourly";

export type HomeBookingQuery = {
  tab: HomeBookingTab;
  mode: HomeTransferMode;
};

export function readHomeBookingQuery(
  searchParams: URLSearchParams | ReadonlyURLSearchParamsLike,
): HomeBookingQuery {
  const tab: HomeBookingTab =
    searchParams.get("tab") === "tour" ? "tour" : "transfer";
  const mode =
    tab === "transfer" && searchParams.get("mode") === "hourly"
      ? "hourly"
      : "route";
  return { tab, mode };
}

type ReadonlyURLSearchParamsLike = {
  get(name: string): string | null;
};

export function homeBookingSearchString(
  next: Partial<HomeBookingQuery>,
): string {
  const tab = next.tab ?? "transfer";
  const mode = next.mode ?? "route";
  const q = new URLSearchParams();

  if (tab === "tour") {
    q.set("tab", "tour");
    return q.toString();
  }

  if (mode === "hourly") {
    q.set("tab", "transfer");
    q.set("mode", "hourly");
    return q.toString();
  }

  q.set("tab", "transfer");
  return q.toString();
}

export function replaceHomeBookingQuery(
  pathname: string,
  router: AppRouterInstance,
  next: Partial<HomeBookingQuery>,
) {
  const query = homeBookingSearchString(next);
  const url = query ? `${pathname}?${query}` : pathname;
  router.replace(url, { scroll: false });
}

export function homeBookingQueryActive(
  searchParams: URLSearchParams | ReadonlyURLSearchParamsLike,
) {
  return searchParams.get("tab") !== null || searchParams.get("mode") !== null;
}

export type HomeRideNav = "airport" | "city" | "hourly";

export function homeBookingFromRideNav(ride: HomeRideNav): HomeBookingQuery {
  if (ride === "hourly") {
    return { tab: "transfer", mode: "hourly" };
  }
  return { tab: "transfer", mode: "route" };
}
