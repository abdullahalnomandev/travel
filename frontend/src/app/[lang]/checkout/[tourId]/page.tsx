import { redirect } from "next/navigation";
import { asLocale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";

/** Stripe cancel_url may land on `/{lang}/checkout/{tourId}` — forward to tour checkout. */
export default async function LocalizedCheckoutCancelRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; tourId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang, tourId } = await params;
  const lang = asLocale(rawLang);
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    const v = Array.isArray(value) ? value[0] : value;
    if (v != null && v !== "") q.set(key, v);
  }
  if (!q.has("cancelled")) q.set("cancelled", "1");
  const qs = q.toString();
  redirect(`${localeHref(lang, `/tour/${tourId}/checkout`)}${qs ? `?${qs}` : ""}`);
}
