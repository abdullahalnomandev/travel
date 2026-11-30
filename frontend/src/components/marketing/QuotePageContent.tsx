"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { siteContentClassName } from "@/lib/site-layout";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

export default function QuotePageContent({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const p = dict.quotePage;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState<keyof typeof p.services>("airport");
  const [route, setRoute] = useState("");
  const [date, setDate] = useState("");
  const [passengers, setPassengers] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !route.trim()) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 700));
    setDone(true);
    setSubmitting(false);
  }

  if (done) {
    return (
      <div className={cn(siteContentClassName, "py-14 md:py-20")}>
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <h1 className={ty.sectionTitle}>{p.successTitle}</h1>
          <p className={cn(ty.bodySm, "mt-3")}>{p.successBody}</p>
          <Link
            href={localeHref(lang, "/")}
            className="btn-interactive mt-8 inline-flex rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white"
          >
            {p.backHome}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(siteContentClassName, "py-10 md:py-14")}>
      <header className="max-w-2xl">
        <p className={ty.eyebrowCaps}>{p.eyebrow}</p>
        <h1 className={cn(ty.sectionTitle, "mt-2")}>{p.title}</h1>
        <p className={cn(ty.body, "mt-4")}>{p.subtitle}</p>
      </header>

      <form
        onSubmit={onSubmit}
        className="mt-10 max-w-2xl space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={p.namePlaceholder}
            required
            className={fieldClass}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={p.emailPlaceholder}
            required
            className={fieldClass}
          />
        </div>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={p.phonePlaceholder}
          className={fieldClass}
        />
        <div>
          <label htmlFor="quote-service" className="mb-1.5 block text-xs font-semibold text-zinc-600">
            {p.serviceLabel}
          </label>
          <select
            id="quote-service"
            value={service}
            onChange={(e) => setService(e.target.value as keyof typeof p.services)}
            className={fieldClass}
          >
            {(Object.keys(p.services) as (keyof typeof p.services)[]).map((key) => (
              <option key={key} value={key}>
                {p.services[key]}
              </option>
            ))}
          </select>
        </div>
        <input
          value={route}
          onChange={(e) => setRoute(e.target.value)}
          placeholder={p.routePlaceholder}
          required
          className={fieldClass}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={date}
            onChange={(e) => setDate(e.target.value)}
            placeholder={p.datePlaceholder}
            className={fieldClass}
          />
          <input
            inputMode="numeric"
            value={passengers}
            onChange={(e) => setPassengers(e.target.value)}
            placeholder={p.passengersPlaceholder}
            className={fieldClass}
          />
        </div>
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={p.notesPlaceholder}
          className={cn(fieldClass, "resize-none")}
        />
        <button
          type="submit"
          disabled={submitting}
          className="btn-interactive w-full rounded-full bg-[var(--accent)] py-3.5 text-sm font-semibold text-white shadow-md shadow-[var(--accent)]/20 hover:brightness-110 disabled:opacity-60"
        >
          {submitting ? p.submitting : p.submit}
        </button>
      </form>
    </div>
  );
}
