"use client";

import { UserRound } from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import InternationalPhoneField from "@/components/ui/InternationalPhoneField";
import { cn } from "@/lib/utils";
import { AccountCardSection, AccountSaveButton, accountFieldClassName } from "./ui";

export default function ProfileAccountInfoSection({
  dict,
  firstName,
  lastName,
  email,
  phone,
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  onPhoneChange,
  onSave,
  isSaving = false,
  emailReadOnly = false,
}: {
  dict: Dictionary;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onSave?: () => void;
  isSaving?: boolean;
  emailReadOnly?: boolean;
}) {
  const t = dict.account.profile.accountInfo;

  return (
    <AccountCardSection
      icon={UserRound}
      title={t.title}
      hint={t.hint}
      footer={
        <div className="mt-8">
          <AccountSaveButton
            label={t.save}
            savingLabel={t.saving}
            onClick={onSave}
            disabled={isSaving || !onSave}
          />
        </div>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block space-y-1.5 sm:col-span-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.name}</span>
          <input
            value={firstName}
            onChange={(e) => onFirstNameChange(e.target.value)}
            className={accountFieldClassName()}
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.lastName}</span>
          <input
            value={lastName}
            onChange={(e) => onLastNameChange(e.target.value)}
            className={accountFieldClassName()}
          />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.email}</span>
          <input
            type="email"
            value={email}
            readOnly={emailReadOnly}
            onChange={(e) => onEmailChange(e.target.value)}
            className={cn(
              accountFieldClassName(),
              emailReadOnly && "cursor-not-allowed bg-zinc-50 text-zinc-500",
            )}
          />
        </label>
        <div className="space-y-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{t.phone}</span>
          <InternationalPhoneField value={phone} onChange={onPhoneChange} defaultCountry="BD" />
        </div>
      </div>
    </AccountCardSection>
  );
}
