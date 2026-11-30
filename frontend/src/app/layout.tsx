import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "Nordova Travels",
  icons: {
    icon: [{ url: "/nordova-travels.logo.svg", type: "image/svg+xml" }],
    shortcut: "/nordova-travels.logo.svg",
    apple: "/nordova-travels.logo.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body
        className="flex min-h-screen flex-col antialiased"
        data-locale="en"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
