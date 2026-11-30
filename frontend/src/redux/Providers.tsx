"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";
import store from "./store/store";
import AuthCookieSync from "@/components/auth/AuthCookieSync";
import NotificationSocketProvider from "@/components/notifications/NotificationSocketProvider";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AuthCookieSync />
      <NotificationSocketProvider>{children}</NotificationSocketProvider>
    </Provider>
  );
}
