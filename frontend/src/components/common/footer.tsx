'use client';

import FooterContactForm from "@/components/common/FooterContactForm";
import en from "@/lib/dictionaries/en";
import NewsletterSubscribeForm from "@/components/common/NewsletterSubscribeForm";
import { useCookieConsent } from "@/components/common/cookie-consent";
import Image from "next/image";
import Link from "next/link";
import SiteLogo from "@/components/common/site-logo";
import { FOOTER_LOGO_CLASSNAME } from "@/config/site-brand";
import { useGetPublicSettingsQuery } from "@/redux/fetures/settings/publicSettingsApi";
import { LEGAL_ENTITY } from "@/constants/legalEntity";

function IconWorld(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M11.5 3a17 17 0 0 0 0 18" />
      <path d="M12.5 3a17 17 0 0 1 0 18" />
    </svg>
  );
}

function IconChevronDown(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M6 9l6 6l6 -6" />
    </svg>
  );
}

function IconArrowRight(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M5 12l14 0" />
      <path d="M13 18l6 -6" />
      <path d="M13 6l6 6" />
    </svg>
  );
}

function IconBrandFacebook(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M7 10v4h3v7h4v-7h3l1 -4h-4v-2a1 1 0 0 1 1 -1h3v-4h-3a5 5 0 0 0 -5 5v2h-3" />
    </svg>
  );
}

function IconBrandX(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
    </svg>
  );
}

function IconBrandInstagram(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M4 4m0 4a4 4 0 0 1 4 -4h8a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-8a4 4 0 0 1 -4 -4z" />
      <path d="M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
      <path d="M16.5 7.5l0 .01" />
    </svg>
  );
}

function IconBrandYoutube(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M2 8a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4v8a4 4 0 0 1 -4 4h-12a4 4 0 0 1 -4 -4v-8z" />
      <path d="M10 9l5 3l-5 3z" />
    </svg>
  );
}

/**
 * Real defaults, used until Admin → Settings → Business Info is filled in
 * (that section is empty in the database out of the box, even though it's
 * documented there as "Shown in the footer, contact page, and customer
 * emails"). Once an admin sets a field, `useGetPublicSettingsQuery` below
 * overrides its default and the footer updates with it automatically.
 * Sourced from LEGAL_ENTITY so the real numbers live in one place.
 */
const DEFAULT_CONTACT = {
  address: LEGAL_ENTITY.registeredOffice,
  phone: LEGAL_ENTITY.phone,
  email: LEGAL_ENTITY.email,
};

const DEFAULT_SOCIAL = {
  facebook: "https://www.facebook.com/bestinrometour",
  twitter: "https://x.com/BestinRomeTour",
  instagram: "https://www.instagram.com/bestin_rometour",
  youtube: "https://www.youtube.com/@bestin_rometour",
};

/**
 * Company + the legal pages required directly in the footer for EU
 * consumer-protection / ad-platform compliance, in one column — split
 * across two thin columns they left "Our Company" nearly empty and "Legal"
 * overstuffed, which is what made the grid read as unbalanced.
 */
const companyLinks = [
  { label: "About Us", href: "/about-us" },
  { label: "News and Blog", href: "/blog" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Cookie Policy", href: "/cookie-policy" },
];

const quickLinks = [
  { label: "Travel Agent / Affiliate", href: "/partnership" },
  { label: "View Account", href: "#" },
  { label: "Track Your Order", href: "/order-track" },
  { label: "Return/Exchange", href: "#" },
  { label: "Promotions", href: "#" },
  { label: "Customer Reviews", href: "#" },
];

const topDestinations = [
  "Las Vegas",
  "New York City",
  "Washington DC",
  "Florence",
  "Barcelona",
];

/** `platform` matches the key `publicSettings.social` returns from the API. */
const SOCIAL_PLATFORMS = [
  { platform: "facebook", Icon: IconBrandFacebook, label: "Facebook" },
  { platform: "twitter", Icon: IconBrandX, label: "X" },
  { platform: "instagram", Icon: IconBrandInstagram, label: "Instagram" },
  { platform: "youtube", Icon: IconBrandYoutube, label: "YouTube" },
];

const getYear = () => {
  return new Date().getFullYear();
}

/** Re-opens the consent modal — required alongside the floating bottom-corner
 * button as a permanent, always-reachable way to change or withdraw consent. */
function CookiePreferencesLink() {
  const { openPreferences } = useCookieConsent();

  return (
    <button
      type="button"
      onClick={openPreferences}
      className="text-sm text-white/60 transition hover:text-white"
    >
      Cookie Preferences
    </button>
  );
}

const Footer = () => {
  const { data: publicSettings } = useGetPublicSettingsQuery();
  const contact = publicSettings?.contact ?? {};
  const social = publicSettings?.social ?? {};

  const contactInfo = {
    address: contact.address || DEFAULT_CONTACT.address,
    phone: contact.phone || DEFAULT_CONTACT.phone,
    email: contact.email || DEFAULT_CONTACT.email,
  };

  const socialLinks = SOCIAL_PLATFORMS.map(({ platform, Icon, label }) => ({
    Icon,
    label,
    href: social[platform] || DEFAULT_SOCIAL[platform],
  })).filter((item) => item.href);

  return (
    <div className="px-4 md:px-0">
      <footer data-aos="fade-up"
        data-aos-duration="500" className="relative mx-auto my-10 md:pb-10 md:pt-20 pb-10 pt-10 md:max-w-[95%] overflow-hidden rounded-[40px] bg-[#272066] text-white">
        <div className="container mx-auto  ">
          <div className="flex flex-wrap items-center justify-between gap-6 pb-8">
            <Link href="/" className="group inline-flex items-center">
              <SiteLogo className={FOOTER_LOGO_CLASSNAME} onDark />
            </Link>

            <button
              type="button"
              className="flex items-center gap-1.5 text-sm font-medium text-white/90"
            >
              <IconWorld />
              English
              <IconChevronDown />
            </button>
          </div>

          <div className="border-t border-white/10 border-dashed" />

          {/*
            Grid at mobile/tablet (2-col, then 3-col); flex row at lg, with
            explicit grow ratios — Contact Info 2, Company 2, Quick Links 2,
            Top Destinations 1.5, Newsletter 2.5 (of 10 total) — so each
            column's rendered width is an exact proportion of the row.
            (CSS Grid's `col-span` was tried first, but `gap` gets absorbed
            asymmetrically inside a multi-track span — a 5-vs-2-track split
            measured 2.79x, not the intended 2.5x — so flex-grow is used
            instead, which splits the remaining space, after gaps, by pure
            ratio regardless of span size.)
          */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-10 sm:grid-cols-3 lg:flex lg:flex-nowrap">
            <div className="lg:min-w-0 lg:shrink lg:grow-[2] lg:basis-0">
              <h3 className="mb-4 text-sm font-bold">Contact Info</h3>
              <p className="mb-4 text-sm text-white/60">{contactInfo.address}</p>
              {contactInfo.phone ? (
                <a
                  href={`tel:${contactInfo.phone.replace(/\s+/g, "")}`}
                  className="mb-2 block text-sm font-bold text-white transition hover:text-white/80"
                >
                  {contactInfo.phone}
                </a>
              ) : null}
              <a
                href={`mailto:${contactInfo.email}`}
                className="mt-2 block text-sm text-white/60 transition hover:text-white"
              >
                {contactInfo.email}
              </a>

              <div className="mt-5 space-y-1 border-t border-dashed border-white/10 pt-4 text-xs text-white/40">
                <p>Kt. {LEGAL_ENTITY.kennitala}</p>
                <p>{LEGAL_ENTITY.registeredOffice}</p>
              </div>
            </div>

            <div className="lg:min-w-0 lg:shrink lg:grow-[2] lg:basis-0">
              <h3 className="mb-4 text-sm font-bold">Company</h3>
              <ul className="space-y-3">
                {companyLinks.map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-white/60 transition hover:text-white"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="text-sm text-white/60 transition hover:text-white"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
                <li>
                  <CookiePreferencesLink />
                </li>
              </ul>
            </div>

            <div className="lg:min-w-0 lg:shrink lg:grow-[2] lg:basis-0">
              <h3 className="mb-4 text-sm font-bold">Quick Links</h3>
              <ul className="space-y-3">
                {quickLinks.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-sm text-white/60 transition hover:text-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:min-w-0 lg:shrink lg:grow-[1.5] lg:basis-0">
              <h3 className="mb-4 text-sm font-bold">Top Destinations</h3>
              <ul className="space-y-3">
                {topDestinations.map((item) => (
                  <li key={item}>
                    <a
                      href="#"
                      className="text-sm text-white/60 transition hover:text-white"
                    >
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Full width on mobile (col-span-2 of 2); on tablet, 1 of the 3
                sm-tracks; at lg, 5 of the 13 tracks — 2.5x a normal column,
                giving the subscribe pill real room without the others
                shrinking to nothing. */}
            <div className="col-span-2 sm:col-span-1 lg:min-w-0 lg:shrink lg:grow-[2.5] lg:basis-0">
              <h3 className="mb-4 text-sm font-bold">Our Newsletter</h3>
              <p className="mb-4 text-sm text-white/60">
                Save up to 50% on tours! Get exclusive access to members only
                deals by email.
              </p>
              <NewsletterSubscribeForm />
            </div>
          </div>

          <div className="mb-8 rounded-2xl bg-white/5 p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="lg:max-w-xs">
                <h3 className="text-sm font-bold text-white">Get in Touch</h3>
                <p className="mt-2 text-sm text-white/60">
                  Have a question before you book? Send us a quick message and our team will get
                  back to you.
                </p>
              </div>
              <div className="w-full lg:max-w-xl">
                <FooterContactForm copy={en.footer} />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10" />

          <div className="flex flex-wrap items-center justify-between gap-4 py-6">
            <p className="text-sm text-white/60">
              Copyright © {getYear()} <span className="font-bold text-white">Best in Rome Tour</span>.
              All rights reserved
            </p>

            <div className="flex items-center gap-4 text-white/70">
              {socialLinks.map(({ Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="transition hover:text-white"
                >
                  <Icon />
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Image alt="image" src={'https://demo2.wpopal.com/havezic/wp-content/uploads/2024/07/payment.png'} width={300} height={100} />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Footer;