import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { setAuthPresenceCookie } from "@/lib/auth/auth-cookie";
import type { AuthUser } from "@/types/auth";

export function persistAuthSession(token: string | null, user: AuthUser): void {
  if (typeof window === "undefined") return;

  if (token) {
    localStorage.setItem("token", token);
    setAuthPresenceCookie();
  }
  if (user) localStorage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event("auth-changed"));
}

export function redirectAfterAuth(router: AppRouterInstance, user: AuthUser | null | undefined): void {
  if (!user) {
    router.push("/");
    return;
  }

  if (user.role === "user") {
    router.push("/en/account");
    return;
  }

  if (user.role === "admin" || user.role === "manager") {
    router.push("/admin");
    return;
  }

  router.push("/en/account");
}
