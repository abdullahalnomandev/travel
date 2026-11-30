import type { Metadata } from "next";
import BlogDetailPage from "@/components/blog/blog-detail-page";
import { fetchPublicBlogPostBySlug } from "@/lib/blog/fetch-public-blog-post";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata, metaDescriptionFromHtml } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, slug } = await params;
  const dict = getDictionary(asLocale(rawLang));
  const post = await fetchPublicBlogPostBySlug(slug);

  if (!post) {
    return buildPageMetadata(dict, "blog");
  }

  const title = String(post.meta_title || post.title || "Blog");
  const description =
    String(post.meta_description || "").trim() ||
    metaDescriptionFromHtml(String(post.excerpt || post.content || "")) ||
    dict.meta.pages.blog.description;

  return buildPageMetadata(dict, "blog", { title, description });
}

export default function BlogPostPage() {
  return <BlogDetailPage />;
}
