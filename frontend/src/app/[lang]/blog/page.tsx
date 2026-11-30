import type { Metadata } from "next";
import BlogListPage from "@/components/blog/blog-list-page";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "blog");
}

export default function BlogPage() {
  return <BlogListPage />;
}
