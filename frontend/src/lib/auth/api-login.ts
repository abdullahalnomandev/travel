import { persistAuthSession, redirectAfterAuth } from "@/utils/authSession";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { AuthUser, LoginResponse } from "@/types/auth";

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";
}

export class AuthApiError extends Error {
  readonly fieldErrors?: Record<string, string[]>;

  constructor(message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "AuthApiError";
    this.fieldErrors = fieldErrors;
  }
}

async function postAuthJson<T extends { token?: string; user?: AuthUser }>(
  path: string,
  body: Record<string, string>,
  fallbackError: string,
): Promise<T> {
  const response = await fetch(`${apiBase()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<T> & {
    errors?: Record<string, string[]>;
    message?: string;
    debug_otp?: string;
  };

  if (!response.ok) {
    const fieldMessage = Object.values(payload.errors ?? {})[0]?.[0];
    const message = fieldMessage || payload.message || fallbackError;
    throw new AuthApiError(message, payload.errors);
  }

  return payload as T;
}

export type RegisterResponse = LoginResponse & {
  debug_verify_url?: string | null;
};

export async function registerAccount(
  name: string,
  email: string,
  password: string,
  googleSignupToken?: string,
): Promise<RegisterResponse> {
  const body: Record<string, string> = {
    name: name.trim(),
    email: email.trim(),
    password,
  };
  if (googleSignupToken) {
    body.google_signup_token = googleSignupToken;
  }

  const payload = await postAuthJson<RegisterResponse & { debug_verify_url?: string | null }>(
    "/auth/register",
    body,
    "Registration failed. Please try again.",
  );

  if (!payload.token || !payload.user) {
    throw new Error("Registration response was incomplete.");
  }

  return {
    message: payload.message,
    token: payload.token,
    user: payload.user,
    debug_verify_url: payload.debug_verify_url,
  };
}

export type RequestLoginCodeResponse = {
  message?: string;
  debug_otp?: string;
};

export async function requestLoginCode(email: string): Promise<RequestLoginCodeResponse> {
  const payload = await postAuthJson<RequestLoginCodeResponse>(
    "/auth/login-code",
    { email: email.trim() },
    "Could not send sign-in code. Please try again.",
  );

  if (payload.debug_otp) {
    console.info("Sign-in code (debug):", payload.debug_otp);
  }

  return payload;
}

export async function verifyLoginCode(
  email: string,
  code: string,
): Promise<LoginResponse> {
  const payload = await postAuthJson<LoginResponse>(
    "/auth/login-code/verify",
    { email: email.trim(), code: code.trim() },
    "Invalid or expired sign-in code.",
  );

  if (!payload.token || !payload.user) {
    throw new Error("Login response was incomplete.");
  }

  return { message: payload.message, token: payload.token, user: payload.user };
}

export async function loginWithPassword(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const payload = await postAuthJson<LoginResponse>(
    "/auth/login",
    { email: email.trim(), password },
    "Invalid email or password.",
  );

  if (!payload.token || !payload.user) {
    throw new Error("Login response was incomplete.");
  }

  return { message: payload.message, token: payload.token, user: payload.user };
}

export type GoogleAuthResult = {
  status: "authenticated";
  message?: string;
  token: string;
  user: AuthUser;
};

export async function authenticateWithGoogle(
  authorizationCode: string,
): Promise<GoogleAuthResult> {
  const response = await fetch(`${apiBase()}/auth/google`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ code: authorizationCode }),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<GoogleAuthResult> & {
    errors?: Record<string, string[]>;
    message?: string;
  };

  if (!response.ok) {
    const fieldMessage = Object.values(payload.errors ?? {})[0]?.[0];
    throw new AuthApiError(
      fieldMessage || payload.message || "Google sign-in failed. Please try again.",
      payload.errors,
    );
  }

  if (!payload.token || !payload.user) {
    throw new Error("Google sign-in response was incomplete.");
  }

  return {
    status: "authenticated",
    message: payload.message,
    token: payload.token,
    user: payload.user,
  };
}

export function completeLoginSession(
  router: AppRouterInstance,
  token: string,
  user: AuthUser,
): void {
  persistAuthSession(token, user);

  const role = user.role;
  redirectAfterAuth(router, user);
}
