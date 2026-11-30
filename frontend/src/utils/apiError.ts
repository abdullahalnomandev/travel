const SERVER_ERROR_HINT =
  'Something went wrong on our end. Please try again in a moment.';

/** When nginx/proxy returns 413 with no JSON body. */
export const HTTP_413_FALLBACK_MESSAGE =
  'Request entity too large. Please try again with smaller images (under 2MB each) or shorter content.';

const NETWORK_ERROR_PATTERN =
  /NetworkError|Failed to fetch|Load failed|fetch resource|Network request failed/i;

function isNetworkErrorMessage(message: string): boolean {
  return NETWORK_ERROR_PATTERN.test(message);
}

function isHttp413(error: unknown): boolean {
  const err = error as { status?: unknown; originalStatus?: unknown };
  const status = err?.status ?? err?.originalStatus;
  return status === 413 || status === '413';
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
) {
  const err = error as {
    data?: { errors?: Record<string, string[]>; message?: string; retry_after?: number };
    status?: number | string;
    originalStatus?: number | string;
    error?: string;
  };

  if (isHttp413(error)) {
    const fromBody =
      err?.data?.message?.trim() ||
      err?.data?.errors?.payload?.[0]?.trim() ||
      Object.values(err?.data?.errors ?? {})
        .flat()
        .find((v) => typeof v === 'string' && v.trim());

    return (typeof fromBody === 'string' && fromBody) || HTTP_413_FALLBACK_MESSAGE;
  }

  if (err?.status === 429 && err?.data?.message) {
    return err.data.message;
  }

  const firstError =
    err?.data?.errors && Object.values(err.data.errors).flat()?.[0];

  if (firstError) {
    return firstError;
  }

  const message = err?.data?.message || err?.error;

  if (message && message !== 'Validation failed' && message !== SERVER_ERROR_HINT) {
    if (isNetworkErrorMessage(message)) {
      return fallback;
    }
    return message;
  }

  if (err?.status === 422 && message) {
    return message;
  }

  return fallback;
}

/** Coupon apply / validate — prefers `code` and `coupon_code` validation messages. */
export function getCouponApplyErrorMessage(
  error: unknown,
  fallback = 'Invalid coupon code.',
) {
  const err = error as { data?: { errors?: Record<string, string[]>; message?: string } };
  const errors = err?.data?.errors;
  const fieldMessage =
    errors?.code?.[0]?.trim() ||
    errors?.coupon_code?.[0]?.trim() ||
    Object.values(errors ?? {})
      .flat()
      .find((v) => typeof v === 'string' && v.trim());

  if (fieldMessage) {
    return String(fieldMessage);
  }

  return getApiErrorMessage(error, fallback);
}

export function getRateLimitRetryAfter(error: unknown) {
  const retryAfter = (error as { data?: { retry_after?: number } })?.data?.retry_after;

  return typeof retryAfter === 'number' && retryAfter > 0 ? retryAfter : null;
}
