import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import ContactPageContent from "@/components/marketing/ContactPageContent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "contact");
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);

  return (
    <div className="bg-zinc-50">
      <ContactPageContent dict={dict} lang={lang} />
    </div>
  );
}
