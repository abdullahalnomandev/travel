'use client';

import Link from 'next/link';
import {
  IconTicket,
  IconUsers,
  IconCurrencyDollar,
  IconMapPin,
  IconStarFilled,
  IconLoader2,
} from '@tabler/icons-react';
import { useMemo } from 'react';
import { useGetAdminDashboardQuery } from '@/redux/fetures/admin/dashboardApi';
import {
  DashboardStatCard,
  DashboardStatCardSkeleton,
} from '@/components/admin-dashboard/dashboard-stat-card';
import NotificationPermissionPrompt from '@/components/notifications/NotificationPermissionPrompt';
import DashboardUserStatisticsChart from '@/components/admin-dashboard/dashboard-user-statistics-chart';
import DashboardRevenueStatisticsChart from '@/components/admin-dashboard/dashboard-revenue-statistics-chart';

const STAT_ICONS = {
  'Total Revenue': IconCurrencyDollar,
  'Total Bookings': IconTicket,
  'New Customers': IconUsers,
  'Active Tours': IconMapPin,
};

const HIGHLIGHT_STAT_LABELS = [
  'Total Revenue',
  'Total Bookings',
  'New Customers',
  'Active Tours',
];

const STATUS_STYLES = {
  Confirmed: 'bg-emerald-50 text-emerald-600',
  Pending: 'bg-amber-50 text-amber-600',
  Cancelled: 'bg-red-50 text-red-500',
  Completed: 'bg-blue-50 text-blue-600',
  Failed: 'bg-red-50 text-red-500',
};

function formatAmount(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

function RecentBookingsTable({ bookings, isLoading }) {
  return (
    <div className="flex h-full min-h-[360px] flex-col rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="text-base font-bold text-gray-900">Recent Bookings</h2>
        <Link href="/admin/orders" className="shrink-0 text-sm font-semibold text-primary hover:underline">
          View all
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <IconLoader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : bookings.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-400">No bookings yet.</p>
      ) : (
        <>
          <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto lg:hidden">
            {bookings.map((b) => (
              <article key={b.id} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{b.id}</p>
                    <p className="truncate text-sm text-gray-600">{b.customer}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      STATUS_STYLES[b.status] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-gray-700">{b.tour}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <span>{b.date}</span>
                  <span>{b.guests} guests</span>
                  <span className="font-semibold text-gray-900">{formatAmount(b.amount, b.currency)}</span>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-5 min-h-0 flex-1 hidden overflow-x-auto overflow-y-auto lg:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                  <th className="pb-3 font-medium">Booking</th>
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Tour</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Guests</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="text-gray-700 hover:bg-gray-50">
                    <td className="whitespace-nowrap py-3.5 font-medium text-gray-900">{b.id}</td>
                    <td className="whitespace-nowrap py-3.5">{b.customer}</td>
                    <td className="max-w-[220px] truncate py-3.5">{b.tour}</td>
                    <td className="whitespace-nowrap py-3.5 text-gray-500">{b.date}</td>
                    <td className="whitespace-nowrap py-3.5">{b.guests}</td>
                    <td className="whitespace-nowrap py-3.5 font-semibold text-gray-900">
                      {formatAmount(b.amount, b.currency)}
                    </td>
                    <td className="whitespace-nowrap py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          STATUS_STYLES[b.status] ?? 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function TopToursCard({ tours, isLoading }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-gray-900">Top Performing Tours</h2>
        <Link href="/admin/tours" className="shrink-0 text-sm font-semibold text-primary hover:underline">
          View all
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <IconLoader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="mt-4 flex flex-col divide-y divide-dashed divide-gray-100">
          {tours.map((tour, i) => (
            <div key={tour.name} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0 hover:bg-gray-50">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">{tour.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                  {tour.bookings} bookings
                  <span className="mx-1 text-gray-300">•</span>
                  <IconStarFilled size={12} className="text-orange-400" />
                  {tour.rating}
                </p>
              </div>
            </div>
          ))}

          {tours.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">No tour data yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

function DashboardStatsSection({ stats, isLoading }) {
  const highlightStats = useMemo(() => {
    const byLabel = new Map(stats.map((s) => [s.label, s]));
    return HIGHLIGHT_STAT_LABELS.map((label) => byLabel.get(label)).filter(Boolean);
  }, [stats]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <DashboardStatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {highlightStats.map((stat, index) => (
        <DashboardStatCard
          key={stat.label}
          stat={stat}
          icon={STAT_ICONS[stat.label] ?? IconTicket}
          animationIndex={index}
        />
      ))}
    </div>
  );
}

function DashboardChartsRow({ isLoading }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:gap-6">
        <div className="h-[360px] animate-pulse rounded-xl bg-gray-100" />
        <div className="h-[360px] animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-2 xl:gap-6">
      <DashboardUserStatisticsChart />
      <DashboardRevenueStatisticsChart />
    </div>
  );
}

export default function Page() {
  const { data, isLoading, isError } = useGetAdminDashboardQuery();

  const stats = data?.stats ?? [];
  const recentBookings = data?.recentBookings ?? [];
  const topTours = data?.topTours ?? [];

  return (
    <div className="space-y-5 sm:space-y-6">
      <NotificationPermissionPrompt />

      {isError ? (
        <div className="rounded-xl border border-gray-100 bg-white p-10 text-center text-sm text-red-500 shadow-sm">
          Failed to load dashboard data. Please try again.
        </div>
      ) : (
        <>
          <DashboardStatsSection stats={stats} isLoading={isLoading} />
          <DashboardChartsRow isLoading={isLoading} />
          <div className="grid grid-cols-1 gap-5 sm:gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <RecentBookingsTable bookings={recentBookings} isLoading={isLoading} />
            </div>
            <TopToursCard tours={topTours} isLoading={isLoading} />
          </div>
        </>
      )}
    </div>
  );
}
