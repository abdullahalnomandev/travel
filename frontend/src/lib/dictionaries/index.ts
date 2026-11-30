import en from "./en";
import ar from "./ar";
import fr from "./fr";
import de from "./de";
import es from "./es";
import it from "./it";
import zh from "./zh";
import type { Dictionary } from "./en";
import { mergeLocaleOverrides } from "./overrides/account-auth-tour";
import { homeDestinationItemsFor } from "./home-destination-items";
import { tourCheckoutLocaleCopy } from "./tour-checkout-locale";
import {
  contactPageLocaleCopy,
  contactPageMetaCopy,
} from "./contact-page-locale";
import {
  blogListPageLocaleCopy,
  blogListPageMetaCopy,
} from "./blog-page-locale";

/** User-facing order in the language menu */
export const locales = ["zh", "ar", "en", "de", "fr", "it", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const localeLabels: Record<Locale, string> = {
  zh: "中文",
  ar: "العربية",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  it: "Italiano",
  es: "Español",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T extends Record<string, unknown>>(base: T, patch: Partial<T>): T {
  const result = { ...base };
  for (const key of Object.keys(patch) as (keyof T)[]) {
    const patchVal = patch[key];
    if (patchVal === undefined) continue;
    const baseVal = base[key];
    if (isPlainObject(patchVal) && isPlainObject(baseVal)) {
      result[key] = deepMerge(baseVal, patchVal as Partial<Record<string, unknown>>) as T[keyof T];
    } else {
      result[key] = patchVal as T[keyof T];
    }
  }
  return result;
}

type LocaleFile = Partial<Dictionary> & Pick<Dictionary, "lang">;

function withHomeDestinationItems(dict: Dictionary, lang: string): Dictionary {
  return {
    ...dict,
    homeDestinations: {
      ...dict.homeDestinations,
      items: homeDestinationItemsFor(lang),
    },
    tourPage: {
      ...dict.tourPage,
      checkout: tourCheckoutLocaleCopy(lang),
    },
  };
}

function withLocalePageCopy(dict: Dictionary, lang: string): Dictionary {
  let merged = withHomeDestinationItems(dict, lang);
  const locale = lang as Locale;
  const contactPage = contactPageLocaleCopy(locale);
  if (contactPage) {
    merged = {
      ...merged,
      contactPage: deepMerge(
        merged.contactPage as Record<string, unknown>,
        contactPage as Record<string, unknown>,
      ) as Dictionary["contactPage"],
    };
  }
  const metaContact = contactPageMetaCopy[locale];
  if (metaContact) {
    merged = {
      ...merged,
      meta: {
        ...merged.meta,
        pages: {
          ...merged.meta.pages,
          contact: metaContact,
        },
      },
    };
  }
  const blogListPage = blogListPageLocaleCopy(locale);
  if (blogListPage) {
    merged = {
      ...merged,
      blogListPage: deepMerge(
        merged.blogListPage as Record<string, unknown>,
        blogListPage as Record<string, unknown>,
      ) as Dictionary["blogListPage"],
    };
  }
  const metaBlog = blogListPageMetaCopy[locale];
  if (metaBlog) {
    merged = {
      ...merged,
      meta: {
        ...merged.meta,
        pages: {
          ...merged.meta.pages,
          blog: metaBlog,
        },
      },
    };
  }
  return merged;
}

function buildDictionary(base: LocaleFile): Dictionary {
  let merged = deepMerge(en, base) as Dictionary;
  if (base.lang !== "en") {
    merged = deepMerge(
      merged,
      mergeLocaleOverrides(base.lang as "ar" | "fr" | "de" | "es" | "it" | "zh"),
    ) as Dictionary;
  }
  return withLocalePageCopy(merged, base.lang);
}

const dictionaries: Record<Locale, Dictionary> = {
  en: withLocalePageCopy(en as Dictionary, "en"),
  ar: buildDictionary(ar),
  fr: buildDictionary(fr),
  de: buildDictionary(de),
  es: buildDictionary(es),
  it: buildDictionary(it),
  zh: buildDictionary(zh),
};

export function getDictionary(locale: string): Dictionary {
  return dictionaries[locale as Locale] ?? dictionaries[defaultLocale];
}

export function asLocale(locale: string): Locale {
  return (locales as readonly string[]).includes(locale)
    ? (locale as Locale)
    : defaultLocale;
}

export function localePath(pathname: string, next: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return `/${next}`;
  if ((locales as readonly string[]).includes(segments[0]!)) {
    segments[0] = next;
    return `/${segments.join("/")}`;
  }
  return `/${next}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export type { Dictionary };
