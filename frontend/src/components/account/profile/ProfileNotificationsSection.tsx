"use client";

import { Bell } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { AccountCardSection, AccountSaveButton, AccountToggle } from "./ui";

export default function ProfileNotificationsSection({
  dict,
  notifyEmail,
  notifyPush,
  onNotifyEmailChange,
  onNotifyPushChange,
  onSave,
  isSaving = false,
}: {
  dict: Dictionary;
  notifyEmail: boolean;
  notifyPush: boolean;
  onNotifyEmailChange: (value: boolean) => void;
  onNotifyPushChange: (value: boolean) => void;
  onSave?: () => void;
  isSaving?: boolean;
}) {
  const t = dict.account.profile.notifications;

  const rows = [
    [t.email, notifyEmail, onNotifyEmailChange],
    [t.push, notifyPush, onNotifyPushChange],
  ] as const;

  return (
    <AccountCardSection
      icon={Bell}
      title={t.title}
      hint={t.hint}
      footer={
        <div className="mt-6">
          <AccountSaveButton
            label={t.save}
            savingLabel={t.saving}
            onClick={onSave}
            disabled={isSaving || !onSave}
          />
        </div>
      }
    >
      <ul className="divide-y divide-zinc-100">
        {rows.map(([label, on, setOn]) => (
          <li key={label} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <span className="text-sm font-medium text-zinc-800">{label}</span>
            <AccountToggle on={on} onChange={setOn} label={label} />
          </li>
        ))}
      </ul>
    </AccountCardSection>
  );
}
