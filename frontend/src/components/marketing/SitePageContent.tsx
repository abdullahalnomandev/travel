import HtmlContent from "@/components/common/html-content";
import CookiePreferencesOpenPanel from "@/components/common/cookie-consent/CookiePreferencesOpenPanel";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";
import type { SitePage } from "@/lib/site-pages";

export default function SitePageContent({ page }: { page: SitePage }) {
  const useLegalStyles =
    page.slug === "about" ||
    page.slug === "terms" ||
    page.slug === "booking-cancellation" ||
    page.slug === "cookies" ||
    page.slug === "cookie-preferences" ||
    page.slug === "privacy";

  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="mb-8 border-b border-[var(--hairline)] pb-6">
        <h1 className={cn(ty.sectionTitle, "text-[var(--ink)] sm:text-4xl")}>{page.title}</h1>
        {page.updated_at ? (
          <p className="mt-2 text-sm text-zinc-500">
            Last updated{" "}
            {new Date(page.updated_at).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        ) : null}
      </header>
      {page.slug === "cookie-preferences" ? <CookiePreferencesOpenPanel /> : null}
      <HtmlContent
        html={page.body || "<p>No content yet.</p>"}
        className={cn("sm:text-base", useLegalStyles && "html-content--legal")}
      />
    </article>
  );
}
