import { z } from "zod";

export const BLOG_POST_CATEGORIES = ["Adventure", "City Breaks", "Food & Culture", "Travel Tips", "Wildlife"] as const;

const blogStatusSchema = z.enum(["Draft", "Published"]);

export const adminBlogPostFormSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(255),
  slug: z
    .string()
    .trim()
    .min(1, "Add a URL slug")
    .max(255)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers, hyphens"),
  excerpt: z.string().trim().min(1, "Add an excerpt").max(1000),
  content: z.string().refine((value) => plainTextFromHtml(value).length > 0, "Add article content"),
  author: z.string().trim().min(1, "Add an author").max(255),
  date: z.string().min(1, "Pick a publish date"),
  category: z.enum(BLOG_POST_CATEGORIES),
  image: z.string(),
  og_image: z.string(),
  status: blogStatusSchema,
  meta_title: z.string().max(255),
  meta_description: z.string().max(500),
  meta_keywords: z.string().max(500),
  tags: z.array(z.string()),
  is_featured: z.boolean(),
  translations: z.record(z.string(), z.unknown()).optional(),
});

function plainTextFromHtml(html: string) {
  return String(html || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

export function validateAdminBlogPostForm(form: unknown): { success: true } | { success: false; message: string } {
  const result = adminBlogPostFormSchema.safeParse(form);

  if (result.success) {
    return { success: true };
  }

  const message = result.error.issues[0]?.message ?? "Check the form and try again.";
  return { success: false, message };
}
