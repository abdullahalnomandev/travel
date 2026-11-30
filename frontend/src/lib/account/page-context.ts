import { asLocale, getDictionary, type Dictionary, type Locale } from "@/lib/dictionaries";

export type AccountPageContext = {
  lang: Locale;
  dict: Dictionary;
};

export async function loadAccountPageContext(
  params: Promise<{ lang: string }>,
): Promise<AccountPageContext> {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  return { lang, dict };
}
