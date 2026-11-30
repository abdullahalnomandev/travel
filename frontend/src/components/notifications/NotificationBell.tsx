'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconBell } from '@tabler/icons-react';
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from '@/redux/fetures/notifications/notificationsApi';
import { getNotificationIcon } from '@/utils/notificationUtils';
import { isNotificationSocketConnected, onSocketConnectionChange } from '@/lib/notificationSocket';
import NotificationPermissionPrompt from '@/components/notifications/NotificationPermissionPrompt';

export default function NotificationBell({ viewAllHref = '/notifications' }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    setSocketConnected(isNotificationSocketConnected());
    return onSocketConnectionChange(setSocketConnected);
  }, []);

  const { data: unreadCount = 0 } = useGetUnreadNotificationCountQuery(undefined, {
    pollingInterval: socketConnected ? 300000 : 30000,
  });
  const { data } = useGetNotificationsQuery({ per_page: 8 }, { skip: !open });
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead] = useMarkAllNotificationsReadMutation();

  const notifications = data?.data ?? [];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await markAllRead().unwrap();
    } catch {
      // ignore
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await markRead(notification.id).unwrap();
      } catch {
        // ignore
      }
    }

    setOpen(false);

    if (notification.action_url) {
      router.push(notification.action_url);
    }
  };

  return (
    <div className="relative" ref={notifRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative rounded-full p-1.5 text-black/70 transition-colors hover:bg-black/10 hover:text-black"
      >
        <IconBell size={22} stroke={2} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute -right-10 sm:right-0 mt-5 w-80 overflow-hidden rounded-xl border border-black/10 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-black/10 px-4 py-3">
            <p className="text-sm font-semibold text-black">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-primary hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <NotificationPermissionPrompt compact />

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-black/40">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-black/10">
                {notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);

                  return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        onClick={() => handleNotificationClick(notification)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/5 ${!notification.read ? 'bg-primary/5' : ''
                          }`}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <Icon size={16} stroke={2} className="text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-medium text-black">{notification.title}</p>
                            {!notification.read && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-black/50">{notification.message}</p>
                          <p className="mt-1 text-[11px] text-black/35">{notification.time}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-black/10 px-4 py-2.5 text-center">
            <Link
              href={viewAllHref}
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-primary hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
