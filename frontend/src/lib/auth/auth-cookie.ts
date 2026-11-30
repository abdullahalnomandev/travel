/** Readable by proxy to gate `/account/*` (paired with localStorage token on the client). */
export const AUTH_PRESENCE_COOKIE = "nordova_auth";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function setAuthPresenceCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_PRESENCE_COOKIE}=1; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function clearAuthPresenceCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_PRESENCE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export function hasAuthPresenceCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(";").some((part) => {
    const [name, value] = part.trim().split("=");
    return name === AUTH_PRESENCE_COOKIE && value === "1";
  });
}
