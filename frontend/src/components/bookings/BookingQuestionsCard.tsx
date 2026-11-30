'use client';

import { IconCheck, IconClipboard, IconClipboardList, IconUser } from '@tabler/icons-react';
import { useState } from 'react';

/**
 * Shows the checkout form the customer filled in for the activity provider.
 *
 * Data comes from `order.booking_questions` — groups of { label, value } that
 * the API has already ordered the way the customer saw them. Renders nothing
 * for orders placed before these answers were stored.
 */

function groupIcon(title) {
  return title.startsWith('Guest ') ? IconUser : null;
}

function toPlainText(groups) {
  return groups
    .map((group) => {
      const lines = group.items.map((item) => `${item.label}: ${item.value}`);
      return [group.title, ...lines].join('\n');
    })
    .join('\n\n');
}

function CopyButton({ groups }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(toPlainText(groups));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-primary hover:text-primary"
    >
      {copied ? (
        <IconCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
      ) : (
        <IconClipboard className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function BookingQuestionsCard({
  groups = [],
  transferReference = null,
  className = '',
}) {
  if (!groups?.length) return null;

  const reference = [
    transferReference?.pickup_place_id
      ? { label: 'Pickup place ID', value: transferReference.pickup_place_id }
      : null,
    transferReference?.dropoff_place_id
      ? { label: 'Drop-off place ID', value: transferReference.dropoff_place_id }
      : null,
  ].filter(Boolean);

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
          <IconClipboardList className="h-5 w-5 text-primary" aria-hidden="true" />
          Booking form details
        </h2>
        <CopyButton groups={groups} />
      </div>

      <div className="divide-y divide-gray-100">
        {groups.map((group) => {
          const Icon = groupIcon(group.title);

          return (
            <div key={group.title} className="p-4 sm:p-5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                {group.title}
              </h3>

              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {group.items.map((item, index) => (
                  <div
                    key={`${group.title}-${item.label}-${index}`}
                    className="min-w-0 rounded-lg bg-gray-50/70 px-3 py-2.5"
                  >
                    <dt className="text-xs text-gray-500">{item.label}</dt>
                    <dd className="mt-0.5 break-words text-sm font-semibold text-gray-900">
                      {item.value || '—'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}

        {reference.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-gray-50/60 px-4 py-3 sm:px-5">
            <span className="text-xs text-gray-400">Bókun reference</span>
            {reference.map((item) => (
              <span
                key={item.label}
                className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-xs font-medium text-gray-600"
              >
                {item.label}: {item.value}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
