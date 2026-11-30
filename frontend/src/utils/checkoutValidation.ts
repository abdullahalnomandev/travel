/**
 * Checkout validation schema and backend error mapping.
 *
 * Field names used across the checkout form. Bokun answers are namespaced as
 * `bokun:<question key>` so they share one flat namespace with the fixed
 * fields — that is what lets one hook validate, shake and focus all of them.
 */

import { flattenBokunQuestions } from '@/utils/bokunQuestions';
import { phoneRule } from '@/utils/phoneValidation';
import {
  date as dateRule,
  email as emailRule,
  integer as integerRule,
  maxLength,
  numeric as numericRule,
  required as requiredRule,
  time as timeRule,
} from '@/utils/validationRules';

export const BOKUN_FIELD_PREFIX = 'bokun:';

/**
 * The customer's own phone number must be a United Kingdom number.
 * Set to false to also accept numbers for other countries written in full
 * international form (e.g. +39 06 69882000).
 */
export const CUSTOMER_PHONE_UK_ONLY = false;

export const bokunFieldName = (key) => `${BOKUN_FIELD_PREFIX}${key}`;

export const isBokunField = (name) => String(name).startsWith(BOKUN_FIELD_PREFIX);

export const bokunKeyFromField = (name) => String(name).slice(BOKUN_FIELD_PREFIX.length);

/** Rules for the Bokun question types the checkout renders. */
function rulesForBokunQuestion(question) {
  const type = String(question.data_type || 'SHORT_TEXT').toUpperCase();
  const format = String(question.data_format || '').toUpperCase();
  const label = question.label || 'This field';
  const rules = [];

  if (question.required) rules.push(requiredRule(`${label} is required.`));

  if (format === 'EMAIL_ADDRESS') rules.push(emailRule());
  else if (format === 'PHONE_NUMBER') rules.push(phoneRule({ ukOnly: false }));
  else if (type === 'DATE' || format === 'DATE') rules.push(dateRule());
  else if (format === 'TIME') rules.push(timeRule('Please enter a valid time, for example 20:30.'));
  else if (type === 'INT') rules.push(integerRule());
  else if (type === 'NUMBER' || format === 'NUMBER') rules.push(numericRule());

  if (type === 'LONG_TEXT') rules.push(maxLength(2000));
  else if (type !== 'INT' && type !== 'NUMBER') rules.push(maxLength(255));

  return rules;
}

/**
 * Builds the full `{ fieldName: rule[] }` map for the checkout form.
 * Required-ness mirrors the backend contract in OrderController@store:
 * customer_name, customer_email and customer_phone are required; notes are
 * optional but format-checked, and pickup is required only when the rate
 * demands it.
 */
export function buildCheckoutRules({
  pickupRequired = false,
  addressRequired = false,
  bokunQuestions = null,
} = {}) {
  const rules = {
    firstName: [requiredRule('First name is required.'), maxLength(100)],
    lastName: [requiredRule('Last name is required.'), maxLength(100)],
    email: [requiredRule('Email address is required.'), emailRule(), maxLength(255)],
    phone: [requiredRule('Phone number is required.'), phoneRule({ ukOnly: CUSTOMER_PHONE_UK_ONLY }), maxLength(50)],
    address: [
      addressRequired ? requiredRule('Address is required.') : null,
      maxLength(255),
    ].filter(Boolean),
    requestedInfo: [maxLength(2000, 'Please keep this under 2000 characters.')],
  };

  if (pickupRequired) {
    rules.pickupPlaceId = [requiredRule('Please choose a pickup location.')];
  }

  flattenBokunQuestions(bokunQuestions).forEach((question) => {
    const fieldRules = rulesForBokunQuestion(question);
    if (fieldRules.length) rules[bokunFieldName(question.key)] = fieldRules;
  });

  return rules;
}

/** RTK Query statuses that mean "the request never got a useful response". */
const NETWORK_STATUSES = new Set(['FETCH_ERROR', 'TIMEOUT_ERROR', 'PARSING_ERROR']);

/** Maps backend payload keys onto checkout field names. */
const SERVER_FIELD_MAP = {
  customer_name: 'firstName',
  customer_email: 'email',
  customer_phone: 'phone',
  customer_address: 'address',
  notes: 'requestedInfo',
  bokun_pickup_place_id: 'pickupPlaceId',
  bokun_dropoff_place_id: 'pickupPlaceId',
};

/** Rewrites backend copy that names a payload key into user-facing wording. */
const SERVER_MESSAGE_REWRITES = [
  [/customer name/gi, 'name'],
  [/customer email/gi, 'email address'],
  [/customer phone/gi, 'phone number'],
  [/\bnotes\b/gi, 'requested information'],
  [/bokun[_ ]pickup[_ ]place[_ ]id/gi, 'pickup location'],
  [/bokun[_ ]dropoff[_ ]place[_ ]id/gi, 'drop-off location'],
];

function humanizeServerMessage(message) {
  return SERVER_MESSAGE_REWRITES
    .reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), String(message))
    .replace(/^./, (char) => char.toUpperCase());
}

/**
 * Turns an RTK Query error into `{ fieldErrors, formMessage }`.
 *
 * Laravel 422 responses carry `errors: { field: [messages] }`. Anything that
 * maps to a known field becomes an inline error; everything else (including
 * plain `message` 422s such as guest-count or Bokun availability failures)
 * becomes a single checkout-level message, so nothing is shown twice.
 *
 * @param {object} error      The rejected RTK Query error.
 * @param {string} fallback   Message to use when the error carries no detail.
 * @param {Set|Array} knownFields  Field names that currently exist in the form.
 */
export function mapCheckoutServerError(error, fallback, knownFields = []) {
  const known = knownFields instanceof Set ? knownFields : new Set(knownFields);
  const fieldErrors = {};
  const unmapped = [];

  const serverErrors = error?.data?.errors;

  if (serverErrors && typeof serverErrors === 'object') {
    for (const [key, messages] of Object.entries(serverErrors)) {
      const message = humanizeServerMessage(
        Array.isArray(messages) ? messages[0] : messages
      );

      let field = SERVER_FIELD_MAP[key] || null;

      if (!field && key.startsWith('bokun_answers.')) {
        field = bokunFieldName(key.slice('bokun_answers.'.length));
      }

      if (field && known.has(field) && !fieldErrors[field]) fieldErrors[field] = message;
      else if (!field || !known.has(field)) unmapped.push(message);
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  // Only surface a form-level message for things no field can own.
  let formMessage = '';
  if (unmapped.length) {
    formMessage = unmapped[0];
  } else if (!hasFieldErrors) {
    // Never surface a raw exception string such as "TypeError: Failed to fetch".
    formMessage = NETWORK_STATUSES.has(error?.status)
      ? 'We could not reach the booking service. Check your connection and try again.'
      : error?.data?.message || fallback;
  }

  return { fieldErrors, formMessage };
}
