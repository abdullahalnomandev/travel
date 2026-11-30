'use client';

import {
  IconShieldCheck,
  IconCalendar,
  IconLock,
} from '@tabler/icons-react';
import ProfileForm from '@/components/account/profile-form';
import ChangePasswordForm from '@/components/account/change-password-form';
import {
  ProfileErrorState,
  ProfileLoadingState,
  ProfileLoginRequiredState,
} from '@/components/account/profile-page-states';
import { useProfileForm } from '@/hooks/useProfileForm';
import { formatRole } from '@/utils/auth';
import { getPageLabel } from '@/utils/adminManagers';

function formatJoinedDate(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function getUserPermissions(user) {
  if (!user) return [];

  if (user.role === 'admin') {
    return [];
  }

  let permissions = user.permissions;

  if (typeof permissions === 'string') {
    try {
      permissions = JSON.parse(permissions);
    } catch {
      permissions = [];
    }
  }

  return Array.isArray(permissions) ? permissions : [];
}

function SideCard({ title, icon: Icon, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <Icon size={18} stroke={2} className="text-primary" />
        <h3 className="text-sm font-semibold text-gray-900 sm:text-base">{title}</h3>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ManagerAccessCard({ user }) {
  const permissions = getUserPermissions(user);

  return (
    <SideCard title="Your Access" icon={IconShieldCheck}>
      <div className="space-y-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-gray-500">Account status</span>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
              user?.status === 'Active'
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-gray-100 text-gray-500'
            }`}
          >
            {user?.status || 'Active'}
          </span>
        </div>

        <div>
          <p className="mb-2 text-gray-500">Assigned pages</p>
          {permissions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {permissions.map((key) => (
                <span
                  key={key}
                  className="rounded-md bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-100"
                >
                  {getPageLabel(key)}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No page access assigned yet.</p>
          )}
        </div>
      </div>
    </SideCard>
  );
}

function AdminAccountCard({ user }) {
  return (
    <SideCard title="Account Details" icon={IconCalendar}>
      <div className="space-y-3.5 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-gray-500">Role</span>
          <span className="font-semibold text-gray-900">{formatRole(user?.role)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-gray-500">Access level</span>
          <span className="font-semibold text-gray-900">Full admin access</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-gray-500">Member since</span>
          <span className="font-semibold text-gray-900">{formatJoinedDate(user?.created_at)}</span>
        </div>
      </div>
    </SideCard>
  );
}

export default function Page() {
  const {
    token,
    user,
    formData,
    setFormData,
    isLoading,
    isError,
    isSaving,
    refetch,
    saveProfile,
  } = useProfileForm();

  const isManager = user?.role === 'manager';

  if (isLoading) {
    return <ProfileLoadingState message="Loading profile..." />;
  }

  if (!token) {
    return <ProfileLoginRequiredState />;
  }

  if (isError) {
    return <ProfileErrorState onRetry={refetch} />;
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2 lg:space-y-6">
          <ProfileForm
            user={user}
            formData={formData}
            onChange={setFormData}
            onSubmit={saveProfile}
            isSaving={isSaving}
            showRole
          />

          <ChangePasswordForm />
        </div>

        <div className="space-y-5 lg:space-y-6">
          {isManager ? (
            <ManagerAccessCard user={user} />
          ) : (
            <AdminAccountCard user={user} />
          )}

          {isManager && (
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800 sm:p-5">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <IconLock size={16} />
                Manager account
              </div>
              <p>
                You can only access admin pages assigned to you. Contact the main admin if you need more access.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
