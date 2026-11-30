'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { IconEye, IconEyeOff, IconLock } from '@tabler/icons-react';
import AuthShell, { AuthCard, AuthField, authButtonClass, authInputClass } from '@/components/auth/StaffAuthShell';
import { useResetPasswordMutation } from '@/redux/fetures/auth/resetPassword';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  clearPasswordResetSession,
  getPasswordResetEmail,
  getPasswordResetOtp,
} from '@/utils/passwordReset';

export default function Page() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    password: '',
    password_confirmation: '',
  });
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  useEffect(() => {
    const storedEmail = getPasswordResetEmail();
    const storedOtp = getPasswordResetOtp();

    if (!storedEmail || !storedOtp) {
      toast.error('Please complete the reset flow from the beginning.');
      router.replace('/forgot-password');
      return;
    }

    setEmail(storedEmail);
    setOtp(storedOtp);
  }, [router]);

  const handleChange = (field) => (e) => {
    setFormData((current) => ({ ...current, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.password_confirmation) {
      toast.error('Password confirmation does not match.');
      return;
    }

    try {
      const result = await resetPassword({
        email,
        otp,
        password: formData.password,
        password_confirmation: formData.password_confirmation,
      }).unwrap();

      clearPasswordResetSession();
      toast.success(result.message || 'Password updated successfully.');
      router.push('/login');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to reset password.'));
    }
  };

  return (
    <AuthShell>
      <AuthCard
        title="Set a new password"
        subtitle={email ? `Choose a new password for ${email}.` : 'Choose a new password for your account.'}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AuthField label="New password">
            <div className="relative">
              <IconLock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={formData.password}
                onChange={handleChange('password')}
                placeholder="At least 8 characters"
                className={`${authInputClass} pl-11 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </AuthField>

          <AuthField label="Confirm password">
            <div className="relative">
              <IconLock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={formData.password_confirmation}
                onChange={handleChange('password_confirmation')}
                placeholder="Repeat your password"
                className={`${authInputClass} pl-11 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
          </AuthField>

          <button type="submit" disabled={isLoading} className={authButtonClass}>
            {isLoading ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </AuthCard>
    </AuthShell>
  );
}
