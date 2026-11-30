/**
 * Framework-agnostic validation primitives.
 *
 * A `rule` is `(value, values) => string | undefined` — it returns an error
 * message when the value is invalid, and `undefined` when it is valid.
 * Rules are composed per field and evaluated in order, first message wins,
 * so a field never shows two competing messages at once.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export function isBlank(value) {
  if (value === undefined || value === null || value === false) return true;
  if (Array.isArray(value)) return value.length === 0;
  return String(value).trim() === '';
}

export const required = (message = 'This field is required.') => (value) =>
  (isBlank(value) ? message : undefined);

export const email = (message = 'Please enter a valid email address.') => (value) =>
  (isBlank(value) || EMAIL_PATTERN.test(String(value).trim()) ? undefined : message);

// Phone validation lives in utils/phoneValidation.js — it needs real
// country rules rather than a generic digit count.

export const minLength = (min, message) => (value) =>
  (isBlank(value) || String(value).trim().length >= min
    ? undefined
    : message || `Please enter at least ${min} characters.`);

export const maxLength = (max, message) => (value) =>
  (isBlank(value) || String(value).trim().length <= max
    ? undefined
    : message || `Please use ${max} characters or fewer.`);

export const numeric = (message = 'Please enter a number.') => (value) =>
  (isBlank(value) || Number.isFinite(Number(value)) ? undefined : message);

export const integer = (message = 'Please enter a whole number.') => (value) =>
  (isBlank(value) || Number.isInteger(Number(value)) ? undefined : message);

export const date = (message = 'Please enter a valid date.') => (value) =>
  (isBlank(value) || !Number.isNaN(new Date(value).getTime()) ? undefined : message);

export const time = (message = 'Please enter a valid time.') => (value) =>
  (isBlank(value) || /^\d{1,2}:\d{2}(\s?[ap]\.?m\.?)?$/i.test(String(value).trim())
    ? undefined
    : message);

export const pattern = (regex, message = 'Please check this value.') => (value) =>
  (isBlank(value) || regex.test(String(value).trim()) ? undefined : message);

/** Only applies `rule` when `predicate(values)` is true. */
export const when = (predicate, rule) => (value, values) =>
  (predicate(values) ? rule(value, values) : undefined);

/** Runs rules in order and returns the first error message found. */
export function composeRules(rules) {
  const list = Array.isArray(rules) ? rules.filter(Boolean) : [rules].filter(Boolean);
  return (value, values) => {
    for (const rule of list) {
      const message = rule(value, values);
      if (message) return message;
    }
    return undefined;
  };
}

/**
 * Validates a flat `values` object against a `{ fieldName: rule | rule[] }` map.
 * Returns `{ fieldName: message }` containing only the invalid fields.
 */
export function validateValues(values, fieldRules) {
  const errors = {};
  for (const [name, rules] of Object.entries(fieldRules || {})) {
    const message = composeRules(rules)(values?.[name], values);
    if (message) errors[name] = message;
  }
  return errors;
}
