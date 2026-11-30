export const GOOGLE_SIGNUP_STORAGE_KEY = "nordova_google_signup";

export type GoogleSignupDraft = {
  name: string;
  email: string;
  googleSignupToken: string;
};

export function saveGoogleSignupDraft(draft: GoogleSignupDraft) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(GOOGLE_SIGNUP_STORAGE_KEY, JSON.stringify(draft));
}

export function readGoogleSignupDraft(): GoogleSignupDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(GOOGLE_SIGNUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GoogleSignupDraft>;
    if (!parsed?.email || !parsed?.googleSignupToken) return null;
    return {
      name: String(parsed.name || ""),
      email: String(parsed.email || ""),
      googleSignupToken: String(parsed.googleSignupToken || ""),
    };
  } catch {
    return null;
  }
}

export function clearGoogleSignupDraft() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(GOOGLE_SIGNUP_STORAGE_KEY);
}
