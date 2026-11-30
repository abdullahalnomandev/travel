'use client';

import { IconLoader2 } from '@tabler/icons-react';

export default function AdminAuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-3">
        <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-gray-500">Checking access...</p>
      </div>
    </div>
  );
}
