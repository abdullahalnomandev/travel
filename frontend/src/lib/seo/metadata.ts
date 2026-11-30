import type { Metadata } from "next";
import type { Dictionary } from "@/lib/dictionaries";
import type { PublicSeoSettings } from "@/lib/settings/public-settings";

export type MetaPageKey = keyof Dictionary["meta"]["pages"];

export function getSiteOrigin(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_FRONTEND_URL ||
    "http://localhost:3000";
  return base.replace(/\/$/, "");
}

export function metaDescriptionFromHtml(
  value: string | null | undefined,
  maxLength = 160,
): string {
  const plain = String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return "";
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trim()}…`;
}

function seoKeywordsMeta(keywords: string[] | undefined): string[] | undefined {
  const list = (keywords ?? []).map((k) => k.trim()).filter(Boolean);
  return list.length > 0 ? list : undefined;
}

export function buildRootMetadata(
  dict: Dictionary,
  seo?: PublicSeoSettings | null,
): Metadata {
  const siteName = dict.meta.siteName;
  const titleCore = seo?.metaTitle?.trim() || dict.meta.titleDefault;
  const description = seo?.metaDescription?.trim() || dict.meta.description;
  const keywords = seoKeywordsMeta(seo?.keywords);
  const fullTitle = `${titleCore} | ${siteName}`;

  return {
    metadataBase: new URL(getSiteOrigin()),
    title: {
      default: fullTitle,
      template: `%s | ${siteName}`,
    },
    description,
    ...(keywords ? { keywords } : {}),
    openGraph: {
      type: "website",
      siteName,
      title: fullTitle,
      description,
      locale: dict.lang,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}

export function buildPageMetadata(
  dict: Dictionary,
  page: MetaPageKey,
  override?: { title?: string; description?: string },
  seo?: PublicSeoSettings | null,
): Metadata {
  const pageMeta = dict.meta.pages[page];
  const title = override?.title ?? pageMeta.title;
  const description =
    override?.description ??
    pageMeta.description ??
    seo?.metaDescription?.trim() ??
    dict.meta.description;
  const keywords = seoKeywordsMeta(seo?.keywords);

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    openGraph: {
      title: `${title} | ${dict.meta.siteName}`,
      description,
      siteName: dict.meta.siteName,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${dict.meta.siteName}`,
      description,
    },
  };
}
