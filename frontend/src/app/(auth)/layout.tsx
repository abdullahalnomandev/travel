import Providers from '@/redux/Providers';
import { ToastContainer } from 'react-toastify';
import '@/styles/admin-dashboard.css';
import 'react-toastify/dist/ReactToastify.css';

export default function AuthLayout({ children }) {
  return (
    <Providers>
      <ToastContainer position="top-right" autoClose={4000} />
      {children}
    </Providers>
  );
}
