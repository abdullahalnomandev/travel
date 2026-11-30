"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { siteContentClassName } from "@/lib/site-layout";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";
import { useSubmitContactMutation } from "@/redux/fetures/contact/contactApi";
import { useGetPublicSettingsQuery } from "@/redux/fetures/settings/publicSettingsApi";
import { getApiErrorMessage } from "@/utils/apiError";

const fieldClass =
  "w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";
const fieldBad =
  "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200";

type SubjectKey = keyof Dictionary["contactPage"]["subjects"];

function FieldLabel({
  htmlFor,
  children,
  optional,
  hasError,
}: {
  htmlFor: string;
  children: React.ReactNode;
  optional?: string;
  hasError?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "mb-1.5 block text-sm font-semibold",
        hasError ? "text-red-800" : "text-zinc-800",
      )}
    >
      {children}
      {optional ? (
        <span className="ml-1.5 text-xs font-normal text-zinc-400">({optional})</span>
      ) : (
        <span className="text-red-500"> *</span>
      )}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-red-600" role="alert">
      {message}
    </p>
  );
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function FormSection({
  title,
  hint,
  children,
  noBorder,
}: {
  title?: string;
  hint?: string;
  children: React.ReactNode;
  noBorder?: boolean;
}) {
  // No border if noBorder given, or if there's no title/hint
  if (noBorder || (!title && !hint)) return <section className="space-y-4">{children}</section>;
  return (
    <section className="space-y-4">
      <div className="border-b border-zinc-100 pb-3">
        <h2 className="text-base font-bold text-zinc-900">{title}</h2>
        <p className="mt-0.5 text-sm text-zinc-500">{hint}</p>
      </div>
      {children}
    </section>
  );
}

export default function ContactPageContent({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const p = dict.contactPage;
  const { data: publicSettings } = useGetPublicSettingsQuery();
  const contact = publicSettings?.contact ?? {};

  const aside = useMemo(() => {
    const block = p.aside;
    return {
      title: block.title,
      hint: block.hint,
      email: String(contact.email || "").trim(),
      emailLabel: String(contact.emailLabel || "").trim(),
      whatsapp: String(contact.whatsapp || "").trim(),
      whatsappLabel: String(contact.whatsappLabel || "").trim(),
      supportTitle: block.supportTitle,
      supportRegions: block.supportRegions,
    };
  }, [p.aside, contact]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState<SubjectKey | "">("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitContact, { isLoading }] = useSubmitContactMutation();

  const fe = p.fieldErrors;

  const fieldErrors = useMemo(() => {
    if (!submitted) {
      return { name: "", email: "", subject: "", message: "" };
    }
    return {
      name: !name.trim() ? fe.nameRequired : "",
      email: !email.trim()
        ? fe.emailRequired
        : !isValidEmail(email)
          ? fe.emailInvalid
          : "",
      subject: !subject ? fe.subjectRequired : "",
      message: !message.trim() ? fe.messageRequired : "",
    };
  }, [submitted, name, email, subject, message, fe]);

  const invalid = Object.values(fieldErrors).some(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");

    const nextErrors = {
      name: !name.trim() ? fe.nameRequired : "",
      email: !email.trim()
        ? fe.emailRequired
        : !isValidEmail(email)
          ? fe.emailInvalid
          : "",
      subject: !subject ? fe.subjectRequired : "",
      message: !message.trim() ? fe.messageRequired : "",
    };
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      await submitContact({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: p.subjects[subject as SubjectKey],
        message: message.trim(),
      }).unwrap();
      setDone(true);
    } catch (err) {
      setFormError(getApiErrorMessage(err, p.sendFailed));
    }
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
        <h1 className={ty.sectionTitle}>{p.title}</h1>
        <p className={cn(ty.body, "mt-4")}>{p.subtitle}</p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:items-start lg:gap-12">
        <form
          onSubmit={onSubmit}
          className="space-y-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8"
          noValidate
        >
          <FormSection noBorder>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor="contact-name"
                  hasError={Boolean(fieldErrors.name)}
                >
                  {p.nameLabel}
                </FieldLabel>
                <input
                  id="contact-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={p.namePlaceholder}
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
                  className={cn(fieldClass, fieldErrors.name && fieldBad)}
                />
                <FieldError id="contact-name-error" message={fieldErrors.name} />
              </div>
              <div>
                <FieldLabel
                  htmlFor="contact-email"
                  hasError={Boolean(fieldErrors.email)}
                >
                  {p.emailLabel}
                </FieldLabel>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={p.emailPlaceholder}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
                  className={cn(fieldClass, fieldErrors.email && fieldBad)}
                />
                <FieldError id="contact-email-error" message={fieldErrors.email} />
              </div>
              <div>
                <FieldLabel htmlFor="contact-phone" optional={p.phoneOptional}>
                  {p.phoneLabel}
                </FieldLabel>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={p.phonePlaceholder}
                  autoComplete="tel"
                  className={fieldClass}
                />
              </div>
              <div>
                <FieldLabel
                  htmlFor="contact-subject"
                  hasError={Boolean(fieldErrors.subject)}
                >
                  {p.subjectLabel}
                </FieldLabel>
                <select
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectKey | "")}
                  aria-invalid={Boolean(fieldErrors.subject)}
                  aria-describedby={
                    fieldErrors.subject ? "contact-subject-error" : undefined
                  }
                  className={cn(fieldClass, fieldErrors.subject && fieldBad)}
                >
                  <option value="">{p.subjectPlaceholder}</option>
                  {(Object.keys(p.subjects) as SubjectKey[]).map((key) => (
                    <option key={key} value={key}>
                      {p.subjects[key]}
                    </option>
                  ))}
                </select>
                <FieldError id="contact-subject-error" message={fieldErrors.subject} />
              </div>
            </div>
          </FormSection>

          {/* For the message section, we're not passing a title/hint and setting noBorder, so no border above */}
          <FormSection noBorder>
            <div>
              <FieldLabel
                htmlFor="contact-message"
                hasError={Boolean(fieldErrors.message)}
              >
                {p.messageLabel}
              </FieldLabel>
              <textarea
                id="contact-message"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={p.messagePlaceholder}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={
                  fieldErrors.message ? "contact-message-error" : undefined
                }
                className={cn(
                  fieldClass,
                  "resize-y min-h-[140px]",
                  fieldErrors.message && fieldBad,
                )}
              />
              <FieldError id="contact-message-error" message={fieldErrors.message} />
            </div>
          </FormSection>

          {formError ? (
            <p
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              role="alert"
            >
              {formError}
            </p>
          ) : submitted && invalid ? (
            <p
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              role="alert"
            >
              {p.formInvalidSummary}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-zinc-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500">{p.requiredFieldsNote}</p>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-interactive w-full rounded-full bg-zinc-900 px-8 py-3.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {isLoading ? p.submitting : p.submit}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          {aside.title || aside.hint || aside.email || aside.whatsapp ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 md:p-7">
              {aside.title ? (
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-800">
                  {aside.title}
                </h2>
              ) : null}
              {aside.hint ? (
                <p className={cn("text-sm text-zinc-600", aside.title && "mt-2")}>{aside.hint}</p>
              ) : null}

              {aside.email || aside.whatsapp ? (
                <div className={cn("space-y-5", (aside.title || aside.hint) && "mt-6")}>
                  {aside.email ? (
                    <div className="flex gap-3">
                      <Mail className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
                      <div>
                        {aside.emailLabel ? (
                          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                            {aside.emailLabel}
                          </p>
                        ) : null}
                        <a
                          href={`mailto:${aside.email}`}
                          className={cn(
                            "block text-sm font-medium text-zinc-900 hover:text-[var(--accent)]",
                            aside.emailLabel && "mt-1",
                          )}
                        >
                          {aside.email}
                        </a>
                      </div>
                    </div>
                  ) : null}

                  {aside.whatsapp ? (
                    <div className="flex gap-3">
                      <MessageCircle className="mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden />
                      <div>
                        {aside.whatsappLabel ? (
                          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                            {aside.whatsappLabel}
                          </p>
                        ) : null}
                        <a
                          href={`https://wa.me/${aside.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "block text-sm font-medium text-zinc-900 hover:text-[var(--accent)]",
                            aside.whatsappLabel && "mt-1",
                          )}
                        >
                          {aside.whatsapp}
                        </a>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {aside.supportTitle || aside.supportRegions.length > 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 md:p-7">
              {aside.supportTitle ? (
                <div className="flex items-center gap-2">
                  <Phone className="size-4 text-zinc-500" aria-hidden />
                  <h3 className="text-sm font-bold text-zinc-900">{aside.supportTitle}</h3>
                </div>
              ) : null}
              {aside.supportRegions.length > 0 ? (
                <ul className={cn("space-y-4", aside.supportTitle && "mt-4")}>
                  {aside.supportRegions.map((block) => (
                    <li key={block.region}>
                      <p className="text-xs font-semibold text-zinc-500">{block.region}</p>
                      {block.phones.map((phoneNumber) => (
                        <a
                          key={phoneNumber}
                          href={`tel:${phoneNumber.replace(/\s/g, "")}`}
                          className="mt-1 block text-sm font-medium text-zinc-900 hover:text-[var(--accent)]"
                        >
                          {phoneNumber}
                        </a>
                      ))}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
