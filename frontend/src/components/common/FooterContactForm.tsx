'use client';

import { useState } from 'react';
import { toast } from 'react-toastify';
import type { Dictionary } from '@/lib/dictionaries';
import { useSubmitContactMutation } from '@/redux/fetures/contact/contactApi';
import { getApiErrorMessage } from '@/utils/apiError';

const EMPTY_FORM = { name: '', email: '', message: '' };

type FooterFormCopy = Dictionary['footer'];

/**
 * Compact "get in touch" form for the footer. Posts through the same
 * /contact endpoint as the full Contact page, so submissions land in the
 * same admin inbox and go to whichever email Admin → Settings → Business
 * Info (or Notifications, once that tab is enabled) has on file — no
 * separate backend path to keep in sync.
 */
export default function FooterContactForm({ copy }: { copy: FooterFormCopy }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitContact, { isLoading }] = useSubmitContactMutation();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (!name || !email || !message) {
      toast.error(copy.formRequiredError);
      return;
    }

    try {
      await submitContact({ name, email, message, subject: 'Footer inquiry' }).unwrap();
      toast.success(copy.formSuccess);
      setForm(EMPTY_FORM);
    } catch (error) {
      toast.error(getApiErrorMessage(error, copy.formFailed));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          type="text"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          placeholder={copy.formNamePlaceholder}
          disabled={isLoading}
          className="w-full rounded-full bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/50 outline-none disabled:opacity-60"
        />
        <input
          type="email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
          placeholder={copy.formEmailPlaceholder}
          disabled={isLoading}
          className="w-full rounded-full bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/50 outline-none disabled:opacity-60"
        />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <textarea
          rows={1}
          value={form.message}
          onChange={(event) => setForm({ ...form, message: event.target.value })}
          placeholder={copy.formMessagePlaceholder}
          disabled={isLoading}
          className="w-full resize-none rounded-2xl bg-white/10 px-4 py-2.5 text-sm text-white placeholder-white/50 outline-none disabled:opacity-60 sm:rounded-full"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="shrink-0 cursor-pointer rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? copy.formSubmitting : copy.formSubmit}
        </button>
      </div>
    </form>
  );
}
