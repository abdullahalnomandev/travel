import { redirect } from "next/navigation";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import type { Locale } from "@/lib/dictionaries";

/** Default tab when visiting `/account` */
export function redirectToAccountBookings(lang: Locale): never {
  redirect(localeHref(lang, authPaths.bookings));
}
