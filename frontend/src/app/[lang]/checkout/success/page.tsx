import type { Metadata } from "next";
import { Suspense } from "react";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import CheckoutSuccessContent from "@/components/checkout/CheckoutSuccessContent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "checkoutSuccess");
}

export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-zinc-500">Loading…</div>}>
      <CheckoutSuccessContent lang={lang} dict={getDictionary(lang)} />
    </Suspense>
  );
}
