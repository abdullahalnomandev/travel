'use client';

import { useState } from 'react';
import {
  IconX,
  IconLoader2,
  IconCheck,
  IconMapPin,
  IconExternalLink,
} from '@tabler/icons-react';
import Link from 'next/link';
import { resolveStorageUrl } from '@/utils/storageUrl';
import {
  ACTOR_LABELS,
  REQUEST_STATUS_STYLES,
  approvalMeta,
  formatDateTime,
  timelineStyle,
} from '@/utils/tourApproval';

const SNAPSHOT_FIELDS = [
  ['title', 'Title'],
  ['location', 'Destination'],
  ['category', 'Category'],
  ['duration', 'Duration'],
  ['max_guests', 'Max guests'],
  ['min_age', 'Minimum age'],
  ['currency', 'Currency'],
];

function money(value, currency) {
  if (value === null || value === undefined) return '—';
  return `${currency || ''} ${(Number(value) / 100).toFixed(2)}`.trim();
}

function SubmittedVersion({ snapshot }) {
  if (!snapshot) {
    return <p className="py-8 text-center text-sm text-gray-400">No submitted data was stored for this attempt.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SNAPSHOT_FIELDS.map(([key, label]) => (
          <div key={key} className="rounded-lg border border-gray-100 bg-gray-50/80 px-3 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">{label}</p>
            <p className="mt-1 truncate text-sm font-semibold text-gray-900" title={String(snapshot[key] ?? '')}>
              {snapshot[key] === null || snapshot[key] === undefined || snapshot[key] === '' ? '—' : String(snapshot[key])}
            </p>
          </div>
        ))}
        <div className="rounded-lg border border-gray-100 bg-gray-50/80 px-3 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">From price</p>
          <p className="mt-1 text-sm font-semibold text-gray-900">
            {money(snapshot.from_price, snapshot.currency)}
          </p>
        </div>
        <div className="rounded-lg border border-gray-100 bg-gray-50/80 px-3 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Adult / child</p>
          <p className="mt-1 text-sm font-semibold text-gray-900">
            {money(snapshot.adult_price, snapshot.currency)} / {money(snapshot.child_price, snapshot.currency)}
          </p>
        </div>
        <div className="rounded-lg border border-gray-100 bg-gray-50/80 px-3 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">Store status</p>
          <p className="mt-1 text-sm font-semibold text-gray-900">{snapshot.is_active ? 'Active' : 'Draft'}</p>
        </div>
      </div>

      {snapshot.description && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Description</p>
          <div
            className="prose prose-sm mt-1.5 max-w-none rounded-lg border border-gray-100 p-3 text-sm text-gray-700"
            dangerouslySetInnerHTML={{ __html: snapshot.description }}
          />
        </div>
      )}

      {snapshot.highlights?.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Highlights</p>
          <ul className="mt-1.5 list-inside list-disc space-y-1 text-sm text-gray-700">
            {snapshot.highlights.map((item, index) => (
              <li key={index}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
            ))}
          </ul>
        </div>
      )}

      {snapshot.options?.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Packages</p>
          <ul className="mt-1.5 space-y-1.5">
            {snapshot.options.map((option, index) => (
              <li
                key={index}
                className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 px-3 py-2 text-sm"
              >
                <span className="truncate text-gray-700">{option.name}</span>
                <span className="shrink-0 font-semibold text-gray-900">
                  {money(option.price, option.currency || snapshot.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Changes({ changes }) {
  if (!changes?.length) {
    return (
      <p className="py-8 text-center text-sm text-gray-400">
        This is the first attempt, or nothing changed since the previous one.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {changes.map((change) => (
        <li key={change.key} className="rounded-xl border border-gray-100 px-3.5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{change.label}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-red-50/70 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-red-400">Previous attempt</p>
              <p className="mt-1 break-words text-sm text-gray-700">{change.from}</p>
            </div>
            <div className="rounded-lg bg-emerald-50/70 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-500">This attempt</p>
              <p className="mt-1 break-words text-sm text-gray-800">{change.to}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function History({ lifecycle }) {
  const events = lifecycle?.timeline ?? [];
  const attempts = lifecycle?.approval_requests ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Previous approval attempts</p>
        {attempts.length === 0 ? (
          <p className="mt-2 text-sm text-gray-400">No attempts recorded.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="rounded-xl border border-gray-100 px-3.5 py-2.5">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
                  Attempt {attempt.attempt_number}
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      REQUEST_STATUS_STYLES[attempt.status] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {attempt.status_label}
                  </span>
                  <span className="text-[11px] font-normal text-gray-400">
                    {formatDateTime(attempt.submitted_at)}
                  </span>
                </p>
                {attempt.decision_message && (
                  <p className="mt-1 text-sm text-gray-600">{attempt.decision_message}</p>
                )}
                {attempt.changes_since_previous_attempt?.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    Fields changed:{' '}
                    <span className="font-medium text-gray-700">
                      {attempt.changes_since_previous_attempt.map((change) => change.label).join(', ')}
                    </span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Timeline</p>
        <ol className="mt-3 space-y-4 border-l border-gray-200 pl-5">
          {events.map((event) => {
            const style = timelineStyle(event.event_type);

            return (
              <li key={event.id} className="relative">
                <span className={`absolute -left-[1.6875rem] top-1 h-2.5 w-2.5 rounded-full ring-4 ${style.dot} ${style.ring}`} />
                <p className="text-sm font-semibold text-gray-900">{event.title}</p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {ACTOR_LABELS[event.actor_type] ?? event.actor_type}
                  {event.actor_name ? ` · ${event.actor_name}` : ''} · {formatDateTime(event.created_at)}
                </p>
                {event.message && <p className="mt-1 text-sm text-gray-600">{event.message}</p>}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const TABS = [
  { key: 'submitted', label: 'Submitted version' },
  { key: 'changes', label: 'What changed' },
  { key: 'history', label: 'History' },
];

export default function ApprovalReviewModal({
  open,
  request,
  isLoading,
  error,
  onClose,
  onApprove,
  onReject,
}) {
  const [tab, setTab] = useState('submitted');

  if (!open) return null;

  const tour = request?.tour;
  const meta = approvalMeta(tour?.approval_status);
  const image = resolveStorageUrl(tour?.image);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="flex min-w-0 gap-3">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={tour?.title ?? ''} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
            ) : null}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900" title={tour?.title}>
                {tour?.title ?? 'Approval request'}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <IconMapPin className="h-3.5 w-3.5" />
                  {tour?.destination || tour?.location || '—'}
                </span>
                {tour?.id ? (
                  <Link
                    href={`/admin/tours/${tour.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    <IconExternalLink className="h-3.5 w-3.5" />
                    Tour details
                  </Link>
                ) : null}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                  {meta.label}
                </span>
                {request ? (
                  <>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        REQUEST_STATUS_STYLES[request.status] ?? 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      Request {request.status_label}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Attempt {request.attempt_number} · submitted {formatDateTime(request.submitted_at)}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        {request?.decision_message && !request.is_pending && (
          <div className="border-b border-gray-100 bg-gray-50 px-5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Decision message</p>
            <p className="mt-1 text-sm text-gray-700">{request.decision_message}</p>
          </div>
        )}

        <div className="flex gap-1 border-b border-gray-100 px-5 pt-3">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-t-lg px-3 py-2 text-sm font-semibold transition ${
                tab === item.key ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {isLoading ? (
            <div className="flex items-center justify-center py-14 text-gray-400">
              <IconLoader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : error ? (
            <p className="py-10 text-center text-sm text-red-600">{error}</p>
          ) : tab === 'submitted' ? (
            <SubmittedVersion snapshot={request?.snapshot} />
          ) : tab === 'changes' ? (
            <Changes changes={request?.changes_since_previous_attempt} />
          ) : (
            <History lifecycle={request?.lifecycle} />
          )}
        </div>

        {request?.is_pending && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 px-5 py-4">
            <button
              type="button"
              onClick={() => onReject(request)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
            >
              <IconX className="h-4 w-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={() => onApprove(request)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <IconCheck className="h-4 w-4" />
              Approve
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
