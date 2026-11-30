import { redirect } from "next/navigation";
import { defaultLocale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";

/** Stripe cancel_url: `/checkout/{tourId}?cancelled=1` */
export default async function CheckoutCancelRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tourId } = await params;
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    const v = Array.isArray(value) ? value[0] : value;
    if (v != null && v !== "") q.set(key, v);
  }
  if (!q.has("cancelled")) q.set("cancelled", "1");
  const qs = q.toString();
  redirect(
    `${localeHref(defaultLocale, `/tour/${tourId}/checkout`)}${qs ? `?${qs}` : ""}`,
  );
}
