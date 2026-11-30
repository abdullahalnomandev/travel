import { redirect } from "next/navigation";
import { asLocale } from "@/lib/dictionaries";

/** Legacy `/transfer` → transfer catalog at `/transport` (preserve query). */
export default async function TransferPageRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const sp = await searchParams;
  const q = new URLSearchParams();

  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => q.append(key, v));
    } else {
      q.set(key, value);
    }
  }

  const query = q.toString();
  redirect(`/${lang}/transport${query ? `?${query}` : ""}`);
}
