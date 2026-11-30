'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { IconShieldLock, IconUserShield } from '@tabler/icons-react';
import AdminRolesTab from '@/components/admin-dashboard/admin-roles-tab';
import AdminManagersTab from '@/components/admin-dashboard/admin-managers-tab';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { canManageManagers } from '@/utils/adminManagers';

const TABS = [
  { key: 'roles', label: 'Role & Permission', icon: IconShieldLock },
  { key: 'managers', label: 'Managers', icon: IconUserShield },
];

function ManagersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading } = useAdminAccess();
  const [activeTab, setActiveTab] = useState('roles');

  const requestedTab = useMemo(() => {
    const tab = searchParams.get('tab');
    return TABS.some((item) => item.key === tab) ? tab : 'roles';
  }, [searchParams]);

  useEffect(() => {
    setActiveTab(requestedTab);
  }, [requestedTab]);

  useEffect(() => {
    if (isLoading) return;

    if (!canManageManagers(user)) {
      router.replace('/admin');
    }
  }, [user, isLoading, router]);

  if (isLoading || !canManageManagers(user)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Loading managers...
      </div>
    );
  }

  const handleTabChange = (key) => {
    setActiveTab(key);
    router.replace(`/admin/managers?tab=${key}`);
  };

  return (
    <div>
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="lg:w-64 lg:shrink-0">
          <div className="flex gap-2 overflow-x-auto rounded-2xl bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.06)] lg:flex-col lg:overflow-visible">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => handleTabChange(key)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition lg:w-full ${
                  activeTab === key
                    ? 'bg-primary/10 text-primary'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {activeTab === 'roles' && <AdminRolesTab />}
          {activeTab === 'managers' && <AdminManagersTab />}
        </div>
      </div>
    </div>
  );
}

export default function ManagersPage() {
  return (
    <Suspense fallback={<div className="py-10 text-center text-sm text-gray-500">Loading managers...</div>}>
      <ManagersPageContent />
    </Suspense>
  );
}
