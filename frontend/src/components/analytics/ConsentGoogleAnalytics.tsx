"use client";

import { useEffect, useState } from "react";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import { COOKIE_CONSENT_UPDATED_EVENT, hasConsent } from "@/utils/cookieConsent";

/** Loads GA only after the visitor opts in to analytics (and an ID is configured). */
export default function ConsentGoogleAnalytics({
  measurementId,
}: {
  measurementId: string;
}) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(hasConsent("analytics"));
    sync();
    window.addEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!allowed) return null;

  return <GoogleAnalytics measurementId={measurementId} />;
}
