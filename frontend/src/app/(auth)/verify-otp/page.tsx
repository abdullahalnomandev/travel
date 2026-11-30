'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import OTPInput from 'react-otp-input';
import { toast } from 'react-toastify';
import AuthShell, { AuthCard, AuthField, authButtonClass } from '@/components/auth/StaffAuthShell';
import { getPasswordResetEmail, savePasswordResetOtp } from '@/utils/passwordReset';

export default function Page() {
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    const storedEmail = getPasswordResetEmail();
    if (!storedEmail) {
      toast.error('Please request a reset code first.');
      router.replace('/forgot-password');
      return;
    }
    setEmail(storedEmail);
  }, [router]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (otp.length !== 6) {
      toast.error('Please enter the 6-digit code.');
      return;
    }

    savePasswordResetOtp(otp);
    router.push('/update-password');
  };

  return (
    <AuthShell>
      <AuthCard
        title="Enter reset code"
        subtitle={
          email
            ? `We sent a 6-digit code to ${email}.`
            : 'Enter the 6-digit code from your email.'
        }
        footer={
          <>
            Didn&apos;t receive a code?{' '}
            <Link href="/forgot-password" className="font-semibold text-primary hover:opacity-80">
              Resend
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <AuthField label="Verification code">
            <OTPInput
              value={otp}
              onChange={setOtp}
              numInputs={6}
              skipDefaultStyles
              containerStyle={{ justifyContent: 'space-between', gap: '8px' }}
              renderInput={(props) => (
                <input
                  {...props}
                  className="h-12 w-11 rounded-xl border border-gray-200 bg-white text-center text-lg font-semibold text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 sm:w-12"
                />
              )}
            />
          </AuthField>

          <button type="submit" className={authButtonClass}>
            Continue
          </button>
        </form>
      </AuthCard>
    </AuthShell>
  );
}
