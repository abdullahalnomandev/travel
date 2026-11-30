import { getApiErrorMessage } from "@/utils/apiError";

export type BlogTranslationErrorDisplay = {
  message: string;
  tooltip?: string;
};

/** Short copy for toast and alert. */
const TRANSLATION_ERROR_MESSAGES: Record<string, string> = {
  translation_quota_exceeded: "Today's free translation limit is used up.",
  translation_service_unavailable:
    "The translation service is temporarily unavailable. Try again in a minute.",
  translation_empty_source:
    "Add an English title, excerpt, or article body first.",
  translation_invalid_locale: "That language is not supported for auto-translation.",
  translation_empty_response:
    "Translation came back empty. Try again or shorten the English text.",
  translation_failed:
    "Could not generate the translation. Check your English content and try again.",
};

/** Extra detail shown on the error alert info tooltip only. */
const TRANSLATION_ERROR_TOOLTIPS: Partial<Record<string, string>> = {
  translation_quota_exceeded:
    "Free limit: about 1,000 words per day. With MYMEMORY_CONTACT_EMAIL in backend .env you get about 10,000 words per day. Try again tomorrow or translate a shorter English draft.",
};

type TranslationErrorPayload = {
  data?: {
    message?: string;
    code?: string;
  };
};

export function getBlogTranslationErrorDisplay(
  error: unknown,
  fallback = TRANSLATION_ERROR_MESSAGES.translation_failed,
): BlogTranslationErrorDisplay {
  const err = error as TranslationErrorPayload;
  const code = err?.data?.code?.trim();

  if (code && TRANSLATION_ERROR_MESSAGES[code]) {
    return {
      message: TRANSLATION_ERROR_MESSAGES[code],
      tooltip: TRANSLATION_ERROR_TOOLTIPS[code],
    };
  }

  const serverMessage = err?.data?.message?.trim();
  if (serverMessage) {
    return { message: serverMessage };
  }

  return { message: getApiErrorMessage(error, fallback) };
}

/** @deprecated Prefer getBlogTranslationErrorDisplay for UI. */
export function getBlogTranslationErrorMessage(
  error: unknown,
  fallback = TRANSLATION_ERROR_MESSAGES.translation_failed,
): string {
  return getBlogTranslationErrorDisplay(error, fallback).message;
}
