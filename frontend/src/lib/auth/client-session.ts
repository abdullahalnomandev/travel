import { useSyncExternalStore } from "react";

const SESSION_KEY = "bookingtour_session";
const SESSION_EMAIL_KEY = "bookingtour_session_email";

export const AUTH_CHANGE_EVENT = "bookingtour-auth";

const LOGGED_OUT_SNAPSHOT = JSON.stringify({ loggedIn: false, email: null, role: null });

function readStoredUserRole(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("user");
    if (!raw) return null;
    const role = (JSON.parse(raw) as { role?: unknown }).role;
    return typeof role === "string" && role.trim() ? role.trim() : null;
  } catch {
    return null;
  }
}

function readSessionSnapshot(): string {
  return JSON.stringify({
    loggedIn: isClientLoggedIn(),
    email: getClientSessionEmail(),
    role: readStoredUserRole(),
  });
}

function subscribeSession(onStoreChange: () => void): () => void {
  window.addEventListener(AUTH_CHANGE_EVENT, onStoreChange);
  window.addEventListener("auth-changed", onStoreChange);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("auth-changed", onStoreChange);
  };
}

/** Session from localStorage, synced before paint (no login / Book Now flash). */
export function useClientSession(): {
  loggedIn: boolean;
  sessionEmail: string | null;
  role: string | null;
} {
  const raw = useSyncExternalStore(
    subscribeSession,
    readSessionSnapshot,
    () => LOGGED_OUT_SNAPSHOT,
  );
  const parsed = JSON.parse(raw) as {
    loggedIn: boolean;
    email: string | null;
    role: string | null;
  };
  return { loggedIn: parsed.loggedIn, sessionEmail: parsed.email, role: parsed.role };
}

export function isClientLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  if (window.localStorage.getItem(SESSION_KEY) === "1") return true;
  return Boolean(window.localStorage.getItem("token"));
}

export function getClientSessionEmail(): string | null {
  if (typeof window === "undefined") return null;
  const email = window.localStorage.getItem(SESSION_EMAIL_KEY);
  return email?.trim() ? email : null;
}

export function setClientLoggedIn(loggedIn: boolean, email?: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, loggedIn ? "1" : "0");
  if (loggedIn && email?.trim()) {
    window.localStorage.setItem(SESSION_EMAIL_KEY, email.trim());
  }
  if (!loggedIn) {
    window.localStorage.removeItem(SESSION_EMAIL_KEY);
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function sessionInitials(
  email: string | null,
  displayName?: string | null,
): string {
  const nameParts = displayName?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (nameParts.length >= 2) {
    return `${nameParts[0]![0] ?? ""}${nameParts[1]![0] ?? ""}`.toUpperCase();
  }
  if (nameParts.length === 1 && nameParts[0]!.length >= 2) {
    return nameParts[0]!.slice(0, 2).toUpperCase();
  }
  if (nameParts.length === 1 && nameParts[0]![0]) {
    return nameParts[0]![0]!.toUpperCase();
  }

  if (!email) return "?";
  const local = email.split("@")[0] ?? "";
  const parts = local.replace(/[._-]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return (local.slice(0, 2) || "?").toUpperCase();
}
