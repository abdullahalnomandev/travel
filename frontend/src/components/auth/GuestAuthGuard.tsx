"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/dictionaries";
import { isClientLoggedIn } from "@/lib/auth/client-session";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { useAuthToken } from "@/hooks/useAuthToken";
import { getStoredUser } from "@/utils/auth";

function isSafeReturnPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  const lower = path.toLowerCase();
  if (lower.includes("/login") || lower.includes("/register")) return false;
  return true;
}

/** Keeps login/register-style pages for guests only; sends signed-in users to account (or `?from=`). */
export default function GuestAuthGuard({
  lang,
  children,
}: {
  lang: Locale;
  children: React.ReactNode;
}) {
  const { token, isReady } = useAuthToken();
  const loggedIn = Boolean(token) || isClientLoggedIn();

  useEffect(() => {
    if (!isReady || !loggedIn) return;

    const user = getStoredUser();
    if (user?.role === "admin" || user?.role === "manager") {
      window.location.replace("/admin");
      return;
    }

    const from = new URLSearchParams(window.location.search).get("from");
    if (from && isSafeReturnPath(from)) {
      window.location.replace(from);
      return;
    }

    window.location.replace(localeHref(lang, authPaths.bookings));
  }, [isReady, loggedIn, lang]);

  if (!isReady) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-500">
        Loading…
      </div>
    );
  }

  if (loggedIn) {
    return null;
  }

  return children;
}
