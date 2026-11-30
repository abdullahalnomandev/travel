"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import SiteLogo from "@/components/common/site-logo";
import { useCookieConsent } from "@/components/common/cookie-consent";
import FooterContactForm from "@/components/common/FooterContactForm";
import { FOOTER_COMPANY, FOOTER_DAY_TOUR_LICENSE, FOOTER_LOGO_CLASSNAME } from "@/config/site-brand";
import { LEGAL_ENTITY } from "@/constants/legalEntity";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { useGetPublicSettingsQuery } from "@/redux/fetures/settings/publicSettingsApi";
import { useGetTourFacetsQuery } from "@/redux/fetures/tours/publicToursApi";

const SOCIAL_SVGS = {
  facebook: (
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  ),
  instagram: (
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  ),
  twitter: (
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  ),
  youtube: (
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  ),
} as const;

const linkClass = "text-sm text-white/85 transition hover:text-[var(--gold-300)] hover:underline";

/** Equal horizontal rhythm between footer columns on large screens. */
const footerColumnClass =
  "min-w-0 lg:px-6 lg:first:pl-0 lg:last:pr-0 xl:px-8 lg:[&:not(:last-child)]:border-r lg:[&:not(:last-child)]:border-white/10";

function FooterLink({
  lang,
  href,
  children,
}: {
  lang: Locale;
  href: string;
  children: ReactNode;
}) {
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {children}
      </a>
    );
  }

  return (
    <Link href={localeHref(lang, href)} className={linkClass}>
      {children}
    </Link>
  );
}

export default function Footer({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const f = dict.footer;
  const { openPreferences } = useCookieConsent();
  const year = new Date().getFullYear();
  const { data: publicSettings } = useGetPublicSettingsQuery();
  const { data: tourFacets } = useGetTourFacetsQuery();
  const contact = publicSettings?.contact ?? {};
  const social = publicSettings?.social ?? {};
  const apps = publicSettings?.apps ?? {};
  const appStoreUrl = String(apps.appStoreUrl || "").trim();
  const googlePlayUrl = String(apps.googlePlayUrl || "").trim();

  const topDestinations = useMemo(() => {
    const fromApi = Array.isArray(tourFacets?.top_destinations)
      ? tourFacets.top_destinations
      : Array.isArray(tourFacets?.locations)
        ? tourFacets.locations
        : [];

    return fromApi
      .map((name: unknown) => String(name || "").trim())
      .filter(Boolean)
      .slice(0, 5);
  }, [tourFacets]);

  const address = String(contact.address || "").trim() || LEGAL_ENTITY.registeredOffice;
  const phone = String(contact.phone || "").trim() || LEGAL_ENTITY.phone;
  const email = String(contact.email || "").trim() || LEGAL_ENTITY.email;

  const socialLinks = useMemo(() => {
    const labels = {
      facebook: f.socialFacebook,
      instagram: f.socialInstagram,
      twitter: f.socialX,
      youtube: f.socialYoutube,
    } as const;

    return (Object.keys(SOCIAL_SVGS) as Array<keyof typeof SOCIAL_SVGS>)
      .map((platform) => ({
        platform,
        href: String(social[platform] || "").trim(),
        label: labels[platform],
        path: SOCIAL_SVGS[platform],
      }))
      .filter((item) => item.href);
  }, [social, f.socialFacebook, f.socialInstagram, f.socialX, f.socialYoutube]);

  const socialIcons = (
    <div className="mt-6 flex gap-5">
      {socialLinks.map((item) => (
        <a
          key={item.platform}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.label}
          className="text-white/90 transition hover:text-white"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
            {item.path}
          </svg>
        </a>
      ))}
    </div>
  );

  return (
    <footer className="bg-black text-white">
      <div className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-14">
        <div
          className={cn(
            "grid items-start gap-y-10 sm:grid-cols-2 sm:gap-y-12",
            topDestinations.length > 0 ? "lg:grid-cols-5" : "lg:grid-cols-4",
            "lg:gap-y-0",
          )}
        >
          <div className={cn(footerColumnClass, "sm:col-span-2 lg:col-span-1")}>
            <Link
              href={localeHref(lang, "/")}
              className=" -mt-8! inline-block shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40"
            >
              <SiteLogo className={FOOTER_LOGO_CLASSNAME} onDark priority />
            </Link>
            <div className="mt-4 max-w-sm text-sm leading-relaxed text-white/75 lg:max-w-none">
              <p className="font-medium text-white">{FOOTER_COMPANY.legalName}</p>
              <p className="mt-1 text-white/50">Kt. {FOOTER_COMPANY.kennitala}</p>
              <p className="mt-3 text-white/60">{f.brandBlurb}</p>
            </div>
          </div>

          <div className={footerColumnClass}>
            <h2 className="text-base font-semibold text-white">{f.companyTitle}</h2>
            <ul className="mt-4 space-y-2">
              {f.companyLinks.map((item) => (
                <li key={item.label}>
                  <FooterLink lang={lang} href={item.href}>
                    {item.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </div>

          <div className={footerColumnClass}>
            <h2 className="text-base font-semibold text-white">{f.quickLinksTitle}</h2>
            <ul className="mt-4 space-y-2">
              {f.quickLinks.map((item) => (
                <li key={item.label}>
                  <FooterLink lang={lang} href={item.href}>
                    {item.label}
                  </FooterLink>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className={cn(linkClass, "cursor-pointer text-left")}
                >
                  {f.cookiePreferences}
                </button>
              </li>
            </ul>
          </div>

          {topDestinations.length > 0 ? (
            <div className={footerColumnClass}>
              <h2 className="text-base font-semibold text-white">{f.topDestinationsTitle}</h2>
              <ul className="mt-4 space-y-2">
                {topDestinations.map((name) => (
                  <li key={name}>
                    <FooterLink lang={lang} href={`/tour?location=${encodeURIComponent(name)}`}>
                      {name}
                    </FooterLink>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className={footerColumnClass}>
            <h2 className="text-base font-semibold text-white">{f.contactTitle}</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-white/85">{address}</p>
            {phone ? (
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                className="mt-4 block text-sm font-bold text-white hover:text-white/80"
              >
                {phone}
              </a>
            ) : null}
            {email ? (
              <a href={`mailto:${email}`} className={`${linkClass} mt-2 block`}>
                {email}
              </a>
            ) : null}
            {socialLinks.length > 0 ? socialIcons : null}
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="lg:max-w-xs">
              <h2 className="text-base font-semibold text-white">{f.touchTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/70">{f.touchBody}</p>
            </div>
            <div className="w-full lg:max-w-xl">
              <FooterContactForm copy={f} />
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-8 border-t border-white/10 pt-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8">
            <Image
              src={FOOTER_DAY_TOUR_LICENSE.badgeSrc}
              alt={FOOTER_DAY_TOUR_LICENSE.badgeAlt}
              width={120}
              height={120}
              className="h-auto w-[108px] shrink-0 rounded-md sm:w-[120px]"
            />
            <div className="text-sm text-white/70">
              <p className="font-medium text-white">{FOOTER_COMPANY.legalName}</p>
              <p className="mt-1 text-white/50">Kt. {FOOTER_COMPANY.kennitala}</p>
              <p className="mt-4 text-xs text-white/45">
                {year} © {dict.hero.name} · {f.rights}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:items-end">
            {appStoreUrl || googlePlayUrl ? (
              <div className="flex flex-wrap gap-3">
                {appStoreUrl ? (
                  <a
                    href={appStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center rounded-lg border border-white/20 px-4 text-xs text-white transition hover:border-white/40"
                  >
                    {f.appStore}
                  </a>
                ) : null}
                {googlePlayUrl ? (
                  <a
                    href={googlePlayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center rounded-lg border border-white/20 px-4 text-xs text-white transition hover:border-white/40"
                  >
                    {f.googlePlay}
                  </a>
                ) : null}
              </div>
            ) : null}

            <div
              className="flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-wide text-white/50"
              aria-label={f.paymentMethodsAria}
            >
              {["Visa", "Mastercard", "Amex", "PayPal", "Apple Pay", "Google Pay", "JCB"].map((name) => (
                <span key={name} className="rounded border border-white/15 px-2 py-1">
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
