import raw from "./countries.json";

export type PhoneCountry = {
  iso2: string;
  name: string;
  dial: string;
};

export const PHONE_COUNTRIES: PhoneCountry[] = raw as PhoneCountry[];

export const DEFAULT_PHONE_COUNTRY = "GB";

export function flagUrl(iso2: string, width = 20) {
  return `https://flagcdn.com/w${width}/${iso2.toLowerCase()}.png`;
}

/** Longest-prefix match for dial code (e.g. +1 vs +1242). */
export function countryFromE164(
  value: string,
  countries: PhoneCountry[] = PHONE_COUNTRIES,
): PhoneCountry | undefined {
  const digits = value.replace(/\D/g, "");
  if (!digits) return undefined;

  let best: PhoneCountry | undefined;
  for (const c of countries) {
    if (digits.startsWith(c.dial) && (!best || c.dial.length > best.dial.length)) {
      best = c;
    }
  }
  return best;
}

export function nationalFromE164(value: string, country: PhoneCountry): string {
  const digits = value.replace(/\D/g, "");
  if (!digits.startsWith(country.dial)) return digits;
  return digits.slice(country.dial.length);
}

export function toE164(country: PhoneCountry, national: string): string {
  const digits = national.replace(/\D/g, "");
  if (!digits) return "";
  return `+${country.dial}${digits}`;
}

function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function filterPhoneCountries(
  countries: PhoneCountry[],
  query: string,
): PhoneCountry[] {
  const raw = query.trim();
  if (!raw) return countries;

  const text = normalizeForSearch(raw);
  const dialDigits = raw.replace(/\D/g, "");

  return countries.filter((c) => {
    const name = normalizeForSearch(c.name);
    if (text && name.includes(text)) return true;
    if (text.length >= 2 && c.iso2.toLowerCase().includes(text)) return true;
    if (dialDigits && (c.dial.startsWith(dialDigits) || c.dial.includes(dialDigits))) {
      return true;
    }
    return false;
  });
}
