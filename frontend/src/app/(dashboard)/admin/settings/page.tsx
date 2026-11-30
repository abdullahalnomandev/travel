'use client';

import { useRef, useState, useEffect, Suspense, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  IconBuildingStore,
  IconWorld,
  IconCreditCard,
  IconBell,
  IconShieldLock,
  IconSearch as IconSeo,
  IconAlertTriangle,
  IconPhoto,
  IconCheck,
  IconPlus,
  IconX,
  IconEye,
  IconEyeOff,
  IconDeviceFloppy,
  IconTrash,
  IconCopy,
  IconUpload,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import ChangePasswordForm from '@/components/account/change-password-form';
import NotificationPermissionSettings from '@/components/notifications/NotificationPermissionSettings';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import {
  ADMIN_SETTINGS_TABS_HIDDEN,
  canAccessSettingsTab,
  getVisibleSettingsTabs,
} from '@/utils/adminAccess';
import {
  buildBusinessSettingsPayload,
  buildNotificationsSettingsPayload,
  mergeAdminSettings,
  mergeSettingsSectionPayload,
  SETTINGS_TAB_LABELS,
} from '@/utils/adminSettings';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from '@/redux/fetures/admin/settingsApi';

const TABS = [
  { key: 'general', label: 'General', icon: IconBuildingStore },
  { key: 'business', label: 'Business Info', icon: IconWorld },
  { key: 'payments', label: 'Payments & Currency', icon: IconCreditCard },
  { key: 'notifications', label: 'Notifications', icon: IconBell },
  { key: 'security', label: 'Security', icon: IconShieldLock },
  { key: 'seo', label: 'SEO', icon: IconSeo },
  { key: 'danger', label: 'Danger Zone', icon: IconAlertTriangle },
];

const CURRENCIES = ['USD ($)', 'EUR (€)', 'GBP (£)', 'BDT (৳)', 'JPY (¥)'];
const TIMEZONES = ['UTC', 'America/New_York', 'Europe/London', 'Asia/Dhaka', 'Asia/Tokyo'];

function SaveBar({ onSave, saved, isSaving = false }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-100 pt-5 sm:mt-8">
      {saved && (
        <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
          <IconCheck className="h-3.5 w-3.5" />
          Saved
        </span>
      )}
      <button
        type="button"
        onClick={() => onSave()}
        disabled={isSaving}
        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <IconDeviceFloppy className="h-4 w-4" />
        {isSaving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );
}

function MissingDataAlert({ missingFields = [] }) {
  if (!missingFields.length) return null;

  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 sm:mb-6">
      <div className="flex items-start gap-3">
        <IconAlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-semibold text-amber-900">Some settings are still missing</p>
          <p className="mt-1 text-sm text-amber-700">
            Complete the required fields below to finish your admin setup.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {missingFields.map((field) => (
              <li
                key={`${field.section}-${field.field}`}
                className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200"
              >
                {SETTINGS_TAB_LABELS[field.section] || field.section}: {field.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FieldLabel({ children, hint }) {
  return (
    <div className="mb-1.5">
      <label className="block text-xs font-semibold text-gray-500">{children}</label>
      {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

function TextInput(props) {
  return (
    <input
      {...props}
      className="w-full rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
    />
  );
}

function TextArea(props) {
  return (
    <textarea
      {...props}
      className="w-full resize-none rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
    />
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full appearance-none rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  );
}

function Toggle({ checked, onChange, label, description, disabled = false, locked = false }) {
  const isOn = locked ? true : checked;

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900">
          {label}
          {locked && (
            <span className="ml-2 rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500">
              Always on
            </span>
          )}
        </p>
        {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        disabled={disabled || locked}
        onClick={() => onChange(!isOn)}
        aria-checked={isOn}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${isOn ? 'bg-primary' : 'bg-gray-200'
          } ${disabled || locked ? 'cursor-not-allowed opacity-80' : ''}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isOn ? 'translate-x-5' : 'translate-x-0'
            }`}
        />
      </button>
    </div>
  );
}

function EmailToggle({ settingKey, locks, checked, onChange, ...props }) {
  const locked = locks.has(settingKey);
  return (
    <Toggle
      {...props}
      checked={locked ? true : checked !== false}
      locked={locked}
      disabled={locked}
      onChange={(val) => {
        if (!locked) onChange(val);
      }}
    />
  );
}

function SectionCard({ title, description, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <h3 className="text-sm font-semibold text-gray-900 sm:text-base">{title}</h3>
        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

/* ---------------- Logo Upload ---------------- */
function LogoUpload({ value, onChange }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onChange('');
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <FieldLabel>Logo</FieldLabel>

      <div
        onClick={() => !value && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${dragActive
          ? 'border-primary bg-primary/5'
          : 'border-gray-200 bg-gray-50/50 hover:border-primary/40'
          } ${!value ? 'cursor-pointer' : ''}`}
      >
        {value ? (
          <>
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
              <img src={value} alt="Logo" className="h-full w-full object-contain" />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Replace image
              </button>
              <span className="text-gray-300">|</span>
              <button
                type="button"
                onClick={handleRemove}
                className="text-sm font-semibold text-red-500 hover:underline"
              >
                Remove
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-primary/20">
              <IconPhoto className="h-6 w-6 text-primary" strokeWidth={1.75} />
            </div>

            <p className="text-sm font-semibold text-gray-700">
              Drop your image here, or{' '}
              <span className="text-primary underline underline-offset-2">browse</span>
            </p>

            <p className="text-xs text-gray-400">Supports: JPG, JPEG, PNG</p>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>

      {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

/* ---------------- General ---------------- */
function GeneralTab({ data, onChange, onSave, saved, isSaving }) {
  return (
    <div className="flex flex-col gap-5">
      <SectionCard title="Site Identity" description="Your brand name and logo shown across the site and emails.">
        <LogoUpload
          value={data.logo}
          onChange={(logo) => onChange({ ...data, logo })}
        />

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Site name</FieldLabel>
            <TextInput
              value={data.siteName}
              onChange={(e) => onChange({ ...data, siteName: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Tagline</FieldLabel>
            <TextInput
              value={data.tagline}
              onChange={(e) => onChange({ ...data, tagline: e.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Regional Settings" description="Controls timezone and date display settings.">
        <div>
          <FieldLabel>Timezone</FieldLabel>
          <Select value={data.timezone} onChange={(v) => onChange({ ...data, timezone: v })} options={TIMEZONES} />
        </div>
      </SectionCard>

      <SectionCard title="Maintenance Mode">
        <Toggle
          checked={data.maintenanceMode}
          onChange={(v) => onChange({ ...data, maintenanceMode: v })}
          label="Enable maintenance mode"
          description="Visitors will see a maintenance page instead of the storefront."
        />
      </SectionCard>

      <SaveBar onSave={onSave} saved={saved} isSaving={isSaving} />
    </div>
  );
}
/* Contact page sidebar + regional numbers: static — contact-page-aside-static.ts */

/* ---------------- Business Info ---------------- */
function BusinessTab({ data, onChange, onSave, saved, isSaving }) {
  return (
    <div className="flex flex-col gap-5">
      <SectionCard title="Contact Information" description="Shown in the footer, contact page, and customer emails.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Business email</FieldLabel>
            <TextInput
              type="email"
              autoComplete="email"
              value={data.email ?? ''}
              onChange={(e) => onChange({ ...data, email: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Email label</FieldLabel>
            <TextInput
              value={data.emailLabel || ''}
              onChange={(e) => onChange({ ...data, emailLabel: e.target.value })}
              placeholder="General Inquiries - 24/7"
            />
          </div>
          <div>
            <FieldLabel>Phone number</FieldLabel>
            <TextInput
              value={data.phone ?? ''}
              onChange={(e) => onChange({ ...data, phone: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>WhatsApp number</FieldLabel>
            <TextInput
              value={data.whatsapp || ''}
              onChange={(e) => onChange({ ...data, whatsapp: e.target.value })}
              placeholder="+1 424-339-1886"
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>WhatsApp label</FieldLabel>
            <TextInput
              value={data.whatsappLabel || ''}
              onChange={(e) => onChange({ ...data, whatsappLabel: e.target.value })}
              placeholder="Intl. WhatsApp - 24/7"
            />
          </div>
        </div>
        <div className="mt-4">
          <FieldLabel>Business address</FieldLabel>
          <TextArea
            rows={3}
            value={data.address ?? ''}
            onChange={(e) => onChange({ ...data, address: e.target.value })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Social Links">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {['facebook', 'instagram', 'twitter', 'youtube'].map((platform) => (
            <div key={platform}>
              <FieldLabel>{platform.charAt(0).toUpperCase() + platform.slice(1)}</FieldLabel>
              <TextInput
                value={data.social?.[platform] ?? ''}
                onChange={(e) =>
                  onChange({
                    ...data,
                    social: { ...(data.social ?? {}), [platform]: e.target.value },
                  })
                }
                placeholder={`https://${platform}.com/...`}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      <SaveBar onSave={onSave} saved={saved} isSaving={isSaving} />
    </div>
  );
}

/* ---------------- Payments ---------------- */
function PaymentsTab({ data, onChange, onSave, saved, isSaving }) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <SectionCard title="Currency & Pricing">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Default currency</FieldLabel>
            <Select value={data.currency} onChange={(v) => onChange({ ...data, currency: v })} options={CURRENCIES} />
          </div>
          <div>
            <FieldLabel>Tax rate (%)</FieldLabel>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={data.taxRate}
              onChange={(e) => onChange({ ...data, taxRate: e.target.value })}
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Payment Gateway" description="Stripe / Razorpay API credentials for processing payments.">
        <div>
          <FieldLabel>Public key</FieldLabel>
          <TextInput
            value={data.publicKey}
            onChange={(e) => onChange({ ...data, publicKey: e.target.value })}
          />
        </div>
        <div className="mt-4">
          <FieldLabel>Secret key</FieldLabel>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={data.secretKey}
              onChange={(e) => onChange({ ...data, secretKey: e.target.value })}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 pr-10 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
            <button
              type="button"
              onClick={() => setShowKey((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label={showKey ? 'Hide secret key' : 'Show secret key'}
            >
              {showKey ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mt-5 divide-y divide-gray-100">
          <Toggle
            checked={data.stripeEnabled}
            onChange={(v) => onChange({ ...data, stripeEnabled: v })}
            label="Enable Stripe"
            description="Accept card payments via Stripe."
          />
          <Toggle
            checked={data.codEnabled}
            onChange={(v) => onChange({ ...data, codEnabled: v })}
            label="Enable Pay at Booking Office"
            description="Allow customers to reserve now and pay in person."
          />
        </div>
      </SectionCard>

      <SaveBar onSave={onSave} saved={saved} isSaving={isSaving} />
    </div>
  );
}

/* ---------------- Notifications ---------------- */
function NotificationsTab({ data, onChange, onSave, saved, isSaving }) {
  const locks = useMemo(() => new Set(data.emailLocks ?? []), [data.emailLocks]);

  const updateNotification = (key, value) => {
    if (locks.has(key)) return;
    onChange({ ...data, [key]: value });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Email Recipient */}
      <SectionCard
        title="Notification Recipient"
        description="Email address where admin notifications will be sent"
      >
        <div>
          <FieldLabel hint="e.g. admin@example.com">Recipient Email Address</FieldLabel>
          <TextInput
            type="email"
            autoComplete="email"
            value={data.recipientEmail ?? ''}
            onChange={(e) => onChange({ ...data, recipientEmail: e.target.value })}
            placeholder="Enter notification email address"
          />
        </div>
      </SectionCard>

      {/* Customer Emails */}
      <SectionCard
        title="Customer Emails"
        description="Control which emails are sent to customers"
      >
        <div className="space-y-3 divide-y divide-gray-100">
          <EmailToggle
            settingKey="emailWelcomeToCustomers"
            locks={locks}
            checked={data.emailWelcomeToCustomers !== false}
            onChange={(val) => updateNotification('emailWelcomeToCustomers', val)}
            label="Welcome Email (registration)"
            description="Sent when a customer registers"
          />
          <div className="pt-3">
            <EmailToggle
              settingKey="emailOrderConfirmation"
              locks={locks}
              checked={data.emailOrderConfirmation !== false}
              onChange={(val) => updateNotification('emailOrderConfirmation', val)}
              label="Order Confirmation"
              description="Sent when a booking is confirmed and paid"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.emailOrderReadyForReview !== false}
              onChange={(val) => updateNotification('emailOrderReadyForReview', val)}
              label="Review Request Follow-ups"
              description="Ask customers to review their tour after it's completed (up to 2 reminders)"
            />
          </div>
          <div className="pt-3">
            <EmailToggle
              settingKey="emailPaymentRefundConfirmation"
              locks={locks}
              checked={data.emailPaymentRefundConfirmation !== false}
              onChange={(val) => updateNotification('emailPaymentRefundConfirmation', val)}
              label="Payment Refund Confirmation"
              description="Send email confirmation when refunds are issued"
            />
          </div>
          <div className="pt-3">
            <EmailToggle
              settingKey="emailCancellationRequestStatus"
              locks={locks}
              checked={data.emailCancellationRequestStatus !== false}
              onChange={(val) => updateNotification('emailCancellationRequestStatus', val)}
              label="Cancellation approved (customer)"
              description="Sent when admin approves a cancellation request (not sent on reject)"
            />
          </div>
          <div className="pt-3">
            <EmailToggle
              settingKey="emailOrderCancelledNotice"
              locks={locks}
              checked={data.emailOrderCancelledNotice !== false}
              onChange={(val) => updateNotification('emailOrderCancelledNotice', val)}
              label="Order cancelled notice"
              description="Sent when a customer-initiated cancellation is recorded"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.emailSuspiciousActivityAlerts === true}
              onChange={(val) => updateNotification('emailSuspiciousActivityAlerts', val)}
              label="Suspicious Activity Alerts"
              description="Alert customer about suspicious account activity"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.emailNewsletterSubscriptionConfirmation !== false}
              onChange={(val) => updateNotification('emailNewsletterSubscriptionConfirmation', val)}
              label="Newsletter Subscription Confirmation"
              description="Send confirmation when customer subscribes to newsletter"
            />
          </div>
        </div>
      </SectionCard>

      {/* Admin Emails */}
      <SectionCard
        title="Admin Emails"
        description="Control which emails are sent to admin/staff"
      >
        <div className="space-y-3 divide-y divide-gray-100">
          <Toggle
            checked={data.emailNewCustomerRegistration !== false}
            onChange={(val) => updateNotification('emailNewCustomerRegistration', val)}
            label="New Customer Registration"
            description="Notify admin when new customer registers"
          />
          <div className="pt-3">
            <Toggle
              checked={data.newOrder !== false}
              onChange={(val) => updateNotification('newOrder', val)}
              label="New paid order"
              description="Optional admin email when orders are confirmed"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.cancellation !== false}
              onChange={(val) => updateNotification('cancellation', val)}
              label="Cancellations & refunds (admin)"
              description="Optional admin email for cancellations and refunds"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.emailSettlementInvoicePaidAdmin !== false}
              onChange={(val) => updateNotification('emailSettlementInvoicePaidAdmin', val)}
              label="Settlement invoice paid (admin)"
              description="Notify admin when a settlement invoice is marked paid"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.emailBlogCommentModeration !== false}
              onChange={(val) => updateNotification('emailBlogCommentModeration', val)}
              label="Blog Comment Moderation"
              description="Notify admin when new blog comments need moderation"
            />
          </div>
        </div>
      </SectionCard>

      {/* Legacy System Emails */}
      <SectionCard
        title="System Notifications"
        description="Legacy notification settings"
      >
        <div className="space-y-3 divide-y divide-gray-100">
          <Toggle
            checked={data.newBooking !== false}
            onChange={(val) => updateNotification('newBooking', val)}
            label="New Booking"
            description="In-app admin alert when a new order is started (before payment)"
          />
          <div className="pt-3">
            <Toggle
              checked={data.newReview === true}
              onChange={(val) => updateNotification('newReview', val)}
              label="New Review"
              description="Admin alerts and vendor emails when customers publish reviews"
            />
          </div>
          <div className="pt-3">
            <Toggle
              checked={data.newMessage !== false}
              onChange={(val) => updateNotification('newMessage', val)}
              label="New Message"
              description="In-app admin alerts and email when contact form messages arrive"
            />
          </div>
        </div>
      </SectionCard>

      <SaveBar onSave={onSave} saved={saved} isSaving={isSaving} />
    </div>
  );
}


/* ---------------- Security ---------------- */
function SecurityTab() {
  return (
    <div className="flex flex-col gap-5">
      <ChangePasswordForm />

      {false && (
        <SectionCard title="Active Sessions" description="Devices currently signed into this admin account.">
          <div className="divide-y divide-gray-100">
            {[
              { device: 'Chrome on macOS', location: 'Dhaka, Bangladesh', current: true },
              { device: 'Safari on iPhone', location: 'Dhaka, Bangladesh', current: false },
            ].map((session, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {session.device}
                    {session.current && (
                      <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                        This device
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">{session.location}</p>
                </div>
                {!session.current && (
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

function parseMetaKeywordsInput(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

/* ---------------- SEO ---------------- */
function SeoTab({ data, onChange, onSave, saved, isSaving }) {
  const [keywordsInput, setKeywordsInput] = useState(() =>
    (data.keywords ?? []).filter(Boolean).join(', '),
  );

  const keywordsSyncKey = (data.keywords ?? []).join('\0');
  useEffect(() => {
    setKeywordsInput((data.keywords ?? []).filter(Boolean).join(', '));
  }, [keywordsSyncKey]);

  const keywordTags = parseMetaKeywordsInput(keywordsInput);

  const commitKeywords = () => {
    const keywords = parseMetaKeywordsInput(keywordsInput);
    onChange({ ...data, keywords });
    return keywords;
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionCard
        title="Meta Defaults"
        description="Saved here and applied on the live site (default title, description, and keywords in page source). Per-page dictionary copy still sets most page titles unless you fill these defaults."
      >
        <div>
          <FieldLabel>Meta title</FieldLabel>
          <TextInput
            value={data.metaTitle}
            onChange={(e) => onChange({ ...data, metaTitle: e.target.value })}
          />
        </div>
        <div className="mt-4">
          <FieldLabel>Meta description</FieldLabel>
          <TextArea
            rows={3}
            value={data.metaDescription}
            onChange={(e) => onChange({ ...data, metaDescription: e.target.value })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Meta keywords"
        description="Comma-separated phrases (e.g. Rome tours, private transfers). Output as site-wide meta keywords when set."
      >
        <FieldLabel hint="Separate with commas">Keywords</FieldLabel>
        <TextInput
          value={keywordsInput}
          onChange={(e) => setKeywordsInput(e.target.value)}
          onBlur={commitKeywords}
          placeholder="Rome tours, Vatican tickets, airport transfer"
        />
        {keywordTags.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {keywordTags.map((kw, i) => (
              <span
                key={`${kw}-${i}`}
                className="rounded-full bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
              >
                {kw}
              </span>
            ))}
          </div>
        ) : null}
      </SectionCard>

      <SaveBar
        onSave={() => {
          const keywords = parseMetaKeywordsInput(keywordsInput);
          onSave({ ...data, keywords });
        }}
        saved={saved}
        isSaving={isSaving}
      />
    </div>
  );
}

/* ---------------- Danger Zone ---------------- */
/* ---------------- Notifications Tab ---------------- */
function DangerTab() {
  const [confirmText, setConfirmText] = useState('');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const apiKey = process.env.NEXT_PUBLIC_DEMO_API_KEY ?? '';

  const copyKey = () => {
    navigator.clipboard?.writeText(apiKey);
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionCard title="API Key" description="Used for external integrations. Keep this secret.">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 font-mono text-sm text-gray-600">
            <span className="block truncate">{apiKeyVisible ? apiKey : '•'.repeat(28)}</span>
          </div>
          <button
            type="button"
            onClick={() => setApiKeyVisible((p) => !p)}
            aria-label="Toggle API key visibility"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
          >
            {apiKeyVisible ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={copyKey}
            aria-label="Copy API key"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
          >
            <IconCopy className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          className="mt-3 text-xs font-semibold text-primary hover:underline"
        >
          Regenerate key
        </button>
      </SectionCard>

      <div className="rounded-xl border border-red-100 bg-red-50/40 p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-red-600 sm:text-base">
          <IconAlertTriangle className="h-5 w-5" />
          Danger Zone
        </h3>
        <p className="mt-1 text-sm text-red-500/80">
          These actions are irreversible. Please proceed with caution.
        </p>

        <div className="mt-5 flex flex-col gap-3 divide-y divide-red-100">
          <div className="flex flex-col items-start justify-between gap-3 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-gray-900">Clear all cached data</p>
              <p className="text-xs text-gray-500">Forces a fresh rebuild of cached pages and search indexes.</p>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-100"
            >
              Clear Cache
            </button>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 pt-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-gray-900">Delete this store</p>
              <p className="text-xs text-gray-500">
                Permanently deletes all tours, orders, and customer data. Type{' '}
                <span className="font-mono font-semibold">DELETE</span> to confirm.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="flex-1 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-red-400 focus:ring-4 focus:ring-red-100"
            />
            <button
              type="button"
              disabled={confirmText !== 'DELETE'}
              className="flex items-center justify-center gap-2 rounded-lg bg-red-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconTrash className="h-4 w-4" />
              Delete Store
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="text-sm text-gray-500">Loading settings...</div>}>
      <AdminSettingsContent />
    </Suspense>
  );
}

function AdminSettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAdminAccess();
  const visibleTabs = useMemo(() => getVisibleSettingsTabs(user, TABS), [user]);
  const [activeTab, setActiveTab] = useState('business');
  const [saved, setSaved] = useState(false);

  const { data: settingsResponse, isLoading, isError, error, refetch } = useGetAdminSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateAdminSettingsMutation();

  const settings = useMemo(() => mergeAdminSettings(settingsResponse), [settingsResponse]);

  const missingFieldsForUi = useMemo(
    () =>
      (settings.missingFields || []).filter(
        (field) => !ADMIN_SETTINGS_TABS_HIDDEN.has(field.section),
      ),
    [settings.missingFields],
  );

  const [general, setGeneral] = useState(settings.general);
  const [business, setBusiness] = useState(settings.business);
  const [payments, setPayments] = useState(settings.payments);
  const [notifications, setNotifications] = useState(settings.notifications);
  const [security, setSecurity] = useState(settings.security);
  const [seo, setSeo] = useState(settings.seo);
  const hydratedFromServer = useRef(false);
  const businessRef = useRef(business);
  const generalRef = useRef(general);
  const paymentsRef = useRef(payments);
  const notificationsRef = useRef(notifications);
  const securityRef = useRef(security);
  const seoRef = useRef(seo);

  businessRef.current = business;
  generalRef.current = general;
  paymentsRef.current = payments;
  notificationsRef.current = notifications;
  securityRef.current = security;
  seoRef.current = seo;

  useEffect(() => {
    if (!settingsResponse || hydratedFromServer.current) return;

    const merged = mergeAdminSettings(settingsResponse);
    setGeneral(merged.general);
    setBusiness(merged.business);
    setPayments(merged.payments);
    setNotifications(merged.notifications);
    setSecurity(merged.security);
    setSeo(merged.seo);
    generalRef.current = merged.general;
    businessRef.current = merged.business;
    paymentsRef.current = merged.payments;
    notificationsRef.current = merged.notifications;
    securityRef.current = merged.security;
    seoRef.current = merged.seo;
    hydratedFromServer.current = true;
  }, [settingsResponse]);

  const syncRefsFromMerged = useCallback((merged: ReturnType<typeof mergeAdminSettings>) => {
    generalRef.current = merged.general;
    businessRef.current = merged.business;
    paymentsRef.current = merged.payments;
    notificationsRef.current = merged.notifications;
    securityRef.current = merged.security;
    seoRef.current = merged.seo;
  }, []);

  const patchBusiness = useCallback((next: typeof business) => {
    businessRef.current = next;
    setBusiness(next);
  }, []);

  const patchGeneral = useCallback((next: typeof general) => {
    generalRef.current = next;
    setGeneral(next);
  }, []);

  const patchPayments = useCallback((next: typeof payments) => {
    paymentsRef.current = next;
    setPayments(next);
  }, []);

  const patchNotifications = useCallback((next: typeof notifications) => {
    notificationsRef.current = next;
    setNotifications(next);
  }, []);

  const patchSeo = useCallback((next: typeof seo) => {
    seoRef.current = next;
    setSeo(next);
  }, []);

  const handleSave = async (payloadOverride) => {
    if (isSaving) return;

    const sectionOverride =
      payloadOverride != null &&
      typeof payloadOverride === 'object' &&
      !('nativeEvent' in payloadOverride)
        ? payloadOverride
        : undefined;

    const section = activeTab;
    const businessSnapshot =
      section === 'business'
        ? {
            ...businessRef.current,
            social: { ...(businessRef.current.social ?? {}) },
          }
        : null;

    let payload = sectionOverride;
    if (!payload) {
      if (section === 'business' && businessSnapshot) {
        payload = buildBusinessSettingsPayload(businessSnapshot as Record<string, unknown>);
      } else if (section === 'notifications') {
        payload = buildNotificationsSettingsPayload(
          notificationsRef.current,
          settings.notifications,
          businessRef.current?.email,
        );
      } else {
        const sectionMap = {
          general: generalRef.current,
          payments: paymentsRef.current,
          security: securityRef.current,
          seo: seoRef.current,
        };
        payload = mergeSettingsSectionPayload(
          section,
          sectionMap[section],
          settings[section],
        );
      }
    }

    if (!payload) return;

    if (sectionOverride && section === 'seo') {
      setSeo(sectionOverride);
      seoRef.current = sectionOverride;
    }

    try {
      const savedPayload = await updateSettings({ section, data: payload }).unwrap();
      if (!savedPayload || typeof savedPayload !== 'object') {
        toast.error('Save failed: server returned no settings.');
        return;
      }

      if (section === 'business' && businessSnapshot) {
        const { data: freshSettings } = await refetch();
        if (freshSettings && typeof freshSettings === 'object') {
          const fromDb = mergeAdminSettings(freshSettings as Record<string, unknown>).business;
          businessRef.current = fromDb;
          setBusiness(fromDb);
        } else {
          businessRef.current = businessSnapshot;
          setBusiness(businessSnapshot);
        }
      } else {
        const merged = mergeAdminSettings(savedPayload as Record<string, unknown>);
        setGeneral(merged.general);
        setBusiness(merged.business);
        setPayments(merged.payments);
        setNotifications(merged.notifications);
        setSecurity(merged.security);
        setSeo(merged.seo);
        syncRefsFromMerged(merged);
      }

      setSaved(true);
      toast.success('Settings saved successfully!', { toastId: 'admin-settings-saved' });
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      const status = (err as { status?: string | number })?.status;
      if (status === 'FETCH_ERROR' || status === 'PARSING_ERROR') {
        toast.error(
          'Cannot reach the API server. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.',
        );
        return;
      }
      toast.error(getApiErrorMessage(err, 'Failed to save settings.'));
    }
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
    setSaved(false);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', key);
    router.replace(`/admin/settings?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (!tab || !TABS.some((item) => item.key === tab)) {
      return;
    }

    if (canAccessSettingsTab(user, tab)) {
      setActiveTab(tab);
      return;
    }

    const fallbackTab = visibleTabs[0]?.key || 'security';
    setActiveTab(fallbackTab);
  }, [searchParams, user, visibleTabs]);

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Loading settings...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
        {getApiErrorMessage(error, 'Failed to load settings.')}
        <button type="button" onClick={refetch} className="ml-2 font-semibold underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <MissingDataAlert missingFields={missingFieldsForUi} />

      <div className="flex flex-col gap-5 lg:flex-row lg:gap-6">
        {/* Tab nav */}
        <div className="lg:w-60 lg:shrink-0">
          <div className="rounded-xl border border-gray-100 bg-white p-2 shadow-sm lg:sticky lg:top-20">
            <div className="flex gap-1 overflow-x-auto scrollbar-hide lg:flex-col lg:overflow-visible">
              {visibleTabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleTabChange(key)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition lg:w-full ${activeTab === key
                    ? key === 'danger'
                      ? 'bg-red-50 text-red-600'
                      : 'bg-primary/10 text-primary'
                    : 'text-gray-600 hover:bg-gray-50'
                    }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab content */}
        <div className="min-w-0 flex-1 space-y-5">
          {activeTab === 'general' && (
            <GeneralTab data={general} onChange={patchGeneral} onSave={handleSave} saved={saved} isSaving={isSaving} />
          )}
          {activeTab === 'business' && (
            <BusinessTab data={business} onChange={patchBusiness} onSave={handleSave} saved={saved} isSaving={isSaving} />
          )}
          {activeTab === 'payments' && (
            <PaymentsTab data={payments} onChange={patchPayments} onSave={handleSave} saved={saved} isSaving={isSaving} />
          )}
          {activeTab === 'notifications' && (
            <NotificationsTab
              data={notifications}
              onChange={patchNotifications}
              onSave={handleSave}
              saved={saved}
              isSaving={isSaving}
            />
          )}
          {activeTab === 'security' && (
            <SecurityTab />
          )}
          {activeTab === 'seo' && (
            <SeoTab data={seo} onChange={patchSeo} onSave={handleSave} saved={saved} isSaving={isSaving} />
          )}
          {activeTab === 'danger' && <DangerTab />}
        </div>
      </div>
    </div>
  );
}