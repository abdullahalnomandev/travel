'use client';

import { useEffect, useState } from 'react';
import { IconArrowBackUp } from '@tabler/icons-react';
import { getImpersonationAdmin, isImpersonating, stopImpersonation } from '@/utils/auth';
import { useAdminAccess } from '@/hooks/useAdminAccess';

export default function AdminImpersonationBanner() {
  const { user } = useAdminAccess();
  const [impersonating, setImpersonating] = useState(false);
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    const sync = () => {
      setImpersonating(isImpersonating());
      setAdmin(getImpersonationAdmin());
    };

    sync();
    window.addEventListener('auth-changed', sync);
    return () => window.removeEventListener('auth-changed', sync);
  }, []);

  if (!impersonating || !user) {
    return null;
  }

  const handleBackToAdmin = () => {
    const restored = stopImpersonation();
    if (restored) {
      window.location.assign('/admin/managers?tab=managers');
    }
  };

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-amber-900">
          Viewing as manager: {user.name}
        </p>
        <p className="text-xs text-amber-700">
          You are logged in as this manager account
          {admin?.name ? ` (admin: ${admin.name})` : ''}. Switch back to continue as admin.
        </p>
      </div>
      <button
        type="button"
        onClick={handleBackToAdmin}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
      >
        <IconArrowBackUp size={16} />
        Back to admin
      </button>
    </div>
  );
}
