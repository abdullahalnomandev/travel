"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuthToken } from "@/hooks/useAuthToken";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import type { Locale } from "@/lib/dictionaries";
import { ACCOUNT_DELETE_HOME_KEY } from "@/lib/auth/paths";
import { getStoredUser, syncAuthPresenceCookie } from "@/utils/auth";

type AccountAuthGuardProps = {
  lang: Locale;
  children: React.ReactNode;
};

/** Blocks `/account/*` when there is no API token (e.g. after logout). */
export default function AccountAuthGuard({ lang, children }: AccountAuthGuardProps) {
  const pathname = usePathname();
  const { token, isReady } = useAuthToken();

  useEffect(() => {
    syncAuthPresenceCookie();
  }, [token]);

  useEffect(() => {
    if (!isReady) return;

    const user = getStoredUser();
    if (user?.role === "admin" || user?.role === "manager") {
      window.location.replace("/admin");
      return;
    }

    if (!token) {
      const homeAfterDelete = sessionStorage.getItem(ACCOUNT_DELETE_HOME_KEY);
      if (homeAfterDelete) {
        sessionStorage.removeItem(ACCOUNT_DELETE_HOME_KEY);
        window.location.replace(homeAfterDelete);
        return;
      }

      const returnTo = encodeURIComponent(pathname || localeHref(lang, authPaths.bookings));
      window.location.replace(`${localeHref(lang, authPaths.login)}?from=${returnTo}`);
    }
  }, [isReady, token, pathname, lang]);

  if (!isReady) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-500">
        Loading…
      </div>
    );
  }

  if (!token) {
    return null;
  }

  return children;
}
