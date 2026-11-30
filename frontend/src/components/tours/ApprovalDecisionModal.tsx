'use client';

import { useState } from 'react';
import { IconCheck, IconX, IconAlertTriangle } from '@tabler/icons-react';

const VARIANTS = {
  approve: {
    title: 'Approve',
    icon: IconCheck,
    iconClass: 'bg-emerald-500/10 text-emerald-600',
    confirmClass: 'bg-emerald-500 hover:bg-emerald-600',
    label: 'Internal note (optional)',
    placeholder: 'Add a note for your records…',
    required: false,
  },
  reject: {
    title: 'Reject',
    icon: IconX,
    iconClass: 'bg-red-500/10 text-red-500',
    confirmClass: 'bg-red-500 hover:bg-red-600',
    label: 'Reason for rejection',
    placeholder: 'Explain what needs to change…',
    required: true,
  },
  suspend: {
    title: 'Suspend',
    icon: IconAlertTriangle,
    iconClass: 'bg-orange-500/10 text-orange-500',
    confirmClass: 'bg-orange-500 hover:bg-orange-600',
    label: 'Reason for suspension',
    placeholder: 'Why is this item being taken out of the store?',
    required: true,
  },
  reinstate: {
    title: 'Re-enable',
    icon: IconCheck,
    iconClass: 'bg-emerald-500/10 text-emerald-600',
    confirmClass: 'bg-emerald-500 hover:bg-emerald-600',
    label: 'Internal note (optional)',
    placeholder: 'Add a note for your records…',
    required: false,
  },
  withdraw: {
    title: 'Withdraw request',
    icon: IconAlertTriangle,
    iconClass: 'bg-gray-500/10 text-gray-500',
    confirmClass: 'bg-gray-800 hover:bg-gray-900',
    label: 'Reason (optional)',
    placeholder: 'Why are you pulling this request back?',
    required: false,
  },
  request_cancellation: {
    title: 'Request late cancellation',
    icon: IconAlertTriangle,
    iconClass: 'bg-amber-500/10 text-amber-600',
    confirmClass: 'bg-amber-500 hover:bg-amber-600',
    label: 'Reason for the late cancellation',
    placeholder: 'Why does this booking need to be cancelled after the cutoff?',
    required: true,
  },
};

/**
 * Rendered only while the modal is open, so each time it opens the draft message
 * starts empty without an effect resetting state.
 */
function DecisionForm({ variant, subtitle, description, onCancel, onConfirm, isSaving }) {
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState(false);

  const config = VARIANTS[variant] ?? VARIANTS.approve;
  const Icon = config.icon;
  const trimmed = message.trim();
  const invalid = config.required && trimmed.length < 3;

  const submit = () => {
    setTouched(true);
    if (invalid) return;
    onConfirm(trimmed || null);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className={`flex h-11 w-11 items-center justify-center rounded-full ${config.iconClass}`}>
          <Icon size={20} stroke={2} />
        </div>

        <h4 className="mt-4 text-base font-semibold text-gray-900">
          {config.title}
          {subtitle ? <span className="font-normal text-gray-500"> — {subtitle}</span> : null}
        </h4>
        {description ? <p className="mt-2 text-sm text-gray-500">{description}</p> : null}

        <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-gray-500">
          {config.label}
          {config.required ? <span className="ml-1 text-red-500">*</span> : null}
        </label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onBlur={() => setTouched(true)}
          rows={4}
          placeholder={config.placeholder}
          className={`mt-1.5 w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:ring-4 ${
            touched && invalid
              ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
              : 'border-gray-200 focus:border-primary focus:ring-primary/10'
          }`}
        />
        {touched && invalid && (
          <p className="mt-1.5 text-xs text-red-500">Please write at least a few words.</p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isSaving}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${config.confirmClass}`}
          >
            {isSaving ? 'Saving…' : config.title}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ApprovalDecisionModal({
  open,
  variant = 'approve',
  subtitle,
  description,
  onCancel,
  onConfirm,
  isSaving = false,
}) {
  if (!open) return null;

  return (
    <DecisionForm
      key={variant}
      variant={variant}
      subtitle={subtitle}
      description={description}
      onCancel={onCancel}
      onConfirm={onConfirm}
      isSaving={isSaving}
    />
  );
}
