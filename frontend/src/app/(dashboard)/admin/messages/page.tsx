'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';

import { useState, useMemo, useEffect } from 'react';
import {
  IconSearch,
  IconChevronDown,
  IconFilter,
  IconX,
  IconSend,
  IconMail,
  IconPhone,
  IconCircleCheck,
  IconEye,
  IconCornerUpLeft,
  IconLoader2,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import {
  useGetAdminMessagesQuery,
  useGetAdminMessageQuery,
  useReplyToAdminMessageMutation,
  useUpdateAdminMessageStatusMutation,
} from '@/redux/fetures/admin/messagesApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useDebouncedValue } from '@/hooks/useTourSearch';

const STATUS_FILTER_OPTIONS = ['All Status', 'Unread', 'Open', 'Resolved'];

const STATUS_STYLES = {
  Open: 'bg-amber-50 text-amber-600',
  Resolved: 'bg-emerald-50 text-emerald-600',
};

function formatFullDate(dateStr) {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatRelative(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffH = Math.floor(diffMs / 3600000);
  if (diffH < 1) return 'Just now';
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d ago`;
}

function initials(name) {
  return name.split(' ').map((n) => n[0]).join('');
}

function Dropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <IconFilter className="h-4 w-4 text-gray-400" />
        {value}
        <IconChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 w-40 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${value === opt ? 'bg-primary/5 font-semibold text-primary' : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MessagesTable({ messages, onOpen }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            <th className="pb-3 font-medium">Customer</th>
            <th className="pb-3 font-medium">Subject</th>
            <th className="pb-3 font-medium">Message</th>
            <th className="pb-3 font-medium">Received</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {messages.map((m) => (
            <tr
              key={m.id}
              onClick={() => onOpen(m)}
              className="cursor-pointer text-gray-700 transition hover:bg-gray-50"
            >
              <td className="py-3.5">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {initials(m.customer)}
                    </div>
                    {m.unread && (
                      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className={`truncate ${m.unread ? 'font-bold text-gray-900' : 'font-medium text-gray-900'}`}>
                      {m.customer}
                    </p>
                    <p className="truncate text-xs text-gray-400">{m.email}</p>
                  </div>
                </div>
              </td>
              <td className="max-w-[200px] truncate py-3.5">{m.subject}</td>
              <td className="max-w-[240px] truncate py-3.5 text-gray-500">{m.message}</td>
              <td className="whitespace-nowrap py-3.5 text-gray-500">{formatRelative(m.createdAt)}</td>
              <td className="whitespace-nowrap py-3.5">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[m.status]}`}>
                  {m.status}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(m);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
                >
                  <IconEye className="h-3.5 w-3.5" />
                  {m.reply ? 'View' : 'Reply'}
                </button>
              </td>
            </tr>
          ))}

          {messages.length === 0 && (
            <tr>
              <td colSpan={6} className="py-14 text-center text-sm text-gray-400">
                No messages match your search or filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}


function MessageModal({ message, isLoading, onClose, onSendReply, onToggleResolved, isSending, isUpdatingStatus }) {
  const [draft, setDraft] = useState('');
  const isOpen = Boolean(message) || isLoading;

  useEffect(() => {
    if (message) {
      setDraft(message.reply?.text || '');
    } else {
      setDraft('');
    }
  }, [message?.id, message?.reply?.text]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !message) return;
    onSendReply(message.id, text);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      aria-hidden={false}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
      />

      <div
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {isLoading ? (
          <div className="relative flex items-center justify-center gap-2 p-12 text-sm text-gray-500">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
            >
              <IconX className="h-5 w-5" />
            </button>
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading message...
          </div>
        ) : message ? (
          <>
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {initials(message.customer)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-900">{message.customer}</p>
                  <p className="truncate text-xs text-gray-500">{message.subject}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* Contact info */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <IconMail className="h-3.5 w-3.5" />
                  {message.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <IconPhone className="h-3.5 w-3.5" />
                  {message.phone || '—'}
                </span>
                <span className="ml-auto text-gray-400">{formatFullDate(message.createdAt)}</span>
              </div>

              {/* Original message */}
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Message</p>
                <p className="rounded-2xl bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
                  {message.message}
                </p>
              </div>

              {/* Existing reply, if any */}
              {message.reply && (
                <div className="mt-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                    <IconCornerUpLeft className="h-3.5 w-3.5" />
                    Your reply · {formatFullDate(message.reply.time)}
                  </p>
                  <p className="rounded-2xl bg-primary/5 p-4 text-sm leading-relaxed text-gray-700">
                    {message.reply.text}
                  </p>
                </div>
              )}
            </div>

            {/* Reply form — single field, not a chat thread */}
            <form onSubmit={handleSubmit} className="border-t border-gray-100 p-5">
              <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                {message.reply ? 'Edit your reply' : 'Write a reply'}
              </label>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={4}
                placeholder="Type your reply to the customer..."
                className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                autoFocus
              />

              <div className="mt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onToggleResolved(message.id, message.status)}
                  disabled={isSending || isUpdatingStatus}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${message.status === 'Resolved'
                    ? 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                    }`}
                >
                  <IconCircleCheck className="h-3.5 w-3.5" />
                  {message.status === 'Resolved' ? 'Reopen' : 'Mark Resolved'}
                </button>

                <button
                  type="submit"
                  disabled={!draft.trim() || isSending || isUpdatingStatus}
                  className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  {isSending ? <IconLoader2 className="h-4 w-4 animate-spin" /> : <IconSend className="h-4 w-4" />}
                  {message.reply ? 'Update Reply' : 'Send Reply'}
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default function Page() {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: debouncedSearch.trim() || undefined,
    status: statusFilter !== 'All Status' ? statusFilter : undefined,
  }), [currentPage, debouncedSearch, statusFilter, pageSize]);

  const { data, isLoading, isFetching, isError } = useGetAdminMessagesQuery(queryParams);
  const { data: activeMessageData, isFetching: isLoadingActive } = useGetAdminMessageQuery(activeId, {
    skip: !activeId,
  });
  const [replyToMessage, { isLoading: isSending }] = useReplyToAdminMessageMutation();
  const [updateMessageStatus, { isLoading: isUpdatingStatus }] = useUpdateAdminMessageStatusMutation();

  const messages = data?.data ?? [];
  const meta = data?.meta ?? {};
  const stats = data?.stats ?? { unread_count: 0, open_count: 0 };
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? messages.length;
  const activeMessage = activeId
    ? activeMessageData ?? messages.find((m) => m.id === activeId) ?? null
    : null;
  const unreadCount = stats.unread_count ?? 0;
  const openCount = stats.open_count ?? 0;

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const openMessage = (message) => {
    setActiveId(message.id);
  };

  const closeModal = () => setActiveId(null);

  const handleSendReply = async (id, text) => {
    try {
      await replyToMessage({ id, reply: text, mark_resolved: false }).unwrap();
      toast.success('Reply sent and emailed to the customer.');
      setActiveId(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to send reply.'));
    }
  };

  const handleToggleResolved = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Resolved' ? 'Open' : 'Resolved';

    try {
      await updateMessageStatus({ id, status: nextStatus }).unwrap();
      toast.success(nextStatus === 'Resolved' ? 'Message marked as resolved.' : 'Message reopened.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update message status.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Support messages</h1>
          <p className="mt-1 text-sm text-gray-500">
            Messages from the public contact form (<span className="font-medium text-gray-700">/contact</span>).
            Reply by email and mark them resolved when done.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-primary">
            {unreadCount} unread
          </span>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-700">
            {openCount} open
          </span>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => updateFilter(setSearchInput)(e.target.value)}
              placeholder="Search by customer, email, or subject..."
              className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <Dropdown value={statusFilter} options={STATUS_FILTER_OPTIONS} onChange={updateFilter(setStatusFilter)} />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading messages...
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-500">
            Failed to load messages. Please try again.
          </div>
        ) : (
          <MessagesTable messages={messages} onOpen={openMessage} />
        )}

        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />

        {isFetching && !isLoading && (
          <p className="mt-3 text-center text-xs text-gray-400">Refreshing...</p>
        )}
      </div>

      <MessageModal
        message={activeMessage}
        isLoading={Boolean(activeId) && isLoadingActive && !activeMessage}
        onClose={closeModal}
        onSendReply={handleSendReply}
        onToggleResolved={handleToggleResolved}
        isSending={isSending}
        isUpdatingStatus={isUpdatingStatus}
      />
    </div>
  );
}