"use client";

import { useState } from "react";
import { Info, UserRoundX } from "lucide-react";
import { toast } from "react-toastify";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import {
  ACCOUNT_DELETE_HOME_KEY,
  publicHomePath,
} from "@/lib/auth/paths";
import { useDeleteAccountMutation } from "@/redux/fetures/auth/settings";
import { clearAuthSession } from "@/utils/auth";
import { getApiErrorMessage } from "@/utils/apiError";

export default function ProfileDeleteAccountSection({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.account.profile.deleteAccount;
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    const ok = window.confirm(t.confirm);
    if (!ok || deleting || isLoading) return;

    setDeleting(true);
    const home = publicHomePath(lang);

    try {
      await deleteAccount().unwrap();
      sessionStorage.setItem(ACCOUNT_DELETE_HOME_KEY, home);
      clearAuthSession();
      window.location.replace(home);
    } catch (error) {
      setDeleting(false);
      toast.error(
        getApiErrorMessage(error, "Could not delete your account. Please try again."),
      );
    }
  }

  return (
    <section
      className="flex flex-col gap-5 rounded-2xl border border-red-200/90 bg-red-50/80 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6"
      aria-labelledby="profile-delete-heading"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <h2 id="profile-delete-heading" className="text-base font-bold text-red-900 sm:text-lg">
          {t.title}
        </h2>
        <p className="flex gap-2 text-sm leading-relaxed text-red-800/90">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-red-700/80" aria-hidden />
          <span>{t.warning}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting || isLoading}
        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/25 transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <UserRoundX className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        {deleting || isLoading ? "Deleting…" : t.button}
      </button>
    </section>
  );
}
