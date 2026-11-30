const EMAIL_KEY = 'password_reset_email';
const OTP_KEY = 'password_reset_otp';

export function savePasswordResetEmail(email) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(EMAIL_KEY, email);
}

export function getPasswordResetEmail() {
  if (typeof window === 'undefined') return '';
  return sessionStorage.getItem(EMAIL_KEY) || '';
}

export function savePasswordResetOtp(otp) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(OTP_KEY, otp);
}

export function getPasswordResetOtp() {
  if (typeof window === 'undefined') return '';
  return sessionStorage.getItem(OTP_KEY) || '';
}

export function clearPasswordResetSession() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(EMAIL_KEY);
  sessionStorage.removeItem(OTP_KEY);
}
