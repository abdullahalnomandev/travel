"use client";

import { Suspense } from "react";
import { defaultLocale, getDictionary } from "@/lib/dictionaries";
import CheckoutSuccessContent from "@/components/checkout/CheckoutSuccessContent";

export default function CheckoutSuccessPageClient() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-zinc-500">Loading…</div>}>
      <CheckoutSuccessContent lang={defaultLocale} dict={getDictionary(defaultLocale)} />
    </Suspense>
  );
}
