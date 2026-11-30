'use client';

import Link from 'next/link';

export function ProfileLoadingState({ message = 'Loading profile...' }) {
  return <div className="text-sm text-black/60">{message}</div>;
}

export function ProfileLoginRequiredState({ homeHref = '/' }) {
  return (
    <div>
      <p className="text-sm text-black/60">Please log in to view your profile.</p>
      <Link
        href={homeHref}
        className="mt-3 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-medium text-white"
      >
        Go Home
      </Link>
    </div>
  );
}

export function ProfileErrorState({ onRetry, message = 'Unable to load profile.' }) {
  return (
    <div>
      <p className="text-sm text-red-500">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white"
      >
        Retry
      </button>
    </div>
  );
}
