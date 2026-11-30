'use client';
import { PAGE_SIZE } from '@/utils/pagination';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  IconBell,
  IconChevronLeft,
  IconChevronRight,
  IconLoader2,
} from '@tabler/icons-react';
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from '@/redux/fetures/notifications/notificationsApi';
import { getNotificationIcon, NOTIFICATION_CATEGORY_FILTERS } from '@/utils/notificationUtils';
import NotificationPermissionPrompt from '@/components/notifications/NotificationPermissionPrompt';


export default function NotificationsPageContent({
  role = 'user',
  title = 'Notifications',
  description = 'Updates about your bookings, payments, and account.',
  showPageHeader = true,
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filters = NOTIFICATION_CATEGORY_FILTERS[role] || NOTIFICATION_CATEGORY_FILTERS.user;

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: PAGE_SIZE,
    filter: activeFilter === 'unread' ? 'unread' : undefined,
    category: ['all', 'unread'].includes(activeFilter) ? undefined : activeFilter,
  }), [currentPage, activeFilter]);

  const { data, isLoading, isFetching, isError } = useGetNotificationsQuery(queryParams);
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();

  const notifications = data?.data ?? [];
  const meta = data?.meta ?? {};
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? notifications.length;
  const unreadOnPage = notifications.filter((n) => !n.read).length;

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllRead().unwrap();
    } catch {
      // ignore
    }
  };

  const handleMarkOneRead = async (notification) => {
    if (notification.read) return;

    try {
      await markRead(notification.id).unwrap();
    } catch {
      // ignore
    }
  };

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalItems);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 md:items-center">
        {showPageHeader ? (
          <div className="w-3/5 md:w-auto">
            <h2 className="text-2xl font-semibold text-black">{title}</h2>
            <p className="mt-1 text-sm text-black/50">{description}</p>
          </div>
        ) : (
          <div />
        )}
        {unreadOnPage > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={isMarkingAll}
            className="rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
          >
            Mark all read
          </button>
        )}
      </div>

      <NotificationPermissionPrompt />

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            onClick={() => handleFilterChange(filter.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${activeFilter === filter.key
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading notifications...
          </div>
        ) : isError ? (
          <div className="px-5 py-16 text-center text-sm text-red-500">
            Failed to load notifications.
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <IconBell size={28} stroke={1.5} className="mx-auto text-black/30" />
            <p className="mt-3 text-sm text-black/40">
              {activeFilter === 'unread' ? "You're all caught up." : 'No notifications yet.'}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-gray-100">
              {notifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);
                const isUnread = !notification.read;
                const itemClassName = `flex w-full items-start gap-4 px-5 py-3.5 text-left transition-colors ${
                  isUnread
                    ? 'border-l-[3px] border-primary bg-primary/[0.07] hover:bg-primary/10'
                    : 'border-l-[3px] border-transparent bg-gray-50/40 hover:bg-gray-50'
                }`;

                const content = (
                  <>
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        isUnread ? 'bg-primary/15' : 'bg-gray-100'
                      }`}
                    >
                      <Icon
                        size={18}
                        stroke={2}
                        className={isUnread ? 'text-primary' : 'text-gray-500'}
                      />
                    </div>
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-medium ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                            {notification.title}
                          </p>
                          {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                        </div>
                        <p className="mt-0.5 text-xs text-gray-500">{notification.message}</p>
                      </div>
                      <p className="shrink-0 text-xs text-gray-400">{notification.time}</p>
                    </div>
                  </>
                );

                if (notification.action_url) {
                  return (
                    <li key={notification.id}>
                      <Link
                        href={notification.action_url}
                        onClick={() => handleMarkOneRead(notification)}
                        className={itemClassName}
                      >
                        {content}
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => handleMarkOneRead(notification)}
                      className={itemClassName}
                    >
                      {content}
                    </button>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-gray-400">
                  Showing {startItem}–{endItem} of {totalItems}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <IconChevronLeft size={18} stroke={2} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${currentPage === page
                        ? 'bg-primary text-white'
                        : 'text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <IconChevronRight size={18} stroke={2} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {isFetching && !isLoading && (
          <p className="border-t border-gray-100 bg-gray-50/30 py-2 text-center text-xs text-gray-400">Refreshing...</p>
        )}
      </div>
    </div>
  );
}
