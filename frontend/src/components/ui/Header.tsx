"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Building2, ChevronDown, Clock, Plane } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeLabels, locales as supportedLocales, localePath } from "@/lib/dictionaries";
import {
  homeBookingFromRideNav,
  homeBookingSearchString,
  replaceHomeBookingQuery,
  type HomeRideNav,
} from "@/lib/home-booking-query";
import { localeHref } from "@/lib/locale-href";
import { authPaths } from "@/lib/auth/paths";
import {
  sessionInitials,
  useClientSession,
} from "@/lib/auth/client-session";
import { clearAuthSession, getStoredUser, userDisplayFirstName } from "@/utils/auth";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SiteLogo from "@/components/common/site-logo";
import {
  NAV_LOGO_CLASSNAME,
  NAV_LOGO_LAYER_CLASSNAME,
  NAV_LOGO_LINK_CLASSNAME,
  NAV_LOGO_ON_DARK_CLASSNAME,
  NAV_LOGO_ON_LIGHT_CLASSNAME,
  NAV_LOGO_SLOT_CLASSNAME,
} from "@/config/site-brand";

type NavLinkItem = {
  key: "home" | "tours" | "transfer" | "contact" | "blog";
  href: string;
};

type RideNavLabelKey = "airportRide" | "cityRide" | "hourlyRide";

type NavDropdownItem = {
  key: "rides";
  dropdown: { labelKey: RideNavLabelKey; ride: HomeRideNav; icon: "plane" | "city" | "clock" }[];
};

type NavItem = NavLinkItem | NavDropdownItem;

function hasDropdown(item: NavItem): item is NavDropdownItem {
  return "dropdown" in item;
}

const navItems: NavItem[] = [
  { key: "home", href: "/" },
  { key: "tours", href: "/tour" },
  { key: "transfer", href: "/transport" },
  {
    key: "rides",
    dropdown: [
      { labelKey: "airportRide", ride: "airport", icon: "plane" },
      { labelKey: "cityRide", ride: "city", icon: "city" },
      { labelKey: "hourlyRide", ride: "hourly", icon: "clock" },
    ],
  },
  { key: "contact", href: "/contact" },
  { key: "blog", href: "/blog" },
];

const SCROLL_THRESHOLD = 32;
const MOTION = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]";

const rideIconMap = {
  plane: Plane,
  city: Building2,
  clock: Clock,
} as const;

export default function Header({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isHome =
    pathname === `/${lang}` || pathname === `/${lang}/` || pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const { loggedIn, sessionEmail, role } = useClientSession();
  const storedUser = getStoredUser();
  const sessionFirstName = userDisplayFirstName(storedUser, sessionEmail);
  const isAdmin = role === "admin";
  const solidBar = !isHome || scrolled;

  useLayoutEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  function selectRide(ride: HomeRideNav) {
    const query = homeBookingFromRideNav(ride);
    const homePath = `/${lang}`;

    if (!isHome) {
      router.push(`${homePath}?${homeBookingSearchString(query)}#book`);
      return;
    }

    replaceHomeBookingQuery(pathname, router, query);
    scrollToHeroBooking();
  }

  function scrollToHeroBooking() {
    requestAnimationFrame(() => {
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const linkClass = cn(ty.nav, "transition-colors hover:text-[var(--gold-700)]", MOTION);

  const navLink = (item: NavItem) => {
    if (!hasDropdown(item)) {
      const label = dict.nav[item.key as keyof typeof dict.nav] ?? item.key;

      if (item.key === "contact" || item.key === "blog" || item.key === "transfer") {
        return (
          <Link
            key={item.key}
            href={localeHref(lang, item.href)}
            className={cn(linkClass, "py-1")}
          >
            {label}
          </Link>
        );
      }

      return (
        <Link
          key={item.key}
          href={
            item.href.startsWith("#")
              ? isHome
                ? item.href
                : localeHref(lang, `/${item.href}`)
              : localeHref(lang, item.href)
          }
          className={cn(linkClass, "py-1")}
        >
          {label}
        </Link>
      );
    }

    const { dropdown } = item;
    const ridesLabel = dict.nav.rides;
    return (
      <DropdownMenu key={item.key}>
        <DropdownMenuTrigger
          className={cn(linkClass, "group inline-flex items-center gap-1.5 py-1")}
        >
          {ridesLabel}
          <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform duration-300 group-data-[state=open]:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" variant="dark" className="min-w-[15rem]">
          {dropdown.map((ride) => {
            const Icon = rideIconMap[ride.icon];
            return (
              <DropdownMenuItem
                key={ride.ride}
                variant="dark"
                className="gap-3"
                onSelect={() => selectRide(ride.ride)}
              >
                <Icon className="h-4 w-4 shrink-0 text-[var(--gold-300)]" strokeWidth={1.75} />
                <span>{dict.nav[ride.labelKey]}</span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 overflow-visible pt-[env(safe-area-inset-top,0px)] transition-[background-color,backdrop-filter,box-shadow,border-color]",
        MOTION,
        solidBar
          ? "bg-white text-zinc-900 shadow-[0_1px_0_0_rgba(228,228,231,0.65),0_8px_32px_-16px_rgba(0,0,0,0.08)] backdrop-blur-xl backdrop-saturate-150"
          : "bg-transparent text-zinc-900 shadow-none backdrop-blur-none",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-visible px-5 py-0 sm:px-8 lg:px-12">
        <Link href={`/${lang}`} className={NAV_LOGO_LINK_CLASSNAME}>
          <span className={NAV_LOGO_SLOT_CLASSNAME}>
            <SiteLogo
              onDark
              decorative={solidBar}
              priority
              className={cn(
                NAV_LOGO_CLASSNAME,
                NAV_LOGO_LAYER_CLASSNAME,
                MOTION,
                "transition-opacity",
                NAV_LOGO_ON_DARK_CLASSNAME,
                solidBar ? "opacity-0" : "opacity-100",
              )}
            />
            <SiteLogo
              decorative={!solidBar}
              priority
              className={cn(
                NAV_LOGO_CLASSNAME,
                NAV_LOGO_LAYER_CLASSNAME,
                MOTION,
                "transition-opacity",
                NAV_LOGO_ON_LIGHT_CLASSNAME,
                solidBar ? "opacity-100" : "opacity-0",
              )}
            />
          </span>
        </Link>

        <nav className="hidden items-center gap-7 xl:flex">{navItems.map(navLink)}</nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "hidden items-center gap-1.5 rounded-full px-2 py-2 text-zinc-800 hover:bg-zinc-900/5 sm:inline-flex",
                MOTION,
              )}
              aria-label="Language"
            >
              <GlobeIcon className="h-5 w-5 text-[var(--gold-600)]" />
              <span className="text-sm font-medium">{localeLabels[lang]}</span>
              <ChevronDown className="h-3 w-3 opacity-50" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" variant="dark" className="min-w-[9rem]">
              {supportedLocales.map((code) => (
                <DropdownMenuItem key={code} asChild variant="dark">
                  <Link
                    href={localePath(pathname, code)}
                    className={cn(
                      "font-medium text-white/90 outline-none hover:text-white focus:outline-none focus-visible:outline-none",
                      code === lang && "font-semibold text-white",
                    )}
                  >
                    {localeLabels[code]}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {loggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-zinc-200/80 bg-white py-1 pl-1 pr-2.5 shadow-sm hover:bg-zinc-50 sm:pr-3",
                  MOTION,
                )}
                aria-label={dict.auth.session.account}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white"
                  aria-hidden
                >
                  {sessionInitials(sessionEmail, storedUser?.name ?? sessionFirstName)}
                </span>
                <span className="hidden max-w-[8rem] truncate text-sm font-semibold text-zinc-900 sm:inline">
                  {sessionFirstName || dict.auth.session.profile}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                variant="dark"
                className="min-w-[13rem] p-1.5"
              >
                <DropdownMenuItem asChild variant="dark">
                  <Link
                    href={localeHref(lang, authPaths.profile)}
                    className="font-medium text-white/90 outline-none hover:text-white focus:outline-none focus-visible:outline-none"
                  >
                    {dict.auth.session.myProfile}
                  </Link>
                </DropdownMenuItem>
                {isAdmin ? (
                  <DropdownMenuItem asChild variant="dark">
                    <Link
                      href="/admin"
                      className="font-medium text-white/90 outline-none hover:text-white focus:outline-none focus-visible:outline-none"
                    >
                      {dict.auth.session.dashboard}
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild variant="dark">
                    <Link
                      href={localeHref(lang, authPaths.bookings)}
                      className="font-medium text-white/90 outline-none hover:text-white focus:outline-none focus-visible:outline-none"
                    >
                      {dict.auth.session.bookings}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  variant="dark"
                  className="cursor-pointer font-semibold text-red-400 focus:text-red-300 data-[highlighted]:bg-zinc-800 data-[highlighted]:text-red-300"
                  onSelect={() => {
                    clearAuthSession();
                    router.push(localeHref(lang, "/"));
                  }}
                >
                  {dict.auth.session.signOut}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link
              href={localeHref(lang, authPaths.login)}
              className="btn-interactive inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-[var(--gold-600)]/25 ring-1 ring-[var(--gold-600)]/70 hover:brightness-110 sm:px-5"
            >
              {dict.nav.bookNow}
              <ArrowIcon className="h-4 w-4 text-[var(--gold-300)]" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}
