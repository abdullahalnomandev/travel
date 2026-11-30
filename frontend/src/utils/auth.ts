import {
  clearAuthPresenceCookie,
  setAuthPresenceCookie,
} from '@/lib/auth/auth-cookie';
import { buildPublicLoginRedirect } from '@/lib/auth/paths';
import { setClientLoggedIn } from '@/lib/auth/client-session';

const IMPERSONATION_KEY = 'impersonation_admin_session';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

export function getStoredUser() {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem('user');
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function syncUserToStorage(user) {
  if (typeof window === 'undefined' || !user) return;
  localStorage.setItem('user', JSON.stringify(user));
  window.dispatchEvent(new Event('auth-changed'));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem(IMPERSONATION_KEY);
  clearAuthPresenceCookie();
  setClientLoggedIn(false);
  window.dispatchEvent(new Event('auth-changed'));
}

/** Keep proxy auth cookie aligned with the Bearer token in localStorage. */
export function syncAuthPresenceCookie(): void {
  if (typeof window === 'undefined') return;
  if (getStoredToken()) {
    setAuthPresenceCookie();
  } else {
    clearAuthPresenceCookie();
  }
}

/**
 * Handles an expired or rejected token (API 401).
 *
 * Every dashboard screen calls several protected endpoints at once, so this runs
 * only once per page load — otherwise a stale token would fire one redirect per
 * failed request.
 */
let expiredSessionHandled = false;

export function handleExpiredSession() {
  if (typeof window === 'undefined' || expiredSessionHandled) return;

  expiredSessionHandled = true;
  clearAuthSession();

  const target = buildPublicLoginRedirect({ sessionExpired: true });
  const loginBase = target.split('?')[0];

  if (window.location.pathname !== loginBase && window.location.pathname !== '/login') {
    window.location.replace(target);
    return;
  }

  if (window.location.pathname === '/login') {
    window.location.replace(target);
  }
}

export function endAuthSessionAndGoHome(path = '/') {
  clearAuthSession();
  if (typeof window !== 'undefined') {
    window.location.replace(path);
  }
}

export function isImpersonating() {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(IMPERSONATION_KEY));
}

export function getImpersonationAdmin() {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(IMPERSONATION_KEY);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw);
    return session?.user ?? null;
  } catch {
    return null;
  }
}

export function startImpersonation({ adminToken, adminUser, managerToken, managerUser }) {
  if (typeof window === 'undefined') return;

  localStorage.setItem(
    IMPERSONATION_KEY,
    JSON.stringify({ token: adminToken, user: adminUser })
  );
  localStorage.setItem('token', managerToken);
  localStorage.setItem('user', JSON.stringify(managerUser));
  window.dispatchEvent(new Event('auth-changed'));
}

export function stopImpersonation() {
  if (typeof window === 'undefined') return false;

  const raw = localStorage.getItem(IMPERSONATION_KEY);
  if (!raw) return false;

  try {
    const session = JSON.parse(raw);
    localStorage.setItem('token', session.token);
    localStorage.setItem('user', JSON.stringify(session.user));
    localStorage.removeItem(IMPERSONATION_KEY);
    window.dispatchEvent(new Event('auth-changed'));
    return true;
  } catch {
    return false;
  }
}

export function formatRole(role) {
  if (!role) return 'User';
  if (role === 'manager') return 'Manager';
  if (role === 'admin') return 'Admin';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function userToProfileForm(user = {}) {
  return {
    name: user.name || '',
    address: user.address || '',
    phone: user.phone || '',
  };
}

export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return { firstName: '', lastName: '' };
  }
  const parts = trimmed.split(/\s+/);
  return {
    firstName: parts[0] ?? '',
    lastName: parts.slice(1).join(' '),
  };
}

export function splitNameFromEmail(email: string): { firstName: string; lastName: string } {
  const local = email.split('@')[0] ?? '';
  const parts = local.replace(/[._-]/g, ' ').split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return {
      firstName: parts[0]!.charAt(0).toUpperCase() + parts[0]!.slice(1),
      lastName: parts.slice(1).join(' '),
    };
  }
  if (parts[0]) {
    return {
      firstName: parts[0]!.charAt(0).toUpperCase() + parts[0]!.slice(1),
      lastName: '',
    };
  }
  return { firstName: '', lastName: '' };
}

/** First name for headers and avatars — prefers profile name, not the email local-part. */
export function userDisplayFirstName(
  user?: Record<string, unknown> | null,
  fallbackEmail?: string | null,
): string {
  const rawName = String(user?.name ?? user?.first_name ?? user?.firstName ?? '').trim();
  const { firstName } = splitFullName(rawName);
  if (firstName) {
    return firstName;
  }

  const email = String(user?.email ?? fallbackEmail ?? '').trim();
  if (!email) {
    return '';
  }

  return splitNameFromEmail(email).firstName;
}

/** Defaults for checkout / booking forms from API user or localStorage session. */
export function personalDetailsFromUser(
  user: Record<string, unknown> | null | undefined,
  fallbackEmail?: string | null,
): { firstName: string; lastName: string; email: string; phone: string } {
  const email = String(user?.email ?? fallbackEmail ?? '').trim();
  const phone = String(user?.phone ?? '').trim();
  let { firstName, lastName } = splitFullName(String(user?.name ?? ''));
  if (!firstName && email) {
    ({ firstName, lastName } = splitNameFromEmail(email));
  }
  return { firstName, lastName, email, phone };
}
