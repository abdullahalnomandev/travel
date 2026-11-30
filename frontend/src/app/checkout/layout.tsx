import SiteChrome from "@/components/layout/SiteChrome";
import AosProvider from "@/components/AosProvider";
import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import Providers from "@/redux/Providers";
import { defaultLocale, getDictionary } from "@/lib/dictionaries";
import "../globals.css";

/**
 * Stripe success/cancel URLs use `/checkout/*` (no locale prefix).
 * These routes are outside `app/[lang]/layout`, so Redux and site chrome live here.
 */
export default function CheckoutRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = defaultLocale;
  const dict = getDictionary(lang);

  return (
    <Providers>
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
