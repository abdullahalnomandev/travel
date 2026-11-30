'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { IconEye, IconEyeOff, IconLock, IconMail, IconUser } from '@tabler/icons-react';
import AuthShell, { AuthCard, AuthField, authButtonClass, authInputClass } from '@/components/auth/StaffAuthShell';
import { useSignUpMutation } from '@/redux/fetures/auth/signUp';
import { getApiErrorMessage } from '@/utils/apiError';
import { persistAuthSession, redirectAfterAuth } from '@/utils/authSession';

export default function Page() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [emailError, setEmailError] = useState('');
  const [signUpUser, { isLoading }] = useSignUpMutation();

  const updateField = (field) => (e) => {
    setFormData((current) => ({ ...current, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setEmailError('');

    try {
      const result = await signUpUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      }).unwrap();

      persistAuthSession(result.token, result.user);
      toast.success(result.message || 'Account created. Please check your email to verify.');
      if (result.debug_verify_url) {
        console.info('Email verification URL:', result.debug_verify_url);
      }
      redirectAfterAuth(router, result.user);
    } catch (error) {
      const apiEmailError = error?.data?.errors?.email?.[0];
      if (apiEmailError) {
        setEmailError('This email is already registered. Please log in.');
        return;
      }
      toast.error(getApiErrorMessage(error, 'Could not create your account.'));
    }
  };

  return (
    <AuthShell>
      <AuthCard
        title="Create your account"
        subtitle="Sign up to book tours and keep track of your trips."
        footer={
          <>
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-primary hover:opacity-80">
              Log in
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AuthField label="Full name">
            <div className="relative">
              <IconUser size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                required
                value={formData.name}
                onChange={updateField('name')}
                placeholder="John Doe"
                className={`${authInputClass} pl-11`}
              />
            </div>
          </AuthField>

          <AuthField label="Email address">
            <div className="relative">
              <IconMail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => {
                  setEmailError('');
                  updateField('email')(e);
                }}
                placeholder="you@email.com"
                className={`${authInputClass} pl-11 ${emailError ? 'border-red-400' : ''}`}
                aria-invalid={emailError ? true : undefined}
              />
            </div>
            {emailError ? (
              <p className="mt-2 text-sm text-red-600" role="alert">
                {emailError}{' '}
                <Link href="/login" className="font-semibold text-red-700 underline">
                  Log in
                </Link>
              </p>
            ) : null}
          </AuthField>

          <AuthField label="Password">
            <div className="relative">
              <IconLock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={formData.password}
                onChange={updateField('password')}
                placeholder="At least 8 characters"
                className={`${authInputClass} pl-11 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </AuthField>

          <button type="submit" disabled={isLoading} className={authButtonClass}>
            {isLoading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
      </AuthCard>
    </AuthShell>
  );
}
