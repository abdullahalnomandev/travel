import type { Locale } from "@/lib/dictionaries";
import { ar, de, enUS, es, fr, it, zhCN } from "date-fns/locale";
import type { Locale as DateFnsLocale } from "date-fns";

const map: Record<Locale, DateFnsLocale> = {
  en: enUS,
  ar,
  zh: zhCN,
  de,
  fr,
  it,
  es,
};

export function dateFnsLocale(lang: Locale): DateFnsLocale {
  return map[lang] ?? enUS;
}
