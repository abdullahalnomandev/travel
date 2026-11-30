"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Legacy route — vendor signup removed; customer signup only. */
export default function SignupStepRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/signup");
  }, [router]);

  return null;
}
