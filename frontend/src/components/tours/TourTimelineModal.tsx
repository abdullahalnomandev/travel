'use client';

import { useState } from 'react';
import {
  IconX,
  IconLoader2,
  IconHistory,
  IconChevronDown,
} from '@tabler/icons-react';
import {
  ACTOR_LABELS,
  REQUEST_STATUS_STYLES,
  approvalMeta,
  formatDateTime,
  timelineStyle,
} from '@/utils/tourApproval';

function ChangeList({ changes }) {
  if (!changes?.length) return null;

  return (
    <ul className="mt-2 space-y-1.5">
      {changes.map((change) => (
        <li key={change.key} className="rounded-lg bg-gray-50 px-3 py-2 text-xs">
          <p className="font-semibold text-gray-700">{change.label}</p>
          <p className="mt-1 text-gray-500">
            <span className="line-through decoration-gray-300">{change.from}</span>
            <span className="mx-1.5 text-gray-400">→</span>
            <span className="font-medium text-gray-800">{change.to}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

function TimelineList({ events }) {
  if (!events?.length) {
    return <p className="py-8 text-center text-sm text-gray-400">No lifecycle events recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l border-gray-200 pl-6">
      {events.map((event) => {
        const style = timelineStyle(event.event_type);
        const changed = event.metadata?.changed_fields ?? [];

        return (
          <li key={event.id} className="relative">
            <span
              className={`absolute -left-[1.9375rem] top-1 h-3 w-3 rounded-full ring-4 ${style.dot} ${style.ring}`}
            />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-sm font-semibold text-gray-900">{event.title}</p>
              {event.version?.label && (
                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  {event.version.label}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-gray-400">
              {ACTOR_LABELS[event.actor_type] ?? event.actor_type}
              {event.actor_name ? ` · ${event.actor_name}` : ''}
              {' · '}
              {formatDateTime(event.created_at)}
              {event.approval_request_id ? ` · Request #${event.approval_request_id}` : ''}
            </p>
            {event.message && (
              <p className="mt-1.5 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-600">
                {event.message}
              </p>
            )}
            {changed.length > 0 && (
              <p className="mt-1.5 text-xs text-gray-500">
                Changed: <span className="font-medium text-gray-700">{changed.join(', ')}</span>
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function AttemptList({ attempts }) {
  const [openId, setOpenId] = useState(null);

  if (!attempts?.length) {
    return <p className="py-8 text-center text-sm text-gray-400">This item has never been submitted for approval.</p>;
  }

  return (
    <div className="space-y-3">
      {attempts.map((attempt) => {
        const open = openId === attempt.id;

        return (
          <div key={attempt.id} className="overflow-hidden rounded-xl border border-gray-100">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : attempt.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-gray-50"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
                  Attempt {attempt.attempt_number}
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      REQUEST_STATUS_STYLES[attempt.status] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {attempt.status_label}
                  </span>
                  <span className="text-[11px] font-normal text-gray-400">Request #{attempt.id}</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-gray-400">
                  Submitted {formatDateTime(attempt.submitted_at)}
                  {attempt.reviewed_at ? ` · Reviewed ${formatDateTime(attempt.reviewed_at)}` : ''}
                </p>
              </div>
              <IconChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
              <div className="border-t border-gray-100 px-4 py-3">
                {attempt.decision_message ? (
                  <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Admin message
                    </p>
                    <p className="mt-1 text-sm text-gray-700">{attempt.decision_message}</p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No admin message for this attempt.</p>
                )}

                {attempt.previous_attempt_number ? (
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                      Changes since attempt {attempt.previous_attempt_number}
                    </p>
                    {attempt.changes_since_previous_attempt?.length ? (
                      <ChangeList changes={attempt.changes_since_previous_attempt} />
                    ) : (
                      <p className="mt-1 text-sm text-gray-400">Resubmitted without changes.</p>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const TABS = [
  { key: 'timeline', label: 'Timeline' },
  { key: 'attempts', label: 'Approval attempts' },
];

export default function TourTimelineModal({ open, tour, data, isLoading, error, onClose }) {
  const [tab, setTab] = useState('timeline');

  if (!open) return null;

  const state = data?.tour;
  const meta = approvalMeta(state?.approval_status ?? tour?.approval_status);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <IconHistory className="h-4 w-4 text-primary" />
              Lifecycle history
            </p>
            <p className="mt-1 truncate text-sm text-gray-500" title={state?.title ?? tour?.title}>
              {state?.title ?? tour?.title}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                {meta.label}
              </span>
              {state?.approval_attempts > 0 && (
                <span className="text-[11px] text-gray-400">
                  {state.approval_attempts} approval attempt{state.approval_attempts === 1 ? '' : 's'}
                </span>
              )}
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

        {(state?.rejection_reason || state?.suspension_reason) && (
          <div className="border-b border-gray-100 bg-red-50/60 px-5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-500">
              {state.suspension_reason ? 'Suspension reason' : 'Latest rejection reason'}
            </p>
            <p className="mt-1 text-sm text-red-700">
              {state.suspension_reason || state.rejection_reason}
            </p>
          </div>
        )}

        <div className="flex gap-1 border-b border-gray-100 px-5 pt-3">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-t-lg px-3 py-2 text-sm font-semibold transition ${
                tab === item.key
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-gray-500 hover:text-gray-800'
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
          ) : tab === 'timeline' ? (
            <TimelineList events={data?.timeline} />
          ) : (
            <AttemptList attempts={data?.approval_requests} />
          )}
        </div>
      </div>
    </div>
  );
}
