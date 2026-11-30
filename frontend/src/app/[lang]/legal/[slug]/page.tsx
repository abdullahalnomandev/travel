import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata, metaDescriptionFromHtml } from "@/lib/seo/metadata";
import SitePageView from "@/components/marketing/SitePageView";
import {
  fetchPublicSitePage,
  isSitePageSlug,
  type SitePageSlug,
} from "@/lib/site-pages";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, slug } = await params;
  if (slug === "privacy") {
    return buildPageMetadata(getDictionary(asLocale(rawLang)), "home");
  }
  if (!isSitePageSlug(slug)) {
    return buildPageMetadata(getDictionary(asLocale(rawLang)), "home");
  }

  const page = await fetchPublicSitePage(slug as SitePageSlug);
  if (!page) {
    return buildPageMetadata(getDictionary(asLocale(rawLang)), "home");
  }

  const dict = getDictionary(asLocale(rawLang));
  const description =
    page.meta_description?.trim() ||
    metaDescriptionFromHtml(page.body) ||
    dict.meta.description;

  return {
    title: page.meta_title?.trim() || page.title,
    description,
    openGraph: {
      title: page.meta_title?.trim() || page.title,
      description,
    },
  };
}

export default async function LegalSitePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "privacy") {
    notFound();
  }
  if (!isSitePageSlug(slug)) {
    notFound();
  }

  const page = await fetchPublicSitePage(slug);
  if (!page) {
    notFound();
  }

  return (
    <div className="bg-white">
      <SitePageView page={page} />
    </div>
  );
}
