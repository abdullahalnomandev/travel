"use client";

import { useEffect } from "react";
import { syncAuthPresenceCookie } from "@/utils/auth";

/** Aligns `nordova_auth` cookie with localStorage token (login, logout, refresh). */
export default function AuthCookieSync() {
  useEffect(() => {
    syncAuthPresenceCookie();

    const onAuthChange = () => syncAuthPresenceCookie();
    window.addEventListener("auth-changed", onAuthChange);
    return () => window.removeEventListener("auth-changed", onAuthChange);
  }, []);

  return null;
}
