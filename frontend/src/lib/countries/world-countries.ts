import { PHONE_COUNTRIES } from "@/lib/phone/countries";

/** All countries/territories, sorted A–Z for nationality and similar selects. */
export const WORLD_COUNTRY_NAMES: string[] = PHONE_COUNTRIES
  .map((country) => country.name)
  .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
