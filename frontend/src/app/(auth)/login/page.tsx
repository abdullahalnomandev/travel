'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { buildPublicLoginRedirect } from '@/lib/auth/paths';

/** Legacy `/login` — always send users to locale login (`/en/login`, etc.). */
function LegacyLoginRedirect() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const from = searchParams.get('from');
    const session = searchParams.get('session');
    const returnPath = from ? decodeURIComponent(from) : undefined;

    const target = buildPublicLoginRedirect({
      returnPath,
      sessionExpired: session === 'expired',
    });

    window.location.replace(target);
  }, [searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-gray-500">
      Redirecting to sign in…
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-gray-500">
          Redirecting…
        </div>
      }
    >
      <LegacyLoginRedirect />
    </Suspense>
  );
}
