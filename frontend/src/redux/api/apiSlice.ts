import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import url from "./baseUrl";
import { getStoredToken, handleExpiredSession } from "@/utils/auth";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: url,
  prepareHeaders: (headers, { type }) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      headers.set("X-Time-Zone", timeZone);
    }
    if (type === "mutation" && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
      headers.set("Accept", "application/json");
    }
    return headers;
  },
});

// Endpoints where a 401 means "wrong credentials", not "your session ended".
const AUTH_ENDPOINTS = [
  "/auth/login",
  "/auth/login-code",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
];

const isAuthRequest = (args) => {
  const requestUrl = typeof args === "string" ? args : args?.url ?? "";
  return AUTH_ENDPOINTS.some((path) => requestUrl.startsWith(path));
};

/**
 * Sends the user back to login when the stored token is rejected, instead of
 * leaving every dashboard screen showing a dead-end error while it keeps
 * retrying the same unauthorized request.
 */
const baseQueryWithAuthGuard = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401 && getStoredToken() && !isAuthRequest(args)) {
    handleExpiredSession();
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithAuthGuard,
  tagTypes: [
    "auth", "dashboard", "analytics", "booking", "tour", "review", "user", "favorite", "payment", "notification", "manager", "adminRole", "adminSettings", "publicSettings", "blog", "supportMessage", "newsletterSubscriber", "customer", "coupon", "category", "activityLog", "wallet", "bokun", "tourApproval", "tourTimeline", "sitePage",
  ],

  endpoints: () => ({}),
});
