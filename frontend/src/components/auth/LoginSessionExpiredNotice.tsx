'use client';

import { useSearchParams } from 'next/navigation';

export default function LoginSessionExpiredNotice() {
  const searchParams = useSearchParams();

  if (searchParams.get('session') !== 'expired') {
    return null;
  }

  return (
    <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
      Your session ended. Please sign in again to continue.
    </p>
  );
}
