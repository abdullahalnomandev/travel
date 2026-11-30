import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Pin Turbopack root so HMR resolves `next` from frontend/node_modules (pnpm). */
const appRoot = path.dirname(fileURLToPath(import.meta.url));

function apiStorageHostname(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").hostname;
  } catch {
    return "127.0.0.1";
  }
}

const LEGAL_REDIRECTS = [
  { from: "about-us", to: "about" },
  { from: "privacy-policy", to: "privacy" },
  { from: "privacy", to: "privacy" },
  { from: "terms-and-conditions", to: "terms" },
  { from: "terms", to: "terms" },
  { from: "booking-cancellation-policy", to: "booking-cancellation" },
  { from: "booking-cancellation", to: "booking-cancellation" },
  { from: "cookie-policy", to: "cookies" },
  { from: "cookies", to: "cookies" },
  { from: "cookie-preferences", to: "cookie-preferences" },
] as const;

const nextConfig: NextConfig = {
  async redirects() {
    const locales = ["en", "de", "es", "fr", "it", "ar", "zh"];
    const rules: { source: string; destination: string; permanent: boolean }[] = [];

    for (const lang of locales) {
      for (const { from, to } of LEGAL_REDIRECTS) {
        rules.push({
          source: `/${lang}/${from}`,
          destination: `/${lang}/legal/${to}`,
          permanent: true,
        });
      }
    }

    rules.push({
      source: "/login",
      destination: "/en/login",
      permanent: false,
    });

    return rules;
  },
  turbopack: {
    root: appRoot,
  },
  outputFileTracingRoot: appRoot,
  // Admin dashboard was migrated from JS; tighten types incrementally (see `pnpm exec tsc --noEmit`).
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "bestinrometour.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.bestinrometour.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "bokun.s3.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: apiStorageHostname(),
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: apiStorageHostname(),
        pathname: "/**",
      },
    ],
  },
  // allowedDevOrigins: ["proved-explanation-paxil-respective.trycloudflare.com"],
};

export default nextConfig;
