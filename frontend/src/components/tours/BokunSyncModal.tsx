'use client';

import { useEffect, useRef, useState } from 'react';
import {
  IconX,
  IconLoader2,
  IconRefresh,
  IconCheck,
  IconAlertTriangle,
  IconPlayerStop,
  IconClock,
  IconCloudDownload,
} from '@tabler/icons-react';

const STATUS_META = {
  queued: { label: 'Queued', badge: 'bg-gray-100 text-gray-600', spinning: true },
  running: { label: 'Running', badge: 'bg-sky-50 text-sky-700', spinning: true },
  stopping: { label: 'Stopping', badge: 'bg-amber-50 text-amber-700', spinning: true },
  completed: { label: 'Completed', badge: 'bg-emerald-50 text-emerald-600', spinning: false },
  stopped: { label: 'Stopped', badge: 'bg-orange-50 text-orange-600', spinning: false },
  failed: { label: 'Failed', badge: 'bg-red-50 text-red-500', spinning: false },
};

const STAGE_LABELS = {
  connecting: 'Connecting',
  fetching: 'Fetching',
  processing: 'Processing',
  saving: 'Saving',
  waiting: 'Waiting',
  finishing: 'Finishing',
};

const LEVEL_STYLES = {
  info: 'text-gray-600',
  warning: 'text-amber-700',
  error: 'text-red-600',
};

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(seconds ?? 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;

  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function formatTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function Counter({ label, value, tone = 'text-gray-900' }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50/70 px-3 py-2.5 text-center">
      <p className={`text-lg font-bold ${tone}`}>{value ?? 0}</p>
      <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-gray-400">{label}</p>
    </div>
  );
}

/**
 * Live view of a Bókun sync run. Everything shown comes from the backend, so the
 * modal recovers the real state after a refresh or when opened in another tab.
 */
function SyncModalBody({
  run,
  events,
  isLoading,
  isStopping,
  onStop,
  onClose,
  onStartNew,
  isStarting,
}) {
  const [confirmStop, setConfirmStop] = useState(false);
  // Updated by the ticker only — never read the clock during render.
  const [nowMs, setNowMs] = useState(0);
  const logRef = useRef(null);

  const active = Boolean(run?.is_active);

  // Keeps the elapsed time moving between status polls.
  useEffect(() => {
    if (!active) return undefined;

    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [events.length]);

  const meta = STATUS_META[run?.status] ?? STATUS_META.queued;
  const percent = run?.progress_percent;
  const startedAtMs = run?.started_at ? new Date(run.started_at).getTime() : null;
  const elapsed = active && startedAtMs && nowMs
    ? (nowMs - startedAtMs) / 1000
    : run?.elapsed_seconds;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-gray-900">
              <IconCloudDownload className="h-5 w-5 text-primary" />
              Bókun synchronisation
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                {run?.status_label || meta.label}
              </span>
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1">
                <IconClock className="h-3.5 w-3.5" />
                Started {formatTime(run?.started_at ?? run?.queued_at)}
              </span>
              <span>Elapsed {formatDuration(elapsed)}</span>
              {run?.resumed_from_run_id ? (
                <span>Resumed from run #{run.resumed_from_run_id}</span>
              ) : null}
            </p>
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

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isLoading && !run ? (
            <div className="flex items-center justify-center py-14 text-gray-400">
              <IconLoader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : !run ? (
            <p className="py-14 text-center text-sm text-gray-400">No synchronisation has run yet.</p>
          ) : (
            <>
              <div className="rounded-xl border border-gray-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  {meta.spinning ? (
                    <IconLoader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                  ) : run.status === 'completed' ? (
                    <IconCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <IconAlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  )}
                  <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800">
                    {run.current_operation || meta.label}
                  </p>
                  {run.current_stage ? (
                    <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                      {STAGE_LABELS[run.current_stage] ?? run.current_stage}
                    </span>
                  ) : null}
                </div>

                {run.current_item ? (
                  <p className="mt-1.5 truncate text-xs text-gray-400" title={run.current_item}>
                    Current item: {run.current_item}
                  </p>
                ) : null}

                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${run.status === 'failed' ? 'bg-red-400' : 'bg-primary'
                        } ${percent === null ? 'animate-pulse w-1/3' : ''}`}
                      style={percent === null ? undefined : { width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-right text-[11px] text-gray-400">
                    {percent === null
                      ? 'Discovering items…'
                      : `${percent}% · ${run.items_processed} of ${run.total_items ?? run.items_discovered} items`}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                <Counter label="Found" value={run.items_discovered} />
                <Counter label="Done" value={run.items_processed} />
                <Counter label="Created" value={run.items_created} tone="text-emerald-600" />
                <Counter label="Updated" value={run.items_updated} tone="text-sky-600" />
                <Counter label="Skipped" value={run.items_skipped} tone="text-gray-500" />
                <Counter label="Failed" value={run.items_failed} tone="text-red-500" />
              </div>

              {run.error_message ? (
                <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-red-500">Error</p>
                  <p className="mt-1 text-sm text-red-700">{run.error_message}</p>
                </div>
              ) : null}

              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Activity</p>
                <div
                  ref={logRef}
                  className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-gray-100 bg-gray-50/60 p-3 font-mono text-xs"
                >
                  {events.length === 0 ? (
                    <p className="text-gray-400">Waiting for the first update…</p>
                  ) : (
                    events.map((event) => (
                      <p key={event.id} className={`py-0.5 ${LEVEL_STYLES[event.level] ?? LEVEL_STYLES.info}`}>
                        <span className="text-gray-400">{formatTime(event.created_at)}</span>{' '}
                        {event.message}
                      </p>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gray-400">
            {active
              ? 'You can close this and keep working — the sync keeps running.'
              : 'This sync has finished.'}
          </p>

          <div className="flex flex-wrap justify-end gap-2.5">
            {active ? (
              confirmStop ? (
                <>
                  <span className="self-center text-xs text-gray-500">Stop the sync?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmStop(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
                  >
                    Keep going
                  </button>
                  <button
                    type="button"
                    onClick={onStop}
                    disabled={isStopping || run?.stop_requested}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-60"
                  >
                    <IconPlayerStop className="h-4 w-4" />
                    {isStopping || run?.stop_requested ? 'Stopping…' : 'Yes, stop'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmStop(true)}
                  disabled={run?.stop_requested || run?.status === 'stopping'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3.5 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <IconPlayerStop className="h-4 w-4" />
                  {run?.stop_requested || run?.status === 'stopping' ? 'Stopping…' : 'Stop sync'}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={onStartNew}
                disabled={isStarting}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                <IconRefresh className={`h-4 w-4 ${isStarting ? 'animate-spin' : ''}`} />
                {isStarting ? 'Starting…' : 'Sync again'}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:border-primary hover:text-primary"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BokunSyncModal({
  open,
  run,
  events = [],
  isLoading = false,
  isStopping = false,
  onStop,
  onClose,
  onStartNew,
  isStarting = false,
}) {
  if (!open) return null;

  return (
    <SyncModalBody
      run={run}
      events={events}
      isLoading={isLoading}
      isStopping={isStopping}
      onStop={onStop}
      onClose={onClose}
      onStartNew={onStartNew}
      isStarting={isStarting}
    />
  );
}
