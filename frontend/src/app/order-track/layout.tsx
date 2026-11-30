import SiteChrome from "@/components/layout/SiteChrome";
import AosProvider from "@/components/AosProvider";
import SmoothScrollProvider from "@/components/SmoothScrollProvider";
import Providers from "@/redux/Providers";
import { defaultLocale, getDictionary } from "@/lib/dictionaries";
import "../globals.css";

/** `/order-track` has no `[lang]` segment; Redux and chrome live here. */
export default function OrderTrackRootLayout({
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
