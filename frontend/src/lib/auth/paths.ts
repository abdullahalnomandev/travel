import { defaultLocale, type Locale } from "@/lib/dictionaries";
import { localeFromPathname } from "@/lib/auth/account-route";
import { localeHref } from "@/lib/locale-href";

export const authPaths = {
  login: "/login",
  loginVerifyCode: "/login/verify-code",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  profile: "/account/profile",
  bookings: "/account/bookings",
  transactions: "/account/transactions",
  reviews: "/account/reviews",
  savedTours: "/account/saved-tours",
} as const;

export function publicLoginPath(lang: Locale = defaultLocale): string {
  return `/${lang}${authPaths.login}`;
}

/** Locale-aware login URL for session expiry and legacy `/login` redirects. */
export function buildPublicLoginRedirect(options?: {
  returnPath?: string;
  sessionExpired?: boolean;
  lang?: Locale;
}): string {
  const returnPath =
    options?.returnPath ??
    (typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "");

  const pathOnly = returnPath.split("?")[0] || "/";
  const lang = options?.lang ?? localeFromPathname(pathOnly) ?? defaultLocale;
  const loginBase = localeHref(lang, authPaths.login);
  const params = new URLSearchParams();

  if (options?.sessionExpired) {
    params.set("session", "expired");
  }

  if (returnPath && !pathOnly.endsWith("/login") && pathOnly !== "/login") {
    params.set("from", returnPath);
  }

  const query = params.toString();
  return query ? `${loginBase}?${query}` : loginBase;
}

export function publicHomePath(lang: Locale = defaultLocale): string {
  return `/${lang}`;
}

/** Set before clearing session after account delete (AccountAuthGuard → home). */
export const ACCOUNT_DELETE_HOME_KEY = "account_delete_home";

export function accountBookingDetailPath(bookingId: string): string {
  return `${authPaths.bookings}/${encodeURIComponent(bookingId)}`;
}

export type AuthPathKey = keyof typeof authPaths;
