'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { IconMail } from '@tabler/icons-react';
import AuthShell, { AuthCard, AuthField, authButtonClass, authInputClass } from '@/components/auth/StaffAuthShell';
import { useForgotPasswordMutation } from '@/redux/fetures/auth/forgotPassword';
import { getApiErrorMessage } from '@/utils/apiError';
import { savePasswordResetEmail } from '@/utils/passwordReset';

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const result = await forgotPassword({ email: email.trim() }).unwrap();
      savePasswordResetEmail(email.trim());

      if (result.debug_otp) {
        toast.info(`Dev OTP: ${result.debug_otp}`);
      }

      toast.success(result.message || 'Reset code sent to your email.');
      router.push('/verify-otp');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to send reset code.'));
    }
  };

  return (
    <AuthShell>
      <AuthCard
        title="Forgot password?"
        subtitle="Enter your email and we will send a 6-digit code to reset your password."
        footer={
          <>
            Remember your password?{' '}
            <Link href="/login" className="font-semibold text-primary hover:opacity-80">
              Back to login
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AuthField label="Email address">
            <div className="relative">
              <IconMail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className={`${authInputClass} pl-11`}
              />
            </div>
          </AuthField>

          <button type="submit" disabled={isLoading} className={authButtonClass}>
            {isLoading ? 'Sending...' : 'Send reset code'}
          </button>
        </form>
      </AuthCard>
    </AuthShell>
  );
}
