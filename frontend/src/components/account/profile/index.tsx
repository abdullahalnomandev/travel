"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { getClientSessionEmail, setClientLoggedIn } from "@/lib/auth/client-session";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useGetMeQuery, useUpdateProfileMutation } from "@/redux/fetures/auth/profile";
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from "@/redux/fetures/notifications/notificationPreferencesApi";
import { splitFullName, syncUserToStorage } from "@/utils/auth";
import { getApiErrorMessage } from "@/utils/apiError";
import ProfileAccountInfoSection from "./ProfileAccountInfoSection";
import ProfileNotificationsSection from "./ProfileNotificationsSection";
import ProfileDeleteAccountSection from "./ProfileDeleteAccountSection";

function nameFromSessionEmail(sessionEmail: string) {
  const local = sessionEmail.split("@")[0] ?? "";
  const parts = local.replace(/[._-]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return {
      firstName: parts[0]!.charAt(0).toUpperCase() + parts[0]!.slice(1),
      lastName: parts.slice(1).join(" "),
    };
  }
  if (parts[0]) {
    return {
      firstName: parts[0]!.charAt(0).toUpperCase() + parts[0]!.slice(1),
      lastName: "",
    };
  }
  return { firstName: "", lastName: "" };
}

export default function ProfilePage({ dict, lang }: { dict: Dictionary; lang: Locale }) {
  const t = dict.account.profile;

  const { token, isReady } = useAuthToken();
  const { data: meData } = useGetMeQuery(undefined, { skip: !token });
  const { data: prefs } = useGetNotificationPreferencesQuery(undefined, { skip: !token });
  const [updateProfile, { isLoading: isSavingProfile }] = useUpdateProfileMutation();
  const [updatePreferences, { isLoading: isSavingPrefs }] = useUpdateNotificationPreferencesMutation();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyPush, setNotifyPush] = useState(false);

  const user = meData?.user;

  useEffect(() => {
    if (user) {
      const { firstName: first, lastName: last } = splitFullName(user.name ?? "");
      setFirstName(first);
      setLastName(last);
      setEmail(user.email ?? "");
      setPhone(user.phone ?? "");
      return;
    }

    const sessionEmail = getClientSessionEmail();
    if (!sessionEmail) return;
    setEmail(sessionEmail);
    const { firstName: first, lastName: last } = nameFromSessionEmail(sessionEmail);
    setFirstName(first);
    setLastName(last);
  }, [user]);

  useEffect(() => {
    if (!prefs) return;
    setNotifyEmail(prefs.email_newsletter !== false);
    setNotifyPush(prefs.desktop_enabled === true);
  }, [prefs]);

  const ensureCanSave = useCallback(() => {
    if (!isReady || !token) {
      toast.error(t.signInToSave);
      return false;
    }
    return true;
  }, [isReady, token, t.signInToSave]);

  const handleSaveAccount = useCallback(async () => {
    if (!ensureCanSave()) return;

    const name = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    if (!name) {
      toast.error("Please enter your name.");
      return;
    }

    try {
      const result = await updateProfile({
        name,
        phone: phone.trim(),
      }).unwrap();

      syncUserToStorage(result.user);
      if (result.user?.email) {
        setClientLoggedIn(true, result.user.email);
      }
      toast.success(result.message || t.saveSuccess);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save profile."));
    }
  }, [ensureCanSave, firstName, lastName, phone, t.saveSuccess, updateProfile]);

  const handleSavePreferences = useCallback(async () => {
    if (!ensureCanSave()) return;

    try {
      await updatePreferences({
        email_newsletter: notifyEmail,
        desktop_enabled: notifyPush,
      }).unwrap();
      toast.success(t.preferencesSaveSuccess);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save preferences."));
    }
  }, [ensureCanSave, notifyEmail, notifyPush, t.preferencesSaveSuccess, updatePreferences]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">{t.title}</h1>
        <p className="mt-2 text-sm text-zinc-500 sm:text-base">{t.subtitle}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_minmax(280px,360px)] lg:items-start">
        <ProfileAccountInfoSection
          dict={dict}
          firstName={firstName}
          lastName={lastName}
          email={email}
          phone={phone}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          onEmailChange={setEmail}
          onPhoneChange={setPhone}
          onSave={handleSaveAccount}
          isSaving={isSavingProfile}
          emailReadOnly={Boolean(token && user?.email)}
        />

        <ProfileNotificationsSection
          dict={dict}
          notifyEmail={notifyEmail}
          notifyPush={notifyPush}
          onNotifyEmailChange={setNotifyEmail}
          onNotifyPushChange={setNotifyPush}
          onSave={handleSavePreferences}
          isSaving={isSavingPrefs}
        />
      </div>

      <ProfileDeleteAccountSection dict={dict} lang={lang} />
    </div>
  );
}
