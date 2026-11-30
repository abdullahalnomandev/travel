import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata, type MetaPageKey } from "@/lib/seo/metadata";

export async function accountPageMetadata(
  params: Promise<{ lang: string }>,
  page: MetaPageKey,
): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), page);
}
