import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import TrackOrderContent from "@/components/checkout/TrackOrderContent";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "orderTrack");
}

export default async function OrderTrackPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const sp = await searchParams;
  const raw = sp.order;
  const initial = Array.isArray(raw) ? raw[0] : raw ?? "";

  return <TrackOrderContent lang={lang} initialOrderId={initial} />;
}
