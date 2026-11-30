'use client';

import {
  IconUserCircle,
  IconMail,
  IconPhone,
  IconMapPin,
  IconShieldCheck,
  IconDeviceFloppy,
} from '@tabler/icons-react';
import { formatRole, userDisplayFirstName } from '@/utils/auth';

export default function ProfileForm({
  user,
  formData,
  onChange,
  onSubmit,
  isSaving = false,
  showRole = false,
}) {
  const handleChange = (field) => (e) => {
    onChange({ ...formData, [field]: e.target.value });
  };

  return (
    <form
      onSubmit={onSubmit}
      className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm"
    >
      <div className="flex items-center gap-4 border-b border-gray-100 px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 sm:h-16 sm:w-16">
          <IconUserCircle size={36} stroke={1.5} className="text-primary sm:h-10 sm:w-10" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-gray-900">
            {userDisplayFirstName(user, user?.email) || user?.name}
          </p>
          <p className="truncate text-sm text-gray-500">{user?.email}</p>
          {showRole && user?.role && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <IconShieldCheck size={14} stroke={2} />
              {formatRole(user.role)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-5">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
            <IconUserCircle size={14} stroke={2} />
            Full Name
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={handleChange('name')}
            className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
            <IconMail size={14} stroke={2} />
            Email
          </label>
          <input
            type="email"
            value={user?.email || ''}
            readOnly
            className="w-full rounded-lg border border-gray-100 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-500 outline-none"
          />
        </div>

        {showRole && (
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
              <IconShieldCheck size={14} stroke={2} />
              Role
            </label>
            <input
              type="text"
              value={formatRole(user?.role)}
              readOnly
              className="w-full rounded-lg border border-gray-100 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-500 outline-none"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
            <IconPhone size={14} stroke={2} />
            Phone
          </label>
          <input
            type="text"
            value={formData.phone}
            onChange={handleChange('phone')}
            placeholder="Enter phone number"
            className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div className={showRole ? 'sm:col-span-2' : ''}>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
            <IconMapPin size={14} stroke={2} />
            Address
          </label>
          <input
            type="text"
            value={formData.address}
            onChange={handleChange('address')}
            placeholder="Enter address"
            className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-gray-100 px-4 py-4 sm:px-5">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <IconDeviceFloppy size={16} stroke={2} />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
