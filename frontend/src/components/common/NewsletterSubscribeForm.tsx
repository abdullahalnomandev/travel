'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import { useSubscribeNewsletterMutation } from '@/redux/fetures/newsletter/newsletterApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { cn } from '@/lib/utils';

function IconArrowRight(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M5 12l14 0" />
      <path d="M13 18l6 -6" />
      <path d="M13 6l6 6" />
    </svg>
  );
}

const autofillClass =
  'autofill:shadow-[inset_0_0_0_1000px_#ffffff] autofill:[-webkit-text-fill-color:#18181b]';

export default function NewsletterSubscribeForm({
  variant = 'inline',
  source = 'footer',
}: {
  variant?: 'inline' | 'stacked';
  source?: string;
}) {
  const [email, setEmail] = useState('');
  const [subscribe, { isLoading }] = useSubscribeNewsletterMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmed = email.trim();
    if (!trimmed) {
      toast.error('Please enter your email address.');
      return;
    }

    try {
      const result = await subscribe({ email: trimmed, source }).unwrap();
      toast.success(result.message || 'Thank you for subscribing!');
      setEmail('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to subscribe. Please try again.'));
    }
  };

  const stacked = variant === 'stacked';

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'flex w-full',
        stacked ? 'flex-col gap-2.5' : 'flex-col gap-2 sm:flex-row sm:items-stretch',
      )}
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        autoComplete="email"
        disabled={isLoading}
        className={cn(
          'w-full min-w-0 rounded-xl border border-white/15 bg-white px-3.5 py-2.5 text-sm text-zinc-900',
          'placeholder:text-zinc-400 outline-none transition',
          'focus:border-[var(--gold-600)] focus:ring-2 focus:ring-[var(--gold-600)]/25',
          'disabled:cursor-not-allowed disabled:opacity-60',
          autofillClass,
        )}
      />
      <button
        type="submit"
        disabled={isLoading}
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
          'bg-[var(--gold-600)] hover:bg-[var(--gold-700)]',
          'disabled:cursor-not-allowed disabled:opacity-60',
          !stacked && 'sm:w-auto',
        )}
      >
        <span>{isLoading ? 'Subscribing…' : 'Subscribe'}</span>
        {!isLoading ? <IconArrowRight className="h-4 w-4" aria-hidden /> : null}
      </button>
    </form>
  );
}
