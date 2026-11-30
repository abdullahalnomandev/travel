import type { Metadata } from "next";
import Providers from '@/redux/Providers';

export const metadata: Metadata = {
  title: {
    default: "Admin | Nordova Travels",
    template: "%s | Nordova Travels Admin",
  },
  robots: { index: false, follow: false },
};
import { ToastContainer } from 'react-toastify';
import NextTopLoader from 'nextjs-toploader';
import '@/styles/admin-dashboard.css';
import 'react-toastify/dist/ReactToastify.css';

export default function DashboardLayout({ children }) {
  return (
    <Providers>
      <NextTopLoader color="#71717a" height={4} speed={800} showSpinner={false} easing="ease" />
      <ToastContainer position="top-right" autoClose={4000} />
      {children}
    </Providers>
  );
}