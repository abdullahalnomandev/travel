// Full metadata — aligns with Bókun (Google libphonenumber), not the default min bundle.
import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js/max';

/**
 * Phone number validation, with real United Kingdom rules.
 *
 * UK numbering (Ofcom): a number is the country code 44 plus a National
 * Significant Number. The NSN never starts with 0 — the leading 0 in
 * "07480 264413" is a national trunk prefix that is dropped when dialling
 * internationally. Valid NSNs are 9 or 10 digits and start with 1, 2, 3, 7, 8
 * or 9.
 */

/** NSN first digit -> allowed NSN lengths. */
const UK_NSN_LENGTHS = {
  1: [9, 10], // geographic
  2: [9, 10], // geographic (London, Coventry, ...)
  3: [10],    // non-geographic
  7: [10],    // mobile, pager, personal
  8: [10],    // freephone / special rate
  9: [10],    // premium rate
};

export const UK_PHONE_EXAMPLE = '+44 7480 264413';

/** True when the value explicitly carries the UK country code. */
export function isUkAddressed(value) {
  const normalized = normalizePhone(value);
  return normalized.startsWith('+44') || normalized.startsWith('0044');
}

/** Strips the punctuation people type, keeping a leading + if present. */
export function normalizePhone(value) {
  const raw = String(value ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  return raw.startsWith('+') ? `+${digits}` : digits;
}

/** True when the value contains only characters a phone number may contain. */
export function hasOnlyPhoneCharacters(value) {
  return /^\+?[\d\s().\-/]*$/.test(String(value ?? '').trim());
}

/**
 * Extracts the UK National Significant Number, or null when the value is not
 * addressed to the UK. Accepts +44, 0044, 44 and the national 0 prefix, plus
 * the common "+44 (0)7480 264413" style where the trunk 0 is written anyway.
 */
export function ukNationalNumber(value) {
  const normalized = normalizePhone(value);
  if (!normalized) return null;

  const digits = normalized.replace('+', '');
  let nsn = null;

  if (normalized.startsWith('+44')) nsn = digits.slice(2);
  else if (digits.startsWith('0044')) nsn = digits.slice(4);
  else if (!normalized.startsWith('+') && digits.startsWith('44') && !digits.startsWith('440')) nsn = digits.slice(2);
  else if (!normalized.startsWith('+') && digits.startsWith('0')) nsn = digits.slice(1);
  else return null;

  // "+44 (0)7480 ..." — the written trunk prefix is not part of the NSN.
  if (nsn.startsWith('0')) nsn = nsn.slice(1);

  return nsn;
}

export function isValidUkPhone(value) {
  const nsn = ukNationalNumber(value);
  if (!nsn) return false;

  const lengths = UK_NSN_LENGTHS[Number(nsn[0])];
  return Boolean(lengths) && lengths.includes(nsn.length);
}

/** E.164: a + followed by a country code, 7 to 15 digits in total. */
export function isValidInternationalPhone(value) {
  const normalized = normalizePhone(value);
  if (!normalized.startsWith('+')) return false;

  return /^[1-9]\d{6,14}$/.test(normalized.slice(1));
}

/**
 * Validates numbers produced by {@link InternationalPhoneField} (compact E.164)
 * using libphonenumber rules for the selected country (e.g. BD mobiles are 10 digits).
 */
export function validatePhoneE164(value: string): boolean {
  const raw = String(value ?? '').trim();
  if (!raw || !hasOnlyPhoneCharacters(raw)) return false;

  const normalized = normalizePhone(raw);
  if (!normalized.startsWith('+')) return false;

  try {
    return isValidPhoneNumber(normalized);
  } catch {
    return false;
  }
}

/** True when the number is valid and assigned to the given ISO 3166-1 alpha-2 country. */
export function isValidPhoneForCountry(value: string, iso2: string): boolean {
  const raw = String(value ?? '').trim();
  if (!raw || !hasOnlyPhoneCharacters(raw)) return false;

  try {
    const parsed = parsePhoneNumber(normalizePhone(raw));
    return Boolean(parsed?.isValid() && parsed.country === iso2.toUpperCase());
  } catch {
    return false;
  }
}

/** Formats a valid UK number as "+44 7480 264413" for display. */
export function formatUkPhone(value) {
  if (!isValidUkPhone(value)) return String(value ?? '').trim();

  const nsn = ukNationalNumber(value);
  if (nsn.startsWith('7') && nsn.length === 10) {
    return `+44 ${nsn.slice(0, 4)} ${nsn.slice(4)}`;
  }
  return `+44 ${nsn}`;
}

/** Compact E.164 for APIs (Bókun, Stripe, etc.) — no spaces. */
export function ukPhoneToE164(value) {
  const nsn = ukNationalNumber(value);
  if (!nsn) return String(value ?? '').trim().replace(/\s+/g, '');
  return `+44${nsn}`;
}

/**
 * Validation rule for a phone field. Empty values pass — pair it with the
 * `required` rule when the field is mandatory.
 *
 * @param {object}  options
 * @param {boolean} options.ukOnly  Reject anything that is not a UK number.
 *   When false (default) a correctly formatted international number is also
 *   accepted, so overseas customers can still check out.
 * @param {string} [options.invalidMessage]  Message when validation fails (international mode).
 */
export function phoneRule({
  ukOnly = false,
  invalidMessage,
}: { ukOnly?: boolean; invalidMessage?: string } = {}) {
  const ukMessage = `Enter a UK phone number, for example ${UK_PHONE_EXAMPLE}.`;
  const anyMessage =
    invalidMessage ??
    `Enter a valid phone number with its country code, for example ${UK_PHONE_EXAMPLE}.`;

  return (value) => {
    const raw = String(value ?? '').trim();
    if (!raw) return undefined;

    if (!hasOnlyPhoneCharacters(raw)) {
      return 'Phone numbers can only contain digits, spaces and + ( ) -.';
    }

    if (ukOnly) {
      return isValidPhoneForCountry(raw, 'GB') ? undefined : ukMessage;
    }

    return validatePhoneE164(raw) ? undefined : anyMessage;
  };
}
