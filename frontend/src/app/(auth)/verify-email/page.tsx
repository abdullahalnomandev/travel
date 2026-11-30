'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { IconAlertCircle, IconCircleCheck, IconLoader2 } from '@tabler/icons-react';
import AuthShell, { AuthCard, authButtonClass } from '@/components/auth/StaffAuthShell';
import { useVerifyEmailMutation } from '@/redux/fetures/auth/verifyEmail';
import { getApiErrorMessage } from '@/utils/apiError';
import { persistAuthSession, redirectAfterAuth } from '@/utils/authSession';

function persistVerifiedUser(user: Record<string, unknown> | null | undefined) {
  if (!user || typeof window === 'undefined') return;

  try {
    const stored = localStorage.getItem('user');
    const current = stored ? JSON.parse(stored) : null;

    if (current?.id && current.id !== user.id) {
      return;
    }

    persistAuthSession(localStorage.getItem('token'), { ...(current || {}), ...user });
  } catch {
    // ignore malformed local storage
  }
}

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';
  const [verifyEmail] = useVerifyEmailMutation();
  const [status, setStatus] = useState(token && email ? 'verifying' : 'invalid');
  const [message, setMessage] = useState(
    token && email ? 'Verifying your email...' : 'This verification link is missing required details.'
  );

  useEffect(() => {
    if (!email || !token) return undefined;

    let cancelled = false;

    (async () => {
      try {
        const result = await verifyEmail({ email, token }).unwrap();
        if (cancelled) return;

        persistVerifiedUser(result.user);
        setStatus('success');
        setMessage(result.message || 'Your email has been verified.');

        const hasToken = typeof window !== 'undefined' && localStorage.getItem('token');
        if (hasToken) {
          setTimeout(() => redirectAfterAuth(router, result.user), 1600);
        }
      } catch (error) {
        if (cancelled) return;
        setStatus('error');
        setMessage(getApiErrorMessage(error, 'This verification link is invalid or has expired.'));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [email, token, verifyEmail, router]);

  const icon = {
    verifying: <IconLoader2 className="h-10 w-10 animate-spin text-primary" />,
    success: <IconCircleCheck className="h-10 w-10 text-emerald-600" />,
    error: <IconAlertCircle className="h-10 w-10 text-red-500" />,
    invalid: <IconAlertCircle className="h-10 w-10 text-amber-500" />,
  }[status];

  const title = status === 'success' ? 'Email verified' : 'Verify your email';

  return (
    <AuthShell>
      <AuthCard>
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gray-50">
            {icon}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">{message}</p>
          {status !== 'verifying' && (
            <Link href={status === 'success' ? '/login' : '/'} className={`${authButtonClass} mt-8`}>
              {status === 'success' ? 'Continue' : 'Back to home'}
            </Link>
          )}
        </div>
      </AuthCard>
    </AuthShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <AuthShell>
          <AuthCard>
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
              <IconLoader2 className="h-5 w-5 animate-spin" />
              Loading...
            </div>
          </AuthCard>
        </AuthShell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
