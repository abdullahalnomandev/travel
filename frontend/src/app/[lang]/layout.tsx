import type { Metadata } from "next";
import { getDictionary, locales, asLocale } from "@/lib/dictionaries";
import ConsentGoogleAnalytics from "@/components/analytics/ConsentGoogleAnalytics";
import { getGoogleAnalyticsMeasurementId } from "@/lib/analytics/google-analytics-id";
import { buildRootMetadata } from "@/lib/seo/metadata";
import { fetchPublicSettings } from "@/lib/settings/public-settings";
import SiteChrome from "@/components/layout/SiteChrome";
import AosProvider from "@/components/AosProvider";
import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import Providers from "@/redux/Providers";
import LocaleDocument from "@/components/LocaleDocument";
import AppToastContainer from "@/components/common/AppToastContainer";

// Self-hosted fonts — single sans family site-wide (Transfeero-style)
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const dict = getDictionary(lang);
  const publicSettings = await fetchPublicSettings();
  return buildRootMetadata(dict, publicSettings?.seo);
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const gaId = getGoogleAnalyticsMeasurementId();

  return (
    <Providers>
      {gaId ? <ConsentGoogleAnalytics measurementId={gaId} /> : null}
      <AppToastContainer />
      <LocaleDocument lang={lang} />
      <AosProvider>
        <SmoothScrollProvider>
          <SiteChrome dict={dict} lang={lang}>
            {children}
          </SiteChrome>
        </SmoothScrollProvider>
      </AosProvider>
    </Providers>
  );
}
