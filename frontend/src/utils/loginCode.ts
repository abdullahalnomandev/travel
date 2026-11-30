const LOGIN_CODE_EMAIL_KEY = "login_code_email";
const LOGIN_CODE_OTP_KEY = "login_code_debug_otp";

export function saveLoginCodeEmail(email: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(LOGIN_CODE_EMAIL_KEY, email.trim());
}

export function getLoginCodeEmail(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(LOGIN_CODE_EMAIL_KEY)?.trim() ?? "";
}

export function saveLoginCodeDebugOtp(otp?: string | null): void {
  if (typeof window === "undefined") return;
  const value = otp?.trim();
  if (value) {
    sessionStorage.setItem(LOGIN_CODE_OTP_KEY, value);
    return;
  }
  sessionStorage.removeItem(LOGIN_CODE_OTP_KEY);
}

export function getLoginCodeDebugOtp(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(LOGIN_CODE_OTP_KEY)?.trim() ?? "";
}

export function clearLoginCodeEmail(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(LOGIN_CODE_EMAIL_KEY);
  sessionStorage.removeItem(LOGIN_CODE_OTP_KEY);
}
