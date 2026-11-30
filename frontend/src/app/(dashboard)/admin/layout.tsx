import { Amatic_SC, Geist, Geist_Mono, Inter } from "next/font/google";
import AdminDashboardShell from "../../../components/admin-dashboard/admin-dashboard-shell";


const amaticSC = Amatic_SC({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-amatic-sc",
});

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function RootLayout({ children }) {
  return (
    <div
      className={`${amaticSC.variable} ${geistSans.variable} ${geistMono.variable} ${inter.variable} relative min-h-screen bg-white font-[family:var(--font-inter)] antialiased`}
    >
      <AdminDashboardShell>{children}</AdminDashboardShell>
    </div>
  );
}