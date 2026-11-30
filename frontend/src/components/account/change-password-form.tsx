'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { IconLock, IconEye, IconEyeOff, IconCheck } from '@tabler/icons-react';
import { useChangePasswordMutation } from '@/redux/fetures/auth/settings';
import { getApiErrorMessage } from '@/utils/apiError';

const EMPTY_FORM = {
  current_password: '',
  password: '',
  password_confirmation: '',
};

type PasswordFieldKey = keyof typeof EMPTY_FORM;

function PasswordInput({
  label,
  placeholder,
  value,
  onChange,
  visible,
  onToggleVisible,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-gray-500">{label}</label>
      <div className="relative">
        <input
          placeholder={placeholder}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={label.includes('Current') ? 'current-password' : 'new-password'}
          className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-gray-600"
        >
          {visible ? <IconEyeOff size={18} stroke={2} /> : <IconEye size={18} stroke={2} />}
        </button>
      </div>
    </div>
  );
}

export default function ChangePasswordForm({ className = '' }) {
  const [visible, setVisible] = useState<Record<PasswordFieldKey, boolean>>({
    current_password: false,
    password: false,
    password_confirmation: false,
  });
  const [passwordForm, setPasswordForm] = useState(EMPTY_FORM);
  const [saved, setSaved] = useState(false);
  const [changePassword, { isLoading: isSaving }] = useChangePasswordMutation();

  const handlePasswordChange = (field: PasswordFieldKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const toggleVisible = (field: PasswordFieldKey) => {
    setVisible((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const result = await changePassword(passwordForm).unwrap();
      toast.success(result.message || 'Password updated successfully');
      setPasswordForm(EMPTY_FORM);
      setVisible({
        current_password: false,
        password: false,
        password_confirmation: false,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update password'));
    }
  };

  return (
    <div className={`overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm ${className}`}>
      <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <IconLock size={18} stroke={2} className="text-primary" />
        <h3 className="text-sm font-semibold text-gray-900 sm:text-base">Change Password</h3>
      </div>

      <form onSubmit={handlePasswordSubmit} className="space-y-4 p-4 sm:p-5">
        <PasswordInput
          label="Current Password"
          placeholder="Enter current password"
          value={passwordForm.current_password}
          onChange={handlePasswordChange('current_password')}
          visible={visible.current_password}
          onToggleVisible={() => toggleVisible('current_password')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordInput
            label="New Password"
            placeholder="Enter new password"
            value={passwordForm.password}
            onChange={handlePasswordChange('password')}
            visible={visible.password}
            onToggleVisible={() => toggleVisible('password')}
          />
          <PasswordInput
            label="Confirm New Password"
            placeholder="Confirm new password"
            value={passwordForm.password_confirmation}
            onChange={handlePasswordChange('password_confirmation')}
            visible={visible.password_confirmation}
            onToggleVisible={() => toggleVisible('password_confirmation')}
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
          {saved && (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
              <IconCheck size={16} stroke={2} />
              Updated
            </span>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSaving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
