import { defaultLocale, localeLabels, locales, type Locale } from "@/lib/dictionaries";

export const BLOG_PRIMARY_LOCALE = defaultLocale;

export const BLOG_TRANSLATION_LOCALES = locales.filter((code) => code !== BLOG_PRIMARY_LOCALE);

/** All site languages — English first (default), then the rest. */
export const BLOG_CONTENT_LOCALES = [BLOG_PRIMARY_LOCALE, ...BLOG_TRANSLATION_LOCALES] as const;

export type BlogLocaleFields = {
  title: string;
  excerpt: string;
  content: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
};

export type BlogTranslationsMap = {
  [K in (typeof BLOG_TRANSLATION_LOCALES)[number]]: BlogLocaleFields;
};

export function emptyBlogLocaleFields(): BlogLocaleFields {
  return {
    title: "",
    excerpt: "",
    content: "",
    meta_title: "",
    meta_description: "",
    meta_keywords: "",
  };
}

export function emptyBlogTranslations(): BlogTranslationsMap {
  return BLOG_TRANSLATION_LOCALES.reduce((acc, locale) => {
    acc[locale] = emptyBlogLocaleFields();
    return acc;
  }, {} as BlogTranslationsMap);
}

export function mergeBlogTranslationsFromApi(
  raw: Partial<Record<string, Partial<BlogLocaleFields>>> | null | undefined
): BlogTranslationsMap {
  const base = emptyBlogTranslations();
  if (!raw || typeof raw !== "object") return base;

  for (const locale of BLOG_TRANSLATION_LOCALES) {
    const entry = raw[locale];
    if (!entry || typeof entry !== "object") continue;
    const keywords = entry.meta_keywords;
    base[locale] = {
      title: entry.title ?? "",
      excerpt: entry.excerpt ?? "",
      content: entry.content ?? "",
      meta_title: entry.meta_title ?? "",
      meta_description: entry.meta_description ?? "",
      meta_keywords: Array.isArray(keywords) ? keywords.join(", ") : (keywords ?? ""),
    };
  }

  return base;
}

export function isBlogLocaleFieldsEmpty(fields: BlogLocaleFields): boolean {
  return ![
    fields.title,
    fields.excerpt,
    fields.content,
    fields.meta_title,
    fields.meta_description,
    fields.meta_keywords,
  ].some((value) => String(value || "").trim());
}

export function serializeBlogTranslationsForApi(
  translations: BlogTranslationsMap
): Record<string, Omit<BlogLocaleFields, "meta_keywords"> & { meta_keywords: string[] }> {
  const payload: Record<string, Omit<BlogLocaleFields, "meta_keywords"> & { meta_keywords: string[] }> = {};

  for (const locale of BLOG_TRANSLATION_LOCALES) {
    const fields = translations[locale] ?? emptyBlogLocaleFields();

    const metaKeywords = String(fields.meta_keywords || "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    payload[locale] = {
      title: String(fields.title ?? "").trim(),
      excerpt: String(fields.excerpt ?? "").trim(),
      content: fields.content ?? "",
      meta_title: String(fields.meta_title ?? "").trim(),
      meta_description: String(fields.meta_description ?? "").trim(),
      meta_keywords: metaKeywords,
    };
  }

  return payload;
}

export function blogLocaleLabel(locale: Locale): string {
  return localeLabels[locale] ?? locale;
}

export function isBlogPrimaryLocale(locale: Locale): boolean {
  return locale === BLOG_PRIMARY_LOCALE;
}
