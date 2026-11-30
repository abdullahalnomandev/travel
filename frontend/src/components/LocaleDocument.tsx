"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/dictionaries";

/** Syncs `<html lang/dir>` and `body[data-locale]` for localized routes (root layout owns the document). */
export default function LocaleDocument({ lang }: { lang: Locale }) {
  useEffect(() => {
    const dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.body.dataset.locale = lang;
  }, [lang]);

  return null;
}
