import { redirect } from 'next/navigation';
import { asLocale } from '@/lib/dictionaries';

export default async function QuotePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  redirect(`/${lang}/blog`);
}
