import {
  IconBell,
  IconTicket,
  IconCurrencyDollar,
  IconStar,
  IconMessage,
  IconUserPlus,
  IconInfoCircle,
  IconRotate,
  IconCircleCheck,
  IconBan,
  IconClock,
} from '@tabler/icons-react';

const ICON_MAP = {
  user_registered: IconUserPlus,
  welcome: IconInfoCircle,
  order_created: IconTicket,
  order_paid: IconTicket,
  order_cancelled: IconBan,
  order_status_updated: IconTicket,
  payment_received: IconCurrencyDollar,
  payment_refunded: IconRotate,
  review_created: IconStar,
  support_message: IconMessage,
};

export function getNotificationIcon(type) {
  return ICON_MAP[type] || IconBell;
}

export const NOTIFICATION_CATEGORY_FILTERS = {
  admin: [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'orders', label: 'Orders' },
    { key: 'payments', label: 'Payments' },
    { key: 'reviews', label: 'Reviews' },
    { key: 'messages', label: 'Messages' },
    { key: 'users', label: 'Users' },
  ],
  user: [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    { key: 'orders', label: 'Bookings' },
    { key: 'payments', label: 'Payments' },
    { key: 'account', label: 'Account' },
  ],
};
